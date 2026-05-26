# BRD: Sistem Ticketing & Manajemen Akses Dinamis
**IT Helpdesk Ticketing System + Dynamic RBAC**

| Nomor Dokumen | BRD-TKT-001 |
| Versi | 1.0 |
| Tanggal | 22 April 2026 |
| Disiapkan oleh | Tim Analis Sistem - RS St. Carolus |
| Departemen | Divisi IT & Transformasi Digital |
| Status | Draft untuk Review |

---

## 1. PENDAHULUAN

### 1.1 Latar Belakang
Rumah Sakit St. Carolus membutuhkan sistem digital terpadu untuk mengelola permintaan layanan IT dan non-IT dari seluruh unit dan staff. Saat ini, proses penanganan permasalahan dilakukan secara manual melalui WhatsApp, telepon, atau tatap muka, sehingga tidak ada rekam jejak yang sistematis, tidak dapat diukur performanya, dan seringkali tiket terlewat antar shift.

Selain itu, sistem perlu memiliki manajemen akses yang dinamis berbasis peran (Role-Based Access Control / RBAC) di mana hak akses menu, halaman, dan rute API dapat dikonfigurasi oleh administrator tanpa perlu perubahan kode program.

**Permasalahan Utama yang Dihadapi Saat Ini:**
- Tidak ada sistem pencatatan tiket yang terpusat dan terstruktur
- Tiket sering hilang atau terlewat saat pergantian shift
- Tidak ada ukuran SLA (Service Level Agreement) dan KPI untuk setiap unit/staff
- Tidak ada notifikasi otomatis ke pemohon mengenai progress tiket
- Manajemen hak akses sistem harus dilakukan secara hardcode di source code
- Tidak ada laporan performa per shift, per unit, maupun per staff
- Tidak ada mekanisme eskalasi ke vendor eksternal yang terstruktur

### 1.2 Tujuan Dokumen
Dokumen Business Requirements Document (BRD) ini bertujuan untuk:
- Mendefinisikan kebutuhan bisnis dan fungsional sistem ticketing terpadu RS St. Carolus
- Mendefinisikan arsitektur manajemen akses dinamis berbasis peran (Dynamic RBAC)
- Menjadi acuan bagi tim pengembang dalam membangun sistem
- Menjadi dasar persetujuan stakeholder sebelum pengembangan dimulai

### 1.3 Ruang Lingkup
Sistem yang akan dibangun mencakup dua modul utama yang terintegrasi:

| No | Modul | Deskripsi |
|----|-------|------------|
| 1 | User Management & Dynamic RBAC | Manajemen pengguna, role, menu, dan akses rute API secara dinamis dari database |
| 2 | Menu Management & Role-Menu Matrix | Konfigurasi menu aplikasi dan matriks akses menu per role |
| 3 | Role Route Management | Konfigurasi rute/endpoint yang dapat diakses per role, disimpan di database |
| 4 | Ticketing System | Pembuatan, tracking, komentar, task management tiket layanan |
| 5 | Task & Subtask Management | Pengelolaan tugas dalam tiket, eskalasi, dan handover antar shift |
| 6 | Laporan & SLA/KPI | Dashboard laporan shift, SLA per unit/staff, KPI performa |
| 7 | Rating & Feedback | Penilaian bintang dan komentar dari pemohon setelah tiket diselesaikan |
| 8 | Notifikasi Email | Pengiriman email otomatis pada setiap perubahan status tiket |

### 1.4 Definisi dan Istilah

| Istilah | Definisi |
|---------|----------|
| RBAC | Role-Based Access Control - kontrol akses berbasis peran pengguna |
| Dynamic RBAC | RBAC di mana konfigurasi peran, menu, dan rute disimpan di database dan dapat diubah runtime |
| Tiket | Permintaan layanan atau laporan permasalahan yang diajukan oleh pemohon |
| SLA | Service Level Agreement - batas waktu penyelesaian tiket berdasarkan prioritas |
| KPI | Key Performance Indicator - indikator kinerja unit/staff berdasarkan tiket |
| Eskalasi | Proses meneruskan tiket ke pihak lain (vendor) karena tidak bisa diselesaikan internal |
| WYSIWYG | What You See Is What You Get - editor teks kaya dengan fitur format dan upload gambar |
| Handover | Proses serah terima tugas tiket dari satu shift ke shift berikutnya |
| Unit | Departemen atau unit kerja di RS St. Carolus (contoh: IT, Farmasi, Keuangan) |
| Layanan | Kategori layanan yang tersedia dalam sistem (contoh: Perbaikan Hardware, Reset Password) |
| Route/Rute | URL endpoint API atau halaman frontend yang dapat dikonfigurasi aksesnya |

