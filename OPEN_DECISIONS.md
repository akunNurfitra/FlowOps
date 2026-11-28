# FlowOps Frontend - Scope and Remaining Decisions

Backend tetap menjadi sumber kebenaran untuk status, resolver, validasi, dan
otorisasi. UI hanya menampilkan tindakan sesuai permission; backend tetap
memvalidasi setiap request.

## Fitur perluasan yang sudah tersedia di UI

- Komentar internal untuk approver yang ditugaskan/admin berizin; tidak
  ditampilkan kepada requester.
- Upload, download privat, dan penghapusan lampiran draft per cycle; field
  `file` mengirim ID attachment pada cycle yang sesuai.
- Reassign approval aktif dengan approver dan alasan; backend menetapkan
  eligibility dan mencatat histori.
- Admin override approve/reject dengan alasan dan konfirmasi eksplisit.
- Notifikasi real-time menggunakan SSE cookie session dan konten daftar tetap
  dimuat dari endpoint notifikasi biasa.
- Halaman Semua Permintaan menampilkan metadata saja; konten memerlukan
  permission backend terpisah.
- Pengguna, Role & Permission, Departemen, dan Posisi memiliki layar
  administrasi dasar. Pembuatan pengguna memerlukan password sementara yang
  wajib diganti sebelum menggunakan endpoint bisnis.
- Akun dengan `must_change_password=true` hanya diarahkan ke alur ganti
  password sebelum mengakses layar bisnis.
- Status pengguna aktif diperiksa pada setiap request terautentikasi API;
  akun `inactive` atau `suspended` menerima 401 walau session sebelumnya ada.

## Keputusan/batas yang tetap terbuka

- Retensi, penghapusan/anonymisasi, dan prosedur hak subjek data UU PDP masih
  memerlukan persetujuan bisnis dan validasi Legal. Purge otomatis tidak
  diaktifkan.
- Host produksi, domain, reverse proxy, kapasitas SSE, private storage
  production, mail transport, backup, serta target RPO/RTO belum ditetapkan.
- MFA, timeout sesi, antivirus/malware scanning, dan apakah download lampiran
  wajib menghasilkan audit event masih menunggu keputusan/konfigurasi.
- Password reset API memerlukan mail transport dan identitas pengirim yang
  terkonfigurasi serta diuji sebelum production.
- Smoke test end-to-end dengan backend dan database bisnis nyata perlu
  dijalankan pada environment target; E2E mock bukan bukti kesiapan produksi.
- Pengujian aksesibilitas manual lengkap dan pembuktian browser pada viewport
  kecil untuk seluruh layar administrasi masih harus dilakukan.

Detail blocker backend dan legal dicatat di
[`backend/OPEN_DECISIONS.md`](../backend/OPEN_DECISIONS.md).
