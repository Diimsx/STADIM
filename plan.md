# Plan — Rencana Kerja & Pengembangan STADIM

> Rencana bertahap dari fondasi awal hingga peluncuran versi 1.0 dan pengembangan lanjutan.  
> Rujukan utama: [`PRD.md`](./PRD.md) (kebutuhan produk), [`design.md`](./design.md) (spesifikasi desain), dan [`CLAUDE.md`](./CLAUDE.md) (panduan kontributor).

---

## Ringkasan Keputusan Teknis

| Bidang                   | Pilihan                                          | Alasan                                                                             |
| ------------------------ | ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| **Kerangka Situs**       | **Astro 5** (Output: Static)                     | Cepat, ramah SEO, arsitektur island tanpa overhead JS pada halaman statis          |
| **Komponen Interaktif**  | **Svelte 5** (`@astrojs/svelte`)                 | Ukuran bundle kecil, reaktivitas deklaratif yang bersih untuk form dan visualisasi |
| **Bahasa & Tipe**        | **TypeScript Strict** (`astro/tsconfigs/strict`) | Mencegah bug tipe, kejelasan kontrak API numerik                                   |
| **Logika Statistik**     | Pustaka murni internal (`src/lib/stats/`)        | Akurasi mandiri, zero-dependency, sepenuhnya dapat diuji unit                      |
| **Distribusi Numerik**   | Algoritma Lanczos, Continued Fractions, Acklam   | Presisi setara SciPy/R tanpa library berat pihak ketiga                            |
| **Grafik & Visualisasi** | **SVG Mandiri** murni (string template)          | Ringan, dapat di-render tanpa DOM, mudah diekspor ke PNG/SVG                       |
| **Testing**              | **Vitest**                                       | Kompatibel dengan Vite/Astro, eksekusi cepat, pengujian data fixture SciPy         |
| **Styling**              | Vanilla CSS + CSS Variables (`global.css`)       | Zero-runtime CSS, mudah dikustomisasi, tanpa dependensi framework besar            |

---

## Status Fase

```mermaid
flowchart TD
    Fase0["Fase 0: Fondasi & Setup Proyek"] --> Fase1["Fase 1: Regresi Linear Sederhana (MVP)"]
    Fase1 --> Fase2["Fase 2: Kalkulator Z-Score & Distribusi Normal"]
    Fase2 --> Fase3["Fase 3: Kalkulator Uji T Independen"]
    Fase3 --> Fase4["Fase 4: Konten Edukasi & Formula KaTeX"]
    Fase4 --> Fase5["Fase 5: SEO, A11y & Rilis v1.0"]

    style Fase0 fill:#D1FAE5,stroke:#065F46,stroke-width:2px;
    style Fase1 fill:#D1FAE5,stroke:#065F46,stroke-width:2px;
    style Fase2 fill:#D1FAE5,stroke:#065F46,stroke-width:2px;
    style Fase3 fill:#D1FAE5,stroke:#065F46,stroke-width:2px;
    style Fase4 fill:#D1FAE5,stroke:#065F46,stroke-width:2px;
    style Fase5 fill:#D1FAE5,stroke:#065F46,stroke-width:2px;
```

- [x] **Fase 0: Fondasi & Setup Proyek** _(Selesai)_
- [x] **Fase 1: Inti Statistik & Regresi Linear Sederhana (MVP)** _(Selesai)_
- [x] **Fase 2: Kalkulator Z-Score & Distribusi Normal** _(Selesai)_
- [x] **Fase 3: Kalkulator Uji T Independen (Student & Welch)** _(Selesai)_
- [x] **Fase 4: Sistem Konten Edukasi & Render Formula Matematis** _(Selesai)_
- [x] **Fase 5: Optimasi SEO, Aksesibilitas, dan Rilis Produksi v1.0** _(Selesai)_

---

## Detail Rencana Tiap Fase

### Fase 0 — Fondasi & Setup Proyek (Selesai ✅)

Tujuan: Menyiapkan infrastruktur repositori, tooling, tata letak dasar, dan alur CI/CD.

