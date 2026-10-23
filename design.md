# Design — STADIM

> Dokumen ini mencatat **apa yang sudah ada** di `src/styles/global.css` dan komponen Astro/Svelte, serta menetapkan **arah desain** untuk halaman kalkulator yang sedang dan akan dibangun.

---

## 1. Prinsip desain

1. **Hasil dulu, hiasan belakangan.** Kalkulator adalah alat kerja; angka dan interpretasi harus paling menonjol.
2. **Tenang dan akademis.** Biru, putih, abu kebiruan (slate). Animasi halus, bukan pameran efek.
3. **Satu layar, satu tugas.** Input → Hitung → Hasil dalam satu alur vertikal; tanpa pindah halaman.
4. **Terbaca di HP.** Mayoritas mahasiswa membuka lewat ponsel; tabel dan grafik harus tetap berguna di 360px.
5. **Transparan.** Rumus dan asumsi dapat dilihat, tidak disembunyikan.

---

## 2. Design token (dari `global.css`)

### 2.1 Warna

| Token                | Nilai                             | Pakai untuk                                       |
| -------------------- | --------------------------------- | ------------------------------------------------- |
| `--primary-blue`     | `#2563EB`                         | Aksi utama, logo, link aktif, titik data grafik   |
| `--primary-hover`    | `#1D4ED8`                         | Hover tombol utama                                |
| `--primary-light`    | `#60A5FA`                         | Gradien teks hero                                 |
| `--primary-50`       | `#EFF6FF`                         | Latar ikon kartu alat                             |
| `--primary-100`      | `#DBEAFE`                         | Ujung gradien hero                                |
| `--bg-gradient-hero` | `135deg, #EFF6FF → #DBEAFE`       | Latar hero dan header halaman                     |
| `--bg-white`         | `#FFFFFF`                         | Latar halaman dan kartu                           |
| `--bg-off-white`     | `#F8FAFC`                         | Section selang-seling, kartu "segera hadir", kode |
| `--text-dark`        | `#0F172A`                         | Judul                                             |
| `--text-medium`      | `#334155`                         | Teks isi                                          |
| `--text-grey`        | `#64748B`                         | Teks sekunder, nav, label sumbu grafik            |
| `--border-color`     | `#E2E8F0`                         | Garis tepi kartu, nav, tabel                      |
| `--border-strong`    | `#CBD5E1`                         | Border putus-putus "segera hadir"                 |
| `--success-bg`       | `#D1FAE5`                         | Badge "Populer" background                        |
| `--success-text`     | `#065F46`                         | Badge "Populer" teks                              |
| `--warning-bg`       | `#FFFBEB`                         | Peringatan (latar)                                |
| `--warning-border`   | `#FCD34D`                         | Peringatan (border)                               |
| `--warning-text`     | `#78350F`                         | Peringatan (teks)                                 |
| `--danger-bg`        | `#FEF2F2`                         | Galat/error (latar)                               |
| `--danger-border`    | `#FCA5A5`                         | Galat/error (border)                              |
| `--danger-text`      | `#7F1D1D`                         | Galat/error (teks)                                |
| `--focus-ring`       | `0 0 0 3px rgb(37 99 235 / 0.35)` | Focus ring aksesibilitas                          |

### 2.2 Tipografi

| Token            | Nilai               | Pakai                      |
| ---------------- | ------------------- | -------------------------- |
| `--font-heading` | Poppins 600/700/800 | Judul, tombol, logo, badge |
| `--font-body`    | Inter 400/500/600   | Isi, tabel, form           |

Skala yang dipakai:

- Hero headline: `clamp(2.5rem, 5vw+1rem, 4rem)`, line-height 1.1
- Section title: `clamp(2rem, 3vw, 2.75rem)`
- Page heading (tool/content): `clamp(1.75rem, 3.5vw, 2.5rem)`
- Subtitle: `1.1rem`
- h3 kartu: `1.35rem`, h4 fitur: `1.2rem`
- Body: `1rem`, line-height `1.65`
- Judul: `letter-spacing: -0.02em`

**Angka dalam tabel hasil:** disarankan `font-variant-numeric: tabular-nums` agar kolom rata.

### 2.3 Bentuk, bayangan, jarak

| Token                          | Nilai                         |
| ------------------------------ | ----------------------------- |
| `--border-radius-md / lg / xl` | 8px / 16px / 24px             |
| `--shadow-sm / md / lg`        | Skala bayangan Tailwind-style |
| `--section-spacing`            | `clamp(60px, 8vw, 100px)`     |
| `--container-width`            | `1200px` (90% width)          |

### 2.4 Animasi

