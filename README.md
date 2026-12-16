# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Integrasi Flowera API (auth)
URL API: https://github.com/AhmadFahmy021/flowera-api-mobile


Register & login app ini memakai backend NestJS `flowera-api` (repo terpisah).
Tidak ada data auth palsu/mock di dalam app.

### Menjalankan

1. Jalankan backend Flowera API di port 3000.
2. Atur base URL lewat `.env`:

   ```bash
   EXPO_PUBLIC_API_BASE_URL=http://localhost:3000
   ```

   - Android emulator: `http://10.0.2.2:3000` (localhost emulator ≠ localhost host)
   - Perangkat fisik: `http://<IP-LAN-komputer>:3000`
3. Untuk **web**, backend hanya mengizinkan CORS dari `http://localhost:3001`
   (`flowera-api/src/main.ts`), jadi jalankan:

   ```bash
   npx expo start --web --port 3001
   ```

### Endpoint yang dipakai

| Aksi     | Endpoint                 | Body                                          | Response ringkas                              |
| -------- | ------------------------ | --------------------------------------------- | --------------------------------------------- |
| Register | `POST /api/auth/register` | `name`, `phone_number`, `email`, `password`  | `201 { status, message, accessToken, refreshToken }` |
| Login    | `POST /api/auth/login`    | `email`, `password`                           | `200 { status, message, accessToken, refreshToken }` |
| Profil   | `GET /api/auth/me`        | — (cookie)                                    | `200 { id, name, email, avatar, roles }`      |
| Logout   | `POST /api/auth/logout`   | — (cookie)                                    | `200 { message }`                             |

- Base URL + header auth terpusat di `src/data/api/client.ts` (axios); endpoint
  dan pemetaan response → model UI ada di `src/data/api/auth-api.ts`.
- Pesan error backend (`{ message, statusCode }`) dipetakan ke teks ramah user
  di `src/data/api/errors.ts`; detail teknis hanya masuk console.
- Session (accessToken + refreshToken + profil) disimpan lewat
  `expo-secure-store` di `src/auth/session-storage.ts`; password tidak pernah
  disimpan.
- Register sukses → redirect ke `/login` (sesi otomatis dari backend langsung
  dibuang lewat `/auth/logout`).

### Catatan: `POST /api/auth/refresh` bermasalah di backend

Saat integrasi ini diuji, `POST /api/auth/refresh` **selalu** membalas
`403 {"message":"Refresh token tidak valid"}` walaupun refresh token yang
dikirim identik dengan cookie hasil login dan cocok dengan hash di database
(`bcrypt.compare` = `true`). Artinya token diterima (bukan 401), tetapi
perbandingan di handler `AuthService.refreshToken` gagal. Karena itu app tidak
memasang auto-refresh: access token berlaku 15 menit, setelah itu user diminta
login ulang. Perbaikannya ada di repo `flowera-api`, bukan di sini.

## Kamera foto profil

Setelah login, tab **Profile** menampilkan tombol **Ambil Foto / Ganti Foto**.
Guest hanya melihat tombol **Masuk / Daftar**; tombol kamera dan badge avatar
sengaja disembunyikan sampai sesi aktif.

1. Modal kamera meminta izin akses kamera dulu (`expo-camera`).
2. Setelah foto dijepret, pilih **Simpan Foto**:
   - file disalin ke `Paths.document/profile-photos` (`expo-file-system`)
     sehingga tetap ada setelah app ditutup;
   - salinan dimasukkan ke galeri perangkat (`expo-media-library`,
     best-effort — kalau izin galeri ditolak, foto tetap tersimpan di app).
3. Foto disimpan per akun (`photo-<userId>-<timestamp>.jpg`) dan hanya
   ditampilkan untuk user yang membuatnya; avatar dari `GET /auth/me` hanya
   fallback.

Di **web** tidak ada file system native/galeri, jadi foto hanya bertahan
selama sesi (lihat `src/profile/photo-storage.web.ts`). Izin dan pesan
kamera/galeri diatur lewat plugin `expo-camera` dan `expo-media-library` di
`app.json`; mengubahnya membutuhkan rebuild dev client / prebuild.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