- [x] Inisialisasi proyek Astro 5 dengan TypeScript strict.
- [x] Integrasi Svelte 5 (`@astrojs/svelte`) untuk island interaktif.
- [x] Konfigurasi Vitest dan pembuatan script pengujian (`npm test`, `npm run check`).
- [x] Konfigurasi Prettier dengan plugin Astro dan Svelte (`.prettierrc`, `.prettierignore`).
- [x] Otomatisasi CI GitHub Actions (`.github/workflows/ci.yml`) untuk verifikasi type check, test, dan build.
- [x] Sistem token desain global di `src/styles/global.css` (warna, tipografi, bayangan, status feedback).
- [x] Layout utama: `BaseLayout.astro`, `ToolPageLayout.astro` (lengkap dengan Schema.org JSON-LD), dan `ContentPageLayout.astro`.
- [x] Dukungan aksesibilitas dasar: `:focus-visible` ring dan media query `prefers-reduced-motion`.
- [x] Pengaturan metadata SEO dasar: Open Graph, Twitter Cards, canonical URL.

---

### Fase 1 — Regresi Linear Sederhana (MVP) (Selesai ✅)

Tujuan: Menyediakan kalkulator regresi linear sederhana lengkap dengan tabel, grafik, interpretasi bahasa Indonesia, dan kemampuan ekspor.

#### 1A. Pustaka Statistik Murni (`src/lib/stats/`)

- [x] `errors.ts`: Kelas galat terstruktur `StatsError` dengan kode galat eksplisit (`EMPTY_INPUT`, `TOO_FEW_POINTS`, `NON_FINITE`, `ZERO_VARIANCE_X`, `ZERO_VARIANCE_Y`, `INVALID_PARAMETER`).
- [x] `descriptive.ts`: Fungsi deskriptif numerik stabil dua-lintasan (`mean`, `sumSquaredDeviations`, `sumCrossDeviations`, `variance`, `sd`).
- [x] `distributions.ts`: Fungsi distribusi probabilitas presisi tinggi (`lgamma`, `erf`, `erfc`, `normalCdf`, `normalSf`, `normalPpf`, `betaInc`, `tCdf`, `tSf`, `tTwoSidedP`, `tPpf`, `fSf`, `fCdf`).
- [x] `regression.ts`: Fungsi analisis regresi OLS kuadrat terkecil (`simpleLinearRegression`, `predict`, `meanResponseInterval`, `predictionInterval`).
- [x] Validasi data uji referensi SciPy/NumPy (`tests/fixtures/regression.json`) dengan 75 kasus uji.

#### 1B. Parsing, Formatting, dan Helper Alat (`src/lib/{parse,format,tools,chart,export}/`)

- [x] `parse/parseNumbers.ts`: Parsing angka dwiformat (desimal koma khas Indonesia `1,5` dan titik internasional `1.5`, pembersih ribuan, deteksi pemisah kolom otomatis).
- [x] `parse/csv.ts`: Pembaca file CSV/TSV mentah dan pembersih tanda kutip/BOM.
- [x] `format/number.ts`: Pemformat angka lokal (`id` / `en`) dan nilai-p dengan ambang batas (contoh: `< 0,0001`).
- [x] `tools/regressionAnalysis.ts`: Controller logika input teks bebas ke model regresi dengan pelaporan nomor baris galat.
- [x] `tools/regressionTables.ts`: Generator data tabel murni (Ringkasan Model, Koefisien Regresi, ANOVA, Residual).
- [x] `chart/scale.ts` & `chart/scatter.ts`: Generator string SVG mandiri untuk scatter plot dengan garis regresi, pita interval kepercayaan, grid hairline, dan tooltip ramah aksesibilitas.
- [x] `export/csv.ts` & `export/browser.ts`: Ekspor data ke format CSV, TSV (salin ke clipboard), serta konversi SVG ke PNG via Canvas API.

#### 1C. UI Interaktif & Halaman (`src/components/tools/` & `src/pages/`)

- [x] Komponen Svelte 5 island:
  - `DataInput.svelte`: Input dua kolom fleksibel (mode tempel atau tabel baris), tombol isi data contoh, pratinjau validasi langsung.
  - `ResultTable.svelte`: Penampil tabel hasil analisis yang rapi dengan badge dan format angka tabular.
  - `ScatterChart.svelte`: Penampil grafik interaktif dengan toggle pita interval kepercayaan.
  - `ExportMenu.svelte`: Menu dropdown ekspor ke CSV, unduh gambar PNG, unduh SVG, dan salin tabel.
  - `RegressionTool.svelte`: Orkestrator state utama kalkulator.
- [x] Halaman `src/pages/regresi-linear.astro` dengan penjelasan teori, rumus, cara interpretasi, dan FAQ.
- [x] Halaman `src/pages/tentang.astro` (transparansi algoritma dan privasi data tanpa server).
- [x] Halaman `src/pages/edukasi/index.astro` (portal indeks edukasi).
- [x] Navigasi mobile responsif pada `Navbar.astro` (hamburger menu progressive enhancement tanpa dependensi eksternal).

