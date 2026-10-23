<script lang="ts">
  import { tick } from 'svelte';
  import ResultTable from './ResultTable.svelte';
  import ExportMenu from './ExportMenu.svelte';
  import CalculationHistory from './CalculationHistory.svelte';
  import { buildGroupComparisonSvg } from '../../lib/chart';
  import { formatNumber, formatP, type NumberLocale } from '../../lib/format/number';
  import { interpretTTest, type TTestInterpretation } from '../../lib/interpret';
  import type { TTestAlternative } from '../../lib/stats/ttest';
  import { saveHistoryItem } from '../../lib/storage/history';
  import {
    analyzeIndependentTTest,
    buildTTestTables,
    parseNumberList,
    TTEST_SAMPLE_METODE,
    TTEST_SAMPLE_OBAT,
    type TTestAnalysisOutcome,
  } from '../../lib/tools/ttestAnalysis';

  // Input State
  let group1Name = $state('Kelompok 1');
  let group2Name = $state('Kelompok 2');
  let data1Text = $state('');
  let data2Text = $state('');
  let confidence = $state(0.95);
  let alternative = $state<TTestAlternative>('two-sided');
  let decimals = $state(4);
  let locale = $state<NumberLocale>('id');

  // Analysis Outcome State
  let outcome = $state<TTestAnalysisOutcome | null>(null);
  let calculatedKey = $state('');
  let announcement = $state('');
  let historyComp = $state<{ notifyNewCalculation: () => void } | undefined>();

  let resultsEl = $state<HTMLElement | undefined>();
  let headingEl = $state<HTMLHeadingElement | undefined>();

  // Detection count in inputs
  const count1 = $derived(parseNumberList(data1Text).values.length);
  const count2 = $derived(parseNumberList(data2Text).values.length);

  const inputKey = $derived(
    `${confidence}|${alternative}|${group1Name}|${group2Name}|${data1Text}|${data2Text}`,
  );
  const stale = $derived(outcome !== null && inputKey !== calculatedKey);

  const result = $derived(outcome !== null && outcome.ok ? outcome.result : null);

  const chart = $derived(
    outcome !== null && outcome.ok && result !== null
      ? buildGroupComparisonSvg({
          group1Data: outcome.group1Values,
          group2Data: outcome.group2Values,
          group1Name,
          group2Name,
          mean1: result.group1.mean,
          mean2: result.group2.mean,
          ci1: result.group1.ci,
          ci2: result.group2.ci,
          pValue: result.recommendedMethod === 'welch' ? result.welch.p : result.student.p,
          meanDifference: result.meanDifference,
          locale,
        })
      : null,
  );

  const tables = $derived(result !== null ? buildTTestTables(result, group1Name, group2Name) : []);

  const interpretation = $derived(
    result !== null ? interpretTTest(result, { decimals, locale }) : null,
  );

  const interpretationText = $derived(
    interpretation !== null
      ? `${interpretation.summary}\n\n${interpretation.paragraphs.join('\n\n')}\n\nAsumsi:\n${interpretation.assumptions.map((a) => `• ${a}`).join('\n')}`
      : '',
  );

  const fmt = (v: number) => formatNumber(v, { decimals, locale });
  const confidencePct = $derived(Math.round(confidence * 1000) / 10);

  async function calculate() {
    outcome = analyzeIndependentTTest(data1Text, data2Text, {
      confidence,
      alternative,
      group1Name,
      group2Name,
    });
    calculatedKey = inputKey;

    if (outcome.ok) {
      const activeMethod =
        outcome.result.recommendedMethod === 'welch'
          ? outcome.result.welch
          : outcome.result.student;
      announcement = `Uji T selesai. Beda rata-rata = ${fmt(outcome.result.meanDifference)}, t = ${fmt(activeMethod.t)}, p = ${formatP(activeMethod.p, { decimals, locale })}.`;
      saveHistoryItem({
        tool: 'ttest',
        toolName: 'Uji T Independen',
        summary: `Δ = ${fmt(outcome.result.meanDifference)}, t = ${fmt(activeMethod.t)}, p = ${formatP(activeMethod.p, { decimals, locale })}`,
        url: '/uji-t-independen',
      });
      historyComp?.notifyNewCalculation();
    } else {
      announcement = outcome.messages[0] ?? 'Data belum dapat dihitung.';
    }

    await tick();
    headingEl?.focus();
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resultsEl?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function loadSample(sample: typeof TTEST_SAMPLE_METODE) {
    group1Name = sample.name1;
    group2Name = sample.name2;
    data1Text = sample.data1;
    data2Text = sample.data2;
    void calculate();
  }

  function reset() {
    group1Name = 'Kelompok 1';
    group2Name = 'Kelompok 2';
    data1Text = '';
    data2Text = '';
    outcome = null;
    calculatedKey = '';
    announcement = '';
  }
</script>

<div class="tool-grid">
  <!-- Sisi Kiri: Formulir Masukan Data & Opsi -->
  <section class="card input-card" aria-labelledby="input-heading">
    <h2 id="input-heading">1. Masukkan data</h2>

    <div class="group-inputs">
      <!-- Kelompok 1 -->
      <div class="group-box">
        <div class="group-header">
          <label class="field-label" for="group1-name">Nama Kelompok 1</label>
          <span class="badge-count" aria-live="polite">{count1} angka</span>
        </div>
        <input
          id="group1-name"
          type="text"
          bind:value={group1Name}
          placeholder="Kelompok 1"
          aria-label="Nama Kelompok 1"
        />

        <label class="field-label" for="group1-data" style="margin-top: 10px;">
          Data Angka Kelompok 1
        </label>
        <textarea
          id="group1-data"
          rows="4"
          bind:value={data1Text}
          placeholder="Contoh: 78, 82, 85, 88, 90 atau satu angka per baris"
          aria-label="Data Angka Kelompok 1"
        ></textarea>
      </div>

      <!-- Kelompok 2 -->
      <div class="group-box" style="margin-top: 16px;">
        <div class="group-header">
          <label class="field-label" for="group2-name">Nama Kelompok 2</label>
          <span class="badge-count" aria-live="polite">{count2} angka</span>
        </div>
        <input
          id="group2-name"
          type="text"
          bind:value={group2Name}
          placeholder="Kelompok 2"
          aria-label="Nama Kelompok 2"
        />

        <label class="field-label" for="group2-data" style="margin-top: 10px;">
          Data Angka Kelompok 2
        </label>
        <textarea
          id="group2-data"
          rows="4"
          bind:value={data2Text}
          placeholder="Contoh: 70, 72, 75, 78, 80 atau satu angka per baris"
          aria-label="Data Angka Kelompok 2"
        ></textarea>
      </div>
    </div>

    <!-- Opsi Analisis -->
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
        <label for="opt-alt">Hipotesis alternatif</label>
        <select id="opt-alt" bind:value={alternative}>
          <option value="two-sided">Dua arah (μ₁ ≠ μ₂)</option>
          <option value="greater">Satu arah (μ₁ &gt; μ₂)</option>
          <option value="less">Satu arah (μ₁ &lt; μ₂)</option>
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

    <!-- Tombol Aksi -->
    <div class="actions">
      <button type="button" class="btn btn-primary" onclick={calculate}>Hitung Uji T</button>
      <button type="button" class="chip-btn" onclick={() => loadSample(TTEST_SAMPLE_METODE)}>
        Contoh: Metode Belajar
      </button>
      <button type="button" class="chip-btn" onclick={() => loadSample(TTEST_SAMPLE_OBAT)}>
        Contoh: Uji Obat
      </button>
      <button type="button" class="chip-btn" onclick={reset}>Reset</button>
    </div>

    <CalculationHistory filterTool="ttest" bind:this={historyComp} />
  </section>

  <!-- Sisi Kanan: Hasil Analisis -->
  <section class="results" bind:this={resultsEl} aria-labelledby="results-heading">
    <h2 id="results-heading" tabindex="-1" bind:this={headingEl}>2. Hasil</h2>
    <p class="sr-only" role="status" aria-live="polite">{announcement}</p>

    {#if outcome === null}
      <div class="card placeholder">
        <p><strong>Belum ada hasil.</strong></p>
        <p>
          Masukkan data angka untuk kedua kelompok di sebelah kiri lalu tekan <em>Hitung Uji T</em>,
          atau klik salah satu tombol <em>Contoh</em> di atas untuk langsung mencoba.
        </p>
      </div>
    {:else if !outcome.ok}
      <div class="card notice-error" role="alert">
        <h3>Data belum dapat dihitung</h3>
        <ul>
          {#each outcome.messages as m}<li>{m}</li>{/each}
        </ul>
      </div>
    {:else if result !== null && chart !== null && interpretation !== null}
      {#if stale}
        <div class="notice-stale" role="status">
          Data atau pengaturan berubah. Tekan <strong>Hitung Uji T</strong> untuk memperbarui hasil di
          bawah.
        </div>
      {/if}

      <div class="stack" class:is-stale={stale}>
        <!-- Ringkasan Hasil Utama -->
        <div class="card">
          <div class="metric-top">
            <div>
              <p class="metric-title">Beda Rata-rata ({group1Name} − {group2Name})</p>
              <p class="equation" aria-label="Beda Rata-rata">
                {result.meanDifference >= 0 ? '+' : ''}{fmt(result.meanDifference)}
              </p>
              <p class="equation-sub">
                Interval kepercayaan {confidencePct}%: [{fmt(result.welch.ci[0])} s.d. {fmt(
                  result.welch.ci[1],
                )}]
              </p>
            </div>
            <div class="badge-status" class:is-sig={interpretation.decision === 'reject'}>
              {interpretation.decision === 'reject' ? 'Signifikan' : 'Tidak Signifikan'}
              (α = 0,05)
            </div>
          </div>

          <dl class="stats">
            <div>
              <dt>t hitung (Welch)</dt>
              <dd>{fmt(result.welch.t)}</dd>
            </div>
            <div>
              <dt>Derajat bebas (df)</dt>
              <dd>{fmt(result.welch.df)}</dd>
            </div>
            <div>
              <dt>Nilai-p ({alternative === 'two-sided' ? 'dua arah' : 'satu arah'})</dt>
              <dd>{formatP(result.welch.p, { decimals, locale })}</dd>
            </div>
            <div>
              <dt>Cohen's d (Ukuran Efek)</dt>
              <dd>{fmt(result.cohensD)} ({interpretation.effectSizeCategory})</dd>
            </div>
          </dl>

          <p class="rec-note">
            <strong>Rekomendasi metode:</strong>
            {result.recommendedMethod === 'welch'
              ? 'Gunakan Uji Welch t-test. Uji kesamaan varians menunjukkan varians kedua kelompok tidak sama (heterogen).'
              : 'Varians kedua kelompok relatif homogen, namun Uji Welch tetap aman dan disarankan sebagai standar modern.'}
          </p>
        </div>

        <!-- Visualisasi Grafik -->
        <div class="card">
          <h3>Grafik Perbandingan Kelompok</h3>
          <p class="chart-caption">
            Menampilkan sebaran titik data (jitter), titik tengah rata-rata (diamond), error bar
            interval kepercayaan {confidencePct}%, serta braket uji signifikansi.
          </p>
          <div class="chart-wrapper">
            {@html chart.svg}
          </div>
        </div>

        <!-- Interpretasi Naratif -->
        <div class="card">
          <h3>Interpretasi Naratif</h3>
          {#each interpretation.paragraphs as p}
            <p class="para">{p}</p>
          {/each}

          {#if interpretation.warnings.length > 0}
            <div class="notice-warn" role="note">
              <strong>Perhatian:</strong>
              <ul>
                {#each interpretation.warnings as w}<li>{w}</li>{/each}
              </ul>
            </div>
          {/if}

          <details class="assumptions">
            <summary>Asumsi yang mendasari Uji T</summary>
            <ul>
              {#each interpretation.assumptions as a}<li>{a}</li>{/each}
            </ul>
          </details>
        </div>

        <!-- Tabel Hasil Lengkap -->
        <div class="card">
          <h3>Tabel Hasil Lengkap</h3>
          <div class="tables">
            {#each tables as t (t.id)}
              <ResultTable table={t} {decimals} {locale} />
            {/each}
          </div>
        </div>

        <!-- Ekspor dan Salin -->
        <div class="card">
          <ExportMenu
            {chart}
            {tables}
            {interpretationText}
            {decimals}
            {locale}
            filePrefix="stadim-uji-t-independen"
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
  .group-box {
    background: var(--bg-light);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    padding: 14px;
  }
  .group-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 4px;
  }
  .badge-count {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--primary-dark);
    background: var(--primary-50);
    padding: 2px 8px;
    border-radius: 12px;
  }
  .field-label {
    display: block;
    font-weight: 600;
    font-size: 0.85rem;
    color: var(--text-dark);
  }
  input[type='text'],
  textarea,
  select {
    width: 100%;
    font: inherit;
    color: var(--text-dark);
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    padding: 8px 10px;
    box-sizing: border-box;
  }
  input[type='text'] {
    min-height: 40px;
  }
  textarea {
    resize: vertical;
    font-family: monospace;
    font-size: 0.9rem;
    line-height: 1.4;
  }
  input[type='text']:focus,
  textarea:focus,
  select:focus {
    outline: none;
    border-color: var(--primary-blue);
    box-shadow: var(--focus-ring);
  }
  .options {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
    gap: 12px;
    margin-top: 20px;
  }
  .option label {
    display: block;
    font-weight: 600;
    font-size: 0.85rem;
    color: var(--text-dark);
    margin-bottom: 4px;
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
    min-height: 40px;
    padding: 8px 12px;
    font: inherit;
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--primary-blue);
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .chip-btn:hover {
    border-color: var(--primary-blue);
    background: var(--primary-50);
  }
  .chip-btn:focus-visible {
    outline: 2px solid var(--primary-blue);
    outline-offset: 2px;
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
  .metric-top {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
  }
  .metric-title {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text-grey);
  }
  .badge-status {
    padding: 4px 10px;
    font-size: 0.8rem;
    font-weight: 700;
    border-radius: 999px;
    background: #f1f5f9;
    color: #475569;
    white-space: nowrap;
  }
  .badge-status.is-sig {
    background: #dcfce7;
    color: #15803d;
  }
  .equation {
    font-family: var(--font-heading);
    font-size: clamp(1.4rem, 2.8vw, 1.8rem);
    font-weight: 700;
    color: var(--text-dark);
    font-variant-numeric: tabular-nums;
    margin-top: 2px;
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
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-grey);
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }
  .stats dd {
    font-size: 1.15rem;
    font-weight: 700;
    color: var(--text-dark);
    margin-top: 4px;
    font-variant-numeric: tabular-nums;
  }
  .rec-note {
    margin-top: 14px;
    padding: 10px 12px;
    background: #f8fafc;
    border-left: 3px solid var(--primary-blue);
    border-radius: 0 var(--border-radius-sm) var(--border-radius-sm) 0;
    font-size: 0.85rem;
    color: var(--text-dark);
    line-height: 1.5;
  }
  .chart-caption {
    font-size: 0.85rem;
    color: var(--text-grey);
    margin-bottom: 12px;
  }
  .chart-wrapper {
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    padding: 8px;
    overflow-x: auto;
  }
  .chart-wrapper :global(svg) {
    display: block;
    width: 100%;
    height: auto;
  }
  .para {
    line-height: 1.6;
    margin-bottom: 12px;
    font-size: 0.95rem;
  }
  .para:last-of-type {
    margin-bottom: 0;
  }
  .assumptions {
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px dashed var(--border-color);
  }
  .assumptions summary {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--primary-blue);
    cursor: pointer;
  }
  .assumptions ul {
    margin: 8px 0 0 18px;
    font-size: 0.85rem;
    color: var(--text-grey);
    line-height: 1.6;
  }
  .tables {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .notice-error,
  .notice-stale,
  .notice-warn {
    border-radius: var(--border-radius-md);
    padding: 14px 16px;
    font-size: 0.9rem;
    line-height: 1.5;
  }
  .notice-error {
    background: #fef2f2;
    border: 1px solid #fecaca;
    color: #991b1b;
  }
  .notice-error h3 {
    margin-bottom: 6px;
    color: #991b1b;
  }
  .notice-error ul {
    margin: 6px 0 0 18px;
  }
  .notice-stale {
    background: #fffbeb;
    border: 1px solid #fde68a;
    color: #92400e;
  }
  .notice-warn {
    background: #fffbeb;
    border: 1px solid #fde68a;
    color: #92400e;
    margin-top: 12px;
  }
  .notice-warn ul {
    margin: 4px 0 0 18px;
  }
</style>
