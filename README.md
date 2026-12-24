# FITMEAL 🥗

**FITMEAL** adalah aplikasi mobile pemantau kalori, nutrisi harian, dan katalog resep sehat berbasis **React Native (Expo)** yang dikembangkan secara bertahap untuk mendukung pola makan sehat yang konsisten dan seimbang (*"Diet Sehat & Tetap Lezat"*).

> **Catatan:** Dokumen ini masih bersifat ringkasan awal (tentang aplikasi dan cara kerjanya). Panduan instalasi lengkap dan **cara penggunaan** untuk versi aplikasi yang dapat diunduh akan ditambahkan pada tahap rilis berikutnya.

---

## Fitur Utama

- **Autentikasi Pengguna** — Login dan manajemen sesi menggunakan **Supabase Auth** lengkap dengan *route guard* otomatis.
- **Pemantau Kalori & Nutrisi Harian** — Ringkasan asupan kalori, sisa target harian, *progress bar*, serta rincian makro (Karbohidrat, Protein, Lemak) dengan peringatan otomatis ketika kalori melampaui target.
- **Katalog & Detail Menu Sehat** — Daftar rekomendasi resep yang diambil dari API beserta informasi kalori, protein, waktu masak, dan halaman detail menu.
- **Menu Favorit** — Menyimpan dan mengelola daftar makanan sehat favorit pengguna.
- **Akses Perangkat (Native Device Access)** — Fitur **Kamera (Food Snap)** dan pemilihan dokumen.
- **Notifikasi Lokal & Push Notification**
  - Notifikasi lokal instan saat asupan kalori melebihi target harian.
  - Pengingat jadwal makan terjadwal & alarm makan siang harian berulang (`12:00`).
  - Pembatalan otomatis pengingat makan aktif ketika pengguna sudah mencatat makanan di Beranda.
  - Pendaftaran dan penyalinan `ExponentPushToken` untuk notifikasi jarak jauh (*remote push*) melalui Expo Push Service & Firebase Cloud Messaging (FCM v1).
  - Penanganan siklus hidup notifikasi (*foreground*, *background*, dan *cold-start*) dengan *deep linking* ke layar tujuan sesuai payload `data.screen`.
- **Halaman Pengaturan (`/settings`)** — Pengaturan **Dark Mode**, toggle **Notifikasi FITMEAL**, toggle **Getaran (Haptics)**, akses ke pengelolaan pengingat & push token, serta informasi akun.

---

## Teknologi yang Digunakan

| Komponen | Teknologi |
| --- | --- |
| Framework Mobile | Expo (SDK 58) & React Native |
| Bahasa | TypeScript |
| Navigasi & Routing | Expo Router (*file-based routing*) |
| Autentikasi & Backend | Supabase Auth (`@supabase/supabase-js`) |
| Penyimpanan Preferensi | `expo-secure-store` (mobile) / `localStorage` (web) |
| Notifikasi | `expo-notifications`, `expo-device`, `expo-constants` (FCM v1 via EAS) |
| Fitur Perangkat | `expo-camera`, `expo-haptics`, `expo-clipboard` |
| Build & Distribusi | EAS Build (`expo-dev-client`) |

---

## Struktur Proyek