| Nama       | Durasi                  | Kegunaan                    |
| ---------- | ----------------------- | --------------------------- |
| `fadeInUp` | 0.6–0.8s ease-out       | Kartu dan hero muncul       |
| `float`    | 6s ease-in-out infinite | Gambar hero mengambang      |
| `shine`    | 0.75s forwards          | Efek kilau kartu saat hover |

Staggered delay: kartu alat (0.1s, 0.2s, 0.3s), kartu fitur (0.4s–0.7s).

Semua animasi dihormati `prefers-reduced-motion: reduce` — opacity dipaksa 1, animasi dan transisi dimatikan.

---

## 3. Breakpoint responsif

| Breakpoint | Perubahan                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------- |
| `≤ 992px`  | Hero menjadi satu kolom (gambar di atas), teks rata tengah                                  |
| `≤ 768px`  | Hamburger menu mobile, tombol full-width, padding kartu diperkecil, animasi shine dimatikan |

---

## 4. Komponen dan layout

### 4.1 Layout

| Layout              | Kegunaan                          | Fitur                                                                                            |
| ------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------ |
| `BaseLayout`        | Pembungkus semua halaman          | SEO meta, OG/Twitter, canonical, Google Fonts, Navbar, Footer                                    |
| `ToolPageLayout`    | Halaman kalkulator                | Breadcrumb, heading, deskripsi, slot kalkulator, slot konten, JSON-LD (WebApplication + FAQPage) |
| `ContentPageLayout` | Halaman konten (Tentang, Edukasi) | Breadcrumb, heading, deskripsi, slot konten                                                      |

### 4.2 Komponen Astro (beranda)

| Komponen      | Deskripsi                                                                     |
| ------------- | ----------------------------------------------------------------------------- |
| `Navbar`      | Logo, nav-links, hamburger mobile. Kelas `.js` untuk progressive enhancement  |
| `Hero`        | Headline gradien, subheadline, tombol CTA, SVG preview grafik regresi         |
| `ToolCard`    | Kartu alat: ikon, judul, deskripsi, badge "Populer", state active/coming-soon |
| `FeatureCard` | Kartu fitur: ikon lingkaran, judul, deskripsi                                 |
| `Footer`      | Link navigasi, tahun dinamis, copyright                                       |

### 4.3 Komponen Svelte (kalkulator)

| Komponen         | Deskripsi                                                                   |
| ---------------- | --------------------------------------------------------------------------- |
| `RegressionTool` | Controller utama: state, tab input, perhitungan, prediksi, pengaturan       |
| `DataInput`      | Textarea input data, pratinjau angka, tombol data contoh, umpan balik galat |
| `ResultTable`    | Render tabel hasil (ringkasan, koefisien, ANOVA, residual)                  |
| `ScatterChart`   | Menampilkan SVG grafik scatter dari `buildScatterSvg`                       |
| `ExportMenu`     | Menu ekspor: CSV, salin tabel, PNG, SVG                                     |

---

## 5. Tema grafik (scatter plot)

Grafik menggunakan SVG mandiri yang dihasilkan `src/lib/chart/scatter.ts`:

| Elemen        | Spesifikasi                                             |
| ------------- | ------------------------------------------------------- |
| Latar         | Putih (`#FFFFFF`)                                       |
| Titik data    | Lingkaran r=4.5, warna `--primary-blue`, ring putih 2px |
| Garis regresi | 2px, `--primary-blue`, rounded linecap                  |
| Pita CI       | Polygon, warna seri opacity ~10%                        |
| Grid          | Hairline solid, warna `--border-color`                  |
| Label sumbu   | 12px, warna `--text-grey` (bukan warna seri)            |
| Tooltip       | `<title>` per titik: "Titik N: X = ...; Y = ..."        |
| Aksesibilitas | `role="img"`, `<title>`, `<desc>`, `aria-labelledby`    |

---

## 6. Palet status dan umpan balik

| Konteks      | Latar          | Border             | Teks             |
| ------------ | -------------- | ------------------ | ---------------- |
| Sukses/badge | `--success-bg` | —                  | `--success-text` |
| Peringatan   | `--warning-bg` | `--warning-border` | `--warning-text` |
| Galat/error  | `--danger-bg`  | `--danger-border`  | `--danger-text`  |

---

## 7. Panduan untuk kalkulator baru

Kalkulator baru harus mengikuti pola visual yang sama:

1. Gunakan `ToolPageLayout` dengan breadcrumb dan deskripsi.
2. Kalkulator sebagai island Svelte (`client:load`).
3. Alur: input data → tombol "Hitung" → hasil (tabel + grafik + interpretasi).
4. Warna dan token dari `global.css`; jangan menulis warna langsung.
5. Scatter plot / grafik memakai theme dari `src/lib/chart/scatter.ts`.
6. Konten penjelasan (rumus, cara baca, asumsi, FAQ) di slot `content`.