---

## 2. MODUL USER MANAGEMENT & DYNAMIC RBAC

### 2.1 Manajemen Pengguna (User Management)

#### 2.1.1 Entitas Data Pengguna

| Field | Tipe Data | Wajib | Keterangan |
|-------|-----------|-------|-------------|
| user_id | UUID / BIGINT | Ya | Primary Key, auto-generate |
| username | VARCHAR(100) | Ya | Unik, untuk login |
| email | VARCHAR(255) | Ya | Unik, untuk notifikasi |
| full_name | VARCHAR(255) | Ya | Nama lengkap pengguna |
| password_hash | TEXT | Ya | Bcrypt hash password |
| phone | VARCHAR(20) | Tidak | Nomor HP pengguna |
| unit_id | FK > units | Tidak | Unit/departemen pengguna |
| avatar_url | TEXT | Tidak | URL foto profil |
| is_active | BOOLEAN | Ya | Status aktif/nonaktif |
| is_verified | BOOLEAN | Ya | Status verifikasi email |
| last_login_at | TIMESTAMP | Tidak | Waktu login terakhir |
| created_at | TIMESTAMP | Ya | Waktu pembuatan akun |
| updated_at | TIMESTAMP | Ya | Waktu update terakhir |

#### 2.1.2 Fitur Manajemen Pengguna
- Registrasi pengguna dengan verifikasi email
- Login menggunakan username/email + password dengan JWT Token
- Refresh token otomatis
- Lupa password dengan reset via email
- Edit profil pengguna (nama, foto, telepon)
- Nonaktifkan/aktifkan akun pengguna oleh admin
- Daftar pengguna dengan filter (unit, role, status) dan pagination
- Penugasan satu atau lebih role ke pengguna (many-to-many)
- Audit log setiap perubahan data pengguna

### 2.2 Manajemen Role

#### 2.2.1 Entitas Data Role

| Field | Tipe Data | Wajib | Keterangan |
|-------|-----------|-------|-------------|
| role_id | UUID / BIGINT | Ya | Primary Key |
| role_name | VARCHAR(100) | Ya | Nama unik role |
| role_code | VARCHAR(50) | Ya | Kode unik (e.g. ADMIN, STAFF_IT) |
| description | TEXT | Tidak | Deskripsi role |
| is_active | BOOLEAN | Ya | Status aktif role |
| created_at | TIMESTAMP | Ya | Waktu pembuatan |

**Relasi:** Satu user dapat memiliki BANYAK role (many-to-many) melalui tabel junction `user_roles`.

**Contoh Role Default Sistem:**
- **SUPER_ADMIN** - Akses penuh ke semua fitur dan konfigurasi sistem
- **ADMIN** - Mengelola pengguna, tiket, laporan, dan konfigurasi
- **IT_STAFF** - Menangani dan menyelesaikan tiket IT
- **UNIT_HEAD** - Melihat laporan dan tiket unit masing-masing
- **REQUESTER** - Membuat dan memantau tiket (pengguna internal)
- **GUEST** - Akses terbatas, hanya bisa buat tiket tanpa akun
- **VENDOR** - Akses khusus untuk vendor eksternal yang menerima eskalasi

### 2.3 Manajemen Menu & Role-Menu Matrix

#### 2.3.1 Entitas Data Menu

| Field | Tipe Data | Wajib | Keterangan |
|-------|-----------|-------|-------------|
| menu_id | UUID / BIGINT | Ya | Primary Key |
| parent_id | FK > menus | Tidak | NULL jika menu utama, isi jika submenu |
| menu_name | VARCHAR(100) | Ya | Label tampilan menu |
| menu_code | VARCHAR(100) | Ya | Kode unik menu |
| menu_url | VARCHAR(255) | Tidak | URL/path halaman |
| icon | VARCHAR(100) | Tidak | Nama icon (e.g. Lucide icon name) |
| order_index | INTEGER | Ya | Urutan tampil menu |
| is_active | BOOLEAN | Ya | Status aktif menu |
| is_visible | BOOLEAN | Ya | Tampil di sidebar atau tidak |

#### 2.3.2 Role-Menu Matrix
Tabel `role_menu_access` mendefinisikan menu mana yang bisa diakses oleh role tertentu, dengan level akses yang dapat dikonfigurasi:

| Field | Tipe Data | Wajib | Keterangan |
|-------|-----------|-------|-------------|
| id | UUID / BIGINT | Ya | Primary Key |
| role_id | FK -> roles | Ya | Role yang diberi akses |
| menu_id | FK -> menus | Ya | Menu yang diakses |
| can_view | BOOLEAN | Ya | Bisa melihat menu |
| can_create | BOOLEAN | Ya | Bisa membuat data baru |
| can_edit | BOOLEAN | Ya | Bisa mengubah data |
| can_delete | BOOLEAN | Ya | Bisa menghapus data |
| can_export | BOOLEAN | Ya | Bisa export data |

### 2.4 Role Route Management (Dynamic Route Access)

Fitur inti RBAC dinamis: setiap rute API dan halaman frontend didaftarkan ke database dan dapat di-assign ke role tertentu.

#### 2.4.1 Entitas Data Rute

| Field | Tipe Data | Wajib | Keterangan |
|-------|-----------|-------|-------------|
| route_id | UUID / BIGINT | Ya | Primary Key |
| route_path | VARCHAR(255) | Ya | Path URL (e.g. /api/tickets/{id}) |
| http_method | VARCHAR(10) | Ya | GET, POST, PUT, DELETE, PATCH |
| route_name | VARCHAR(150) | Ya | Nama deskriptif rute |
| module | VARCHAR(100) | Ya | Modul pemilik (tickets, users, reports) |
| is_public | BOOLEAN | Ya | TRUE = tidak perlu autentikasi |
| is_active | BOOLEAN | Ya | Status aktif rute |
| description | TEXT | Tidak | Keterangan fungsi rute |

Tabel `role_route_access` menghubungkan role dengan rute yang diizinkan:

| Field | Tipe Data | Keterangan |
|-------|-----------|-------------|
| role_id | FK -> roles | Role yang mendapat akses |
| route_id | FK -> routes | Rute yang diizinkan |
| granted_at | TIMESTAMP | Waktu pemberian akses |
| granted_by | FK -> users | Admin yang memberikan akses |

#### 2.4.2 Mekanisme Dynamic RBAC
- Middleware autentikasi memvalidasi JWT token pada setiap request
- Middleware otorisasi mengambil daftar rute yang diizinkan untuk role user dari cache (Redis) atau database
- Jika rute ditemukan dalam daftar akses role user, request dilanjutkan
- Jika tidak ditemukan, sistem mengembalikan HTTP 403 Forbidden
- Cache invalidasi otomatis saat konfigurasi role-route diubah admin
- Frontend membaca daftar menu dari API berdasarkan role user yang login
- Menu yang tidak diizinkan secara otomatis disembunyikan dari sidebar

---

## 3. MODUL TICKETING SYSTEM

### 3.1 Pembuatan Tiket

#### 3.1.1 Alur Pembuatan Tiket
Sistem mendukung DUA mode pembuatan tiket:

| Aspek | Pengguna dengan Akun | Pengguna Tanpa Akun (Guest) |
|-------|----------------------|------------------------------|
| Autentikasi | Login dengan username/password | Cukup isi nama dan email |
| Notifikasi | Via akun + email terdaftar | Via email yang diisi saat buat tiket |
| Riwayat Tiket | Bisa lihat semua tiket di dashboard | Hanya via link di email + nomor tiket |
| Tracking | Real-time di dashboard pribadi | Via link tracking di email |
| Balas Komentar | Bisa melalui dashboard | Via link di notifikasi email |
| Rating | Bisa beri rating setelah tiket close | Bisa via link di email |

#### 3.1.2 Entitas Data Tiket

| Field | Tipe Data | Wajib | Keterangan |
|-------|-----------|-------|-------------|
| ticket_id | UUID / BIGINT | Ya | Primary Key |
| ticket_number | VARCHAR(30) | Ya | UNIK, format: TKT-YYYYMMDD-XXXXX (auto-generate) |
| title | VARCHAR(300) | Ya | Judul/ringkasan masalah |
| description | TEXT (HTML) | Ya | Detail masalah dari WYSIWYG editor |
| unit_id | FK > units | Ya | Unit yang dituju |
| service_id | FK > services | Ya | Jenis layanan |
| service_detail_id | FK > service_details | Tidak | Detail spesifik layanan |
| requester_user_id | FK > users | Tidak | NULL jika guest |
| requester_name | VARCHAR(200) | Ya | Nama pemohon |
| requester_email | VARCHAR(255) | Ya | Email untuk notifikasi |
| status | ENUM | Ya | OPEN, IN_PROGRESS, WAITING_REPLY, ESCALATED, RESOLVED, CLOSED, CANCELLED |
| priority | ENUM | Ya | LOW, MEDIUM, HIGH, CRITICAL |
| attachment_url | TEXT | Tidak | URL 1 file lampiran utama |
| scheduled_at | TIMESTAMP | Tidak | Jadwal penanganan |
| deadline_at | TIMESTAMP | Tidak | Batas waktu penyelesaian (SLA) |
| first_response_at | TIMESTAMP | Tidak | Timestamp pertama kali direspons |
| first_responder_id | FK -> users | Tidak | Staff yang pertama merespons |
| resolved_at | TIMESTAMP | Tidak | Timestamp tiket diselesaikan |
| closed_at | TIMESTAMP | Tidak | Timestamp tiket ditutup |
| total_resolution_time | INTEGER (menit) | Tidak | Durasi total dari buka hingga close |
| created_at | TIMESTAMP | Ya | Waktu tiket dibuat (capture otomatis) |
| guest_token | VARCHAR(100) | Tidak | Token unik untuk akses guest |

