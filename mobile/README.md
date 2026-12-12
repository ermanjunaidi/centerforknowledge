# Ckigroup Mobile (Android / Kotlin)

Client Android native (Kotlin + Jetpack Compose) untuk app **Ckigroup**.
Dibuat otomatis oleh `run.sh` menu 16; web app tetap yang utama, mobile
memakai API yang sama.

| Item | Nilai |
|---|---|
| Package / applicationId | `org.ckigroup.mobile` |
| API base URL | `https://api.ckigroup.org` |
| Web app | `https://ckigroup.org` |
| Auth | JWT `Authorization: Bearer <token>` dari `/api/auth/login` |
| Login Google | tidak aktif |

## Struktur

```
mobile/
├── app/src/main/java/.../MainActivity.kt      # entry point
├── app/src/main/java/.../data/ApiClient.kt     # OkHttp + JSON + Bearer token
├── app/src/main/java/.../data/AuthStore.kt     # token di EncryptedSharedPreferences
├── app/src/main/java/.../data/GoogleSignIn.kt  # ID token via Credential Manager
├── app/src/main/java/.../ui/LoginScreen.kt     # login (padanan LoginPage web)
├── app/src/main/java/.../ui/HomeScreen.kt      # bottom nav, data, profil
├── app/src/main/java/.../ui/Components.kt      # kartu, input, tombol, banner
└── app/src/main/java/.../ui/theme/Theme.kt     # warna dari index.css web
```

## Build APK

**Cara 1 — terminal (JDK 17+ dan Android SDK diperlukan):**

```bash
cd mobile
echo "sdk.dir=$HOME/Android/Sdk" > local.properties
./gradlew assembleDebug
# APK: app/build/outputs/apk/debug/app-debug.apk
```

Atau dari manager: `bash run.sh` → menu 16 → 4 (build debug).

**Cara 2 — Android Studio:** buka folder `mobile/` ini, tunggu Gradle sync,
lalu Run ▶ (emulator/HP) atau Build → Build APK(s).

Rilis Play Store (AAB):

```bash
./gradlew bundleRelease     # app/build/outputs/bundle/release/app-release.aab
```

## Signing (Play Store)

1. Buat keystore **di luar repo**:
   `keytool -genkey -v -keystore ~/keys/Ckigroup.jks -keyalg RSA -keysize 2048 -validity 10000 -alias Ckigroup`
2. Buat `mobile/keystore.properties` (sudah di-.gitignore):
   ```properties
   storeFile=/home/USER/keys/Ckigroup.jks
   storePassword=...
   keyAlias=Ckigroup
   keyPassword=...
   ```
3. Tambahkan `signingConfigs` di `app/build.gradle.kts` lalu rujuk di
   `buildTypes.release`. Simpan keystore + password — kehilangannya berarti
   tidak bisa update app di Play Store.
4. Naikkan `versionCode` setiap upload.

## Jaringan (HP di Wi-Fi / data seluler)

`data/ApiClient.kt` memanggil API publik `https://api.ckigroup.org`, jadi HP bisa
berada di jaringan mana pun (bukan hanya Wi-Fi yang sama dengan server).
Penanganan yang sudah ada:

- Semua request jalan di `Dispatchers.IO`, timeout connect 15s / read-write
  20s / total 40s per panggilan.
- GET dicoba ulang maksimal 3x, POST maksimal 2x (jeda 600ms lalu 1200ms),
  hanya untuk kegagalan sebelum server menjawab.
- Kegagalan koneksi tampil sebagai pesan Indonesia ("Tidak ada koneksi
  internet...", "Server terlalu lama merespons..."), bukan exception mentah.
- Tab Data punya tombol **Coba lagi** kalau pemuatan gagal.

Kalau domain/API URL berubah, APK lama tetap menunjuk alamat lama — jalankan
menu 16 (mode refresh) lalu build ulang.

## Menyesuaikan tampilan dengan web

- Warna, radius, dan dark mode sudah disalin dari `frontend/src/index.css`
  ke `ui/theme/Theme.kt`. Kalau tema web berubah, jalankan ulang menu 16
  (mode refresh) agar file itu di-generate ulang.
- Login, kartu, dan input memakai komponen yang sama dengan shadcn:
  `ui/Components.kt` (AppCard, LabeledField, PrimaryButton, ErrorBanner).
- Web memakai sidebar; mobile memakai bottom navigation di `HomeScreen.kt`.
  Samakan daftar tab dengan menu sidebar yang benar-benar dipakai di lapangan.
- Tab **Profil** sudah berisi ubah password sendiri (`PUT /api/auth/password`),
  versi aplikasi, alamat server, dan tombol keluar dengan konfirmasi.
  Tab **Data** memuat daftar pengguna dan bisa dicari nama/email/telepon.

## Login Google (native)

Tombol **Masuk dengan Google** / **Daftar dengan Google** muncul kalau app ini
punya `GOOGLE_CLIENT_ID`. App memakai Credential Manager untuk mengambil
**ID token**; backend memverifikasinya (audience, issuer, email terverifikasi)
di `POST /api/auth/google/token` lalu menerbitkan JWT yang sama dengan login
password. App tidak pernah menerima password Google.

Siapkan di Google Cloud Console (proyek OAuth yang sama dengan web):

1. APIs & Services → Credentials → **Create OAuth client ID** → **Android**.
2. Package name: `org.ckigroup.mobile`.
3. SHA-1 keystore yang dipakai build (debug dan/atau rilis):
   `keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android`
4. Isi `GOOGLE_CLIENT_ID` di `backend/.env` dan `backend/.env.production`,
   lalu jalankan ulang `run.sh` menu 16 (mode refresh) supaya nilainya masuk
   ke `BuildConfig.GOOGLE_CLIENT_ID` dan build ulang APK/AAB.

Kalau `GOOGLE_CLIENT_ID` kosong, tombol Google disembunyikan dan login
password tetap berjalan. Untuk Play Store, tambahkan juga SHA-1 dari
**Play App Signing** (App integrity di Play Console).

## Catatan

- Tidak perlu ubah `ALLOWED_ORIGINS`: aturan CORS hanya berlaku di browser,
  request native tidak mengirim Origin.
- Backend saat ini menerbitkan token 24 jam tanpa refresh token; untuk sesi
  panjang perlu endpoint refresh di backend.
