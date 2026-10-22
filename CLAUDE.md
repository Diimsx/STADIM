# CLAUDE.md — STADIM

Panduan untuk AI coding assistant dan kontributor saat mengembangkan repo ini. Baca ini dulu, lalu `PRD.md` (produk), `design.md` (tampilan), `plan.md` (rencana kerja).

## Apa ini

STADIM ("Statistika Di Mana Saja") adalah website kalkulator statistika berbahasa Indonesia untuk mahasiswa dan peneliti. Semua perhitungan berjalan di browser; tidak ada backend.

## Status saat ini

- **Versi 1.0.0 siap produksi**: Landing page dan 3 kalkulator utama selesai dan berfungsi (**Regresi Linear Sederhana**, **Z-Score**, dan **Uji T Independen**).
- Halaman `/tentang`, portal `/edukasi`, dan 5 rute dinamis artikel konsep (`/edukasi/[slug]`) dengan render formula KaTeX statis selesai.
- Fitur riwayat perhitungan lokal (`localStorage`) dengan privasi 100% dan opsi penghapusan mandiri terintegrasi di seluruh kalkulator.
- Optimasi SEO produksi: Sitemap XML otomatis (`@astrojs/sitemap`), gambar sosial Open Graph default resmi (`/og-default.png`), dan tautan navigasi aksesibilitas _skip-to-content_ (WCAG 2.1).
- Pustaka logika (`src/lib/`) mencakup modul stats, parse, format, tools, interpret, chart, storage, dan export dengan 234 test hijau (15 test suites).
- Komponen Svelte (DataInput, ResultTable, ScatterChart, ExportMenu, CalculationHistory, RegressionTool, ZScoreTool, TTestTool) berjalan sebagai island.
- Menu mobile dengan hamburger berfungsi (dengan dan tanpa JS).
- Total 11 halaman statis di-generate secara cepat dan tanpa backend.

## Stack

- **Astro** `^5.16.6`, TypeScript strict (`astro/tsconfigs/strict`), output statis.
- **Svelte 5** via `@astrojs/svelte` untuk komponen interaktif (island architecture).
- **Vitest** untuk unit test, **Prettier** (+ plugin Astro/Svelte) untuk formatting.
- **`@astrojs/check`** untuk type checking file `.astro`.
- Styling: CSS biasa dengan design token di `src/styles/global.css`.
- CI: GitHub Actions (check, test, build).

## Perintah

```sh
npm install          # pasang dependensi
npm run dev          # dev server di http://localhost:4321
npm run build        # build produksi ke ./dist
npm run preview      # pratinjau hasil build
npm run check        # astro check (tipe Astro/TS)
npm test             # vitest run (234 test)
npm run test:watch   # vitest mode watch
npm run format       # prettier --write .
npm run format:check # prettier --check .
```

**Sebelum menyatakan pekerjaan selesai:** jalankan `npm run check`, `npm test`, dan `npm run build`. Ketiganya harus hijau.

## Struktur direktori

```
src/
├── components/          Navbar, Hero, ToolCard, FeatureCard, Footer (.astro)
│   └── tools/           Island Svelte 5: RegressionTool, DataInput, ResultTable, ScatterChart, ExportMenu
├── config/              site.ts (nama situs, tagline, reportUrl)
├── layouts/             BaseLayout (SEO/OG/fonts), ToolPageLayout (breadcrumb + JSON-LD), ContentPageLayout
├── lib/
│   ├── stats/           errors, descriptive, distributions, regression (fungsi murni)
│   ├── parse/           parseNumbers (angka Indonesia/internasional), csv (konversi berkas CSV)
│   ├── format/          number.ts (formatNumber, formatP; lokal id/en)
│   ├── tools/           regressionAnalysis (teks → hasil/galat), regressionTables (tabel sebagai data)
│   ├── interpret/       regression.ts (interpretasi otomatis bahasa Indonesia)
│   ├── chart/           scale.ts (sumbu), scatter.ts (grafik SVG mandiri)
│   ├── export/          csv.ts (murni), browser.ts (DOM: unduh/salin, SVG→PNG)
│   └── ui/              navMenu.ts (hamburger menu mobile)
├── pages/               index, regresi-linear, tentang, edukasi/index
└── styles/              global.css (token desain + semua gaya)
tests/
├── helpers.ts           expectClose, expectStatsError, loadFixture
├── fixtures/            regression.json (referensi SciPy), generate_fixtures.py
├── stats/               regression.test.ts (75 test)
├── chart/               scale.test.ts (20), scatter.test.ts (14)
├── interpret/           regression.test.ts (21)
├── export/              csv.test.ts (21)
├── parse/               csv.test.ts (8)
└── tools/               regressionAnalysis.test.ts (16)
public/                  favicon.svg, logo.svg, robots.txt
```

