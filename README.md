# STADIM — Statistika Di Mana Saja

Kalkulator statistika berbasis web untuk mahasiswa dan peneliti di Indonesia. Semua perhitungan berjalan di peramban (client-side); data pengguna aman dan tidak dikirim ke server.

## Fitur

- **Kalkulator Regresi Linear Sederhana** (`/regresi-linear`): Model prediksi $ŷ = b_0 + b_1 x$, tabel ANOVA, koefisien korelasi ($r$), koefisien determinasi ($R^2$), interval kepercayaan, interpretasi otomatis dalam bahasa Indonesia, dan visualisasi scatter plot SVG interaktif.
- **Kalkulator Z-Score & Distribusi Normal** (`/z-score`): Skor baku $Z$, area ekor kurva normal standar, probabilitas antara dua nilai, invers persentil, dan grafik Bell Curve SVG interaktif.
- **Kalkulator Uji T Independen** (`/uji-t-independen`): Student's t (_pooled variance_) dan Welch's t (_unpooled variance_), uji kesamaan varians rasio F, ukuran efek Cohen's $d$ dan Hedges' $g$, serta grafik perbandingan kelompok.
- **Portal Edukasi & Formula KaTeX** (`/edukasi`): 5 artikel panduan konsep dasar statistika (Nilai-p, Korelasi vs Regresi, Uji T Welch, Asumsi Klasik, Z-Score) dengan formula matematika KaTeX waktu build.
- **Riwayat Perhitungan Lokal**: Tersimpan secara privat di `localStorage` peramban Anda dengan kontrol penghapusan mandiri.
- **Ekspor Data Multi-Format**: Mendukung ekspor ke format CSV, salin tabel TSV ke Excel/Sheets, unduh gambar PNG, dan grafik SVG.

## Stack

- [Astro](https://astro.build) 5 (output statis) + TypeScript strict
- [Svelte](https://svelte.dev) 5 untuk komponen interaktif (island)
- [Vitest](https://vitest.dev) untuk unit test numerik dan verifikasi SciPy
- [Prettier](https://prettier.io) untuk formatting kode

## Memulai

Kebutuhan minimum: Node.js ≥ 20.3 (versi yang disarankan tercantum di `.nvmrc`).

```sh
npm install
npm run dev        # Akses via http://localhost:4321
```

## Perintah Tersedia

| Perintah               | Fungsi                                    |
| :--------------------- | :---------------------------------------- |
| `npm run dev`          | Dev server di `localhost:4321`            |
| `npm run build`        | Build produksi ke `./dist/`               |
| `npm run preview`      | Pratinjau hasil build                     |
| `npm run check`        | Cek tipe Astro/TypeScript (`astro check`) |
| `npm test`             | Jalankan test suite (`vitest run`)        |
| `npm run test:watch`   | Test mode watch                           |
| `npm run format`       | Format seluruh proyek dengan Prettier     |
| `npm run format:check` | Cek format tanpa mengubah file            |

CI GitHub Actions (`.github/workflows/ci.yml`) secara otomatis menjalankan `check`, `test`, dan `build` pada setiap push dan pull request.

## Struktur Direktori

```text
src/
├── components/   Komponen UI Astro dan Svelte (kalkulator interaktif)
├── config/       Konfigurasi situs
├── layouts/      Layout halaman (BaseLayout, ToolPageLayout, ContentPageLayout)
├── lib/          Logika perhitungan (stats, chart, export, interpret, parse)
├── pages/        Rute halaman Astro (beranda, regresi-linear, edukasi, tentang)
└── styles/       Token desain dan stylesheet global
public/           Aset statis (logo, favicon, robots.txt)
tests/            Unit test dan fixture referensi SciPy/NumPy
```
