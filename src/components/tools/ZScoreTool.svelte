<script lang="ts">
  import {
    calculateZScore,
    calculateZBetween,
    calculateZInverse,
    type ZTailMode,
    type ZScoreResult,
    type ZBetweenResult,
    type ZInverseResult,
  } from '../../lib/stats/zscore';
  import { buildBellCurveSvg, type BellCurveChart } from '../../lib/chart/bellCurve';
  import {
    interpretZScore,
    interpretZBetween,
    interpretZInverse,
    type ZInterpretation,
  } from '../../lib/interpret/zscore';
  import { formatNumber, type NumberLocale } from '../../lib/format/number';
  import {
    copyText,
    downloadText,
    svgToPngBlob,
    downloadBlob,
    dateStamp,
  } from '../../lib/export/browser';
  import CalculationHistory from './CalculationHistory.svelte';
  import { saveHistoryItem } from '../../lib/storage/history';

  // Mode Tab: 'single' | 'between' | 'inverse'
  let activeTab = $state<'single' | 'between' | 'inverse'>('single');

  // Pengaturan umum
  let locale = $state<NumberLocale>('id');
  let decimals = $state(4);

  // Form State: Tab 1 (Single X)
  let rawX = $state('115');
  let mean1 = $state('100');
  let sd1 = $state('15');
  let tailMode1 = $state<ZTailMode>('left');

  // Form State: Tab 2 (Between X1 and X2)
  let rawX1 = $state('85');
  let rawX2 = $state('115');
  let mean2 = $state('100');
  let sd2 = $state('15');
  let betweenMode = $state<'between' | 'outside'>('between');

  // Form State: Tab 3 (Inverse / Cari Nilai dari Area)
  let probInput = $state('0.95');
  let mean3 = $state('100');
  let sd3 = $state('15');
  let tailMode3 = $state<ZTailMode>('left');

  // Notifikasi salin / unduh
  let feedbackMessage = $state('');
  let historyComp = $state<{ notifyNewCalculation: () => void } | undefined>();

  function showFeedback(msg: string) {
    feedbackMessage = msg;
    setTimeout(() => {
      if (feedbackMessage === msg) feedbackMessage = '';
    }, 3000);
  }

  // Parse helper
  function parseVal(s: string): number {
    const clean = s.trim().replace(',', '.');
    return Number(clean);
  }

  // Derivations Tab 1
  const numX = $derived(parseVal(rawX));
  const numMean1 = $derived(parseVal(mean1));
  const numSd1 = $derived(parseVal(sd1));
  const valid1 = $derived(
    Number.isFinite(numX) && Number.isFinite(numMean1) && Number.isFinite(numSd1) && numSd1 > 0,
  );

  const res1 = $derived.by<ZScoreResult | null>(() => {
    if (!valid1) return null;
    try {
      return calculateZScore(numX, numMean1, numSd1);
    } catch {
      return null;
    }
  });

  const activeProb1 = $derived.by(() => {
    if (!res1) return 0;
    switch (tailMode1) {
      case 'left':
        return res1.leftTail;
      case 'right':
        return res1.rightTail;
      case 'center':
        return res1.centerArea;
      case 'two-tail':
        return res1.twoTail;
    }
  });

  const chart1 = $derived.by<BellCurveChart | null>(() => {
    if (!res1) return null;
    return buildBellCurveSvg({
      z: res1.z,
      mean: res1.mean,
      sd: res1.sd,
      mode: tailMode1,
      probability: activeProb1,
      locale,
      idPrefix: 'bell1',
      showRawScale: true,
    });
  });

  const interp1 = $derived.by<ZInterpretation | null>(() => {
    if (!res1) return null;
    return interpretZScore(res1, { locale, decimals });
  });

  // Derivations Tab 2
  const numX1 = $derived(parseVal(rawX1));
  const numX2 = $derived(parseVal(rawX2));
  const numMean2 = $derived(parseVal(mean2));
  const numSd2 = $derived(parseVal(sd2));
  const valid2 = $derived(
    Number.isFinite(numX1) &&
      Number.isFinite(numX2) &&
      Number.isFinite(numMean2) &&
      Number.isFinite(numSd2) &&
      numSd2 > 0,
  );

  const res2 = $derived.by<ZBetweenResult | null>(() => {
    if (!valid2) return null;
    try {
      return calculateZBetween(numX1, numX2, numMean2, numSd2);
    } catch {
      return null;
    }
  });

  const activeProb2 = $derived.by(() => {
    if (!res2) return 0;
    return betweenMode === 'between' ? res2.betweenArea : res2.outsideArea;
  });

  const chart2 = $derived.by<BellCurveChart | null>(() => {
    if (!res2) return null;
    return buildBellCurveSvg({
      z1: res2.zLower,
      z2: res2.zUpper,
      mean: res2.mean,
      sd: res2.sd,
      mode: betweenMode,
      probability: activeProb2,
      locale,
      idPrefix: 'bell2',
      showRawScale: true,
    });
  });

  const interp2 = $derived.by<ZInterpretation | null>(() => {
    if (!res2) return null;
    return interpretZBetween(res2, { locale, decimals });
  });

  // Derivations Tab 3
  const numProb = $derived(parseVal(probInput));
  const numMean3 = $derived(parseVal(mean3));
  const numSd3 = $derived(parseVal(sd3));
  const valid3 = $derived(
    Number.isFinite(numProb) &&
      numProb > 0 &&
      numProb < 1 &&
      Number.isFinite(numMean3) &&
      Number.isFinite(numSd3) &&
      numSd3 > 0,
  );

  const res3 = $derived.by<ZInverseResult | null>(() => {
    if (!valid3) return null;
    try {
      return calculateZInverse(numProb, numMean3, numSd3, tailMode3);
    } catch {
      return null;
    }
  });

  const chart3 = $derived.by<BellCurveChart | null>(() => {
    if (!res3) return null;
    return buildBellCurveSvg({
      z: res3.z,
      z1: res3.zRange ? res3.zRange[0] : res3.z,
      z2: res3.zRange ? res3.zRange[1] : res3.z,
      mean: res3.mean,
      sd: res3.sd,
      mode: res3.tailMode,
      probability: res3.probability,
      locale,
      idPrefix: 'bell3',
      showRawScale: true,
    });
  });

  const interp3 = $derived.by<ZInterpretation | null>(() => {
    if (!res3) return null;
    return interpretZInverse(res3, { locale, decimals });
  });

  // Data Contoh
  function setSample(preset: 'iq' | 'height' | 'standard' | 'exam') {
    if (preset === 'iq') {
      rawX = '115';
      mean1 = '100';
      sd1 = '15';
      tailMode1 = 'left';
    } else if (preset === 'height') {
      rawX = '175';
      mean1 = '168';
      sd1 = '6';
      tailMode1 = 'right';
    } else if (preset === 'exam') {
      rawX = '85';
      mean1 = '70';
      sd1 = '10';
      tailMode1 = 'left';
    } else {
      rawX = '1.96';
      mean1 = '0';
      sd1 = '1';
      tailMode1 = 'two-tail';
    }
  }

  // Ekspor Grafik
  async function downloadChartPng(svgStr: string, name: string) {
    try {
      const blob = await svgToPngBlob(svgStr, 640, 340, 2);
      downloadBlob(`${name}-${dateStamp()}.png`, blob);
      showFeedback('Grafik PNG berhasil diunduh.');
    } catch (e) {
      alert((e as Error).message);
    }
  }

  function downloadChartSvg(svgStr: string, name: string) {
    downloadText(`${name}-${dateStamp()}.svg`, svgStr, 'image/svg+xml;charset=utf-8');
    showFeedback('Berkas SVG berhasil diunduh.');
  }

  async function copySummary(text: string) {
    try {
      await copyText(text);
      showFeedback('Ringkasan hasil disalin ke clipboard.');
      saveHistoryItem({
        tool: 'zscore',
        toolName: 'Z-Score',
        summary: text,
        url: '/z-score',
      });
      historyComp?.notifyNewCalculation();
    } catch (e) {
      alert((e as Error).message);
    }
  }

  const fmt = (v: number, d = decimals) => formatNumber(v, { decimals: d, locale });
  const fmtPct = (v: number) => `${formatNumber(v * 100, { decimals: 2, locale })}%`;
