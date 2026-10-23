<script lang="ts">
  import { csvToPairText, findAmbiguousTokens, parsePairs } from '../../lib/parse';
  import { describeIssue, rowsToText, textToRows } from '../../lib/tools/regressionAnalysis';

  type Tab = 'paste' | 'table' | 'csv';

  interface Props {
    /** Teks dua kolom (X dan Y) yang menjadi sumber kebenaran untuk perhitungan. */
    text: string;
    tab?: Tab;
  }

  let { text = $bindable(''), tab = $bindable('paste') }: Props = $props();

  let rows = $state<{ x: string; y: string }[]>([{ x: '', y: '' }]);
  let fileName = $state('');
  let fileMessage = $state('');

  const MAX_FILE_BYTES = 2_000_000;

  const parsed = $derived(parsePairs(text));
  const ambiguous = $derived(findAmbiguousTokens(text));
  const previewRows = $derived(parsed.x.slice(0, 5).map((x, i) => ({ x, y: parsed.y[i] })));
  const shownIssues = $derived(parsed.errors.slice(0, 5));

  const show = (v: number) => String(v).replace('.', ',');

  function selectTab(next: Tab) {
    if (next === 'table' && tab !== 'table') {
      const fromText = textToRows(text);
      rows = fromText.length > 0 ? fromText : [{ x: '', y: '' }];
      text = rowsToText(rows);
    }
    tab = next;
  }

  function syncRows() {
    text = rowsToText(rows);
  }

  function addRow() {
    rows.push({ x: '', y: '' });
  }

  function removeRow(i: number) {
    rows.splice(i, 1);
    if (rows.length === 0) rows.push({ x: '', y: '' });
    syncRows();
  }

  async function onFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    fileMessage = '';
    if (file.size > MAX_FILE_BYTES) {
      fileMessage = 'Berkas terlalu besar (maksimal 2 MB).';
      input.value = '';
      return;
    }
    try {
      text = csvToPairText(await file.text());
      fileName = file.name;
      tab = 'paste';
    } catch {
      fileMessage = 'Berkas tidak dapat dibaca.';
    } finally {
      input.value = '';
    }
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'paste', label: 'Tempel' },
    { id: 'table', label: 'Tabel' },
    { id: 'csv', label: 'CSV' },
  ];
</script>