---

### Fase 2 — Kalkulator Z-Score & Distribusi Normal (Selesai ✅)

Tujuan: Menyediakan alat analisis skor standar (Z-Score), probabilitas kumulatif, nilai persentil, dan visualisasi interaktif kurva lonceng normal standar.

#### 2A. Logika Statistik (`src/lib/stats/zscore.ts`)

- [x] Fungsi hitung Z-Score dari nilai mentah $X$, rata-rata $\mu$, dan simpangan baku $\sigma$:
      $$Z = \frac{X - \mu}{\sigma}$$
- [x] Konversi nilai balik: mencari $X$ dari nilai $Z$: $X = \mu + Z \cdot \sigma$.
- [x] Perhitungan area kurva (probabilitas):
  - Ekor kiri: $P(Z \le z)$
  - Ekor kanan: $P(Z \ge z)$
  - Dua ekor: $P(|Z| \ge |z|)$
  - Di antara dua nilai: $P(z_1 \le Z \le z_2)$
- [x] Pengujian akurasi terhadap SciPy `scipy.stats.norm` pada kasus ekstrim (Z besar, probabilitas sangat kecil).

#### 2B. Visualisasi Kurva Lonceng Normal (`src/lib/chart/bellCurve.ts`)

- [x] Generator SVG kurva normal standar:
  - Garis kurva lonceng halus berbasis fungsi densitas probabilitas (PDF).
  - Area arsiran probabilitas dinamis sesuai mode yang dipilih (kiri, kanan, tengah, dua sisi).
  - Garis penanda posisi nilai $Z$ dan standar deviasi ($\pm 1\sigma, \pm 2\sigma, \pm 3\sigma$).
  - Skala sumbu ganda: nilai baku $Z$ di bawah dan nilai riil $X$ di atas.

#### 2C. Interpretasi & UI Island Svelte

- [x] Modul `src/lib/interpret/zscore.ts`: Penjelasan arti nilai Z (contoh: "Nilai Anda berada 1,5 standar deviasi di atas rata-rata populasi, lebih tinggi dari 93,32% pengamatan").
- [x] Komponen Svelte `src/components/tools/ZScoreTool.svelte`.
- [x] Halaman `src/pages/z-score.astro` lengkap dengan artikel panduan dan FAQ.
- [x] Mengubah status kartu Z-Score di `src/pages/index.astro` dari _Segera Hadir_ menjadi aktif.

---

### Fase 3 — Kalkulator Uji T Independen (Two-Sample T-Test) (Selesai ✅)

Tujuan: Menguji signifikansi perbedaan rata-rata antara dua kelompok data independen (misal: kelas eksperimen vs kontrol).

#### 3A. Logika Statistik (`src/lib/stats/ttest.ts`)

