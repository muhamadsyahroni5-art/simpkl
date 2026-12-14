-- ==============================================================
-- SKEMA DATABASE: sim_pkl_kemenag
-- Dipakai bersama oleh aplikasi React (API JSON) dan aplikasi PHP.
-- Tidak berisi seed; data awal diisi otomatis dari browser saat
-- aplikasi React pertama kali dibuka (lihat api.php?action=bootstrap).
-- ==============================================================

CREATE DATABASE IF NOT EXISTS `sim_pkl_kemenag` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `sim_pkl_kemenag`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` VARCHAR(50) DEFAULT NULL,
  `nama` VARCHAR(150) NOT NULL,
  `nip` VARCHAR(30) NOT NULL UNIQUE,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `jabatan` VARCHAR(100) NOT NULL,
  `seksi` VARCHAR(100) NOT NULL,
  `role` ENUM('super_admin', 'admin', 'admin_seksi', 'opr_pembimbing') NOT NULL DEFAULT 'opr_pembimbing',
  `no_hp` VARCHAR(20) NOT NULL,
  `email` VARCHAR(100) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_users_client` (`client_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `students` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` VARCHAR(50) DEFAULT NULL,
  `photo` MEDIUMTEXT DEFAULT NULL,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `nama` VARCHAR(150) NOT NULL,
  `nisn` VARCHAR(20) NOT NULL UNIQUE,
  `tempat_lahir` VARCHAR(100) NOT NULL,
  `tanggal_lahir` DATE NOT NULL,
  `kelas` VARCHAR(50) NOT NULL,
  `program_keahlian` VARCHAR(100) NOT NULL,
  `no_hp` VARCHAR(20) NOT NULL,
  `asal_sekolah` VARCHAR(150) NOT NULL,
  `pembimbing_sekolah` VARCHAR(150) NOT NULL,
  `no_hp_pembimbing` VARCHAR(20) NOT NULL,
  `alamat` TEXT NOT NULL,
  `tempat_penugasan` VARCHAR(100) NOT NULL,
  `pembimbing_kantor` VARCHAR(150) NOT NULL,
  `nip_pembimbing` VARCHAR(30) NOT NULL,
  `status` ENUM('Aktif', 'Selesai', 'Berhenti/Pindah') NOT NULL DEFAULT 'Aktif',
  `tahun` VARCHAR(4) NOT NULL DEFAULT '2026',
  `tanggal_mulai` DATE DEFAULT NULL,
  `tanggal_selesai` DATE DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_students_client` (`client_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `attendance` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` VARCHAR(50) DEFAULT NULL,
  `student_id` INT NOT NULL,
  `tanggal` DATE NOT NULL,
  `jam_masuk` VARCHAR(10) DEFAULT '-',
  `jam_pulang` VARCHAR(10) DEFAULT '-',
  `status` ENUM('Hadir', 'Sakit', 'Alfa', 'Izin') NOT NULL DEFAULT 'Hadir',
  `keterangan` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_attendance_client` (`client_id`),
  FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `activities` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` VARCHAR(50) DEFAULT NULL,
  `student_id` INT NOT NULL,
  `tanggal` DATE NOT NULL,
  `uraian_kegiatan` TEXT NOT NULL,
  `jam_mulai` VARCHAR(10) NOT NULL,
  `jam_selesai` VARCHAR(10) NOT NULL,
  `output_kegiatan` TEXT NOT NULL,
  `kendala` TEXT DEFAULT NULL,
  `status_verifikasi` ENUM('Disetujui', 'Menunggu', 'Perlu Revisi') NOT NULL DEFAULT 'Menunggu',
  `catatan_pembimbing` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_activities_client` (`client_id`),
  FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `assessments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` VARCHAR(50) DEFAULT NULL,
  `student_id` INT NOT NULL UNIQUE,
  `disiplin_waktu` DECIMAL(5,2) NOT NULL DEFAULT 85.00,
  `tanggung_jawab` DECIMAL(5,2) NOT NULL DEFAULT 85.00,
  `kebersihan_kerapihan` DECIMAL(5,2) NOT NULL DEFAULT 85.00,
  `kemampuan_kerja` DECIMAL(5,2) NOT NULL DEFAULT 85.00,
  `kerjasama_tim` DECIMAL(5,2) NOT NULL DEFAULT 85.00,
  `etika_kesopanan` DECIMAL(5,2) NOT NULL DEFAULT 85.00,
  `inisiatif` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `nama_bidang_keahlian` VARCHAR(150) DEFAULT NULL,
  `nilai_bidang_keahlian` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `nilai_rata_rata` DECIMAL(5,2) NOT NULL DEFAULT 85.00,
  `grade` VARCHAR(5) NOT NULL DEFAULT 'B',
  `predikat` VARCHAR(50) NOT NULL DEFAULT 'Baik',
  `catatan` TEXT DEFAULT NULL,
  `tanggal_penilaian` DATE DEFAULT NULL,
  `penilai_nama` VARCHAR(150) DEFAULT NULL,
  `penilai_nip` VARCHAR(30) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_assessments_client` (`client_id`),
  FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `settings` (
  `id` INT PRIMARY KEY DEFAULT 1,
  `running_text` TEXT NOT NULL,
  `auto_logout_minutes` INT NOT NULL DEFAULT 15,
  `auto_logout_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `gps_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `gps_lat` DECIMAL(10,8) NOT NULL DEFAULT -6.359347,
  `gps_lng` DECIMAL(11,8) NOT NULL DEFAULT 106.254574,
  `gps_radius` INT NOT NULL DEFAULT 100,
  `running_speed_seconds` INT NOT NULL DEFAULT 22,
  `running_theme` VARCHAR(20) NOT NULL DEFAULT 'emerald',
  `running_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `gps_config` (
  `id` INT PRIMARY KEY DEFAULT 1,
  `is_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `latitude` DECIMAL(10,6) NOT NULL DEFAULT -6.359347,
  `longitude` DECIMAL(10,6) NOT NULL DEFAULT 106.254574,
  `radius_meters` INT NOT NULL DEFAULT 100,
  `office_name` VARCHAR(255) NOT NULL DEFAULT 'Kantor Kementerian Agama Kabupaten Lebak',
  `office_address` VARCHAR(500) NOT NULL DEFAULT 'Jl. Siliwangi No. 2 Rangkasbitung, Kab. Lebak, Banten 42314',
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `settings_gps_location` (
  `id` INT PRIMARY KEY DEFAULT 1,
  `latitude` DECIMAL(10,8) NOT NULL DEFAULT -6.359347,
  `longitude` DECIMAL(11,8) NOT NULL DEFAULT 106.254574,
  `radius_meters` INT NOT NULL DEFAULT 100,
  `office_name` VARCHAR(150) NOT NULL DEFAULT 'Kantor Kementerian Agama Kabupaten Lebak',
  `office_address` TEXT DEFAULT NULL,
  `is_enabled` TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO `settings` (`id`, `running_text`) VALUES (1, '')
ON DUPLICATE KEY UPDATE `id` = `id`;

INSERT INTO `gps_config` (`id`) VALUES (1)
ON DUPLICATE KEY UPDATE `id` = `id`;

INSERT INTO `settings_gps_location` (`id`) VALUES (1)
ON DUPLICATE KEY UPDATE `id` = `id`;

CREATE TABLE IF NOT EXISTS `app_meta` (
  `k` VARCHAR(50) PRIMARY KEY,
  `v` VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
