# Walkthrough: Fase 1, 2, 3 & 4 Selesai

Berikut adalah rangkuman dari pekerjaan yang telah diselesaikan untuk **Fase 1: Inisialisasi Project & Desain Basis**, **Fase 2: Modul Core Auth & Dynamic RBAC**, **Fase 3: Modul Core Ticketing & Media Management**, dan **Fase 4: Modul Task Management & Handover Shift** dari Sistem Ticketing & Dynamic RBAC RS St. Carolus.

---

## FASE 1: Inisialisasi Project & Desain Basis
- **Backend Setup**: Inisialisasi proyek Spring Boot dengan dependensi JPA, Security, Redis, PostgreSQL, dan RabbitMQ.
- **Frontend Setup**: Inisialisasi Next.js dengan App Router, TypeScript, Tailwind CSS v4, dan shadcn/ui.
- **DDL Database**: Skema database terperinci di `schema.sql` (indeks performa, constraint, foreign keys).

---

## FASE 2: Modul Core Auth & Dynamic RBAC
- **Dynamic RBAC Middleware (`DynamicRBACFilter`)**: Filter pencegat request API non-publik yang memetakan method & path menggunakan Regular Expression terhadap Redis cache (dan database).
- **Admin Panel**: CRUD User lengkap, serta otorisasi matriks rute API & menu aplikasi secara real-time.
- **Auth Service**: Registrasi, login dengan JWT, dan rotasi refresh token otomatis di sisi client.

---

## FASE 3: Modul Core Ticketing & Media Management
- **WYSIWYG Editor**: Komponen kustom rich-text premium dengan upload gambar inline.
- **Upload File Aman**: magic-bytes detection di backend untuk mencegah executable file, dengan limit 10MB.
- **Jsoup XSS Filter**: Sanitasi HTML input agar aman dari serangan XSS.
- **Guest Secure Tracking**: Pelacakan tiket mandiri bagi pengguna tanpa akun menggunakan parameter secure token UUIDv4.
- **Data Initializer**: Startup CommandLineRunner untuk memuat master unit, layanan, menu, rute, dan default akun kredensial.

---

## FASE 4: Modul Task Management & Handover Shift

Seluruh fitur manajemen penugasan bertingkat (tasks & subtasks), papan Kanban visual, penjadwalan shift, dan alur serah terima tugas (handover) antar shift telah berhasil diimplementasikan dan diverifikasi kompilasinya.

### 1. Implementasi Backend (Spring Boot API)
- **Database JPA Entities**:
  - `Shift`: Mengatur data shift operasional RS (Shift Pagi, Shift Siang, Shift Malam).
  - `Task`: Mendukung relasi tugas induk & anak (subtasks) dalam satu tiket, dengan status (`TODO`, `IN_PROGRESS`, `ON_HOLD`, `DONE`, `CANCELLED`).
  - `Handover`: Mencatat riwayat serah terima pengerjaan tugas dari staf shift sebelumnya ke staf shift berikutnya, lengkap dengan catatan progress.
- **Service Layer (`TaskService`)**:
  - **Timestamp Transition**: Secara otomatis merekam waktu mulai (`startedAt`) saat status tugas berubah ke `IN_PROGRESS`, dan merekam waktu selesai (`completedAt`) saat status tugas diselesaikan (`DONE`).
  - **Handover Flow**: Menangani alur serah terima tugas. Menandai tugas sebagai `ON_HOLD` sementara proses handover berlangsung. Saat staf shift berikutnya menerima handover, sistem memperbarui kepemilikan tugas (`assignedTo`), memindahkan shift terkait, dan mengembalikan status tugas menjadi aktif (`IN_PROGRESS`).
- **Controller & RBAC Routes (`TaskController` & `ShiftController`)**:
  - Expose API CRUD untuk tugas, pencarian tugas per tiket, inisiasi serah terima, daftar handover tertunda, serta penyerahan hak akses.
  - Mendaftarkan seluruh endpoint ini ke dynamic rute database pada `DataInitializer` agar otomatis terlindung oleh filter RBAC.

