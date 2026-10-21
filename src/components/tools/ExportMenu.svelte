<script lang="ts">
  import { tablesToCsv, tableToTsv } from '../../lib/export/csv';
  import {
    copyText,
    dateStamp,
    downloadBlob,
    downloadText,
    svgToPngBlob,
  } from '../../lib/export/browser';
  import type { ResultTable } from '../../lib/tools/regressionTables';
  import type { NumberLocale } from '../../lib/format/number';

  interface Props {
    chart: { svg: string; width: number; height: number };
    tables: ResultTable[];
    interpretationText: string;
    decimals: number;
    locale: NumberLocale;
    filePrefix?: string;
  }

  let {
    chart,
    tables,
    interpretationText,
    decimals,
    locale,
    filePrefix = 'stadim-analisis',
  }: Props = $props();

  let status = $state('');
  let busy = $state(false);

  const baseName = () => `${filePrefix}-${dateStamp()}`;

  async function run(label: string, action: () => Promise<void> | void) {
    busy = true;
    status = '';
    try {
      await action();
      status = label;
    } catch (e) {
      status = e instanceof Error ? e.message : 'Terjadi kesalahan saat mengekspor.';
    } finally {
      busy = false;
    }
  }

  const downloadPng = () =>
    run('Grafik PNG diunduh.', async () => {
      downloadBlob(
        `${baseName()}.png`,
        await svgToPngBlob(chart.svg, chart.width, chart.height, 2),
      );
    });

  const downloadSvg = () =>
    run('Grafik SVG diunduh.', () =>
      downloadText(`${baseName()}.svg`, chart.svg, 'image/svg+xml;charset=utf-8'),
    );

  // BOM agar Excel membaca UTF-8 (huruf seperti ŷ dan R²) dengan benar.
  const downloadCsv = () =>
    run('CSV diunduh.', () =>
      downloadText(`${baseName()}.csv`, '﻿' + tablesToCsv(tables), 'text/csv;charset=utf-8'),
    );

  const copyTables = () =>
    run('Tabel disalin. Tempel langsung ke Excel/Sheets/Word.', () =>
      copyText(
        tables.map((t) => `${t.title}\n${tableToTsv(t, { decimals, locale })}`).join('\n\n'),
      ),
    );

  const copyInterpretation = () => run('Interpretasi disalin.', () => copyText(interpretationText));
</script>

<div class="export">
  <h3>Ekspor dan salin</h3>
  <div class="actions">
    <button type="button" class="chip-btn" disabled={busy} onclick={downloadPng}
      >Unduh grafik (PNG)</button
    >
    <button type="button" class="chip-btn" disabled={busy} onclick={downloadSvg}
      >Unduh grafik (SVG)</button
    >
    <button type="button" class="chip-btn" disabled={busy} onclick={downloadCsv}
      >Unduh hasil (CSV)</button
    >
    <button type="button" class="chip-btn" disabled={busy} onclick={copyTables}>Salin tabel</button>
    <button type="button" class="chip-btn" disabled={busy} onclick={copyInterpretation}
      >Salin interpretasi</button
    >
  </div>
  <p class="status" role="status" aria-live="polite">{status}</p>
</div>

<style>
  .export h3 {
    font-size: 1rem;
    margin-bottom: 10px;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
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
    transition:
      border-color 0.2s ease,
      background-color 0.2s ease;
  }
  .chip-btn:hover:not(:disabled) {
    border-color: var(--primary-blue);
    background: var(--primary-50);
  }
  .chip-btn:disabled {
    opacity: 0.6;
    cursor: progress;
  }
  .status {
    min-height: 1.5em;
    margin-top: 8px;
    font-size: 0.9rem;
    color: var(--text-grey);
  }
</style>
