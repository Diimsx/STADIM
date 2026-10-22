<script lang="ts">
  import { tick } from 'svelte';
  import DataInput from './DataInput.svelte';
  import ResultTable from './ResultTable.svelte';
  import ScatterChart from './ScatterChart.svelte';
  import ExportMenu from './ExportMenu.svelte';
  import CalculationHistory from './CalculationHistory.svelte';
  import { buildScatterSvg } from '../../lib/chart';
  import { formatNumber, formatP, type NumberLocale } from '../../lib/format/number';
  import { interpretRegression, interpretationToText } from '../../lib/interpret';
  import { parseNumberToken } from '../../lib/parse';
  import { meanResponseInterval, predictionInterval } from '../../lib/stats';
  import { saveHistoryItem } from '../../lib/storage/history';
  import {
    REGRESSION_SAMPLE,
    analyzeRegression,
    buildRegressionTables,
    type AnalysisOutcome,
  } from '../../lib/tools';

  let text = $state('');
  let tab = $state<'paste' | 'table' | 'csv'>('paste');
  let confidence = $state(0.95);
  let decimals = $state(4);
  let locale = $state<NumberLocale>('id');
  let showBand = $state(true);

  let outcome = $state<AnalysisOutcome | null>(null);
  let calculatedKey = $state('');
  let announcement = $state('');
  let predictInput = $state('');
  let historyComp = $state<{ notifyNewCalculation: () => void } | undefined>();

  let resultsEl = $state<HTMLElement | undefined>();
  let headingEl = $state<HTMLHeadingElement | undefined>();

  const inputKey = $derived(`${confidence}|${text}`);
  const stale = $derived(outcome !== null && inputKey !== calculatedKey);

  const model = $derived(outcome !== null && outcome.ok ? outcome.model : null);
  const parsed = $derived(outcome !== null && outcome.ok ? outcome.parsed : null);
  const xName = $derived(parsed?.header?.[0] ?? 'X');
  const yName = $derived(parsed?.header?.[1] ?? 'Y');

  const chart = $derived(
    model !== null && parsed !== null
      ? buildScatterSvg(parsed.x, parsed.y, model, { xName, yName, showBand, locale })
      : null,
  );
  const tables = $derived(
    model !== null && parsed !== null
      ? buildRegressionTables({ model, x: parsed.x, y: parsed.y, xName, yName })
      : [],
  );
  const interpretation = $derived(
    model !== null ? interpretRegression(model, { xName, yName, decimals, locale }) : null,
  );
  const interpretationText = $derived(
    interpretation !== null ? interpretationToText(interpretation) : '',
  );

  const fmt = (v: number) => formatNumber(v, { decimals, locale });
  const equation = $derived(
    model !== null
      ? `ŷ = ${fmt(model.b0)} ${model.b1 < 0 ? '−' : '+'} ${fmt(Math.abs(model.b1))}·x`
      : '',
  );

  const predX = $derived(parseNumberToken(predictInput));
  const prediction = $derived.by(() => {
    if (model === null || parsed === null || predX === null) return null;
    const ci = meanResponseInterval(model, predX);
    const pi = predictionInterval(model, predX);
    const outside = predX < Math.min(...parsed.x) || predX > Math.max(...parsed.x);
    return { fit: ci.fit, ci, pi, outside };
  });

  const confidencePct = $derived(Math.round(confidence * 1000) / 10);

  async function calculate() {
    const result = analyzeRegression(text, { confidence });
    outcome = result;
    calculatedKey = inputKey;
    predictInput = '';
    if (result.ok) {
      announcement = `Hasil dihitung untuk ${result.model.n} pasangan data. r = ${fmt(result.model.r)}, R kuadrat = ${fmt(result.model.r2)}.`;
      saveHistoryItem({
        tool: 'regression',
        toolName: 'Regresi Linear',
        summary: `n = ${result.model.n}, r = ${fmt(result.model.r)}, R² = ${fmt(result.model.r2)}`,
        url: '/regresi-linear',
      });
      historyComp?.notifyNewCalculation();
    } else {
      announcement = result.messages[0] ?? 'Data belum dapat dihitung.';
    }
    await tick();
    headingEl?.focus();
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultsEl?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function loadSample() {
    tab = 'paste';
    text = REGRESSION_SAMPLE;
    void calculate();
  }

  function reset() {
    tab = 'paste';
    text = '';
    outcome = null;
    calculatedKey = '';
    announcement = '';
    predictInput = '';
  }
</script>

<div class="tool-grid">
  <section class="card input-card" aria-labelledby="input-heading">
    <h2 id="input-heading">1. Masukkan data</h2>
    <DataInput bind:text bind:tab />

    <div class="options">
      <div class="option">
        <label for="opt-confidence">Tingkat kepercayaan</label>
        <select id="opt-confidence" bind:value={confidence}>
          <option value={0.9}>90%</option>
          <option value={0.95}>95%</option>
          <option value={0.99}>99%</option>
        </select>
      </div>
      <div class="option">
        <label for="opt-decimals">Angka desimal</label>
        <select id="opt-decimals" bind:value={decimals}>
          {#each [2, 3, 4, 5, 6] as d}<option value={d}>{d}</option>{/each}
        </select>
      </div>
      <div class="option">
        <label for="opt-locale">Format angka</label>
        <select id="opt-locale" bind:value={locale}>
          <option value="id">Indonesia (3,14)</option>
          <option value="en">Titik desimal (3.14)</option>
        </select>
      </div>
    </div>

    <div class="actions">
      <button type="button" class="btn btn-primary" onclick={calculate}>Hitung regresi</button>
      <button type="button" class="chip-btn" onclick={loadSample}>Pakai data contoh</button>
      <button type="button" class="chip-btn" onclick={reset}>Reset</button>
    </div>

    <CalculationHistory filterTool="regression" bind:this={historyComp} />
  </section>

  <section class="results" bind:this={resultsEl} aria-labelledby="results-heading">
    <h2 id="results-heading" tabindex="-1" bind:this={headingEl}>2. Hasil</h2>
    <p class="sr-only" role="status" aria-live="polite">{announcement}</p>

    {#if outcome === null}
      <div class="card placeholder">
        <p><strong>Belum ada hasil.</strong></p>
        <p>
          Masukkan data X dan Y di sebelah kiri lalu tekan <em>Hitung regresi</em>, atau coba
          <em>Pakai data contoh</em> untuk melihat contoh lengkapnya.
        </p>
      </div>
    {:else if !outcome.ok}
      <div class="card notice-error" role="alert">
        <h3>Data belum dapat dihitung</h3>
        <ul>
          {#each outcome.messages.slice(0, 8) as m}<li>{m}</li>{/each}
        </ul>
        {#if outcome.messages.length > 8}<p>
            … dan {outcome.messages.length - 8} masalah lain.
          </p>{/if}
      </div>
    {:else if model !== null && parsed !== null && chart !== null && interpretation !== null}
      {#if stale}
        <div class="notice-stale" role="status">
          Data atau pengaturan berubah. Tekan <strong>Hitung regresi</strong> untuk memperbarui hasil
          di bawah.
        </div>
      {/if}

      <div class="stack" class:is-stale={stale}>
        <div class="card">
          <p class="equation" aria-label="Persamaan regresi">{equation}</p>
          <p class="equation-sub">n = {model.n} · tingkat kepercayaan {confidencePct}%</p>
          <dl class="stats">
            <div>
              <dt>r</dt>
              <dd>{fmt(model.r)}</dd>
            </div>
            <div>
              <dt>R²</dt>
              <dd>{fmt(model.r2)}</dd>
            </div>
            <div>
              <dt>Nilai-p (kemiringan)</dt>
              <dd>{formatP(model.slope.p, { decimals, locale })}</dd>
            </div>
            <div>
              <dt>Galat baku estimasi</dt>
              <dd>{fmt(model.seRegression)}</dd>
            </div>
          </dl>
        </div>

        {#if model.perfectFit}
          <div class="notice-warn" role="note">
            Semua titik tepat berada pada satu garis (galat = 0), sehingga statistik uji t dan F
            tidak berhingga (∞) dan nilai-p = 0. Periksa kembali apakah data sudah benar.
          </div>
        {/if}

        <div class="card">
          <h3>Grafik</h3>
          <label class="check">
            <input type="checkbox" bind:checked={showBand} />
            Tampilkan pita interval kepercayaan {confidencePct}%
          </label>
          <ScatterChart svg={chart.svg} />
        </div>

        <div class="card">
          <h3>Interpretasi</h3>
          {#each interpretation.paragraphs as p}<p class="para">{p}</p>{/each}
          {#if interpretation.warnings.length > 0}
            <div class="notice-warn" role="note">
              <strong>Catatan:</strong>
              <ul>
                {#each interpretation.warnings as w}<li>{w}</li>{/each}
              </ul>
            </div>
          {/if}
          <details class="assumptions">
            <summary>Asumsi yang perlu diperiksa</summary>
            <ul>
              {#each interpretation.assumptions as a}<li>{a}</li>{/each}
            </ul>
          </details>
        </div>

        <div class="card">
          <h3>Tabel hasil</h3>
          <div class="tables">
            {#each tables.filter((t) => t.id !== 'residuals') as t (t.id)}
              <ResultTable table={t} {decimals} {locale} />
            {/each}
          </div>
          <details class="residuals">
            <summary>Nilai prediksi dan residual ({model.n} baris)</summary>
            {#each tables.filter((t) => t.id === 'residuals') as t (t.id)}
              <ResultTable table={t} {decimals} {locale} />
            {/each}
          </details>
        </div>

        <div class="card">
          <h3>Kalkulator prediksi</h3>
          <label class="field-label" for="predict-x">Nilai {xName}</label>
          <input
            id="predict-x"
            type="text"
            inputmode="decimal"
            bind:value={predictInput}
            autocomplete="off"
            placeholder="mis. 4,2"
          />
          {#if predictInput.trim() !== '' && predX === null}
            <p class="msg-error" role="alert">“{predictInput}” bukan angka.</p>
          {:else if prediction !== null}
            <p class="para" aria-live="polite">
              Perkiraan {yName} (ŷ) untuk {xName} = {fmt(prediction.ci.x)} adalah
              <strong>{fmt(prediction.fit)}</strong>.
            </p>
            <ul class="pred-list">
              <li>
                Interval kepercayaan {confidencePct}% untuk rata-rata: {fmt(prediction.ci.lower)} sampai
                {fmt(prediction.ci.upper)}
              </li>
              <li>
                Interval prediksi {confidencePct}% untuk satu pengamatan baru: {fmt(
                  prediction.pi.lower,
                )} sampai {fmt(prediction.pi.upper)}
              </li>
            </ul>
            {#if prediction.outside}
              <p class="notice-warn" role="note">
                Nilai ini di luar rentang data ({xName}
                {fmt(Math.min(...parsed.x))} sampai {fmt(Math.max(...parsed.x))}). Prediksi di luar
                rentang (ekstrapolasi) kurang dapat diandalkan.
              </p>
            {/if}
          {/if}
        </div>

        <div class="card">
          <ExportMenu
            {chart}
            {tables}
            {interpretationText}
            {decimals}
            {locale}
            filePrefix="stadim-regresi-linear"
          />
        </div>
      </div>
    {/if}
  </section>
</div>

<style>
  .tool-grid {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    gap: 24px;
    align-items: start;
  }
  @media (max-width: 992px) {
    .tool-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  .card {
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-lg);
    padding: 24px;
    box-shadow: var(--shadow-sm);
  }
  @media (max-width: 768px) {
    .card {
      padding: 18px;
    }
  }
  .input-card {
    position: sticky;
    top: 88px;
  }
  @media (max-width: 992px) {
    .input-card {
      position: static;
    }
  }
  h2 {
    font-size: 1.25rem;
    margin-bottom: 16px;
  }
  h2:focus {
    outline: none;
  }
  h2:focus-visible {
    outline: 2px solid var(--primary-blue);
    outline-offset: 4px;
  }
  h3 {
    font-size: 1.05rem;
    margin-bottom: 12px;
  }
  .options {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
    gap: 12px;
    margin-top: 20px;
  }
  .option label,
  .field-label {
    display: block;
    font-weight: 600;
    font-size: 0.85rem;
    color: var(--text-dark);
    margin-bottom: 4px;
  }
  select,
  input[type='text'] {
    width: 100%;
    min-height: 44px;
    font: inherit;
    color: var(--text-dark);
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    padding: 8px 10px;
  }
  select:focus,
  input[type='text']:focus {
    outline: none;
    border-color: var(--primary-blue);
    box-shadow: var(--focus-ring);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 20px;
  }
  .actions .btn {
    flex: 1 1 100%;
  }
  .chip-btn {
    flex: 1 1 auto;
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
  .stack {
    display: flex;
    flex-direction: column;
    gap: 16px;
    transition: opacity 0.2s ease;
  }
  .stack.is-stale {
    opacity: 0.55;
  }
  .placeholder {
    color: var(--text-grey);
    background: var(--bg-white);
  }
  .placeholder p + p {
    margin-top: 8px;
  }
  .equation {
    font-family: var(--font-heading);
    font-size: clamp(1.25rem, 2.5vw, 1.6rem);
    font-weight: 700;
    color: var(--text-dark);
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
  .equation-sub {
    color: var(--text-grey);
    font-size: 0.875rem;
    margin-top: 4px;
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
    gap: 12px;
    margin-top: 16px;
  }
  .stats div {
    background: var(--primary-50);
    border-radius: var(--border-radius-md);
    padding: 10px 12px;
  }
  .stats dt {
    font-size: 0.8rem;
    color: var(--text-grey);
  }
  .stats dd {
    font-family: var(--font-heading);
    font-weight: 700;
    font-size: 1.15rem;
    color: var(--text-dark);
    font-variant-numeric: tabular-nums;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.9rem;
    margin-bottom: 10px;
    min-height: 44px;
  }
  .check input {
    width: 18px;
    height: 18px;
    accent-color: var(--primary-blue);
  }
  .para {
    margin-bottom: 10px;
  }
  .assumptions,
  .residuals {
    margin-top: 12px;
  }
  .assumptions summary,
  .residuals summary {
    cursor: pointer;
    font-weight: 600;
    color: var(--primary-blue);
    min-height: 44px;
    display: flex;
    align-items: center;
  }
  .assumptions ul,
  .pred-list,
  .notice-warn ul,
  .notice-error ul {
    margin: 6px 0 0 20px;
  }
  .tables {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .residuals :global(.table-scroll) {
    margin-top: 8px;
    max-height: 360px;
    overflow-y: auto;
  }
  .notice-warn,
  .notice-error,
  .notice-stale {
    border-radius: var(--border-radius-md);
    padding: 12px 14px;
    font-size: 0.9rem;
  }
  .notice-warn {
    background: var(--warning-bg);
    border: 1px solid var(--warning-border);
    color: var(--warning-text);
    margin-top: 12px;
  }
  .notice-error {
    background: var(--danger-bg);
    border: 1px solid var(--danger-border);
    color: var(--danger-text);
  }
  .notice-stale {
    background: var(--primary-50);
    border: 1px solid var(--primary-100);
    color: var(--text-dark);
    margin-bottom: 12px;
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
