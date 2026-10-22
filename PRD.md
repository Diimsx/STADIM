# PRD — STADIM (Statistika Di Mana Saja)

> Product Requirements Document — versi 1.0, 21 Oktober 2026.

---

## 1. Ringkasan produk

**STADIM** adalah website kalkulator statistika berbahasa Indonesia untuk mahasiswa dan peneliti. Semua perhitungan berjalan sepenuhnya di browser (client-side); data pengguna tidak pernah dikirim ke server.

**Satu kalimat:** _Kalkulator statistika gratis, tanpa instalasi, tanpa akun, data aman di peramban Anda._

## 2. Masalah yang diselesaikan

| Masalah                                                                         | Dampak                                                                      |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Software statistik populer (SPSS, Stata, SAS) berbayar dan memerlukan instalasi | Mahasiswa dan peneliti pemula kesulitan mengakses alat perhitungan          |
| Kalkulator daring yang ada kebanyakan berbahasa Inggris                         | Pengguna Indonesia harus menerjemahkan istilah dan memahami konteks sendiri |
| Banyak kalkulator online tidak menampilkan rumus atau langkah perhitungan       | Pengguna hanya mendapat angka tanpa pemahaman                               |
| Kalkulator online sering mengirim data ke server                                | Kekhawatiran privasi untuk data penelitian                                  |

## 3. Target pengguna

| Persona                                                 | Kebutuhan                                                              |
| ------------------------------------------------------- | ---------------------------------------------------------------------- |
| **Mahasiswa S1/S2** yang mengerjakan tugas atau skripsi | Memverifikasi hitungan manual, mendapat interpretasi yang bisa dikutip |
| **Peneliti pemula**                                     | Cepat menghitung statistik dasar tanpa harus membuka SPSS              |
| **Dosen atau asisten**                                  | Memeriksa jawaban mahasiswa atau membuat contoh soal                   |

## 4. Fitur dan cakupan

### 4.1. Sudah tersedia (v0.0.1)

- [x] **Landing page** — hero, daftar kalkulator, dan fitur unggulan
- [x] **Kalkulator Regresi Linear Sederhana** (`/regresi-linear`)
  - Input dua kolom (tempel/ketik), mendukung koma dan titik sebagai desimal
  - Perhitungan: koefisien (b₀, b₁), korelasi (r), R², R² terkoreksi, galat baku, uji t, uji F, tabel ANOVA, interval kepercayaan
  - Prediksi ŷ untuk nilai X baru, interval kepercayaan dan prediksi
  - Scatter plot SVG interaktif dengan pita CI, tooltip, dan legenda
  - Interpretasi otomatis dalam bahasa Indonesia (kekuatan hubungan, keputusan H₀, asumsi)
  - Ekspor: CSV, TSV (salin ke clipboard), gambar PNG dan SVG
  - Pengaturan: tingkat kepercayaan, jumlah desimal, lokal angka (id/en), pita CI on/off
  - Data contoh bawaan (jam belajar vs nilai ujian)
- [x] **Halaman Tentang** (`/tentang`) — deskripsi, privasi, akurasi, batasan
- [x] **Halaman Edukasi** (`/edukasi`) — indeks panduan dengan daftar artikel yang direncanakan
- [x] **Navigasi mobile** (hamburger) yang berfungsi tanpa JS (fallback wrapping)
- [x] **Kalkulator Z-Score & Distribusi Normal** (`/z-score`)
  - Hitung Z dari nilai mentah X (mean & SD dapat disesuaikan)
  - Probabilitas ekor kiri $P(Z \le z)$, ekor kanan $P(Z \ge z)$, dua sisi $P(|Z| \ge |z|)$, dan area tengah
  - Hitung probabilitas area di antara dua nilai ($X_1$ dan $X_2$)
  - Invers persentil: cari nilai Z dan X dari probabilitas yang diketahui
  - Visualisasi grafik kurva lonceng normal (Bell Curve SVG) dengan skala sumbu ganda
  - Interpretasi naratif bahasa Indonesia dan deteksi pencilan (outlier)
  - Unduh grafik PNG/SVG dan salin ringkasan hasil
- [x] **Kalkulator Uji T Independen** (`/uji-t-independen`)
  - Perbandingan dua kelompok: Student's t (varians sama) dan Welch's t (varians berbeda)
  - Uji kesamaan varians F-test rasio
  - Ukuran efek (Effect Size): Cohen's d dan Hedges' g (koreksi sampel kecil)
  - Interval kepercayaan beda rata-rata (90%, 95%, 99%) dan hipotesis alternatif (dua arah / satu arah)
  - Visualisasi grafik Group Comparison SVG (sebaran titik jitter, mean diamond, error bar 95% CI, braket signifikansi)
  - Narasi interpretasi otomatis bahasa Indonesia dan rekomendasi metode
  - Tabel hasil lengkap (Deskriptif, Student vs Welch, Kesamaan Varians & Efek)
  - Menu ekspor lengkap (PNG, SVG, CSV, salin tabel TSV, salin narasi)
