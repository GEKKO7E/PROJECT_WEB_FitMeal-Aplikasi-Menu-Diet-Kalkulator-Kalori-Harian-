<div align="center">

<img src="./assets/images/fitmeal-mascot.jpg" alt="FITMEAL Mascot" width="150" style="border-radius: 28px;" />

# FITMEAL

### _Pemantau Kalori, Nutrisi Harian & Katalog Resep Sehat_

<br />

![React Native](https://img.shields.io/badge/REACT_NATIVE-0.88.1-61DAFB?style=for-the-badge&logo=react&logoColor=white&labelColor=18201d)
![Expo](https://img.shields.io/badge/EXPO-SDK_58-0e2d1f?style=for-the-badge&logo=expo&logoColor=white&labelColor=18201d)
![Expo Router](https://img.shields.io/badge/EXPO_ROUTER-FILE--BASED-2e7d57?style=for-the-badge&logo=expo&logoColor=white&labelColor=18201d)
![TypeScript](https://img.shields.io/badge/TYPESCRIPT-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white&labelColor=18201d)
![Supabase](https://img.shields.io/badge/SUPABASE-AUTH_%26_POSTGRESQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white&labelColor=18201d)
![Firebase](https://img.shields.io/badge/FIREBASE-FCM_V1-f0a93a?style=for-the-badge&logo=firebase&logoColor=white&labelColor=18201d)
![Platform](https://img.shields.io/badge/PLATFORM-ANDROID-2e7d57?style=for-the-badge&logo=android&logoColor=white&labelColor=18201d)

<br />

<!-- Jika nanti ada video demo/presentasi, hapus komentar di bawah dan ganti LINK_VIDEO_KAMU -->
<!--
<a href="LINK_VIDEO_KAMU">
  <img src="https://img.shields.io/badge/VIDEO_DEMO_APLIKASI-dc2626?style=for-the-badge&logo=youtube&logoColor=white" alt="Video Demo" />
</a>
-->

<br /><br />

_“Diet Sehat & Tetap Lezat — Pantau Kalori dan Pola Makan Seimbang dalam Satu Genggaman.”_

</div>

---

## Fitur Utama

- **Autentikasi & Keamanan Pengguna** — Login dan registrasi menggunakan **Supabase Auth** dengan _route guard_ otomatis, desain modern bermaskot FITMEAL, dan toggle lihat/sembunyikan password.
- **Onboarding Pengguna Baru (`/onboarding`)** — 4 slide panduan interaktif yang otomatis tampil sekali saat pengguna pertama kali masuk (tersimpan di `expo-secure-store` / `localStorage`) dan dapat dibuka kembali kapan saja dari menu **Pengaturan**.
- **Pemantau Kalori & Nutrisi Real-Time**
  - Tanggal harian otomatis mengikuti waktu perangkat (format Bahasa Indonesia).
  - Ringkasan kalori & makro (**Karbohidrat, Protein, Lemak**) dimulai dari `0` setiap hari dan terhubung langsung dengan **Jurnal Hari Ini**.
  - Indikator peringatan visual (progress bar merah), getaran (_haptics_), dialog peringatan, dan notifikasi lokal instan saat kalori melewati target `2.100 kkal`.
- **Jurnal Hari Ini & Persistensi Cloud (Supabase)**
  - Catatan makanan dari tombol **`+`** di Beranda maupun dari **Food Snap** tersimpan permanen di tabel `public.meal_logs` (mendukung hapus catatan tanpa _race condition_).
  - Daftar **Menu Favorit** tersimpan permanen di tabel `public.favorite_meals` dan otomatis tersinkronisasi saat kembali ke Beranda.
- **Katalog, Filter Kategori & Detail Menu Sehat** — Rekomendasi resep dari API dengan _filter chip_ kategori dinamis (**Semua**, `Lunch`, `Dinner`, `Snack`, dll.) serta halaman detail nutrisi.
- **Kamera Food Snap (`/camera`)** — Memotret makanan, mengisi nama & estimasi kalori (makro dihitung otomatis), mengunggah foto secara permanen ke **Supabase Storage** (`food-snaps`), mencatat ke **Jurnal Hari Ini**, dan membatalkan pengingat makan aktif.
- **Notifikasi Lokal, Terjadwal & Remote Push**
  - Notifikasi lokal instan saat kalori melebihi target harian.
  - **Pengingat Jadwal Makan Harian Kustom (`/notifications`)** dengan preset cepat (**Sarapan `07:00`**, **Makan Siang `12:00`**, **Makan Malam `19:00`**) serta pemilih jam/menit bebas.
  - Sinkronisasi otomatis `ExponentPushToken` ke tabel `public.push_tokens` Supabase (dilindungi **RLS**). Raw token otomatis **disembunyikan di build rilis** (`__DEV__`).
  - Keamanan pengiriman push melalui **Enhanced Push Security (Access Token)** di Expo Dashboard & kredensial **FCM v1** di EAS.
  - Penanganan siklus hidup notifikasi (_foreground_, _background_, _cold-start_) dan _deep linking_ ke layar tujuan sesuai `data.screen`.
- **Halaman Pengaturan (`/settings`)** — Kartu profil pengguna (avatar inisial, nama, email, target `2.100 kkal`), **Dark Mode / Light Mode** (berlaku di seluruh layar), toggle **Notifikasi FITMEAL**, toggle **Getaran (Haptics)**, akses ke **Kelola Pengingat & Push Token**, **Panduan Penggunaan Aplikasi**, serta tombol **Keluar dari Akun**.

---

## Teknologi yang Digunakan

| Komponen               | Teknologi                                                              |
| ---------------------- | ---------------------------------------------------------------------- |
| Framework Mobile       | Expo (SDK 58) & React Native                                           |
| Bahasa                 | TypeScript                                                             |
| Navigasi & Routing     | Expo Router (_file-based routing_)                                     |
| Autentikasi & Database | Supabase Auth, PostgreSQL (RLS) & Storage (`food-snaps`)               |
| Penyimpanan Lokal      | `expo-secure-store` (mobile) / `localStorage` (web)                    |
| Notifikasi             | `expo-notifications`, `expo-device`, `expo-constants` (FCM v1 via EAS) |
| Fitur Perangkat        | `expo-camera`, `expo-haptics`, `expo-clipboard`                        |
| Build & Distribusi     | EAS Build (`preview` APK) + EAS Environment Variables                  |

---

## Struktur Proyek

```text
assets/images/
├── fitmeal-mascot.jpg         # Maskot FITMEAL (Login, Onboarding, README)
├── icon.png                   # Ikon aplikasi (1024×1024)
├── android-icon-foreground.png# Adaptive icon foreground Android
├── android-icon-background.png# Adaptive icon background Android (#0f1412)
└── splash-icon.png            # Splash screen FITMEAL

src/
├── app/
│   ├── (auth)/
│   │   └── login.tsx          # Halaman login & registrasi bermaskot
│   ├── detail/
│   │   └── [id].tsx           # Halaman detail resep & nutrisi menu
│   ├── _layout.tsx            # Root layout, Auth/Onboarding guard, & listener notifikasi
│   ├── index.tsx              # Beranda (tanggal realtime, kalori, jurnal, filter & menu)
│   ├── onboarding.tsx         # Panduan interaktif pengguna baru (4 slide)
│   ├── catalog.tsx            # Katalog makanan sehat
│   ├── favorites.tsx          # Daftar menu favorit (tersimpan di Supabase)
│   ├── camera.tsx             # Food Snap + upload Supabase Storage & jurnal
│   ├── settings.tsx           # Pengaturan (profil, Dark Mode, notifikasi, haptics, logout)
│   └── notifications.tsx      # Pengingat jadwal makan kustom & push token (dev-only)
├── context/
│   ├── AuthContext.tsx        # State & manajemen sesi Supabase
│   ├── MealLogContext.tsx     # State & sinkronisasi Jurnal Hari Ini ke Supabase
│   └── SettingsContext.tsx    # State tema (Dark Mode), haptics, notifikasi, & onboarding
├── lib/
│   └── notificationService.ts # Pipeline token push, sync Supabase, jadwal, & pembatalan
├── services/
│   ├── mealService.ts         # Fetch resep API & CRUD favorit di Supabase
│   ├── storageService.ts      # Upload foto Food Snap ke Supabase Storage
│   └── supabase.ts            # Konfigurasi klien Supabase
├── styles.ts                  # Gaya dasar antarmuka Beranda
└── types.ts                   # Definisi tipe TypeScript (MealItem, CalorieSummary)
```

---

## Skema Database Supabase (RLS Aktif)

| Tabel / Bucket          | Fungsi                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `public.push_tokens`    | Menyimpan `ExponentPushToken` unik per perangkat (`user_id`, `expo_push_token`, `platform`, `updated_at`). |
| `public.meal_logs`      | Menyimpan catatan makanan & Food Snap harian per tanggal (`log_date`).                                     |
| `public.favorite_meals` | Menyimpan daftar menu favorit milik pengguna (`unique (user_id, meal_id)`).                                |
| Storage `food-snaps`    | Bucket publik untuk menyimpan foto **Food Snap** di folder `{user_id}/...`.                                |

Seluruh tabel dan bucket mengaktifkan **Row Level Security (RLS)** sehingga setiap pengguna hanya dapat mengelola datanya sendiri.

---

## Cara Kerja Aplikasi

### 1. Autentikasi, Onboarding & Proteksi Rute

Saat aplikasi dibuka, `AuthProvider` memeriksa sesi aktif dari Supabase dan `SettingsProvider` memuat preferensi tersimpan. `RouteGuardLayout` di `src/app/_layout.tsx`:

- Mengarahkan pengguna yang belum login ke `/(auth)/login`.
- Mengarahkan pengguna yang sudah login tetapi belum pernah melihat tutorial ke `/onboarding`.
- Mengarahkan pengguna lainnya ke Beranda (`/`).

### 2. Pelacakan Kalori, Food Snap & Jurnal Harian

- Beranda memuat daftar resep dari API dan menyinkronkan status favorit dari Supabase (`useFocusEffect`).
- Pengguna dapat mencatat makanan lewat tombol **`+`** pada menu atau lewat **Food Snap** (`/camera`) dengan mengisi nama makanan dan estimasi kalori.
- Foto Food Snap diunggah ke Supabase Storage (`food-snaps`), datanya disimpan ke `public.meal_logs`, total kalori/makro langsung terbarui, dan pengingat makan aktif dibatalkan otomatis.
- Jika total kalori melampaui target `2.100 kkal`, aplikasi memberi peringatan visual, getaran (_haptics_), alert, dan notifikasi lokal instan (jika aktif di Pengaturan).

### 3. Pengaturan & Tema (Dark / Light Mode)

- `SettingsProvider` mengelola state **Dark Mode**, **Notifikasi FITMEAL**, **Getaran (Haptics)**, dan status onboarding secara global dan menyimpannya ke perangkat (`expo-secure-store` / `localStorage`).
- Seluruh layar aplikasi mengikuti palet warna `colors` dari `SettingsContext` secara konsisten.

### 4. Mekanisme Notifikasi & Keamanan Push

- **Notifikasi Lokal & Terjadwal:** `notificationService.ts` menangani notifikasi kalori berlebih, alarm makan harian berulang (`SchedulableTriggerInputTypes.DAILY`), dan pembatalan pengingat spesifik berdasarkan `notificationId`.
- **Remote Push:** Setelah login di perangkat fisik, token diambil melalui `getExpoPushTokenAsync()` dan otomatis disimpan ke `public.push_tokens` Supabase. Raw token hanya tampil di mode development (`__DEV__`), sedangkan di build produksi otomatis disembunyikan dan pengiriman push dilindungi **Enhanced Push Security (Access Token)**.
- **Perutean Dalam Aplikasi (_Deep Linking_):** `src/app/_layout.tsx` menangani kondisi _Foreground_, _Background/Tap_, dan _Cold Start_, membaca `data.screen`, serta menunda navigasi jika sesi login belum siap.

---

## Lisensi

Proyek ini menggunakan lisensi **MIT License** — lihat berkas [LICENSE](./LICENSE) untuk detail selengkapnya.
