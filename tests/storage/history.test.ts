import { describe, it, expect, beforeEach } from 'vitest';
import {
  getHistory,
  saveHistoryItem,
  removeHistoryItem,
  clearHistory,
} from '../../src/lib/storage/history';

describe('Storage - Calculation History', () => {
  let store: Record<string, string> = {};

  beforeEach(() => {
    store = {};
    const mockStorage = {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, value: string) => {
        store[key] = value;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
      clear: () => {
        store = {};
      },
    };

    // @ts-expect-error Mocking window and localStorage in node environment
    globalThis.window = { localStorage: mockStorage };
  });

  it('mengembalikan array kosong jika belum ada riwayat tersimpan', () => {
    expect(getHistory()).toEqual([]);
  });

  it('menyimpan item baru dengan id dan timestamp', () => {
    const saved = saveHistoryItem({
      tool: 'regression',
      toolName: 'Regresi Linear',
      summary: 'ŷ = 2 + 1,5·x',
      url: '/regresi-linear',
    });

    expect(saved).not.toBeNull();
    expect(saved?.id).toBeDefined();
    expect(saved?.timestamp).toBeGreaterThan(0);

    const history = getHistory();
    expect(history.length).toBe(1);
    expect(history[0].summary).toBe('ŷ = 2 + 1,5·x');
  });

  it('menghapus item riwayat tertentu berdasarkan id', () => {
    const item1 = saveHistoryItem({
      tool: 'zscore',
      toolName: 'Z-Score',
      summary: 'Z = 1,00',
      url: '/z-score',
    });
    const item2 = saveHistoryItem({
      tool: 'ttest',
      toolName: 'Uji T Independen',
      summary: 't = 2,5',
      url: '/uji-t-independen',
    });

    expect(getHistory().length).toBe(2);
    if (item1) {
      removeHistoryItem(item1.id);
      const remaining = getHistory();
      expect(remaining.length).toBe(1);
      expect(remaining[0].id).toBe(item2?.id);
    }
  });

  it('menghapus semua riwayat saat clearHistory dipanggil', () => {
    saveHistoryItem({
      tool: 'zscore',
      toolName: 'Z-Score',
      summary: 'Z = 2,00',
      url: '/z-score',
    });
    expect(getHistory().length).toBe(1);

    clearHistory();
    expect(getHistory()).toEqual([]);
  });

  it('membatasi riwayat maksimal 20 item (FIFO)', () => {
    for (let i = 1; i <= 25; i++) {
      saveHistoryItem({
        tool: 'regression',
        toolName: 'Regresi Linear',
        summary: `Hitungan ke-${i}`,
        url: '/regresi-linear',
      });
    }

    const history = getHistory();
    expect(history.length).toBe(20);
    // Item paling baru (25) ada di paling atas
    expect(history[0].summary).toBe('Hitungan ke-25');
  });
});
