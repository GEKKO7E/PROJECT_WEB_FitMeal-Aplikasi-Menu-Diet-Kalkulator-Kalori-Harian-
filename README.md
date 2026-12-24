# FITMEAL 🥗

**FITMEAL** adalah aplikasi mobile pemantau kalori, nutrisi harian, dan katalog resep sehat berbasis **React Native (Expo)** yang mendukung pola makan sehat yang konsisten dan seimbang (*"Diet Sehat & Tetap Lezat"*).

> **Catatan:** Panduan instalasi lengkap dan **cara penggunaan** untuk versi aplikasi yang dapat diunduh akan dilengkapi setelah rilis final.

---

## Fitur Utama

- **Autentikasi & Keamanan Pengguna** — Login dan registrasi menggunakan **Supabase Auth** dengan *route guard* otomatis, tampilan modern bermaskot FITMEAL (`assets/images/fitmeal-mascot.jpg`), dan tombol lihat/sembunyikan password.
- **Onboarding Pengguna Baru (`/onboarding`)** — 4 slide panduan interaktif yang otomatis tampil sekali saat pengguna pertama kali masuk (tersimpan di `expo-secure-store` / `localStorage`) dan dapat dibuka kembali kapan saja dari menu **Pengaturan**.
- **Pemantau Kalori & Nutrisi Real-Time**
  - Tanggal harian otomatis mengikuti waktu perangkat (format Bahasa Indonesia).
  - Ringkasan kalori & makro (**Karbohidrat, Protein, Lemak**) dimulai dari `0` setiap hari dan terhubung langsung dengan **Jurnal Hari Ini**.
  - Indikator peringatan visual (progress bar merah), getaran (*haptics*), dialog peringatan, dan notifikasi lokal instan saat kalori melewati target `2.100 kkal`.
- **Jurnal Hari Ini & Persistensi Cloud (Supabase)**
  - Catatan makanan dari tombol `+` di Beranda maupun dari **Food Snap** tersimpan permanen di tabel `public.meal_logs` (dengan dukungan hapus catatan).
  - Daftar **Menu Favorit** tersimpan permanen di tabel `public.favorite_meals`.
- **Katalog, Filter Kategori & Detail Menu Sehat** — Daftar rekomendasi resep dari API dengan *filter chip* kategori dinamis (**Semua**, `Lunch`, `Dinner`, `Snack`, dll.) serta halaman detail nutrisi.
- **Kamera Food Snap (`/camera`)** — Memotret makanan, mengisi nama & estimasi kalori (makro dihitung otomatis), lalu langsung menyimpannya ke **Jurnal Hari Ini**, membatalkan pengingat makan aktif, dan mengecek batas kalori harian.
- **Notifikasi Lokal, Terjadwal & Remote Push**
  - Notifikasi lokal instan saat kalori melebihi target harian.
  - **Pengingat Jadwal Makan Harian Kustom (`/notifications`)** dengan preset cepat (**Sarapan `07:00`**, **Makan Siang `12:00`**, **Makan Malam `19:00`**) serta pemilih jam/menit bebas (`00–23`, kelipatan 5 menit).
  - Pembatalan otomatis pengingat makan aktif saat pengguna sudah mencatat makanan.
  - Sinkronisasi otomatis `ExponentPushToken` ke tabel `public.push_tokens` Supabase (dilindungi **RLS**). Tampilan raw token otomatis **disembunyikan di build produksi** (`__DEV__`).
  - Keamanan pengiriman push melalui **Enhanced Push Security (Access Token)** di Expo Dashboard & kredensial **FCM v1** di EAS.
  - Penanganan siklus hidup notifikasi (*foreground*, *background*, *cold-start*) dan *deep linking* ke layar tujuan sesuai `data.screen`.
- **Halaman Pengaturan (`/settings`)** — Kartu profil pengguna (avatar inisial, nama, email, target `2.100 kkal`), toggle **Dark Mode / Light Mode** (berlaku di seluruh layar), toggle **Notifikasi FITMEAL**, toggle **Getaran (Haptics)**, akses ke **Kelola Pengingat & Push Token**, **Panduan Penggunaan Aplikasi**, serta tombol **Keluar dari Akun**.

---

## Teknologi yang Digunakan

| Komponen | Teknologi |
| --- | --- |
| Framework Mobile | Expo (SDK 58) & React Native |
| Bahasa | TypeScript |
| Navigasi & Routing | Expo Router (*file-based routing*) |
| Autentikasi & Database | Supabase Auth & PostgreSQL + RLS (`@supabase/supabase-js`) |
| Penyimpanan Lokal | `expo-secure-store` (mobile) / `localStorage` (web) |
| Notifikasi | `expo-notifications`, `expo-device`, `expo-constants` (FCM v1 via EAS) |
| Fitur Perangkat | `expo-camera`, `expo-haptics`, `expo-clipboard` |
| Build & Distribusi | EAS Build (`development` & `preview` APK) + EAS Environment Variables |