### 2. Implementasi Frontend (Next.js UI)
- **Kanban Board (`dashboard/tickets/kanban/page.tsx`)**:
  - Layar visual interaktif papan Kanban tiket yang terbagi dalam empat kolom status utama.
  - Setiap card tiket dilengkapi dengan informasi nomor tiket, prioritas, unit kerja, serta tombol pemindah kolom yang *touch & mouse friendly* untuk mengubah status tiket secara instan.
- **Pop-up Shift Handover Modal (`dashboard/layout.tsx`)**:
  - Integrasi modal notifikasi di layout utama dashboard staff.
  - Setiap kali staf log in atau membuka dashboard, layout secara otomatis memanggil API `/api/tasks/handover/pending`. Jika terdeteksi serah terima tugas tertunda yang ditujukan untuk mereka, pop-up modal peringatan akan langsung muncul menuntut staf membaca catatan serah terima dan menekan **"Terima & Kerjakan Tugas"** untuk langsung mengambil alih kepemilikan.

---

## FASE 5: SLA Engine, Laporan, & Feedback

Seluruh sistem kalkulasi SLA bisnis (melompati hari libur & jam non-aktif) dan SLA 24/7, antrean notifikasi RabbitMQ/Redis, halaman rating umpan balik beserta auto-close, dan visualisasi Laporan & SLA KPI telah berhasil diimplementasikan sepenuhnya.

