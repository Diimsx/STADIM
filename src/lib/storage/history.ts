/**
 * Manajemen riwayat perhitungan lokal (localStorage).
 * Seluruh data disimpan murni di peramban pengguna dan tidak pernah dikirim ke server.
 */

export interface CalculationHistoryItem {
  id: string;
  tool: 'regression' | 'zscore' | 'ttest';
  toolName: string;
  summary: string;
  timestamp: number;
  url: string;
}

const STORAGE_KEY = 'stadim_calc_history_v1';
const MAX_ITEMS = 20;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Mengambil daftar riwayat perhitungan terbaru.
 */
export function getHistory(): CalculationHistoryItem[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Menyimpan satu hasil perhitungan baru ke dalam riwayat lokal.
 */
export function saveHistoryItem(
  item: Omit<CalculationHistoryItem, 'id' | 'timestamp'>,
): CalculationHistoryItem | null {
  if (!isBrowser()) return null;
  try {
    const history = getHistory();
    const newItem: CalculationHistoryItem = {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
    };

    // Tambahkan di awal dan batasi hingga MAX_ITEMS
    const updated = [newItem, ...history].slice(0, MAX_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return newItem;
  } catch {
    return null;
  }
}

/**
 * Menghapus satu item riwayat berdasarkan ID.
 */
export function removeHistoryItem(id: string): void {
  if (!isBrowser()) return;
  try {
    const history = getHistory().filter((item) => item.id !== id);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Menghapus seluruh riwayat perhitungan lokal pengguna.
 */
export function clearHistory(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