</script>

<div class="ztool-card">
  <!-- NAVIGASI TAB -->
  <div class="tabs-bar" role="tablist" aria-label="Mode Kalkulator Z-Score">
    <button
      type="button"
      role="tab"
      aria-selected={activeTab === 'single'}
      class="tab-btn"
      class:active={activeTab === 'single'}
      onclick={() => (activeTab = 'single')}
    >
      Skor Tunggal (X → Z)
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={activeTab === 'between'}
      class="tab-btn"
      class:active={activeTab === 'between'}
      onclick={() => (activeTab = 'between')}
    >
      Antara Dua Nilai (X₁ & X₂)
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={activeTab === 'inverse'}
      class="tab-btn"
      class:active={activeTab === 'inverse'}
      onclick={() => (activeTab = 'inverse')}
    >
      Invers (Probabilitas → Z/X)
    </button>
  </div>

  <div class="tool-layout">
    <!-- PANEL INPUT KIRI -->
    <div class="input-panel">
      {#if activeTab === 'single'}
        <div class="panel-section">
          <div class="section-header">
            <h3>Parameter Pengamatan</h3>
            <div class="sample-pills">
              <span class="sample-label">Contoh:</span>
              <button type="button" class="pill-btn" onclick={() => setSample('iq')}
                >IQ (115)</button
              >
              <button type="button" class="pill-btn" onclick={() => setSample('exam')}
                >Ujian (85)</button
              >
              <button type="button" class="pill-btn" onclick={() => setSample('standard')}
                >Z=1,96</button
              >
            </div>
          </div>

          <div class="form-grid">
            <div class="field">
              <label for="input-x">Nilai Mentah (X)</label>
              <input
                id="input-x"
                type="text"
                bind:value={rawX}
                placeholder="mis. 115 atau 1.96"
                class="text-input"
              />
            </div>
            <div class="field">
              <label for="input-mean1">Rata-rata (μ)</label>
              <input
                id="input-mean1"
                type="text"
                bind:value={mean1}
                placeholder="0"
                class="text-input"
              />
            </div>
            <div class="field">
              <label for="input-sd1">Standar Deviasi (σ)</label>
              <input
                id="input-sd1"
                type="text"
                bind:value={sd1}
                placeholder="1"
                class="text-input"
              />
              {#if numSd1 <= 0 && sd1.trim() !== ''}
                <span class="error-hint">Standar deviasi harus &gt; 0</span>
              {/if}
            </div>
          </div>

          <div class="field mt-4">
            <span class="field-label">Area Probabilitas yang Diarsir:</span>
            <div class="radio-group">
              <label class="radio-label">
                <input type="radio" bind:group={tailMode1} value="left" />
                <span>Ekor Kiri: P(Z ≤ z)</span>
              </label>
              <label class="radio-label">
                <input type="radio" bind:group={tailMode1} value="right" />
                <span>Ekor Kanan: P(Z ≥ z)</span>
              </label>
              <label class="radio-label">
                <input type="radio" bind:group={tailMode1} value="center" />
                <span>Area Tengah: P(-|z| ≤ Z ≤ |z|)</span>
              </label>
              <label class="radio-label">
                <input type="radio" bind:group={tailMode1} value="two-tail" />
                <span>Dua Sisi Ekor: P(|Z| ≥ |z|)</span>
              </label>
            </div>
          </div>
        </div>
      {:else if activeTab === 'between'}
        <div class="panel-section">
          <h3>Parameter Rentang Dua Nilai</h3>
          <div class="form-grid">
            <div class="field">
              <label for="input-x1">Nilai Pertama (X₁)</label>
              <input id="input-x1" type="text" bind:value={rawX1} class="text-input" />
            </div>
            <div class="field">
              <label for="input-x2">Nilai Kedua (X₂)</label>
              <input id="input-x2" type="text" bind:value={rawX2} class="text-input" />
            </div>
            <div class="field">
              <label for="input-mean2">Rata-rata (μ)</label>
              <input id="input-mean2" type="text" bind:value={mean2} class="text-input" />
            </div>
            <div class="field">
              <label for="input-sd2">Standar Deviasi (σ)</label>
              <input id="input-sd2" type="text" bind:value={sd2} class="text-input" />
            </div>
          </div>

          <div class="field mt-4">
            <span class="field-label">Pilihan Area:</span>
            <div class="radio-group">
              <label class="radio-label">
                <input type="radio" bind:group={betweenMode} value="between" />
                <span>Di dalam rentang [X₁, X₂]</span>
              </label>
              <label class="radio-label">
                <input type="radio" bind:group={betweenMode} value="outside" />
                <span>Di luar rentang (&lt; X₁ atau &gt; X₂)</span>
              </label>
            </div>
          </div>
        </div>
      {:else if activeTab === 'inverse'}
        <div class="panel-section">
          <h3>Cari Nilai Batas dari Probabilitas (Invers)</h3>
          <div class="form-grid">
            <div class="field">
              <label for="input-prob">Probabilitas / Area (0 &lt; p &lt; 1)</label>
              <input
                id="input-prob"
                type="text"
                bind:value={probInput}
                placeholder="mis. 0.95 atau 0.05"
                class="text-input"
              />
              {#if (numProb <= 0 || numProb >= 1) && probInput.trim() !== ''}
                <span class="error-hint">Nilai probabilitas harus di antara 0 dan 1</span>
              {/if}
            </div>
            <div class="field">
              <label for="input-mean3">Rata-rata (μ)</label>
              <input id="input-mean3" type="text" bind:value={mean3} class="text-input" />
            </div>
            <div class="field">
              <label for="input-sd3">Standar Deviasi (σ)</label>
              <input id="input-sd3" type="text" bind:value={sd3} class="text-input" />
            </div>
          </div>

          <div class="field mt-4">
            <span class="field-label">Arah Potongan Probabilitas:</span>
            <div class="radio-group">
              <label class="radio-label">
                <input type="radio" bind:group={tailMode3} value="left" />
                <span>Ekor Kiri (Persentil Terbawah)</span>
              </label>
              <label class="radio-label">
                <input type="radio" bind:group={tailMode3} value="right" />
                <span>Ekor Kanan (Persentil Teratas)</span>
              </label>
              <label class="radio-label">
                <input type="radio" bind:group={tailMode3} value="center" />
                <span>Tengah Simetris (±Z)</span>
              </label>
              <label class="radio-label">
                <input type="radio" bind:group={tailMode3} value="two-tail" />
                <span>Dua Sisi Ekor Ekstrim (α/2)</span>
              </label>
            </div>
          </div>
        </div>
      {/if}

      <!-- PENGATURAN TAMPILAN -->
      <div class="options-row">
        <label class="opt-label">
          <span>Desimal:</span>
          <select bind:value={decimals} class="opt-select">
            <option value={2}>2</option>
            <option value={4}>4</option>
            <option value={6}>6</option>
          </select>
        </label>
        <label class="opt-label">
          <span>Format:</span>
          <select bind:value={locale} class="opt-select">
            <option value="id">Indonesia (1,5)</option>
            <option value="en">Internasional (1.5)</option>
          </select>
        </label>
      </div>

      {#if feedbackMessage}
        <div class="feedback-banner" role="status">
          {feedbackMessage}
        </div>
      {/if}
    </div>

    <!-- PANEL HASIL & GRAFIK KANAN -->
    <div class="results-panel">
      {#if activeTab === 'single' && res1 && chart1 && interp1}
        <!-- KARTU METRIK UTAMA -->
        <div class="metrics-grid">
          <div class="metric-card primary">
            <span class="metric-title">Skor Baku (Z)</span>
            <span class="metric-value">{fmt(res1.z, 2)}</span>
            <span class="metric-sub">{interp1.category}</span>
          </div>
          <div class="metric-card">
            <span class="metric-title">Area / Peluang</span>
            <span class="metric-value">{fmtPct(activeProb1)}</span>
            <span class="metric-sub">p = {fmt(activeProb1, 4)}</span>
          </div>
          <div class="metric-card">
            <span class="metric-title">Peringkat Persentil</span>
            <span class="metric-value">{fmt(res1.percentile, 2)}%</span>
            <span class="metric-sub">Ekor kiri P(Z ≤ z)</span>
          </div>
        </div>

        <!-- GRAFIK BELL CURVE -->
        <div class="chart-container">
          <div class="chart-header">
            <h4>Distribusi Normal Baku</h4>
            <div class="chart-actions">
              <button
                type="button"
                class="action-btn"
                onclick={() => downloadChartPng(chart1.svg, 'kurva-zscore')}
              >
                Unduh PNG
              </button>
              <button
                type="button"
                class="action-btn"
                onclick={() => downloadChartSvg(chart1.svg, 'kurva-zscore')}
              >
                Unduh SVG
              </button>
              <button type="button" class="action-btn" onclick={() => copySummary(interp1.summary)}>
                Salin Ringkasan
              </button>
            </div>
          </div>
          <div class="svg-wrapper">
            <!-- eslint-disable-next-line svelte/no-at-html-tags -->
            {@html chart1.svg}
          </div>
        </div>

        <!-- TABEL RINCIAN PROBABILITAS -->
        <div class="details-table-wrap">
          <table class="details-table">
            <thead>
              <tr>
                <th>Area Distribusi</th>
                <th>Notasi Matematis</th>
                <th>Probabilitas</th>
                <th>Persentase</th>
              </tr>
            </thead>
            <tbody>
              <tr class:highlight={tailMode1 === 'left'}>
                <td>Ekor Kiri (Kumulatif)</td>
                <td><code>P(Z ≤ {fmt(res1.z, 2)})</code></td>
                <td>{fmt(res1.leftTail, 4)}</td>
                <td>{fmtPct(res1.leftTail)}</td>
              </tr>
              <tr class:highlight={tailMode1 === 'right'}>
                <td>Ekor Kanan</td>
                <td><code>P(Z ≥ {fmt(res1.z, 2)})</code></td>
                <td>{fmt(res1.rightTail, 4)}</td>
                <td>{fmtPct(res1.rightTail)}</td>
              </tr>
              <tr class:highlight={tailMode1 === 'center'}>
                <td>Area Tengah Simetris</td>
                <td
                  ><code>P(-{fmt(Math.abs(res1.z), 2)} ≤ Z ≤ +{fmt(Math.abs(res1.z), 2)})</code></td
                >
                <td>{fmt(res1.centerArea, 4)}</td>
                <td>{fmtPct(res1.centerArea)}</td>
              </tr>
              <tr class:highlight={tailMode1 === 'two-tail'}>
                <td>Dua Sisi Ekor Ekstrim</td>
                <td><code>P(|Z| ≥ {fmt(Math.abs(res1.z), 2)})</code></td>
                <td>{fmt(res1.twoTail, 4)}</td>
                <td>{fmtPct(res1.twoTail)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- INTERPRETASI TEKS -->
        <div class="interpretation-box">
          <h4>Interpretasi Hasil</h4>
          <p class="summary-line"><strong>{interp1.summary}</strong></p>
          {#each interp1.paragraphs as para}
            <p class="interp-para">{para}</p>
          {/each}
          {#if interp1.warnings.length}
            <div class="warning-callout">
              {#each interp1.warnings as warn}
                <p>⚠️ {warn}</p>
              {/each}
            </div>
          {/if}
        </div>
      {:else if activeTab === 'between' && res2 && chart2 && interp2}
        <!-- METRIK TAB 2 -->
        <div class="metrics-grid">
          <div class="metric-card primary">
            <span class="metric-title">Area Rentang Terpilih</span>
            <span class="metric-value">{fmtPct(activeProb2)}</span>
            <span class="metric-sub">p = {fmt(activeProb2, 4)}</span>
          </div>
          <div class="metric-card">
            <span class="metric-title">Rentang Z</span>
            <span class="metric-value">[{fmt(res2.zLower, 2)}, {fmt(res2.zUpper, 2)}]</span>
            <span class="metric-sub">Batas Z baku</span>
          </div>
          <div class="metric-card">
            <span class="metric-title">Area Luar</span>
            <span class="metric-value">{fmtPct(res2.outsideArea)}</span>
            <span class="metric-sub">p = {fmt(res2.outsideArea, 4)}</span>
          </div>
        </div>

        <!-- GRAFIK TAB 2 -->
        <div class="chart-container">
          <div class="chart-header">
            <h4>Area Antara Dua Nilai</h4>
            <div class="chart-actions">
              <button
                type="button"
                class="action-btn"
                onclick={() => downloadChartPng(chart2.svg, 'kurva-rentang-z')}
              >
                Unduh PNG
              </button>
              <button type="button" class="action-btn" onclick={() => copySummary(interp2.summary)}>
                Salin Ringkasan
              </button>
            </div>
          </div>
          <div class="svg-wrapper">
            <!-- eslint-disable-next-line svelte/no-at-html-tags -->
            {@html chart2.svg}
          </div>
        </div>

        <!-- INTERPRETASI TAB 2 -->
        <div class="interpretation-box">
          <h4>Interpretasi Hasil</h4>
          <p class="summary-line"><strong>{interp2.summary}</strong></p>
          {#each interp2.paragraphs as para}
            <p class="interp-para">{para}</p>
          {/each}
        </div>
      {:else if activeTab === 'inverse' && res3 && chart3 && interp3}
        <!-- METRIK TAB 3 -->
        <div class="metrics-grid">
          <div class="metric-card primary">
            <span class="metric-title">Nilai Z Kritis</span>
            <span class="metric-value">
              {res3.zRange ? `±${fmt(res3.z, 2)}` : fmt(res3.z, 2)}
            </span>
            <span class="metric-sub">{res3.tailMode}</span>
          </div>
          <div class="metric-card">
            <span class="metric-title">Nilai Riil (X)</span>
            <span class="metric-value">
              {res3.xRange
                ? `[${fmt(res3.xRange[0], 2)}, ${fmt(res3.xRange[1], 2)}]`
                : fmt(res3.x, 2)}
            </span>
            <span class="metric-sub">μ = {fmt(numMean3, 0)}, σ = {fmt(numSd3, 0)}</span>
          </div>
          <div class="metric-card">
            <span class="metric-title">Probabilitas Target</span>
            <span class="metric-value">{fmtPct(res3.probability)}</span>
            <span class="metric-sub">p = {fmt(res3.probability, 4)}</span>
          </div>
        </div>

        <!-- GRAFIK TAB 3 -->
        <div class="chart-container">
          <div class="chart-header">
            <h4>Batas Kritis Kurva Normal</h4>
            <div class="chart-actions">
              <button
                type="button"
                class="action-btn"
                onclick={() => downloadChartPng(chart3.svg, 'kurva-invers-z')}
              >
                Unduh PNG
              </button>
              <button type="button" class="action-btn" onclick={() => copySummary(interp3.summary)}>
                Salin Ringkasan
              </button>
            </div>
          </div>
          <div class="svg-wrapper">
            <!-- eslint-disable-next-line svelte/no-at-html-tags -->
            {@html chart3.svg}
          </div>
        </div>

        <!-- INTERPRETASI TAB 3 -->
        <div class="interpretation-box">
          <h4>Interpretasi Batas Kritis</h4>
          <p class="summary-line"><strong>{interp3.summary}</strong></p>
          {#each interp3.paragraphs as para}
            <p class="interp-para">{para}</p>
          {/each}
        </div>
      {:else}
        <div class="empty-state">
          <p>
            Masukkan angka yang valid pada kolom di sebelah kiri untuk melihat hasil perhitungan dan
            grafik kurva normal.
          </p>
        </div>
      {/if}
    </div>
  </div>

  <CalculationHistory filterTool="zscore" bind:this={historyComp} />
</div>

<style>
  .ztool-card {
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-xl);
    padding: clamp(20px, 3vw, 32px);
    box-shadow: var(--shadow-sm);
  }

  .tabs-bar {
    display: flex;
    gap: 8px;
    border-bottom: 2px solid var(--border-color);
    margin-bottom: 24px;
    overflow-x: auto;
  }

  .tab-btn {
    padding: 10px 18px;
    background: none;
    border: none;
    border-bottom: 2px solid transparent;
    margin-bottom: -2px;
    font-family: var(--font-heading);
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--text-grey);
    cursor: pointer;
    white-space: nowrap;
    transition: all 0.2s ease;
  }

  .tab-btn:hover {
    color: var(--primary-blue);
  }

  .tab-btn.active {
    color: var(--primary-blue);
    border-bottom-color: var(--primary-blue);
  }

  .tool-layout {
    display: grid;
    grid-template-columns: 1fr;
    gap: 32px;
  }

  @media (min-width: 992px) {
    .tool-layout {
      grid-template-columns: 360px 1fr;
    }
  }

  .input-panel {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .section-header {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 16px;
  }

  .section-header h3,
  .panel-section h3 {
    font-size: 1.15rem;
    margin: 0;
    color: var(--text-dark);
  }

  .sample-pills {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }

  .sample-label {
    font-size: 0.82rem;
    color: var(--text-grey);
    font-weight: 500;
  }

  .pill-btn {
    font-size: 0.78rem;
    padding: 3px 8px;
    background: var(--primary-50);
    color: var(--primary-blue);
    border: 1px solid var(--border-color);
    border-radius: 12px;
    cursor: pointer;
    font-weight: 600;
  }

  .pill-btn:hover {
    background: var(--primary-100);
  }

  .form-grid {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .field label,
  .field-label {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--text-medium);
  }

  .text-input {
    padding: 10px 14px;
    font-size: 0.95rem;
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    background: var(--bg-white);
    color: var(--text-dark);
    font-family: inherit;
    transition: border-color 0.2s ease;
  }

  .text-input:focus {
    outline: none;
    border-color: var(--primary-blue);
    box-shadow: var(--focus-ring);
  }

  .error-hint {
    font-size: 0.8rem;
    color: var(--danger-text);
  }

  .mt-4 {
    margin-top: 16px;
  }

  .radio-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 6px;
  }

  .radio-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.9rem;
    color: var(--text-medium);
    cursor: pointer;
  }

  .options-row {
    display: flex;
    gap: 16px;
    padding-top: 16px;
    border-top: 1px solid var(--border-color);
  }

  .opt-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.85rem;
    color: var(--text-grey);
  }

  .opt-select {
    padding: 4px 8px;
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    background: var(--bg-white);
    font-size: 0.85rem;
  }

  .feedback-banner {
    padding: 8px 14px;
    background: var(--success-bg);
    color: var(--success-text);
    border-radius: var(--border-radius-md);
    font-size: 0.85rem;
    font-weight: 500;
  }

  /* PANEL HASIL */
  .results-panel {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .metrics-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 16px;
  }

  .metric-card {
    display: flex;
    flex-direction: column;
    padding: 16px;
    background: var(--bg-off-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-lg);
  }

  .metric-card.primary {
    background: var(--primary-50);
    border-color: #bfdbae;
  }

  .metric-title {
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--text-grey);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .metric-value {
    font-size: 1.6rem;
    font-weight: 700;
    font-family: var(--font-heading);
    color: var(--primary-blue);
    margin: 4px 0;
  }

  .metric-sub {
    font-size: 0.85rem;
    color: var(--text-medium);
  }

  .chart-container {
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-lg);
    padding: 20px;
  }

  .chart-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    margin-bottom: 12px;
  }

  .chart-header h4 {
    margin: 0;
    font-size: 1.1rem;
    color: var(--text-dark);
  }

  .chart-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .action-btn {
    padding: 6px 12px;
    font-size: 0.82rem;
    font-weight: 600;
    font-family: var(--font-heading);
    background: var(--bg-white);
    color: var(--text-medium);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .action-btn:hover {
    border-color: var(--primary-blue);
    color: var(--primary-blue);
  }

  .svg-wrapper {
    width: 100%;
    display: flex;
    justify-content: center;
  }

  .details-table-wrap {
    overflow-x: auto;
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-lg);
  }

  .details-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
    text-align: left;
  }

  .details-table th,
  .details-table td {
    padding: 12px 16px;
    border-bottom: 1px solid var(--border-color);
  }

  .details-table th {
    background: var(--bg-off-white);
    color: var(--text-dark);
    font-weight: 600;
  }

  .details-table tr.highlight {
    background: var(--primary-50);
  }

  .details-table code {
    background: var(--bg-off-white);
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 0.85em;
  }

  .interpretation-box {
    padding: 20px;
    background: var(--bg-off-white);
    border-radius: var(--border-radius-lg);
    border: 1px solid var(--border-color);
  }

  .interpretation-box h4 {
    margin: 0 0 10px 0;
    font-size: 1.1rem;
    color: var(--text-dark);
  }

  .summary-line {
    font-size: 1rem;
    color: var(--text-dark);
    margin-bottom: 12px;
  }

  .interp-para {
    font-size: 0.92rem;
    color: var(--text-medium);
    line-height: 1.6;
    margin-bottom: 8px;
  }

  .warning-callout {
    margin-top: 14px;
    padding: 10px 14px;
    background: var(--warning-bg);
    border-left: 3px solid var(--warning-border);
    border-radius: 0 var(--border-radius-md) var(--border-radius-md) 0;
    font-size: 0.85rem;
    color: var(--warning-text);
  }

  .warning-callout p {
    margin: 0;
  }

  .empty-state {
    padding: 48px 24px;
    text-align: center;
    color: var(--text-grey);
    border: 2px dashed var(--border-color);
    border-radius: var(--border-radius-lg);
  }
</style>
