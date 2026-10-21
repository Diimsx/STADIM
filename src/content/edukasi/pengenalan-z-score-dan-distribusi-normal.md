---
title: 'Pengenalan Skor Baku (Z-Score) dan Distribusi Normal Standar'
description: 'Pelajari konsep standarisasi data, pembacaan persentil kurva lonceng normal, aturan empiris 68-95-99,7, serta aplikasi Z-score dalam evaluasi dan penelitian.'
publishedDate: '2026-10-22'
author: 'Tim STADIM'
order: 5
tags: ['Z-Score', 'Distribusi Normal', 'Standarisasi Data']
relatedTool: 'Kalkulator Z-Score'
relatedToolUrl: '/z-score'
---

Bayangkan dua orang mahasiswa, Budi dan Siti, mengambil dua mata kuliah yang berbeda di universitas mereka:

- Budi mendapat nilai **75** pada ujian Matematika Lanjut (di mana rata-rata kelas adalah 65 dengan simpangan baku 10).
- Siti mendapat nilai **82** pada ujian Psikologi Sosial (di mana rata-rata kelas adalah 80 dengan simpangan baku 2).

Sekilas, angka 82 milik Siti terlihat lebih tinggi dari angka 75 milik Budi. Namun, siapakah yang sebenarnya memiliki performa akademis yang lebih unggul dibandingkan teman-teman sekelasnya?

Kita tidak dapat membandingkan angka 75 dan 82 secara langsung karena skala penilaian, tingkat kesulitan soal, dan sebaran nilai di kedua kelas tersebut sangat berbeda. Untuk menyelesaikan dilema ini, kita memerlukan alat standarisasi universal: **Skor Baku (_Z-Score_)**.

---

## 1. Rumus dan Makna Matematis Skor Z

Skor Z mentransformasikan nilai mentah $X$ dari skala aslinya ke dalam satuan **simpangan baku (standar deviasi)** dari nilai rata-rata populasinya:

$$Z = \frac{X - \mu}{\sigma}$$

Di mana:

- $X$: Nilai mentah yang diamati.
- $\mu$: Rata-rata populasi (_mean_).
- $\sigma$: Simpangan baku populasi (_standard deviation_).

### Menghitung Kasus Budi dan Siti:

- **Z-Score Budi:**
  $$Z_{\text{Budi}} = \frac{75 - 65}{10} = \frac{10}{10} = +1{,}00$$
  Nilai Budi berada tepat **$1{,}00$ standar deviasi di atas rata-rata** kelasnya.
- **Z-Score Siti:**
  $$Z_{\text{Siti}} = \frac{82 - 80}{2} = \frac{2}{2} = +1{,}00$$
  Nilai Siti juga berada tepat **$1{,}00$ standar deviasi di atas rata-rata** kelasnya.

Secara relatif terhadap rekan sekelas mereka, **prestasi Budi dan Siti ternyata identik sempurna!** Keduanya menempati posisi relatif yang sama dalam distribusi nilai masing-masing.

---

## 2. Karakteristik Distribusi Normal Standar $\mathcal{N}(0, 1)$

Ketika sekumpulan data yang berdistribusi normal diubah seluruhnya menjadi nilai Z, distribusi baru tersebut dinamakan **Distribusi Normal Standar**:

- Memiliki nilai rata-rata tepat $\mu = 0$.
- Memiliki simpangan baku tepat $\sigma = 1$.
- Berbentuk simetris menyerupai lonceng (Kurva Lonceng Gauss / _Bell Curve_).
- Luas total seluruh area di bawah kurva probabilitas adalah tepat $1$ (atau $100\%$).

Fungsi kerapatan probabilitas (_Probability Density Function_ / PDF) kurva normal standar dirumuskan sebagai:

$$\phi(z) = \frac{1}{\sqrt{2\pi}} e^{-\frac{z^2}{2}}$$

Dan probabilitas kumulatif dari ekor kiri hingga nilai $z$ tertentu (_Cumulative Distribution Function_ / CDF) dihitung melalui integral:

$$P(Z \le z) = \Phi(z) = \int_{-\infty}^{z} \frac{1}{\sqrt{2\pi}} e^{-\frac{t^2}{2}} dt$$

---

## 3. Aturan Empiris Statistika: Aturan 68 – 95 – 99,7

Pada data yang terdistribusi normal, proporsi data yang berada di sekitar rata-rata selalu mengikuti pola matematis yang konstan:

1. **Sekitar 68,27%** data berada di antara $Z = -1$ dan $Z = +1$ ($\mu \pm 1\sigma$).
2. **Sekitar 95,45%** data berada di antara $Z = -2$ dan $Z = +2$ ($\mu \pm 2\sigma$).
3. **Sekitar 99,73%** data berada di antara $Z = -3$ dan $Z = +3$ ($\mu \pm 3\sigma$).

Hanya ada sekitar **$0{,}27\%$** data yang bernilai lebih ekstrim dari $\pm 3\sigma$. Oleh karena itu, dalam banyak analisis data, nilai $|Z| > 3$ sering dijadikan kriteria ambang untuk mendeteksi **pencilan (_outlier_) ekstrim**.

---

## 4. Cara Membaca Persentil dari Skor Z

Salah satu fungsi paling praktis dari Skor Z adalah mengubah skor ujian menjadi **peringkat persentil**:

- **$Z = 0{,}00$:** Berada tepat di tengah kurva. Persentil ke-50% (lebih tinggi dari 50% populasi).
- **$Z = +1{,}00$:** Memotong area sebesar $0{,}8413$. Artinya, individu tersebut berada di persentil ke-**84,13%** (mengungguli sekitar 84% peserta tes lainnya).
- **$Z = +1{,}96$:** Nilai kritis pengujian hipotesis pada taraf $\alpha = 0{,}05$. Memotong $97{,}5\%$ area kurva dari kiri (tersisa $2{,}5\%$ di ekor kanan).
- **$Z = +2{,}33$:** Berada di persentil ke-**99%** (hanya 1% populasi yang lebih tinggi).
- **$Z = -1{,}645$:** Berada di persentil ke-**5%** (5% terbawah).

---

## 5. Menghitung Balik: Fungsi Invers Persentil

Terkadang kita tidak ingin mencari Z dari $X$, melainkan sebaliknya: kita ingin mengetahui berapa nilai mentah $X$ minimum agar seseorang bisa masuk kuota persentil tertentu.

Misalnya: Sebuah universitas hanya menerima pelamar yang nilainya masuk dalam **5% teratas** pada tes potensi akademik ($\mu = 500$, $\sigma = 100$). Berapa nilai $X$ yang harus dicapai?

1. Masuk 5% teratas berarti berada pada persentil ke-$95\%$ ($P = 0{,}95$).
2. Dari tabel fungsi invers normal standar:
   $$Z_{\text{kritis}} = \Phi^{-1}(0{,}95) \approx +1{,}645$$
3. Hitung balik nilai mentah $X$:
   $$X = \mu + Z \cdot \sigma = 500 + (1{,}645 \cdot 100) = 664{,}5$$

Pelamar harus meraih nilai minimal **665** untuk dinyatakan lolos seleksi.
