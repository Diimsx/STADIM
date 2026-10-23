---
title: 'Korelasi Pearson vs Regresi Linear: Perbedaan Makna dan Kapan Menggunakannya'
description: 'Pahami perbedaan mendasar antara analisis asosiasi korelasi Pearson dan pemodelan prediktif regresi linear sederhana, serta hindari jebakan korelasi semu.'
publishedDate: '2026-10-22'
author: 'Tim STADIM'
order: 2
tags: ['Korelasi', 'Regresi Linear', 'Pemodelan']
relatedTool: 'Kalkulator Regresi Linear Sederhana'
relatedToolUrl: '/regresi-linear'
---

Banyak peneliti pemula menganggap **analisis korelasi** dan **regresi linear** adalah dua hal yang sama hanya karena keduanya sering digunakan secara bersamaan untuk meneliti dua variabel kontinu. Keduanya memang berakar pada kovariansi matematis yang serupa, namun tujuan, interpretasi, dan filosofi penggunaannya sangatlah berbeda.

Memahami perbedaan kedua metode ini sangat penting agar Anda tidak salah memilih metode analisis dalam penyusunan tugas akhir maupun laporan riset.

---

## 1. Analisis Korelasi Pearson ($r$)

**Korelasi Pearson ($r$)** digunakan untuk mengukur **kekuatan** dan **arah** hubungan linear antara dua variabel numerik.

### Rumus Matematis:

$$r = \frac{\sum (X - \bar{X})(Y - \bar{Y})}{\sqrt{\sum (X - \bar{X})^2 \sum (Y - \bar{Y})^2}}$$

### Karakteristik Kunci Korelasi:

1. **Bersifat Simetris:** Korelasi antara $X$ dan $Y$ bernilai sama persis dengan korelasi antara $Y$ dan $X$ ($r_{xy} = r_{yx}$). Tidak ada pembedaan mana variabel sebab dan mana variabel akibat.
2. **Rentang Nilai:** Selalu berada di antara $-1 \le r \le +1$.
   - $r = +1$: Hubungan linear positif sempurna.
   - $r = -1$: Hubungan linear negatif sempurna.
   - $r = 0$: Tidak ada hubungan linear sama sekali.
3. **Bebas Satuan (_Unitless_):** Nilai $r$ tidak memiliki satuan fisik, sehingga Anda dapat membandingkan korelasi antara tinggi badan dan berat badan dengan korelasi antara usia dan tekanan darah secara setara.

---

## 2. Analisis Regresi Linear Sederhana

Jika korelasi hanya bertanya _"Apakah kedua variabel ini bergerak bersamaan?"_, maka **regresi linear** bertanya _"Seberapa besar variabel Y berubah jika variabel X berubah sebesar 1 satuan, dan bagaimana rumus untuk memprediksi Y?"_.

### Model Matematika:

$$Y = \beta_0 + \beta_1 X + \epsilon$$

Dengan estimasi sampel kuadrat terkecil (_Ordinary Least Squares_ / OLS):
$$\hat{Y} = b_0 + b_1 X$$

Di mana:

- $\hat{Y}$: Nilai prediksi variabel terikat (_dependent variable_ / respon).
- $X$: Nilai variabel bebas (_independent variable_ / prediktor).
- $b_0$: Intersep, titik potong sumbu Y saat $X = 0$.
- $b_1$: Kemiringan garis (_slope_), yaitu perubahan rata-rata $Y$ per satuan $X$:
  $$b_1 = \frac{\sum (X - \bar{X})(Y - \bar{Y})}{\sum (X - \bar{X})^2} = r \cdot \frac{s_y}{s_x}$$

### Karakteristik Kunci Regresi:

1. **Bersifat Asimetris:** Hubungan satu arah. Menukar posisi $X$ dan $Y$ akan menghasilkan garis persamaan regresi yang sama sekali berbeda ($\hat{X} \neq b_0 + b_1 Y$).
2. **Memiliki Satuan:** Kemiringan $b_1$ memiliki satuan fisik $\frac{\text{satuan } Y}{\text{satuan } X}$ (misalnya: kg/cm atau rupiah/jam).
3. **Berorientasi Prediksi:** Memungkinkan ekstrapolasi dan estimasi nilai masa depan berdasarkan nilai prediktor.

---

## 3. Koefisien Determinasi ($R^2$)

Hubungan paling erat antara korelasi dan regresi linear sederhana terletak pada **Koefisien Determinasi ($R^2$)**. Pada regresi linear satu prediktor:

$$R^2 = r^2$$

Jika korelasi antara lama belajar ($X$) dan nilai ujian ($Y$) adalah $r = 0{,}80$, maka $R^2 = 0{,}80^2 = 0{,}64$ atau $64\%$.

Artinya: **64% variasi nilai ujian siswa dapat dijelaskan oleh variasi lama waktu belajar** melalui model garis lurus regresi, sedangkan sisanya (36%) dipengaruhi oleh faktor lain di luar model (seperti bakat awal, kualitas istirahat, atau faktor kelelahan).

---

## 4. Tabel Perbandingan Cepat

| Dimensi            | Korelasi Pearson ($r$)                  | Regresi Linear Sederhana                                 |
| :----------------- | :-------------------------------------- | :------------------------------------------------------- |
| **Tujuan Utama**   | Mengukur derajat keterikatan/asosiasi   | Memodelkan dan memprediksi nilai $Y$ dari $X$            |
| **Peran Variabel** | Setara / tanpa variabel tergantung      | Jelas: Prediktor ($X$) $\rightarrow$ Respon ($Y$)        |
| **Arah Hubungan**  | Dua arah / simetris ($r_{xy} = r_{yx}$) | Satu arah / asimetris                                    |
| **Output Utama**   | Koefisien korelasi ($r$)                | Persamaan garis ($\hat{Y} = b_0 + b_1 X$), $R^2$, ANOVA  |
| **Satuan Ukuran**  | Tanpa satuan (skala $-1$ sampai $+1$)   | Memiliki satuan sesuai variabel fisik                    |
| **Visualisasi**    | Titik-titik _Scatter Plot_              | Garis lurus tren kuadrat terkecil di atas _Scatter Plot_ |

---

## 5. Ingat: Korelasi Bukan Berarti Sebab-Akibat!

Satu prinsip etika paling fundamental dalam statistika adalah:

> _"Correlation does not imply causation" (Korelasi tidak membuktikan hubungan sebab-akibat)._

Meskipun nilai $r$ sangat tinggi dan nilai-$p < 0{,}001$, Anda tidak boleh langsung menyimpulkan bahwa $X$ menyebabkan $Y$. Terdapat beberapa kemungkinan lain:

1. **Korelasi Semu (_Spurious Correlation_):** Penjualan es krim dan kasus serangan hiu memiliki korelasi positif tinggi di pantai. Apakah makan es krim memancing hiu? Tentu tidak. Keduanya dipengaruhi oleh variabel pengganggu (_confounding variable_): **musim panas**, di mana orang lebih banyak makan es krim dan lebih banyak berenang di laut.
2. **Kausalitas Terbalik (_Reverse Causality_):** Apakah kebahagiaan menyebabkan tingginya produktivitas, ataukah produktivitas tinggi yang membuat seseorang bahagia?
3. **Faktor Kebetulan Sampling:** Dua variabel yang tidak berhubungan bisa saja tampak berkorelasi dalam sampel kecil hanya karena kebetulan acak.

Hanya **eksperimen terkontrol acak (_Randomized Controlled Trial_ / RCT)** dengan manipulasi variabel bebas dan isolasi variabel luar yang dapat membuktikan hubungan sebab-akibat sejati.
