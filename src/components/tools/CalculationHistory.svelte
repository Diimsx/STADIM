<script lang="ts">
  import { onMount } from 'svelte';
  import {
    getHistory,
    clearHistory,
    removeHistoryItem,
    type CalculationHistoryItem,
  } from '../../lib/storage/history';

  interface Props {
    filterTool?: 'regression' | 'zscore' | 'ttest';
  }

  let { filterTool }: Props = $props();

  let historyList = $state<CalculationHistoryItem[]>([]);
  let isOpen = $state(false);

  function refresh() {
    const all = getHistory();
    historyList = filterTool ? all.filter((item) => item.tool === filterTool) : all;
  }

  onMount(() => {
    refresh();
  });

  export function notifyNewCalculation() {
    refresh();
  }

  function handleClear() {
    if (confirm('Apakah Anda yakin ingin menghapus semua riwayat analisis dari browser ini?')) {
      clearHistory();
      refresh();
    }
  }

  function handleDelete(id: string) {
    removeHistoryItem(id);
    refresh();
  }

  function formatTime(ts: number): string {
    const d = new Date(ts);
    return (
      d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) +
      ', ' +
      d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
    );
  }
</script>

<div class="history-widget">
  <button
    type="button"
    class="toggle-btn"
    aria-expanded={isOpen}
    onclick={() => {
      refresh();
      isOpen = !isOpen;
    }}
  >
    <span class="icon">🕒</span>
    <span>Riwayat Perhitungan Lokal</span>
    {#if historyList.length > 0}
      <span class="count-badge">{historyList.length}</span>
    {/if}
    <span class="arrow" class:open={isOpen}>▼</span>
  </button>

  {#if isOpen}
    <div class="history-panel" role="region" aria-label="Riwayat Perhitungan">
      <div class="panel-header">
        <div>
          <h4>Riwayat Analisis di Browser Ini</h4>
          <p class="privacy-note">
            Privat 100%. Tersimpan secara lokal di <code>localStorage</code> perangkat Anda.
          </p>
        </div>
        {#if historyList.length > 0}
          <button type="button" class="btn-clear" onclick={handleClear}> Hapus Semua </button>
        {/if}
      </div>

      {#if historyList.length === 0}
        <div class="empty-state">
          <p>Belum ada riwayat analisis yang tersimpan.</p>
          <p class="empty-hint">
            Hasil perhitungan Anda akan otomatis tersimpan di sini setelah Anda menekan tombol
            hitung.
          </p>
        </div>
      {:else}
        <ul class="history-items">
          {#each historyList as item (item.id)}
            <li class="history-item">
              <div class="item-content">
                <div class="item-meta">
                  <span class="tool-tag">{item.toolName}</span>
                  <span class="item-date">{formatTime(item.timestamp)}</span>
                </div>
                <p class="item-summary">{item.summary}</p>
              </div>
              <button
                type="button"
                class="btn-delete"
                title="Hapus riwayat ini"
                aria-label="Hapus riwayat ini"
                onclick={() => handleDelete(item.id)}
              >
                ✕
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}
</div>

<style>
  .history-widget {
    margin-top: 24px;
    border-top: 1px dashed var(--border-color);
    padding-top: 16px;
  }
  .toggle-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 10px 14px;
    background: #f8fafc;
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text-dark);
    cursor: pointer;
    text-align: left;
    transition:
      background 0.15s ease,
      border-color 0.15s ease;
  }
  .toggle-btn:hover {
    background: #f1f5f9;
    border-color: var(--primary-light);
  }
  .count-badge {
    background: var(--primary-blue);
    color: #ffffff;
    font-size: 0.75rem;
    font-weight: 700;
    padding: 1px 7px;
    border-radius: 999px;
  }
  .arrow {
    margin-left: auto;
    font-size: 0.7rem;
    transition: transform 0.2s ease;
  }
  .arrow.open {
    transform: rotate(180deg);
  }
  .history-panel {
    margin-top: 12px;
    background: var(--bg-white);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-md);
    padding: 16px;
    box-shadow: var(--shadow-sm);
  }
  .panel-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    margin-bottom: 14px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border-color);
  }
  .panel-header h4 {
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--text-dark);
    margin-bottom: 4px;
  }
  .privacy-note {
    font-size: 0.75rem;
    color: var(--text-grey);
    line-height: 1.4;
  }
  .privacy-note code {
    background: #f1f5f9;
    padding: 1px 4px;
    border-radius: 3px;
  }
  .btn-clear {
    background: transparent;
    border: 1px solid #fca5a5;
    color: #dc2626;
    font-size: 0.75rem;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: var(--border-radius-sm);
    cursor: pointer;
    transition: all 0.15s ease;
    white-space: nowrap;
  }
  .btn-clear:hover {
    background: #fef2f2;
    border-color: #dc2626;
  }
  .empty-state {
    padding: 16px 8px;
    text-align: center;
    color: var(--text-grey);
    font-size: 0.85rem;
  }
  .empty-hint {
    font-size: 0.8rem;
    margin-top: 4px;
  }
  .history-items {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 280px;
    overflow-y: auto;
  }
  .history-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    background: #f8fafc;
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-sm);
    font-size: 0.85rem;
  }
  .item-content {
    flex: 1;
    min-width: 0;
  }
  .item-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }
  .tool-tag {
    font-size: 0.7rem;
    font-weight: 700;
    color: var(--primary-dark);
    background: var(--primary-100);
    padding: 1px 6px;
    border-radius: 4px;
  }
  .item-date {
    font-size: 0.75rem;
    color: var(--text-grey);
  }
  .item-summary {
    font-family: monospace;
    font-size: 0.85rem;
    color: var(--text-dark);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .btn-delete {
    background: transparent;
    border: none;
    color: #94a3b8;
    cursor: pointer;
    padding: 4px 6px;
    font-size: 0.85rem;
    line-height: 1;
    border-radius: 4px;
  }
  .btn-delete:hover {
    color: #dc2626;
    background: #fee2e2;
  }
</style>