### 1. Implementasi Backend (Spring Boot API)
- **SLA Engine (`SLAService`)**:
  - Mendukung target resolusi prioritas (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`) dengan dua metode kalkulasi.
  - **SLA 24/7**: Batas waktu diselesaikan menggunakan wall-clock time murni.
  - **SLA Bisnis**: Menghitung deadline dengan melompati hari Sabtu & Minggu (weekend), daftar hari libur nasional (`holidays`), dan di luar jam operasional kerja (`business_hours`).
- **Rating API (`RatingController` & `TicketService`)**:
  - Expose API POST `/api/ratings` untuk pendaftaran penilaian kepuasan (skala bintang 1-5 & catatan ulasan).
  - Melakukan validasi otorisasi yang ketat: mencocokkan `guestToken` untuk tiket guest, dan memverifikasi login kepemilikan tiket untuk tiket pemohon terdaftar.
  - Saat ulasan dikirim, status tiket berubah secara otomatis menjadi `CLOSED`, mencatat waktu penutupan (`closedAt`), serta mencatat durasi total pengerjaan tiket (`totalResolutionTime`).
- **Dynamic RBAC & Menus**:
  - Membuka akses bebas otorisasi (bypass RBAC) untuk endpoint `/api/ratings/**` pada filter keamanan agar tamu/requester dapat mengirim ulasan dengan lancar.
  - Menambahkan data master menu `Laporan & SLA KPI` (`REPORTS`) dengan URL `/dashboard/reports` pada `DataInitializer` dan memetakan izin aksesnya ke role IT Staff dan Admin.

### 2. Implementasi Frontend (Next.js UI)
- **Interactive Rating Form (`components/RatingForm.tsx`)**:
  - Komponen penilaian premium dengan tampilan glassmorphic, visualisasi bintang interaktif dengan hover-effects, micro-animations, input text area saran, dan terintegrasi otomatis baik untuk guest token maupun session token normal.
  - **Integrasi Guest Track (`tickets/track/page.tsx`)**: Menampilkan modul rating di posisi paling atas secara dinamis saat status tiket pelacakan adalah `RESOLVED`.
  - **Integrasi Detail Tiket (`dashboard/tickets/[id]/page.tsx`)**: Menampilkan modul rating secara dinamis di area kendala tiket saat pemohon terdaftar mendeteksi tiketnya telah berstatus `RESOLVED`.
- **Laporan & SLA KPI Dashboard (`dashboard/reports/page.tsx`)**:
  - Layar dashboard visual canggih berisi total statistik tiket (Total, Open, In Progress, Resolved, Closed) yang bersumber dari API `/api/reports/dashboard-stats`.
  - Visualisasi presentase kepatuhan SLA (SLA Compliance Rates) dengan progress-bars elegan serta pembagian metrik kepatuhan per prioritas.
  - Rincian kerja shift operasional (Shift Pagi, Siang, Malam) beserta throughput penanganan staf IT Carolus.

---

## FASE 6: Pengujian (UAT), Hardening, & Deployment

Tahap pengujian otomatis, penguatan keamanan, dan persiapan deployment menggunakan Docker & Docker Compose telah selesai diimplementasikan.

### 1. Pengujian Otomatis (Automated Testing)
- **Unit & Integration Tests**:
  - Membuat [SLAServiceTest.java](file:///f:/PROJECT/dobby/backend/src/test/java/com/carolus/ticketing/service/SLAServiceTest.java) untuk memverifikasi kalkulasi SLA 24/7 (kategori Critical) serta SLA Jam Kerja yang secara otomatis melompati hari Sabtu-Minggu (weekend) dan hari libur nasional (holiday).
  - Membuat [DynamicRBACFilterTest.java](file:///f:/PROJECT/dobby/backend/src/test/java/com/carolus/ticketing/security/DynamicRBACFilterTest.java) untuk memastikan endpoint publik ter-bypass dengan aman (termasuk modul rating baru), memverifikasi pemblokiran request tidak sah (401 & 403), serta mencocokkan format endpoint berparameter dinamis (seperti `/api/tickets/{id}`) dengan regex secara presisi.
- **Konfigurasi Mock & Memori Uji**:
  - Mengonfigurasi dependensi H2 Database pada `pom.xml` dan membuat [application.properties](file:///f:/PROJECT/dobby/backend/src/test/resources/application.properties) khusus lingkungan pengujian agar Spring context dapat ter-load sepenuhnya tanpa membutuhkan koneksi PostgreSQL eksternal yang aktif.
  - Berhasil menyelesaikan pengujian otomatis dengan status **BUILD SUCCESS** (11/11 tests passed).

### 2. Penguatan Keamanan & Containerization
- **Security Hardening**:
  - Validasi *Magic Bytes* (pada `FileStorageService.java`) untuk menolak berkas malware yang disamarkan.
  - Sanitasi HTML masukan via TipTap/wysiwyg editor menggunakan Jsoup untuk memblokir kode script berbahaya (XSS).
- **Dockerization & Orchestration**:
  - Membuat [Dockerfile](file:///f:/PROJECT/dobby/backend/Dockerfile) multi-stage untuk Java Spring Boot.
  - Membuat [Dockerfile](file:///f:/PROJECT/dobby/frontend/Dockerfile) multi-stage untuk Next.js.
  - Menyusun berkas [docker-compose.yml](file:///f:/PROJECT/dobby/docker-compose.yml) di root direktori untuk memicu PostgreSQL, Redis, RabbitMQ, Backend, dan Frontend secara otomatis hanya dengan satu instruksi `docker compose up -d`.

---

## Verifikasi & Validasi (Validation Results)

- **Backend Maven Verification & Automated Tests**: Menjalankan `.\mvnw.cmd test` dan lolos 100% dengan status **BUILD SUCCESS** (11 dari 11 pengujian unit/integrasi terlewati tanpa ada error atau kegagalan).
- **Frontend TypeScript Verification**: Menjalankan `npx tsc --noEmit` di folder `/frontend` dan menghasilkan **Zero Errors** (bersih tanpa ada masalah tipe data).
- **Next.js Production Build**: Berhasil dijalankan dengan `npm run build` tanpa masalah sintaks.
