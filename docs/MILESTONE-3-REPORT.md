# Laporan Milestone 3 - Request, Approval, dan Notifikasi

## Selesai

- Backend request lifecycle: draft, submit, resubmit per cycle, cancellation,
  snapshot schema/data, validasi server, nomor request aman konkuren, audit, dan
  outbox notifikasi.
- Backend approval lifecycle: inbox, detail, approve, reject, request revision,
  pemeriksaan otorisasi, konflik stale, dan perlindungan keputusan ganda.
- Notifikasi in-app: pemrosesan outbox idempotent, retry terbatas, status gagal,
  unread count, baca satu notifikasi, dan baca semua.
- Frontend kini memakai API backend pada kotak/detail persetujuan, daftar,
  pembuatan draft, detail request, dan pusat notifikasi. Detail request
  menampilkan snapshot serta riwayat; aksi keputusan memerlukan alasan untuk
  reject/revision dan memuat ulang data setelah 409.
- Batas `max_length` frontend diselaraskan dengan backend (maksimum 100.000
  karakter). Dynamic detail routes memakai Suspense agar production build
  Next.js berhasil.

## Diverifikasi

Perintah backend dari `backend/`:

```text
php artisan test
```

```text
passed: 35 tests, 272 assertions
```

Perintah frontend dari `frontend/`:

```text
npm run typecheck
```

```text
> frontend@0.1.0 typecheck
> tsc --noEmit
```

```text
npm run lint
```

```text
> frontend@0.1.0 lint
> eslint
```

```text
npm test
```

```text
Test Files  7 passed (7)
Tests       14 passed (14)
```

```text
npm run build
```

```text
✓ Compiled successfully
✓ Finished TypeScript
✓ Generating static pages (13/13)
```

Route detail approval dan request dibangun dengan partial prerender; route
notifikasi juga tercantum pada hasil build.

## Belum diverifikasi / belum termasuk

- Smoke test browser terhadap backend yang sedang berjalan tidak dijalankan;
  build/test suite tidak membuktikan konfigurasi proxy, cookie, dan sesi pada
  deployment aktual.
- Notifikasi real-time tidak dibuat; pengguna perlu memuat ulang halaman.
- Upload/lampiran, komentar, reassign, auditor, admin override, administrasi
  role/permission, automasi, dan audit-log UI tetap di luar cakupan.
- Kebijakan timeout/eskalasi approval masih memerlukan keputusan produk.

## Asumsi dan batas

- API backend yang tersedia menjadi kontrak frontend; status, izin, validasi,
  dan resolusi approver tetap diputuskan backend.
- Pengujian backend menggunakan test suite yang dikonfigurasi untuk database
  MySQL `flowops_testing`; bukti konkurensi ada pada tes feature backend.
