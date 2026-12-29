# Flowera Mobile

Flowera adalah marketplace buket bunga untuk Android dan web. Pembeli sering ragu
memesan bunga secara online karena tidak tahu hasil rangkaiannya. Di Flowera, penjual
mengirim foto hasil rangkaian dulu, lalu pembeli menyetujui atau menolaknya dengan
catatan sebelum buket dikirim.

Aplikasi ini dipakai oleh pembeli buket, pemilik toko bunga, dan admin. Dibuat untuk
mata kuliah Pemrograman Mobile, Universitas Muhammadiyah Malang.

## Tampilan

| Beranda | Detail produk | Checkout dan booking |
|---|---|---|
| ![Beranda](docs/screenshots/beranda.jpg) | ![Detail produk](docs/screenshots/produk.jpg) | ![Checkout](docs/screenshots/checkout.jpg) |

| Pesanan pembeli | Pesanan masuk | Panel admin |
|---|---|---|
| ![Pesanan pembeli](docs/screenshots/pesanan.jpg) | ![Pesanan masuk](docs/screenshots/penjual.jpg) | ![Panel admin](docs/screenshots/admin.jpg) |

Tangkapan layar memakai data contoh.

## Tech Stack

- **Aplikasi:** React Native 0.88, Expo SDK 58, Expo Router, TypeScript
- **Backend:** REST API NestJS dan TypeORM ([flowera-api-mobile](https://github.com/AhmadFahmy021/flowera-api-mobile))
- **Database:** PostgreSQL di Supabase
- **Pembayaran:** QRIS lewat Midtrans Sandbox
- **Peta:** OpenStreetMap

## Akun Demo

| Peran | Email | Password |
|---|---|---|
| Pembeli | `pembeli.demo@flowera.id` | `12345678` |
| Penjual | `penjual.demo@flowera.id` | `12345678` |
| Admin | `admin.demo@flowera.id` | `12345678` |

Beranda dan detail produk bisa dibuka tanpa login.

## Fitur Utama

1. **Autentikasi dan profil:** daftar, masuk, ubah password, serta foto profil dari kamera atau galeri.
2. **Katalog:** pencarian, kategori, varian, dan add-on seperti kartu ucapan.
3. **Keranjang dan checkout:** alamat lewat peta atau lokasi perangkat, serta ongkir per kurir.
4. **Pembayaran QRIS:** kode QR bisa diunduh, dan status pembayarannya bisa dicek dari aplikasi.
5. **Booking tanggal:** buket dipesan untuk tanggal acara, lengkap dengan jadwal mulai merangkai.
6. **Persetujuan foto hasil:** pembeli menyetujui atau menolak foto dengan catatan.
7. **Notifikasi status pesanan** untuk pembeli dan penjual di aplikasi Android.
8. **Seller Center:** ringkasan penjualan, produk, varian, serta pesanan dengan filter status.
9. **Panel admin:** pengguna, penjual, kategori, dan semua pesanan.

## Cara Menjalankan Lokal

Butuh Node.js versi LTS dan npm.

1. Salin konfigurasi:

   ```bash
   cp .env.example .env
   ```

2. Pasang dependency:

   ```bash
   npm install
   ```

3. Jalankan aplikasi:

   ```bash
   npx expo start --go
   ```

   Pindai kode QR dengan Expo Go, atau tekan `w` untuk membuka versi web.

Data tidak perlu di-seed karena `.env.example` mengarah ke API publik Flowera. Untuk
memakai backend sendiri, ubah `EXPO_PUBLIC_API_URL` di `.env`, lalu mulai ulang Metro
dengan `npx expo start -c`.

Notifikasi status pesanan tidak berjalan di Expo Go Android maupun web.

## Rilis APK

Unduh `app.apk` versi terbaru di halaman
[GitHub Releases](https://github.com/Machobotak/flowera-mobile/releases).

Untuk membuat berkas rilis sendiri:

```bash
npx eas-cli@latest build -p android --profile preview
npx expo export --platform web
```

Perintah pertama menghasilkan APK. Perintah kedua menghasilkan folder `dist/` untuk
`web-dist.zip`. Untuk menerbitkan keduanya sekaligus, jalankan workflow **Rilis** di tab
Actions dengan tautan APK dari EAS.

## Video Marketing

- Instagram: <https://www.instagram.com/p/DhHvO0fBH3C/>

<details>
<summary>Catatan pengembang</summary>

- Akses API terpusat di `src/data/api/client.ts`. Access token berlaku 15 menit dan
  diperpanjang otomatis lewat `POST /auth/refresh`.
- Aturan booking berasal dari server (`checkout-preview`). Tanggal paling cepat adalah
  hari ini ditambah lama kirim kurir dan waktu merangkai.
- Notifikasi pesanan: `src/notifications/`. Kunci service account Firebase diunggah
  lewat `npx eas-cli@latest credentials` dan **tidak boleh** di-commit.
- `google-services.json` tidak disimpan di repo. Untuk build Android, unduh dari Firebase
  Console (aplikasi `com.flowera.mobile`) dan taruh di folder utama proyek.
- Di web, foto profil hasil kamera hanya bertahan selama sesi.

</details>