---

## Struktur Proyek

```text
assets/images/
└── fitmeal-mascot.jpg         # Maskot FITMEAL (Login & Onboarding)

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
│   ├── camera.tsx             # Food Snap + form pencatatan kalori ke jurnal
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
│   └── supabase.ts            # Konfigurasi klien Supabase
├── styles.ts                  # Gaya dasar antarmuka Beranda
└── types.ts                   # Definisi tipe TypeScript (MealItem, CalorieSummary)
```

---

## Skema Database Supabase (RLS Aktif)

| Tabel | Fungsi |
| --- | --- |
| `public.push_tokens` | Menyimpan `ExponentPushToken` unik per perangkat (`user_id`, `expo_push_token`, `platform`, `updated_at`). |
| `public.meal_logs` | Menyimpan catatan makanan & Food Snap harian per tanggal (`log_date`). |
| `public.favorite_meals` | Menyimpan daftar menu favorit milik pengguna (`unique (user_id, meal_id)`). |

Seluruh tabel mengaktifkan **Row Level Security (RLS)** sehingga setiap pengguna hanya dapat membaca, menambah, memperbarui, atau menghapus datanya sendiri.

---

## Cara Kerja Aplikasi

### 1. Autentikasi, Onboarding & Proteksi Rute
Saat aplikasi dibuka, `AuthProvider` memeriksa sesi aktif dari Supabase dan `SettingsProvider` memuat preferensi tersimpan. `RouteGuardLayout` di `src/app/_layout.tsx`:
- Mengarahkan pengguna yang belum login ke `/(auth)/login`.
- Mengarahkan pengguna yang sudah login tetapi belum pernah melihat tutorial ke `/onboarding`.
- Mengarahkan pengguna lainnya ke Beranda (`/`).

### 2. Pelacakan Kalori, Food Snap & Jurnal Harian
- Beranda memuat daftar resep dari API dan menyinkronkan status favorit dari Supabase.
- Pengguna dapat mencatat makanan lewat tombol **`+`** pada menu atau lewat **Food Snap** (`/camera`) dengan mengisi nama makanan dan estimasi kalori.
- Data langsung masuk ke `MealLogContext`, memperbarui total kalori/makro secara instan, membatalkan pengingat makan aktif, dan disimpan permanen ke tabel `public.meal_logs` di Supabase.
- Jika total kalori melampaui target `2.100 kkal`, aplikasi memberi peringatan visual, getaran (*haptics*), alert, dan notifikasi lokal instan (jika diaktifkan di Pengaturan).

### 3. Pengaturan & Tema (Dark / Light Mode)
- `SettingsProvider` mengelola state **Dark Mode**, **Notifikasi FITMEAL**, **Getaran (Haptics)**, dan status onboarding secara global dan menyimpannya ke perangkat (`expo-secure-store` / `localStorage`).
- Seluruh layar aplikasi mengikuti palet warna `colors` dari `SettingsContext` secara konsisten.

### 4. Mekanisme Notifikasi & Keamanan Push
- **Notifikasi Lokal & Terjadwal:** `notificationService.ts` menangani notifikasi kalori berlebih, alarm makan harian berulang (`SchedulableTriggerInputTypes.DAILY`), dan pembatalan pengingat spesifik berdasarkan `notificationId`.
- **Remote Push:** Setelah login di perangkat fisik, token diambil melalui `getExpoPushTokenAsync()` dan otomatis disimpan ke `public.push_tokens` Supabase. Raw token hanya tampil di mode development (`__DEV__`), sedangkan di build produksi otomatis disembunyikan dan pengiriman push dilindungi oleh **Enhanced Push Security (Access Token)**.
- **Perutean Dalam Aplikasi (*Deep Linking*):** `src/app/_layout.tsx` menangani kondisi *Foreground*, *Background/Tap*, dan *Cold Start*, membaca `data.screen`, serta menunda navigasi jika sesi login belum siap.

---

## Status Pengembangan & Cara Penggunaan

- **Status saat ini:** Seluruh fitur inti, persistensi Supabase, Dark Mode, onboarding, keamanan push token, serta konfigurasi rilis (`app.json` & `eas.json` profil `preview` APK) sudah siap untuk tahap build & distribusi internal.
- **Cara penggunaan & panduan unduh:** *Akan dilengkapi setelah versi rilis aplikasi siap diunduh.*

---

## Lisensi

Proyek ini menggunakan lisensi **MIT License** — lihat berkas [LICENSE](./LICENSE) untuk detail selengkapnya.
