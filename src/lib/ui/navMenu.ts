/**
 * Menu navigasi mobile (pola "disclosure"): tombol hamburger membuka/menutup panel tautan.
 * Peningkatan progresif: tanpa JavaScript, tautan tetap tampil sebagai baris yang membungkus
 * (CSS hanya menyembunyikan panel bila <html> memiliki kelas `js`).
 *
 * Perilaku: klik tombol = buka/tutup; Esc menutup dan mengembalikan fokus ke tombol;
 * klik di luar atau pada tautan menutup; melebar ke desktop otomatis menutup.
 */

export interface NavMenuOptions {
  /** Breakpoint (px) di bawahnya menu berbentuk hamburger. Harus sama dengan CSS. */
  breakpoint?: number;
}

export function initNavMenu(
  root: Document = document,
  options: NavMenuOptions = {},
): (() => void) | null {
  const header = root.querySelector<HTMLElement>('[data-nav]');
  const toggle = header?.querySelector<HTMLButtonElement>('[data-nav-toggle]') ?? null;
  const panel = header?.querySelector<HTMLElement>('[data-nav-panel]') ?? null;
  if (!header || !toggle || !panel) return null;

  const view = root.defaultView;
  if (!view) return null;
  const mq = view.matchMedia(`(max-width: ${options.breakpoint ?? 768}px)`);

  const isOpen = () => header.classList.contains('nav-open');

  const setOpen = (open: boolean, restoreFocus = false) => {
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    if (!open && restoreFocus) toggle.focus();
  };

  const onToggle = () => setOpen(!isOpen());
  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen()) setOpen(false, true);
  };
  const onDocClick = (e: MouseEvent) => {
    if (isOpen() && e.target instanceof Node && !header.contains(e.target)) setOpen(false);
  };
  const onPanelClick = (e: MouseEvent) => {
    if (e.target instanceof Element && e.target.closest('a')) setOpen(false);
  };
  const onMedia = () => {
    if (!mq.matches && isOpen()) setOpen(false);
  };

  toggle.addEventListener('click', onToggle);
  root.addEventListener('keydown', onKeydown);
  root.addEventListener('click', onDocClick);
  panel.addEventListener('click', onPanelClick);
  mq.addEventListener('change', onMedia);

  return () => {
    toggle.removeEventListener('click', onToggle);
    root.removeEventListener('keydown', onKeydown);
    root.removeEventListener('click', onDocClick);
    panel.removeEventListener('click', onPanelClick);
    mq.removeEventListener('change', onMedia);
  };
}
