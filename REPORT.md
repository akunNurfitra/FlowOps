# FlowOps Frontend - Laporan Kemajuan

## Milestone 1 - Fondasi dan prototipe

- Fondasi Next.js, TypeScript, Tailwind, token desain, komponen UI, login
  Sanctum SPA, dan prototipe layar utama.
- Status request tidak memuat `in_review`; data dinamis dirender sebagai teks.
- Rangkuman area yang ditunda ada di [OPEN_DECISIONS.md](./OPEN_DECISIONS.md).

## Milestone 2 - UI admin Workflow Builder

- Halaman Jenis Permintaan: daftar, buat, detail, ubah metadata dan form schema,
  pratinjau struktur field, serta aktif/nonaktif melalui endpoint status khusus.
- Halaman Workflow: daftar, buat workflow, edit metadata, salin draft versi,
  atur urutan dan resolver langkah, validasi, serta konfirmasi publish.
- Editor hanya mengirim properti dan resolver yang didukung API. `helper_text`
  tidak ditambahkan; tipe `file` dapat disimpan tetapi unggah tetap ditunda.
- Menu admin dan aksi UI ditampilkan berdasarkan permission profil. Backend
  tetap menjadi penentu otorisasi.
- Perubahan mutasi memakai cookie Sanctum dan header `X-XSRF-TOKEN`; konflik
  409 dan kesalahan validasi ditampilkan tanpa menghapus perubahan lokal.

## Milestone 3 - Request, Approval, dan Notifikasi

- Halaman `/requests`, `/requests/new`, dan `/requests/[requestId]` terhubung ke
  API backend untuk daftar, pembuatan draft dinamis, edit, submit, resubmit,
  pembatalan dengan alasan, serta timeline riwayat.
- Halaman `/approvals` dan `/approvals/[approvalId]` terhubung ke API kotak
  persetujuan, detail tugas, dan panel keputusan (`approve`, `reject`,
  `request-revision`) dengan penanganan `409 Conflict`.
- Halaman `/notifications` terhubung ke daftar notifikasi, jumlah belum dibaca,
  tandai dibaca, dan tandai semua dibaca.

## Milestone 4 - Dashboard, Badge Notifikasi, dan Audit Log

- Halaman `/dashboard` menampilkan ringkasan sesuai permission (`requester`,
  `approver`, `admin`, `auditor`), shortcut aksi, dan daftar aktivitas terbaru
  dari `/dashboard/summary` dan `/dashboard/recent-activity`.
- Halaman `/admin/audit-logs` menyediakan tampilan read-only dari `/audit-logs`
  dengan filter (pencarian, target, aksi, rentang tanggal), pagination, dan
  dialog detail metadata teredaksi.
- `AppShell` menampilkan badge jumlah notifikasi belum dibaca di header dan
  memperbarui angkanya saat rute berubah atau notifikasi ditandai dibaca.
- Redirect setelah login di `/login` diarahkan ke `/dashboard`.

## Milestone 5 - Automasi Terbatas dan Quality Gate Awal

- API Specification §4.10 kini mendefinisikan trigger, kondisi, bentuk aksi,
  filter, dan respons berdasarkan allowlist backend yang disetujui.
- Halaman `/admin/automation` mendukung daftar/filter, buat/edit/aktif-nonaktif
  aturan, serta riwayat eksekusi dan filter status/ID aturan. UI hanya
  menawarkan `send_notification` dan `log_audit`; tidak ada tombol eksekusi
  manual atau input skrip.
- Navigasi dan layar mengikuti permission `automation.view`,
  `automation.manage`, dan `automation.executions.view`.

## Verifikasi yang dijalankan

- `npm run typecheck` - lulus.
- `npm run lint` - lulus.
- `npm test` - 10 file dan 19 tes Vitest lulus.
- `npm run contrast` - skrip kontras WCAG 2.1 berhasil dijalankan.
- `npm run build` - build produksi Next.js lulus; route `/dashboard`,
  `/admin/audit-logs`, dan `/admin/automation` terdaftar.
- `npm run test:e2e` - 9 tes Playwright lulus, mencakup tampilan 375px untuk
  `/dashboard`, `/admin/audit-logs`, `/approvals`, `/approvals/501`,
  `/requests/104`, `/admin/request-types`, `/admin/workflows`,
  `/admin/automation`, serta pembuatan request type dengan pemeriksaan payload
  dan header CSRF.

## Belum Diverifikasi

- Siklus approval dan pemrosesan outbox/otomasi belum diverifikasi melalui
  smoke test browser dengan data bisnis nyata.
- Pemeriksaan aksesibilitas lengkap untuk semua halaman dan screen reader belum
  dilakukan; pemeriksaan keyboard terbatas baru mencakup halaman login dan
  dashboard.

## Riwayat sebelum Milestone 6

- Backend Milestone 3-4 dan backend otomasi terbatas telah diimplementasikan.
  Endpoint dashboard, audit log, otomasi, request, approval, dan notifikasi
  terdaftar pada API v1.