- [x] Uji T Dua Sampel Independen Klasik (Student's t-test untuk varians diasumsikan sama / pooled variance).
- [x] Uji T Welch (Welch's t-test untuk varians tidak sama / unpooled variance dengan penyesuaian derajat kebebasan Satterthwaite).
- [x] Uji Kesamaan Varians (F-test ratio dengan penanganan varians nol).
- [x] Perhitungan ukuran efek (Effect Size): Cohen's $d$ dan Hedges' $g$ (koreksi sampel kecil).
- [x] Interval kepercayaan untuk perbedaan rata-rata $(\bar{X}_1 - \bar{X}_2)$ pada Student dan Welch.
- [x] Test fixtures verifikasi terhadap `scipy.stats.ttest_ind` dan `scipy.stats.f` (11 unit test).

#### 3B. Visualisasi & UI

- [x] Visualisasi Group Comparison SVG (`src/lib/chart/groupComparison.ts`): sebaran titik jitter, marker rata-rata berlian, error bar 95% CI, dan braket signifikansi.
- [x] Modul interpretasi otomatis dalam bahasa Indonesia (`src/lib/interpret/ttest.ts`): rekomendasi Welch vs Student, ringkasan deskriptif, uji hipotesis satu & dua arah, dan asumsi.
- [x] Komponen Svelte 5 island `src/components/tools/TTestTool.svelte` dengan preset contoh (Metode Mengajar & Uji Obat), metrik interaktif, dan ekspor multi-format (PNG, SVG, CSV, salin tabel/teks).
- [x] Halaman `src/pages/uji-t-independen.astro` dengan artikel teori, rumus, dan Schema.org FAQ.
- [x] Mengaktifkan tautan kartu Uji T di landing page beranda (`src/pages/index.astro`), `tentang.astro`, dan `edukasi/index.astro`.

---

### Fase 4 — Konten Edukasi & Formula Matematis (Selesai ✅)

Tujuan: Membangun basis pengetahuan konsep statistika yang mudah dipahami mahasiswa.

- [x] Setup Astro Content Collections di `src/content.config.ts` dan direktori `src/content/edukasi/`.
- [x] Integrasi KaTeX via `remark-math` dan `rehype-katex` waktu build (static build-time rendering tanpa membebani runtime client).
- [x] Penulisan artikel panduan konsep dasar lengkap dengan formula matematika KaTeX:
  1. _Panduan Nilai-p (p-value): Cara Membaca, Arti Signifikansi, dan Kesalahan Tafsir yang Sering Terjadi._
  2. _Korelasi Pearson vs Regresi Linear: Perbedaan Makna dan Kapan Menggunakannya._
  3. _Uji T Student vs Uji T Welch: Mengapa Anda Sebaiknya Hampir Selalu Menggunakan Welch._
  4. _Memeriksa Asumsi Klasik Regresi: Deteksi Pencilan dan Heteroskedastisitas._
  5. _Pengenalan Skor Baku (Z-Score) dan Distribusi Normal Standar._
- [x] Halaman dinamis artikel `src/pages/edukasi/[slug].astro` lengkap dengan metadata, badge tags, navigasi, dan callout alat terkait.
- [x] Pembaruan portal indeks edukasi `src/pages/edukasi/index.astro` dengan integrasi `getCollection('edukasi')`.

---

### Fase 5 — Optimasi SEO, Aksesibilitas, dan Rilis v1.0 (Selesai ✅)

Tujuan: Menjamin performa sempurna, kemudahan penemuan di mesin pencari, dan stabilitas produksi.

- [x] Integrasi sitemap Astro (`@astrojs/sitemap`) dan konfigurasi berkas `public/robots.txt`.
- [x] Pembuatan gambar pratinjau sosial resmi `public/og-default.png` (1200x630 px).
- [x] Audit performa dan aksesibilitas:
  - Penambahan tautan _skip-to-content_ (`.skip-link`) untuk navigasi keyboard WCAG 2.1 Level A.
  - Verifikasi kontras warna WCAG AA dan atribut ARIA pada seluruh form/tools.
  - Dukungan preferensi _reduced motion_ dan navigasi ramah pembaca layar.
- [x] Fitur penyimpanan riwayat lokal di peramban (`localStorage`) via `src/lib/storage/history.ts` dan komponen `CalculationHistory.svelte` dengan opsi hapus riwayat mandiri.
- [x] Pengaturan domain kustom produksi dan penetapan `SITE.reportUrl` pada `src/config/site.ts`.
- [x] Rilis versi stabil 1.0.0 pada `package.json`.

---

## Log Perubahan Rencana

| Tanggal         | Versi | Catatan                                                                                                                                                                                                                |
| --------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **18 Okt 2026** | 0.1   | Perancangan awal fondasi proyek dan arsitektur modular.                                                                                                                                                                |
| **20 Okt 2026** | 0.2   | Implementasi pustaka matematika dan alat regresi linear (Fase 0 & 1).                                                                                                                                                  |
| **21 Okt 2026** | 1.0   | Sinkronisasi repositori: perapihan kode, verifikasi 175 unit test hijau, build statis terverifikasi, dan pembaharuan dokumen `PRD.md`, `CLAUDE.md`, `design.md`, serta `plan.md`.                                      |
| **21 Okt 2026** | 1.1   | Penyelesaian Fase 2: Kalkulator Z-Score, generator grafik Bell Curve SVG, modul interpretasi, halaman `/z-score`, dan 206 unit test hijau.                                                                             |
| **21 Okt 2026** | 1.2   | Penyelesaian Fase 3: Kalkulator Uji T Independen (Student & Welch), visualisasi Group Comparison SVG, Cohen's d & Hedges' g, halaman `/uji-t-independen`, dan 229 unit test hijau.                                     |
| **22 Okt 2026** | 1.3   | Penyelesaian Fase 4: Sistem Konten Edukasi (Astro Content Layer), integrasi static KaTeX, 5 artikel panduan konsep, rute dinamis `/edukasi/[slug]`, dan build 11 halaman statis.                                       |
| **22 Okt 2026** | 1.0.0 | Penyelesaian Fase 5 & Rilis v1.0: Integrasi sitemap XML, pratinjau sosial OG default, navigasi skip link WCAG, fitur riwayat analisis lokal, konfigurasi isu GitHub, 234 unit test hijau, dan build 11 halaman statis. |