#### 3.1.3 Format Nomor Tiket
Sistem WAJIB generate nomor tiket otomatis dengan format:

| Komponen | Format | Contoh |
|----------|--------|--------|
| Prefix | TKT | TKT |
| Tanggal | YYYYMMDD | 20260422 |
| Sequence | 5 digit, reset per hari | 00001, 00002, ... |
| **Contoh Lengkap** | | **TKT-20260422-00001** |

### 3.2 WYSIWYG Editor & Lampiran
- Deskripsi tiket menggunakan WYSIWYG editor (rekomendasi: Quill.js atau TipTap)
- Editor mendukung: bold, italic, underline, bullet list, numbered list, heading, tabel
- Editor mendukung upload gambar inline langsung dari toolbar editor
- Gambar yang diupload via editor disimpan sebagai file dan URL-nya disimpan di konten HTML
- Selain gambar di editor, tersedia 1 field attachment terpisah untuk file lampiran (PDF, DOC, XLS, ZIP, max 10MB)
- Konten HTML dari editor disanitasi di sisi backend untuk mencegah XSS

### 3.3 Status & Alur Tiket

| Status | Label | Kondisi |
|--------|-------|---------|
| OPEN | Terbuka | Tiket baru dibuat, belum ada yang mengambil |
| IN_PROGRESS | Diproses | Sudah ada staff yang mengambil/assign |
| WAITING_REPLY | Menunggu Balasan | Staff menunggu info/konfirmasi dari pemohon |
| ESCALATED | Dieskalasi | Tiket diteruskan ke vendor atau unit lain |
| RESOLVED | Terselesaikan | Staff menandai sudah selesai, menunggu konfirmasi pemohon |
| CLOSED | Ditutup | Pemohon konfirmasi selesai, atau auto-close setelah X hari |
| CANCELLED | Dibatalkan | Tiket dibatalkan oleh pemohon atau admin |

### 3.4 Komentar Tiket

#### 3.4.1 Entitas Data Komentar

| Field | Tipe Data | Wajib | Keterangan |
|-------|-----------|-------|-------------|
| comment_id | UUID / BIGINT | Ya | Primary Key |
| ticket_id | FK > tickets | Ya | Tiket yang dikomentari |
| parent_comment_id | FK > comments | Tidak | NULL jika komentar utama, isi jika balasan |
| author_user_id | FK > users | Tidak | NULL jika dari guest |
| author_name | VARCHAR(200) | Ya | Nama pengirim komentar |
| author_email | VARCHAR(255) | Ya | Email pengirim |
| content | TEXT (HTML) | Ya | Isi komentar (support rich text) |
| is_internal | BOOLEAN | Ya | TRUE = catatan internal, tidak dilihat pemohon |
| created_at | TIMESTAMP | Ya | Waktu komentar dikirim |

- Pemohon (dengan atau tanpa akun) dapat membalas komentar dari staff
- Staff dapat menandai komentar sebagai 'internal' (hanya terlihat oleh staff)
- Setiap komentar baru memicu notifikasi email ke semua pihak yang terlibat
- Status tiket berubah otomatis ke WAITING_REPLY saat staff mengirim komentar meminta informasi

---

## 4. MODUL TASK & SUBTASK MANAGEMENT

### 4.1 Entitas Data Task