- `php artisan test` dari `backend/`: **45 tes lulus, 357 assertions**.
- `vendor\bin\pint --test` dari `backend/`: lulus setelah format test otomasi.
- Frontend `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, dan
  `npm run test:e2e` lulus pada validasi terbaru. Playwright menjalankan 9 tes,
  termasuk layout 375px dan kontrak CSRF mock.
- `php artisan migrate` pada database development `flowops` berhasil
  menerapkan migration counter request dan tautan notifikasi; `migrate:status`
  menunjukkan semua migration berstatus `Ran`.
- Smoke test browser pada build produksi lokal berhasil: login mengarah ke
  `/dashboard`, `GET /api/v1/auth/me` mengembalikan HTTP 200 setelah login dan
  refresh, serta dashboard menampilkan profil requester dan ringkasan nol.
- Pemeriksaan keyboard terbatas menunjukkan urutan fokus dan outline terlihat
  pada login dan dashboard. Ini bukan audit aksesibilitas penuh.
- Security review sebelumnya tidak menemukan kerentanan pada ruang lingkup
  perubahan saat itu; hasil lama ini tidak mencakup fitur Milestone 6.
- `npm run contrast` menemukan dan membantu memperbaiki kontras border badge
  `revision_required` (sebelumnya 2.80:1); token border kini memakai warna teks
  status revisi (7.02:1). Pasangan teks ink/lime juga sekarang tercatat lulus
  AA normal (16.07:1); dua pengujian warna merah awal ditandai sebagai kandidat
  teks dan tidak dipakai pada teks kecil.
- Milestone 5 telah memiliki otomasi terbatas dan quality gate otomatis awal.
  Uji browser untuk siklus approval/outbox/otomasi, audit aksesibilitas penuh,
  dan penutupan keputusan terbuka dalam `backend/OPEN_DECISIONS.md` masih perlu
  dilakukan sebelum menyebut sistem siap produksi. Smoke test login/session
  tidak membuktikan skenario bisnis tersebut atau kesiapan produksi.

## Milestone 6 - Fitur operasional dan administrasi

- Implementasi UI mencakup komentar internal, lampiran per cycle, reassign
  approval, admin override, SSE notifikasi, tabel Semua Permintaan metadata-only,
  serta layar dasar pengguna, role/permission, departemen, dan posisi.
- Akun dengan password sementara diarahkan ke halaman ganti password; endpoint
  bisnis tetap dilindungi middleware backend sampai perubahan berhasil.
- Upload memakai `FormData` dan cookie Sanctum; frontend tidak mengatur header
  multipart secara manual. Field file mereferensikan ID attachment pada cycle
  yang aktif.
- Migration tambahan untuk `must_change_password`, retention class, dan
  `request_attachments.cycle_number` diterapkan ke database development
  `flowops`. Seeder demo dijalankan untuk menyinkronkan katalog permission/role.

## Validasi terkini

- Backend: `php artisan test` - **54 tes lulus, 419 assertions**.
- Backend: `php vendor/bin/pint --test` - lulus.
- Frontend: `npm run typecheck` dan `npm run lint` - lulus.
- Frontend: `npm test -- --testTimeout=15000` - **12 file, 21 tes lulus**.
- Frontend: `npm run build` - lulus; route perubahan password dan halaman admin
  tambahan terdaftar pada hasil build.
- Frontend: `npm run test:e2e` - **9 tes lulus**, termasuk viewport 375px.
  Backend tidak dijalankan selama tes E2E ini; log menunjukkan koneksi proxy
  API ditolak (`ECONNREFUSED`), sehingga hasil tersebut hanya membuktikan UI
  mock/responsif, bukan integrasi browser dengan backend.
- Frontend: `npm run contrast` - lulus; rasio token dihitung lokal dengan WCAG
  2.1.
- Database development: `php artisan migrate:status` menunjukkan semua
  migration berstatus `Ran`.
- `git diff --check` - tidak menemukan whitespace error; Git hanya memberi
  peringatan normal konversi LF/CRLF untuk beberapa dokumen.
- Security review terbaru mengidentifikasi dua isu. Isu HIGH sesi akun
  nonaktif diperbaiki dengan middleware `active-user` dan tes fitur. Isu MEDIUM
  akses approver historis masih terbuka dan memerlukan tindak lanjut.

## Belum siap untuk production

- Belum ada browser smoke test terbaru yang menghubungkan frontend ke backend
  nyata setelah fitur perluasan, dan belum ada pengujian SSE melalui reverse
  proxy production.
- Deployment host/domain, mail reset password, MFA/session timeout, malware
  scanning, RPO/RTO/backup, audit download lampiran, dan persetujuan legal atas
  retensi/hak subjek data UU PDP masih terbuka di
  [`backend/OPEN_DECISIONS.md`](../backend/OPEN_DECISIONS.md).
- Pemeriksaan aksesibilitas manual lengkap dan pembuktian seluruh layar admin
  di perangkat nyata belum dilakukan.
- Isu MEDIUM pada otorisasi approver historis belum diperbaiki; lakukan review
  ulang setelah tindak lanjut sebelum rilis.