- [x] **Sistem Konten Edukasi & Formula KaTeX** (`/edukasi` & `/edukasi/[slug]`)
  - Astro Content Layer API (`src/content.config.ts`) dengan loader `glob`
  - Static build-time KaTeX rendering via `remark-math` dan `rehype-katex`
  - 5 artikel panduan konsep mendalam (Nilai-p, Korelasi vs Regresi, Student vs Welch, Asumsi Klasik, Z-Score)
  - Halaman dinamis artikel responsif dengan badge topik dan callout kalkulator terkait
- [x] **Optimasi SEO, Aksesibilitas, dan Riwayat Lokal**
  - Sitemap XML otomatis (`@astrojs/sitemap`) di `/sitemap-index.xml`
  - Gambar pratinjau sosial Open Graph default resmi (`/og-default.png`, 1200x630 px)
  - Tautan navigasi aksesibilitas _skip-to-content_ (`.skip-link`) untuk WCAG 2.1
  - Penyimpanan riwayat perhitungan privat murni di `localStorage` peramban (tanpa server)

### 4.2. Rencana Masa Depan (Pasca v1.0)

- [ ] Kalkulator ANOVA Satu Arah (One-Way ANOVA) & uji Post-Hoc
- [ ] Uji Normalitas data (Shapiro-Wilk dan Kolmogorov-Smirnov)
- [ ] Fitur impor langsung berkas Excel (`.xlsx`)

## 5. Keputusan teknis

| Topik                   | Keputusan                                   | Alasan                                            |
| ----------------------- | ------------------------------------------- | ------------------------------------------------- |
| Framework               | Astro 5, output statis                      | SEO bawaan, cepat, tanpa server                   |
| UI interaktif           | Svelte 5 (island architecture)              | Bundle kecil, reaktif, cocok untuk form + hasil   |
| Bahasa                  | TypeScript strict                           | Keamanan tipe, intellisense                       |
| Logika statistik        | Pustaka sendiri (`src/lib/stats/`)          | Akurasi adalah nilai jual; harus bisa diuji penuh |
| Distribusi probabilitas | Implementasi sendiri (lgamma, betaInc, erf) | Tanpa dependensi, diverifikasi terhadap SciPy     |
| Grafik                  | SVG buatan sendiri                          | Bundle kecil, ekspor SVG/PNG mudah                |
| Test                    | Vitest                                      | Ekosistem Vite/Astro                              |
| Format kode             | Prettier (+ plugin Astro/Svelte)            | Konsistensi                                       |
| CI                      | GitHub Actions                              | `check`, `test`, `build` otomatis                 |
| Deploy                  | Statis (Cloudflare Pages/Netlify/Vercel)    | Gratis, CDN global                                |

## 6. Prinsip produk

1. **Akurasi di atas segalanya.** Setiap fungsi statistik harus diuji terhadap referensi (SciPy). Hasil yang menyesatkan lebih buruk daripada pesan galat.
2. **Privasi pengguna.** Data tidak meninggalkan peramban. Tidak ada akun, tidak ada analitik pelacakan.
3. **Bahasa Indonesia yang tepat.** Istilah statistik ditampilkan dalam bahasa Indonesia dengan notasi standar; interpretasi ditulis hati-hati (keterkaitan, bukan sebab-akibat).
4. **Transparan.** Rumus yang dipakai ditampilkan; asumsi disebutkan; batasan diakui.
5. **Mobile-first.** Mayoritas mahasiswa mengakses dari ponsel.

## 7. Metrik keberhasilan

| Metrik                 | Target                                  |
| ---------------------- | --------------------------------------- |
| Test suite hijau       | 100% (234 test)                         |
| Build statis sukses    | Semua halaman ter-generate              |
| Akurasi numerik        | Toleransi relatif ≤ 1e-9 terhadap SciPy |
| Bundle JS kalkulator   | < 60 KB gzip                            |
| Lighthouse Performance | > 90                                    |

## 8. Batasan yang diketahui

- Situs ini bukan pengganti software statistik lengkap (R, SPSS, dll.)
- Tidak menguji asumsi regresi secara otomatis (normalitas, homoskedastisitas)
- Interpretasi otomatis adalah pedoman, bukan pengganti penilaian peneliti
- Font dimuat dari Google Fonts (satu-satunya permintaan pihak ketiga)
- Belum ada fitur simpan/muat sesi analisis
