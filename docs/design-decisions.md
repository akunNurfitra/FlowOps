# Keputusan Desain

## Tipografi

Archivo dipilih untuk judul display karena bentuknya tegas, geometris, dan
cukup padat untuk label workflow dan nomor request. Public Sans dipilih untuk
isi aplikasi agar angka, tabel, form, dan teks instruksi mudah dibaca.
Kedua jenis huruf dimuat melalui `next/font`; display tidak dipakai untuk isi,
sementara angka utama memakai `tabular-nums`.

Nama request dan nomor seperti `FO-2026-000104` diuji secara visual pada
prototype 375px agar tetap tidak memecah layout. Tidak ada font bebas yang
diunduh melalui komponen runtime.

## Token dan warna

Palet awal dipertahankan sebagai dasar dan dikoreksi berdasarkan laporan
kontras nyata: `ink`, `paper`, `surface`, `lime`, `blue`, `red`, serta varian
`red-text`. Nilai hex hanya didefinisikan pada CSS variables di
`src/app/globals.css`; komponen memakai token Tailwind/CSS.

Red awal tidak digunakan untuk teks kecil karena rasio terhadap paper/surface
gagal AA. Varian `red-text` digunakan sebagai teks tombol dan alert.