| Field | Tipe Data | Wajib | Keterangan |
|-------|-----------|-------|-------------|
| task_id | UUID / BIGINT | Ya | Primary Key |
| ticket_id | FK > tickets | Ya | Ticket induk |
| parent_task_id | FK > tasks | Tidak | NULL jika task utama, isi jika subtask |
| title | VARCHAR(300) | Ya | Judul task |
| description | TEXT | Tidak | Detail task |
| assigned_to | FK > users | Tidak | Staff yang mengerjakan |
| assigned_unit_id | FK > units | Tidak | Unit yang mengerjakan |
| status | ENUM | Ya | TODO, IN_PROGRESS, ON_HOLD, DONE, CANCELLED |
| priority | ENUM | Ya | LOW, MEDIUM, HIGH, CRITICAL |
| started_at | TIMESTAMP | Tidak | Waktu task mulai dikerjakan |
| completed_at | TIMESTAMP | Tidak | Waktu task selesai |
| due_at | TIMESTAMP | Tidak | Deadline task |
| shift_id | FK > shifts | Tidak | Shift yang bertanggung jawab |
| created_by | FK > users | Ya | Yang membuat task |
| created_at | TIMESTAMP | Ya | Waktu task dibuat |

### 4.2 Fitur Task Management

#### 4.2.1 Pembuatan & Pengelolaan Task
- Admin/Staff dapat membuat multiple task dalam satu tiket
- Task mendukung subtask (hierarki 2 level: task -> subtask)
- Setiap task dapat di-assign ke staff atau unit tertentu
- Sistem merekam waktu mulai (started_at) dan selesai (completed_at) setiap task
- Staff dapat mengupdate status task secara real-time
- Task yang belum selesai dapat dilanjutkan ke shift berikutnya (handover)

#### 4.2.2 Mekanisme Handover Antar Shift
Untuk mencegah tiket terlewat saat pergantian shift:
- Staff dapat menandai task sebagai 'Lanjutkan ke Shift Berikutnya'
- Sistem otomatis muncul pop-up konfirmasi handover saat jam pergantian shift
- Catatan handover WAJIB diisi menjelaskan progress dan langkah selanjutnya
- Staff shift berikutnya mendapat notifikasi email berisi daftar task yang perlu dilanjutkan
- Tabel task handover mencatat: dari staff siapa, ke staff siapa, catatan handover, timestamp
- Dashboard menampilkan task handover yang belum diambil oleh shift berikutnya

### 4.3 Eskalasi ke Vendor

#### 4.3.1 Mekanisme Eskalasi
- Staff dapat men-eskalasi tiket atau task ke vendor eksternal
- Saat eskalasi, sistem membuat tiket turunan (child ticket) dengan referensi ke tiket induk
- Vendor yang memiliki akun VENDOR role dapat login dan melihat tiket yang dieskalasi
- Status tiket induk berubah menjadi ESCALATED saat ada eskalasi aktif
- Vendor dapat mengupdate progress dan menambah komentar
- Notifikasi dikirim ke pemohon dan staff saat ada update dari vendor
- Saat vendor selesai, staff harus verifikasi dan mengubah status tiket induk

**Entitas Data Eskalasi:**

| Field | Tipe Data | Wajib | Keterangan |
|-------|-----------|-------|-------------|
| escalation_id | UUID / BIGINT | Ya | Primary Key |
| parent_ticket_id | FK > tickets | Ya | Tiket yang dieskalasi |
| vendor_ticket_id | FK > tickets | Ya | Tiket baru untuk vendor |
| vendor_id | FK > users/vendors | Ya | Vendor yang dituju |
| escalated_by | FK > users | Ya | Staff yang melakukan eskalasi |
| reason | TEXT | Ya | Alasan eskalasi |
| escalated_at | TIMESTAMP | Ya | Waktu eskalasi |
| resolved_at | TIMESTAMP | Tidak | Waktu vendor selesai |

---

## 5. MODUL LAPORAN, SLA & KPI

### 5.1 Laporan Per Shift
Sistem menghasilkan laporan otomatis untuk setiap shift berisi:

| Metrik Laporan Shift | Keterangan |
|----------------------|-------------|
| Tiket Masuk | Jumlah tiket baru yang dibuat selama shift |
| Tiket Selesai | Jumlah tiket yang di-close selama shift |
| Tiket Dalam Proses | Tiket aktif yang masih dikerjakan |
| Tiket Dilanjutkan | Tiket yang handover ke shift berikutnya |
| Rata-rata Response Time | Waktu rata-rata pertama kali direspons |
| SLA Breach | Jumlah tiket yang melebihi batas SLA |
| Tiket Dieskalasi | Jumlah tiket yang dieskalasi ke vendor |
| Staff Aktif | Daftar staff yang bekerja di shift tersebut |

### 5.2 SLA (Service Level Agreement)

SLA dikonfigurasi berdasarkan kombinasi Unit, Prioritas, dan Kategori Layanan:

| Prioritas | Response Time Target | Resolution Time Target | Escalation Time |
|-----------|----------------------|------------------------|------------------|
| CRITICAL | 15 menit | 2 jam | 1 jam |
| HIGH | 30 menit | 4 jam | 2 jam |
| MEDIUM | 2 jam | 1 hari kerja | 4 jam |
| LOW | 4 jam | 3 hari kerja | 1 hari |

**Catatan:** Nilai SLA di atas adalah default dan dapat dikonfigurasi oleh admin per unit.
- Sistem otomatis menghitung apakah tiket memenuhi SLA atau tidak
- Notifikasi peringatan dikirim ke supervisor saat tiket mendekati SLA breach (70% waktu terpakai)
- Notifikasi eskalasi dikirim saat SLA breach
- Waktu di luar jam kerja dapat dikecualikan dari perhitungan SLA (konfigurasi business hours)

### 5.3 KPI (Key Performance Indicator)

#### 5.3.1 KPI Per Unit

| KPI | Formula / Keterangan |
|-----|----------------------|
| SLA Compliance Rate | (Tiket Selesai dalam SLA / Total Tiket) x 100% |
| Average Resolution Time | Total waktu penyelesaian / Jumlah tiket close |
| Average Response Time | Total waktu respons pertama / Jumlah tiket |
| Ticket Throughput | Jumlah tiket diselesaikan per periode |
| Escalation Rate | (Tiket Dieskalasi / Total Tiket) x 100% |
| Customer Satisfaction | Rata-rata rating bintang dari feedback pemohon |
| Ticket Backlog | Jumlah tiket OPEN + IN_PROGRESS yang belum selesai |

#### 5.3.2 KPI Per Staff

| KPI | Formula / Keterangan |
|-----|----------------------|
| Tiket Ditangani | Jumlah tiket yang diassign dan dikerjakan |
| Tiket Diselesaikan | Jumlah tiket yang di-close oleh staff |
| SLA Compliance Rate | (Tiket Selesai dalam SLA / Total Tiket Staff) x 100% |
| Avg First Response Time | Rata-rata waktu staff pertama merespons tiket |
| Avg Resolution Time | Rata-rata waktu penyelesaian per tiket |
| Handover Count | Jumlah task yang di-handover ke shift berikutnya |
| Customer Rating | Rata-rata rating bintang dari tiket yang ditangani |

---

## 6. MODUL RATING & FEEDBACK

### 6.1 Alur Rating
- Setelah tiket berstatus RESOLVED, sistem mengirim email ke pemohon berisi link rating
- Pemohon dapat memberikan rating 1-5 bintang dan komentar/saran
- Rating hanya bisa diberikan SATU KALI per tiket
- Setelah rating diberikan, tiket otomatis berstatus CLOSED
- Jika pemohon tidak memberikan rating dalam X hari (konfigurasi), tiket auto-close
- Rating dan komentar ditampilkan di laporan KPI unit dan staff

### 6.2 Entitas Data Rating

| Field | Tipe Data | Wajib | Keterangan |
|-------|-----------|-------|-------------|
| rating_id | UUID / BIGINT | Ya | Primary Key |
| ticket_id | FK > tickets | Ya | Tiket yang dinilai (UNIK) |
| score | SMALLINT (1-5) | Ya | Rating bintang 1-5 |
| comment | TEXT | Tidak | Komentar/masukan dari pemohon |
| rated_by_name | VARCHAR(200) | Ya | Nama pemohon yang memberi rating |
| rated_at | TIMESTAMP | Ya | Waktu rating diberikan |

---

## 7. MODUL NOTIFIKASI EMAIL

### 7.1 Daftar Trigger Email Notifikasi

| Event Trigger | Penerima | Konten Email |
|---------------|----------|---------------|
| Tiket baru dibuat | Pemohon + Admin Unit | Nomor tiket, detail, link tracking |
| Tiket di-assign ke staff | Staff yang diassign | Detail tiket + link |
| Staff pertama merespons | Pemohon | Siapa yang menangani + update status |
| Komentar baru ditambahkan | Semua pihak terlibat | Isi komentar + link balas |
| Status tiket berubah | Pemohon + Staff terlibat | Status baru + detail perubahan |
| Tiket dieskalasi ke vendor | Vendor + Pemohon + Admin | Detail eskalasi + link tiket |
| SLA mendekati breach (70%) | Supervisor + Staff | Peringatan + sisa waktu |
| SLA breach terjadi | Supervisor + Admin | Notifikasi pelanggaran SLA |
| Task di-handover | Staff shift berikutnya | Daftar task + catatan handover |
| Tiket RESOLVED | Pemohon | Konfirmasi selesai + link rating |
| Reminder rating (X hari) | Pemohon | Pengingat untuk memberi rating |
| Tiket auto-close | Pemohon | Informasi tiket ditutup otomatis |
| Laporan shift harian | Supervisor + Unit Head | Ringkasan performa shift |

