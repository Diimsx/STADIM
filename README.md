# STADIM — Statistika Di Mana Saja

Kalkulator statistika berbasis web untuk mahasiswa dan peneliti di Indonesia. Semua perhitungan berjalan di peramban (client-side); data pengguna aman dan tidak dikirim ke server.

## Fitur

- **Kalkulator Regresi Linear Sederhana**: Model prediksi $ŷ = b_0 + b_1 x$, tabel ANOVA, koefisien determinasi ($R^2$), interval kepercayaan, interpretasi otomatis dalam bahasa Indonesia, dan visualisasi scatter plot interaktif.
- **Halaman Edukasi & Panduan**: Materi dan konsep dasar statistika untuk mahasiswa dan peneliti.
- **Ekspor Data**: Mendukung ekspor hasil analisis ke format CSV dan tabel.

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