<div class="data-input">
  <div class="tabs" role="tablist" aria-label="Cara memasukkan data">
    {#each tabs as t}
      <button
        type="button"
        role="tab"
        id={`tab-${t.id}`}
        class="tab"
        aria-selected={tab === t.id}
        aria-controls={`panel-${t.id}`}
        onclick={() => selectTab(t.id)}
      >
        {t.label}
      </button>
    {/each}
  </div>

  {#if tab === 'paste'}
    <div role="tabpanel" id="panel-paste" aria-labelledby="tab-paste">
      <label class="field-label" for="paste-area"
        >Tempel dua kolom dari Excel atau Sheets (X lalu Y)</label
      >
      <textarea
        id="paste-area"
        bind:value={text}
        rows="10"
        spellcheck="false"
        autocomplete="off"
        placeholder={'Contoh:\n1\t52\n1,5\t55\n2\t58'}
        aria-describedby="data-preview"
      ></textarea>
      <p class="hint">
        Baris pertama boleh berupa nama kolom. Koma dan titik sama-sama dikenali sebagai desimal.
      </p>
    </div>
  {:else if tab === 'table'}
    <div role="tabpanel" id="panel-table" aria-labelledby="tab-table">
      <div class="grid-head" aria-hidden="true"><span>X</span><span>Y</span><span></span></div>
      {#each rows as row, i}
        <div class="grid-row">
          <input
            type="text"
            inputmode="decimal"
            aria-label={`X baris ${i + 1}`}
            bind:value={row.x}
            oninput={syncRows}
            autocomplete="off"
          />
          <input
            type="text"
            inputmode="decimal"
            aria-label={`Y baris ${i + 1}`}
            bind:value={row.y}
            oninput={syncRows}
            autocomplete="off"
          />
          <button
            type="button"
            class="icon-btn"
            aria-label={`Hapus baris ${i + 1}`}
            onclick={() => removeRow(i)}>×</button
          >
        </div>
      {/each}
      <button type="button" class="chip-btn" onclick={addRow}>+ Tambah baris</button>
    </div>
  {:else}
    <div role="tabpanel" id="panel-csv" aria-labelledby="tab-csv">
      <label class="field-label" for="csv-file">Pilih berkas CSV atau TXT (maksimal 2 MB)</label>
      <input
        id="csv-file"
        class="file"
        type="file"
        accept=".csv,.txt,.tsv,text/csv,text/plain"
        onchange={onFile}
      />
      <p class="hint">
        CSV dengan koma sebagai pemisah memakai titik sebagai desimal. Untuk koma desimal gaya
        Indonesia, gunakan titik koma (;) sebagai pemisah kolom.
      </p>
      {#if fileMessage}<p class="msg-error" role="alert">{fileMessage}</p>{/if}
    </div>
  {/if}

  <div class="preview" id="data-preview" aria-live="polite">
    {#if fileName}<p class="file-name">Berkas: {fileName}</p>{/if}

    {#if text.trim() === ''}
      <p class="muted">Belum ada data.</p>
    {:else}
      <p>
        <strong>{parsed.x.length}</strong> pasangan data terbaca{#if parsed.header}, kolom: “{parsed
            .header[0]}” dan “{parsed.header[1]}”{/if}.
        {#if parsed.ignoredEmpty > 0 && parsed.x.length > 0}<span class="muted">
            {parsed.ignoredEmpty} baris kosong diabaikan.</span
          >{/if}
      </p>

      {#if previewRows.length > 0}
        <table class="mini">
          <caption class="sr-only">Pratinjau data yang terbaca sebagai angka</caption>
          <thead>
            <tr
              ><th scope="col">No</th><th scope="col">X terbaca</th><th scope="col">Y terbaca</th
              ></tr
            >
          </thead>
          <tbody>
            {#each previewRows as r, i}
              <tr><td>{i + 1}</td><td>{show(r.x)}</td><td>{show(r.y)}</td></tr>
            {/each}
          </tbody>
        </table>
        {#if parsed.x.length > previewRows.length}<p class="muted">
            … dan {parsed.x.length - previewRows.length} baris lainnya.
          </p>{/if}
      {/if}

      {#if ambiguous.length > 0}
        <div class="notice notice-warn" role="note">
          <strong>Periksa format angka:</strong>
          {ambiguous.join(', ')} dibaca sebagai bilangan desimal (mis. 1.234 = 1,234), bukan ribuan. Jika
          maksudnya ribuan, tulis tanpa pemisah (1234).
        </div>
      {/if}

      {#if shownIssues.length > 0}
        <div class="notice notice-error" role="alert">
          <strong>{parsed.errors.length} masalah pada data:</strong>
          <ul>
            {#each shownIssues as issue}<li>{describeIssue(issue)}</li>{/each}
          </ul>
          {#if parsed.errors.length > shownIssues.length}<p>
              … dan {parsed.errors.length - shownIssues.length} masalah lain.
            </p>{/if}
        </div>
      {/if}
    {/if}
  </div>
</div>

<style>
  .tabs {
    display: flex;
    gap: 4px;
    border-bottom: 1px solid var(--border-color);
    margin-bottom: 16px;
  }
  .tab {
    min-height: 44px;
    padding: 8px 16px;
    font: inherit;
    font-weight: 600;
    color: var(--text-grey);
    background: none;
    border: none;
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
    cursor: pointer;
  }
  .tab[aria-selected='true'] {
    color: var(--primary-blue);
    border-bottom-color: var(--primary-blue);
  }
  .tab:hover {
    color: var(--primary-blue);
  }
  .field-label {
    display: block;
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--text-dark);
    margin-bottom: 6px;
  }
  textarea,
  input[type='text'] {
    width: 100%;
    font: inherit;
    color: var(--text-dark);
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    padding: 10px 12px;
  }
  textarea {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 0.9rem;
    resize: vertical;
    min-height: 160px;
  }
  textarea:focus,
  input[type='text']:focus {
    outline: none;
    border-color: var(--primary-blue);
    box-shadow: var(--focus-ring);
  }
  input[type='text'] {
    min-height: 44px;
    font-variant-numeric: tabular-nums;
  }
  .grid-head,
  .grid-row {
    display: grid;
    grid-template-columns: 1fr 1fr 44px;
    gap: 8px;
    margin-bottom: 8px;
    align-items: center;
  }
  .grid-head {
    font-weight: 600;
    font-size: 0.85rem;
    color: var(--text-grey);
  }
  .icon-btn {
    width: 44px;
    height: 44px;
    font-size: 1.3rem;
    line-height: 1;
    color: var(--text-grey);
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    cursor: pointer;
  }
  .icon-btn:hover {
    color: var(--text-dark);
    border-color: var(--border-strong);
  }
  .chip-btn {
    min-height: 44px;
    padding: 8px 14px;
    font: inherit;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--primary-blue);
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    cursor: pointer;
  }
  .chip-btn:hover {
    border-color: var(--primary-blue);
    background: var(--primary-50);
  }
  .file {
    width: 100%;
    font: inherit;
  }
  .hint,
  .muted {
    color: var(--text-grey);
    font-size: 0.875rem;
  }
  .hint {
    margin-top: 8px;
  }
  .preview {
    margin-top: 16px;
    padding-top: 16px;
    border-top: 1px solid var(--border-color);
    font-size: 0.95rem;
  }
  .file-name {
    font-size: 0.85rem;
    color: var(--text-grey);
    margin-bottom: 4px;
  }
  .mini {
    border-collapse: collapse;
    margin: 8px 0;
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
  }
  .mini th,
  .mini td {
    padding: 4px 12px;
    border-bottom: 1px solid var(--border-color);
    text-align: right;
  }
  .mini th {
    color: var(--text-grey);
    font-weight: 600;
  }
  .notice {
    margin-top: 12px;
    padding: 12px 14px;
    border-radius: var(--border-radius-md);
    font-size: 0.9rem;
  }
  .notice ul {
    margin: 6px 0 0 18px;
  }
  .notice-warn {
    background: var(--warning-bg);
    border: 1px solid var(--warning-border);
    color: var(--warning-text);
  }
  .notice-error {
    background: var(--danger-bg);
    border: 1px solid var(--danger-border);
    color: var(--danger-text);
  }
  .msg-error {
    color: var(--danger-text);
    margin-top: 8px;
    font-size: 0.9rem;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
</style>