---

## 8. TAMPILAN & USER EXPERIENCE

### 8.1 Dashboard Pemohon (Pengguna Berregistrasi)
- Daftar semua tiket yang pernah dibuat dengan status real-time (seperti Zendesk)
- Filter berdasarkan status, prioritas, tanggal, unit
- Detail tiket menampilkan: nomor tiket, kronologi lengkap, komentar, task progress
- Pemohon dapat melihat siapa yang mengerjakan dan progress masing-masing task
- Notifikasi in-app untuk update tiket
- Tombol konfirmasi 'Selesai' saat tiket berstatus RESOLVED
- Form rating bintang setelah tiket close

### 8.2 Dashboard Admin & Staff

#### 8.2.1 Tampilan List
- Tabel tiket dengan kolom: Nomor Tiket, Judul, Pemohon, Unit, Prioritas, Status, Dibuat, Deadline, SLA
- Filter multi-dimensi: status, prioritas, unit, layanan, staff, rentang tanggal, SLA status
- Sort per kolom
- Bulk action: assign, ubah prioritas, ubah status
- Export ke Excel/CSV/PDF

#### 8.2.2 Tampilan Kanban
- Kolom berdasarkan status tiket: OPEN | IN_PROGRESS | WAITING_REPLY | ESCALATED | RESOLVED
- Card tiket menampilkan: nomor, judul, prioritas (warna), assignee, deadline, SLA indicator
- Drag & drop card antar kolom untuk mengubah status
- Indikator SLA breach dengan warna merah pada card

#### 8.2.3 Fitur Penjadwalan & Prioritas
- Admin dapat mengatur scheduled_at (kapan penanganan dimulai) untuk setiap tiket
- Admin dapat mengatur deadline_at (batas waktu penyelesaian)
- Admin dapat mengubah prioritas tiket kapan saja
- Kalender view untuk melihat jadwal tiket per tanggal
- Timeline view untuk melihat workload staff per hari

---

## 9. ARSITEKTUR SISTEM & DATABASE

### 9.1 Stack Teknologi yang Direkomendasikan

| Layer | Teknologi | Keterangan |
|-------|-----------|-------------|
| Frontend | Next.js + TypeScript + Ant Design / shadcn/ui | SSR, responsive |
| WYSIWYG | TipTap atau Quill.js | Rich text dengan image upload |
| Backend API | Java Spring Boot / Rust Axum | REST API + JWT Auth |
| Database | PostgreSQL | Relational, ACID compliant |
| Cache | Redis | Session, RBAC cache, rate limiting |
| Email | SMTP / SendGrid / Mailgun | Transactional email |
| File Storage | MinIO / S3 | Upload gambar WYSIWYG + lampiran |
| Queue | RabbitMQ / Redis Queue | Async email, notifikasi |

### 9.2 Diagram Tabel Database Utama
*(Diagram ER tidak ditampilkan dalam teks, namun struktur tabel telah dijabarkan di atas)*

---

## 10. KEBUTUHAN NON-FUNGSIONAL

### 10.1 Keamanan (Security)
- Autentikasi menggunakan JWT dengan refresh token rotation
- Password di-hash menggunakan Bcrypt (min cost factor 12)
- Validasi input ketat di sisi backend untuk mencegah SQL Injection dan XSS
- Konten WYSIWYG wajib di-sanitize menggunakan library whitelist HTML
- HTTPS wajib di semua endpoint
- Rate limiting pada endpoint login dan pembuatan tiket
- File upload dibatasi type (image/PDF/DOC) dan ukuran (max 10MB)
- Audit log setiap perubahan data sensitif tersimpan permanen
- Token guest tiket menggunakan UUID v4, expire dalam 30 hari

### 10.2 Performa
- Halaman daftar tiket harus load dalam < 2 detik untuk 1000+ tiket
- API response time < 500ms untuk operasi CRUD standar
- Email notifikasi terkirim dalam < 1 menit setelah event trigger
- Pagination wajib diimplementasikan di semua endpoint list
- RBAC route check menggunakan Redis cache untuk performa

### 10.3 Ketersediaan & Skalabilitas
- Sistem harus tersedia 99.5% uptime (downtime max ~43 jam/tahun)
- Database backup otomatis setiap hari, retensi 30 hari
- Mendukung horizontal scaling untuk backend service
- Database connection pooling untuk efisiensi

---

## 11. ACCEPTANCE CRITERIA