```text
src/
├── app/
│   ├── (auth)/
│   │   └── login.tsx          # Halaman autentikasi pengguna
│   ├── detail/
│   │   └── [id].tsx           # Halaman detail resep & nutrisi menu
│   ├── _layout.tsx            # Root layout, Auth guard, & listener notifikasi
│   ├── index.tsx              # Beranda (ringkasan kalori & daftar menu sehat)
│   ├── catalog.tsx            # Katalog makanan sehat
│   ├── favorites.tsx          # Daftar menu favorit
│   ├── camera.tsx             # Fitur kamera Food Snap
│   ├── document.tsx           # Fitur pemilihan dokumen
│   ├── settings.tsx           # Pengaturan (Dark Mode, Notifikasi, Getaran)
│   └── notifications.tsx      # Kelola pengingat jadwal makan & push token
├── context/
│   ├── AuthContext.tsx        # State & manajemen sesi Supabase
│   └── SettingsContext.tsx    # State tema (Dark Mode), Haptics, & Notifikasi
├── lib/
│   └── notificationService.ts # Pipeline token push, jadwal, & pembatalan notifikasi
├── services/
│   ├── mealService.ts         # Fetch data resep API & manajemen favorit
│   └── supabase.ts            # Konfigurasi klien Supabase
├── styles.ts                  # Gaya dasar antarmuka Beranda
└── types.ts                   # Definisi tipe TypeScript (MealItem, CalorieSummary)
```

---

## Cara Kerja Aplikasi

### 1. Autentikasi & Proteksi Rute
Saat aplikasi dibuka, `AuthProvider` memeriksa sesi aktif dari Supabase. `RouteGuardLayout` di `src/app/_layout.tsx` akan mengarahkan pengguna yang belum login ke halaman `/(auth)/login`, dan mengarahkan pengguna yang sudah login ke halaman Beranda (`/`).

### 2. Data Menu & Pelacakan Kalori
- Halaman Beranda memuat daftar resep sehat dari API melalui `fetchMealsFromApi()`.
- Pengguna dapat menambahkan makanan ke asupan harian dengan tombol `+`, yang langsung memperbarui total kalori dan *progress bar*.
- Jika asupan melebihi target harian, aplikasi memberikan umpan balik visual (indikator merah), getaran peringatan (*haptics*), dialog peringatan, dan memicu notifikasi lokal instan.

### 3. Pengaturan Aplikasi (Tema, Notifikasi, Getaran)
- `SettingsProvider` (`src/context/SettingsContext.tsx`) mengelola state **Dark Mode**, **Notifikasi FITMEAL**, dan **Getaran (Haptics)** secara global.
- Setiap perubahan langsung tersimpan di perangkat menggunakan `expo-secure-store` (atau `localStorage` di web) sehingga preferensi pengguna tetap bertahan saat aplikasi dibuka kembali.
- Helper `triggerHaptic()` memastikan efek getar hanya aktif ketika opsi **Getaran** dinyalakan.

### 4. Mekanisme Notifikasi & Perutean (*Deep Linking*)
- **Notifikasi Lokal & Terjadwal:** `notificationService.ts` menangani pembuatan notifikasi instan, penjadwalan timer demo (`5 detik`), alarm makan siang harian berulang (`12:00`), dan pembatalan pengingat spesifik menggunakan `notificationId`. Saat pengguna mencatat makanan di Beranda, pengingat makan aktif dibatalkan secara otomatis.
- **Notifikasi Push Jarak Jauh (*Remote Push*):** Aplikasi memvalidasi perangkat fisik (`Device.isDevice`), menyiapkan *notification channel* Android, meminta izin OS, lalu mengambil `ExponentPushToken` unik perangkat untuk pengujian pengiriman pesan dari server/Expo Push Service melalui kredensial FCM v1.
- **Siklus Hidup & Navigasi:** `src/app/_layout.tsx` memasang listener untuk kondisi *Foreground*, *Background/Tap*, dan *Cold Start*. Saat notifikasi diketuk, aplikasi membaca `data.screen` dan mengarahkan pengguna ke layar tujuan (dengan tetap menghormati status login: navigasi ditunda sampai sesi pengguna siap).

---

## Status Pengembangan & Cara Penggunaan

- **Status saat ini:** Tahap pengembangan & pengujian menggunakan *development build* (Android APK).
- **Cara penggunaan & panduan unduh:** *Akan dilengkapi setelah versi rilis aplikasi siap diunduh.*

---

## Lisensi

Proyek ini menggunakan lisensi **MIT License** — lihat berkas [LICENSE](./LICENSE) untuk detail selengkapnya.
