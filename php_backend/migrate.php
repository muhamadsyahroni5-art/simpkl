<?php
/**
 * Migrasi idempotent: menyesuaikan tabel lama (database.sql) dengan
 * kolom yang dibutuhkan API React. Aman dijalankan berulang.
 * Jalankan: php php_backend/migrate.php
 */
require_once __DIR__ . '/config/koneksi.php';

function has_column(PDO $pdo, string $table, string $column): bool
{
    $stmt = $pdo->query("SHOW COLUMNS FROM `$table` LIKE " . $pdo->quote($column));
    return (bool) $stmt->fetch();
}

function has_index(PDO $pdo, string $table, string $index): bool
{
    $stmt = $pdo->query("SHOW INDEX FROM `$table` WHERE Key_name = " . $pdo->quote($index));
    return (bool) $stmt->fetch();
}

function add_column(PDO $pdo, string $table, string $column, string $definition): void
{
    if (!has_column($pdo, $table, $column)) {
        $pdo->exec("ALTER TABLE `$table` ADD COLUMN `$column` $definition");
        echo "  + $table.$column\n";
    }
}

function add_unique(PDO $pdo, string $table, string $index, string $column): void
{
    if (!has_index($pdo, $table, $index)) {
        $pdo->exec("ALTER TABLE `$table` ADD UNIQUE KEY `$index` (`$column`)");
        echo "  + index $table.$index\n";
    }
}

echo "Migrasi skema...\n";

add_column($pdo, 'users', 'client_id', 'VARCHAR(50) NULL');
add_unique($pdo, 'users', 'uq_users_client', 'client_id');

add_column($pdo, 'students', 'client_id', 'VARCHAR(50) NULL');
add_unique($pdo, 'students', 'uq_students_client', 'client_id');
$pdo->exec("ALTER TABLE `students` MODIFY `photo` MEDIUMTEXT NULL");

add_column($pdo, 'attendance', 'client_id', 'VARCHAR(50) NULL');
add_unique($pdo, 'attendance', 'uq_attendance_client', 'client_id');

add_column($pdo, 'activities', 'client_id', 'VARCHAR(50) NULL');
add_unique($pdo, 'activities', 'uq_activities_client', 'client_id');

add_column($pdo, 'assessments', 'client_id', 'VARCHAR(50) NULL');
add_unique($pdo, 'assessments', 'uq_assessments_client', 'client_id');
add_column($pdo, 'assessments', 'inisiatif', 'DECIMAL(5,2) NOT NULL DEFAULT 0');
add_column($pdo, 'assessments', 'nama_bidang_keahlian', 'VARCHAR(150) NULL');
add_column($pdo, 'assessments', 'nilai_bidang_keahlian', 'DECIMAL(5,2) NOT NULL DEFAULT 0');
add_column($pdo, 'assessments', 'tanggal_penilaian', 'DATE NULL');
add_column($pdo, 'assessments', 'penilai_nama', 'VARCHAR(150) NULL');
add_column($pdo, 'assessments', 'penilai_nip', 'VARCHAR(30) NULL');

add_column($pdo, 'settings', 'auto_logout_enabled', 'TINYINT(1) NOT NULL DEFAULT 1');
add_column($pdo, 'settings', 'running_speed_seconds', 'INT NOT NULL DEFAULT 22');
add_column($pdo, 'settings', 'running_theme', "VARCHAR(20) NOT NULL DEFAULT 'emerald'");
add_column($pdo, 'settings', 'running_enabled', 'TINYINT(1) NOT NULL DEFAULT 1');

$pdo->exec("CREATE TABLE IF NOT EXISTS `app_meta` (
  `k` VARCHAR(50) PRIMARY KEY,
  `v` VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

$pdo->exec("UPDATE users SET client_id = CONCAT('usr-', id) WHERE client_id IS NULL");
$pdo->exec("UPDATE students SET client_id = CONCAT('std-', id) WHERE client_id IS NULL");
$pdo->exec("UPDATE attendance SET client_id = CONCAT('att-', id) WHERE client_id IS NULL");
$pdo->exec("UPDATE activities SET client_id = CONCAT('act-', id) WHERE client_id IS NULL");
$pdo->exec("UPDATE assessments SET client_id = CONCAT('ass-', id) WHERE client_id IS NULL");

// Koreksi koordinat default lama yang meleset ~1,8 km dari Kantor Kemenag Lebak.
// Hanya diubah jika masih memakai nilai default lama, agar koordinat yang sudah disetel admin tidak tertimpa.
$pdo->exec("UPDATE gps_config SET latitude = -6.359347, longitude = 106.254574
            WHERE id = 1 AND latitude = -6.367910 AND longitude = 106.268530");
$pdo->exec("UPDATE settings SET gps_lat = -6.359347, gps_lng = 106.254574
            WHERE id = 1 AND gps_lat = -6.36791 AND gps_lng = 106.26853");

echo "Selesai.\n";