### 11.1 User Management & RBAC
1. Admin dapat membuat role baru dan mengassign menu serta rute tanpa mengubah kode program
2. Satu user dapat memiliki lebih dari satu role, dan akses adalah gabungan (union) semua role
3. Saat role dicabut dari user, akses hilang secara real-time tanpa perlu logout
4. Menu yang tidak diizinkan tidak tampil di sidebar pengguna
5. API endpoint yang tidak diizinkan mengembalikan HTTP 403 dengan pesan jelas

### 11.2 Ticketing System
6. Nomor tiket terunik, ter-generate otomatis dengan format TKT-YYYYMMDD-XXXXX
7. Tiket dapat dibuat tanpa login dengan hanya mengisi nama dan email
8. Pemohon guest menerima email konfirmasi dengan link tracking setelah tiket dibuat
9. Timestamp created_at, first_response_at, resolved_at, closed_at terekam akurat
10. Field attachment mendukung upload 1 file (PDF/DOC/XLS/ZIP/gambar, max 10MB)
11. WYSIWYG editor mendukung upload gambar inline
12. Setiap perubahan status tiket mengirim notifikasi email ke semua pihak terkait

### 11.3 Task & Handover
13. Tiket dapat memiliki multiple task, dan task dapat memiliki subtask
14. Waktu mulai dan selesai setiap task terekam secara akurat
15. Task yang belum selesai dapat di-handover ke shift berikutnya dengan catatan
16. Staff shift berikutnya mendapat notifikasi email berisi task handover
17. Laporan shift menampilkan tiket masuk, selesai, belum selesai, dan dilanjutkan

### 11.4 SLA & KPI
18. Sistem menghitung otomatis apakah tiket memenuhi SLA
19. Notifikasi peringatan terkirim saat 70% batas waktu SLA terpakai
20. Dashboard KPI menampilkan metrik per unit dan per staff
21. Laporan dapat difilter per periode, unit, dan staff

### 11.5 Rating & Feedback
22. Email rating terkirim ke pemohon saat tiket berstatus RESOLVED
23. Rating hanya bisa diberikan satu kali per tiket
24. Rata-rata rating tampil di dashboard KPI unit dan staff

---

## 12. ESTIMASI TIMELINE PENGEMBANGAN

| Fase | Aktivitas | Durasi | Output |
|------|-----------|--------|--------|
| 1 | Desain database & arsitektur + Setup project | 2 minggu | ERD, API spec, project structure |
| 2 | Backend: Auth, User Mgmt, Dynamic RBAC | 3 minggu | API auth, user, role, menu, route |
| 3 | Backend: Ticketing core, komentar, task | 3 minggu | API tiket, komentar, task, handover |
| 4 | Backend: Eskalasi, SLA, KPI, email notif | 2 minggu | API eskalasi, laporan, email service |
| 5 | Frontend: RBAC, User/Role/Menu management | 3 minggu | Admin panel RBAC |
| 6 | Frontend: Portal tiket pemohon + guest | 2 minggu | Halaman buat tiket, tracking |
| 7 | Frontend: Dashboard admin (list+kanban) | 2 minggu | Dashboard admin lengkap |
| 8 | Frontend: Laporan, SLA dashboard, rating | 2 minggu | Halaman laporan & KPI |
| 9 | Testing (UAT) & bug fixing | 2 minggu | UAT report, bug fixed |
| 10 | Deployment, training, go-live | 1 minggu | Sistem live |
| **TOTAL** | | **22 minggu (~5.5 bulan)** | |

---

## 13. RISIKO & MITIGASI

| Risiko | Level | Mitigasi |
|--------|-------|-----------|
| Kompleksitas Dynamic RBAC dapat memperlambat response API | MEDIUM | Implementasi Redis cache untuk RBAC lookup, lazy loading permissions |
| Volume email notifikasi tinggi dapat membebani SMTP server | HIGH | Gunakan queue (RabbitMQ/Redis) + dedicated email service provider |
| Data tiket bertumbuh besar, query lambat | MEDIUM | Indexing database yang tepat, partitioning tabel tiket per tahun |
| Pengguna tidak terbiasa dengan sistem baru | MEDIUM | Training, panduan singkat, UI yang intuitif |
| Konten WYSIWYG rentan XSS attack | HIGH | Sanitasi konten dengan DOMPurify / server-side HTML sanitizer |
| File upload dapat mengandung malware | HIGH | Validasi MIME type, antivirus scan, sandboxed file storage |

---

## 14. PERSETUJUAN DOKUMEN

*(Dokumen ini memerlukan persetujuan dari stakeholder terkait)*