## Aturan pengembangan

### Kode

1. **TypeScript strict.** Tidak boleh ada `any` kecuali memang diperlukan (mis. interop JSON).
2. **Fungsi murni di `src/lib/`.** Tidak ada akses DOM di modul statistik, parse, format, interpret, chart, atau csv. Akses DOM hanya di `src/lib/export/browser.ts` dan `src/lib/ui/`.
3. **Galat terketik.** Gunakan `StatsError` dengan kode (`TOO_FEW_POINTS`, `ZERO_VARIANCE_X`, dll.) untuk input yang tidak dapat dihitung; jangan kembalikan `NaN` tanpa penjelasan.
4. **Stabilitas numerik.** Gunakan rumus dua-lintasan untuk varians/korelasi, bukan rumus `Σx² − (Σx)²/n`.
5. **Test dulu (TDD).** Setiap fungsi statistik baru harus punya fixture referensi dari SciPy/R.

### Gaya kode

- Prettier memformat otomatis (jalankan `npm run format`). Jangan ubah konfigurasi `.prettierrc`.
- Komentar dan docstring dalam bahasa Indonesia untuk modul yang menghadap pengguna; bahasa Inggris boleh untuk catatan teknis internal.

### Git

- Satu commit per fitur/perbaikan logis. Pesan commit dalam bahasa Indonesia atau Inggris, diawali konvensi (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`).
- Branch `master` adalah branch utama. Push langsung ke `master` untuk perubahan kecil; gunakan branch + PR untuk fitur besar.

### Aksesibilitas

- Semua elemen interaktif harus dapat dijangkau keyboard (`:focus-visible` sudah dikonfigurasi).
- Gambar/grafik memakai `role="img"`, `<title>`, dan `<desc>`.
- `prefers-reduced-motion: reduce` sudah ditangani di `global.css`.

## Menambah kalkulator baru

1. Buat fungsi perhitungan murni di `src/lib/stats/` dengan test referensi SciPy.
2. Buat modul tools di `src/lib/tools/` (teks → hasil, tabel data).
3. Buat modul interpret di `src/lib/interpret/` (interpretasi bahasa Indonesia).
4. Buat komponen Svelte di `src/components/tools/`.
5. Buat halaman `.astro` di `src/pages/` menggunakan `ToolPageLayout`.
6. Aktifkan kartu di `src/pages/index.astro` (ubah `comingSoon` menjadi `isActive`).
7. Pastikan `npm run check && npm test && npm run build` hijau.

## File konfigurasi

| File                       | Fungsi                                                       |
| -------------------------- | ------------------------------------------------------------ |
| `astro.config.mjs`         | Konfigurasi Astro: site URL, output statis, integrasi Svelte |
| `tsconfig.json`            | Extends `astro/tsconfigs/strict`                             |
| `svelte.config.js`         | Konfigurasi Svelte (default)                                 |
| `vitest.config.ts`         | Konfigurasi Vitest                                           |
| `.prettierrc`              | Konfigurasi Prettier (printWidth, singleQuote, plugin)       |
| `.prettierignore`          | File yang di-skip Prettier                                   |
| `.nvmrc`                   | Versi Node.js yang disarankan                                |
| `.github/workflows/ci.yml` | CI: check, test, build pada push/PR                          |
| `src/config/site.ts`       | Nama situs, tagline, URL pelaporan                           |
