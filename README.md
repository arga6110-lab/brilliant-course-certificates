# Brilliant Course Certificates

Buatkan aplikasi web manajemen data sertifikat kursus bahasa Inggris menggunakan HTML, Tailwind CSS, dan JavaScript (dengan Supabase sebagai database gratis). 

Buat aplikasi ini memiliki 2 halaman utama:

1. Halaman Form Member (Halaman Utama):

- Tampilan bersih, modern, dan mobile-friendly (karena diakses lewat scan QR Code).

- Terdapat judul lembaga kursus dan instruksi agar member mengisi nama lengkap dengan benar (kapitalisasi & ejaan sesuai untuk cetak sertifikat).

- Input wajib diisi:

  a. Nama Lengkap (Teks)

  b. Nomor Kwitansi (Teks/Angka)

  c. Tempat, Tanggal Lahir (Teks & Date picker)

  d. Nama Kelas (Dropdown: Kelas A, Kelas B, Kelas C - buatkan contoh data awalnya)

  e. Periode Masuk (Dropdown atau Date picker)

- Tombol "Kirim Data" dengan notifikasi pop-up konfirmasi setelah berhasil terkirim, serta tampilan ringkasan data yang baru diinput agar member bisa mengecek ulang.

2. Halaman Dashboard Admin (Dilindungi login/password sederhana):

- Data yang masuk dari member harus otomatis terkelompok dan terpisah rapi berdasarkan "Nama Kelas" (misalnya dalam bentuk Tab atau Folder terpisah: Tab Kelas A dengan badge jumlah siswa, Tab Kelas B dengan badge jumlah siswa, dst).

- Di dalam setiap tabel kelas, tampilkan kolom: No, Nama Lengkap, No. Kwitansi, TTL, Periode Masuk, dan kolom input tambahan khusus admin untuk "Nilai Tutor" (Listening, Speaking, Reading, Writing / Nilai Akhir) yang bisa langsung diedit dan disimpan.

- Tambahkan fitur pencarian (Search) berdasarkan nama/no kwitansi dan filter berdasarkan Periode Masuk.

- Tambahkan tombol "Export to Excel / CSV" di masing-masing tab kelas agar data siap dipakai untuk cetak sertifikat.

Berikan kode lengkapnya beserta panduan singkat cara menghubungkannya ke database Supabase.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://brilliant-course-certificates.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0d3631d3-5dbb-5bd7-a953-cdeab77ff488).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
