<?php
/**
 * JSON API untuk aplikasi React SIMAGANG.
 * Memakai database & session yang sama dengan aplikasi PHP di folder ini.
 */
ini_set('display_errors', '0');
error_reporting(E_ALL);
session_start();
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/config/koneksi.php';

function out($data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function input(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function require_login(): void
{
    if (empty($_SESSION['user_id'])) {
        out(['error' => 'Sesi berakhir. Silakan login ulang.'], 401);
    }
}

function valid_date($value): ?string
{
    return is_string($value) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) ? $value : null;
}

function map_user(array $r): array
{
    return [
        'id' => $r['client_id'] ?: 'usr-' . $r['id'],
        'nama' => $r['nama'],
        'nip' => $r['nip'],
        'username' => $r['username'],
        'jabatan' => $r['jabatan'],
        'seksi' => $r['seksi'],
        'role' => $r['role'],
        'noHp' => $r['no_hp'],
        'email' => $r['email'] ?? '',
    ];
}

function map_student(array $r): array
{
    return [
        'id' => $r['client_id'] ?: 'std-' . $r['id'],
        'photo' => $r['photo'] ?? '',
        'username' => $r['username'],
        'nama' => $r['nama'],
        'nisn' => $r['nisn'],
        'tempatLahir' => $r['tempat_lahir'],
        'tanggalLahir' => $r['tanggal_lahir'] ?? '',
        'kelas' => $r['kelas'],
        'programKeahlian' => $r['program_keahlian'],
        'noHp' => $r['no_hp'],
        'asalSekolah' => $r['asal_sekolah'],
        'pembimbingSekolah' => $r['pembimbing_sekolah'],
        'noHpPembimbing' => $r['no_hp_pembimbing'],
        'alamat' => $r['alamat'],
        'tempatPenugasan' => $r['tempat_penugasan'],
        'pembimbingKantor' => $r['pembimbing_kantor'],
        'nipPembimbing' => $r['nip_pembimbing'],
        'status' => $r['status'],
        'tahun' => $r['tahun'],
        'tanggalMulai' => $r['tanggal_mulai'] ?? '',
        'tanggalSelesai' => $r['tanggal_selesai'] ?? '',
    ];
}

function map_attendance(array $r): array
{
    return [
        'id' => $r['client_id'] ?: 'att-' . $r['id'],
        'studentId' => $r['student_client_id'] ?: 'std-' . $r['student_id'],
        'studentNama' => $r['nama'],
        'nisn' => $r['nisn'],
        'seksi' => $r['tempat_penugasan'],
        'tanggal' => $r['tanggal'],
        'jamMasuk' => $r['jam_masuk'],
        'jamPulang' => $r['jam_pulang'],
        'status' => $r['status'],
        'keterangan' => $r['keterangan'] ?? '',
        'pembimbingSekolah' => $r['pembimbing_sekolah'],
        'noHpPembimbing' => $r['no_hp_pembimbing'],
    ];
}

function map_activity(array $r): array
{
    return [
        'id' => $r['client_id'] ?: 'act-' . $r['id'],
        'studentId' => $r['student_client_id'] ?: 'std-' . $r['student_id'],
        'studentNama' => $r['nama'],
        'nisn' => $r['nisn'],
        'seksi' => $r['tempat_penugasan'],
        'tanggal' => $r['tanggal'],
        'uraianKegiatan' => $r['uraian_kegiatan'],
        'jamMulai' => $r['jam_mulai'],
        'jamSelesai' => $r['jam_selesai'],
        'outputKegiatan' => $r['output_kegiatan'],
        'kendala' => $r['kendala'] ?? '',
        'statusVerifikasi' => $r['status_verifikasi'],
        'catatanPembimbing' => $r['catatan_pembimbing'] ?? '',
    ];
}

function map_assessment(array $r): array
{
    return [
        'id' => $r['client_id'] ?: 'ass-' . $r['id'],
        'studentId' => $r['student_client_id'] ?: 'std-' . $r['student_id'],
        'studentNama' => $r['nama'],
        'nisn' => $r['nisn'],
        'seksi' => $r['tempat_penugasan'],
        'kedisiplinan' => (float) $r['disiplin_waktu'],
        'inisiatif' => (float) ($r['inisiatif'] ?? 0),
        'kerjasama' => (float) $r['kerjasama_tim'],
        'tanggungJawab' => (float) $r['tanggung_jawab'],
        'kebersihan' => (float) $r['kebersihan_kerapihan'],
        'namaBidangKeahlian' => $r['nama_bidang_keahlian'] ?? '',
        'nilaiBidangKeahlian' => (float) ($r['nilai_bidang_keahlian'] ?? 0),
        'nilaiRataRata' => (float) $r['nilai_rata_rata'],
        'grade' => $r['grade'],
        'predikat' => $r['predikat'],
        'catatan' => $r['catatan'] ?? '',
        'tanggalPenilaian' => $r['tanggal_penilaian'] ?? '',
        'penilaiNama' => $r['penilai_nama'] ?? '',
        'penilaiNip' => $r['penilai_nip'] ?? '',
    ];
}

function student_db_id(PDO $pdo, string $clientId): ?int
{
    $stmt = $pdo->prepare("SELECT id FROM students WHERE client_id = ? LIMIT 1");
    $stmt->execute([$clientId]);
    $id = $stmt->fetchColumn();
    return $id ? (int) $id : null;
}

function save_user(PDO $pdo, array $d): void
{
    $pw = trim((string) ($d['password'] ?? ''));
    $hash = $pw !== '' ? md5($pw) : null;
    $insertHash = $hash ?? md5('password123');
    $stmt = $pdo->prepare(
        "INSERT INTO users (client_id, nama, nip, username, password, jabatan, seksi, role, no_hp, email)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           client_id = VALUES(client_id), nama = VALUES(nama), nip = VALUES(nip),
           username = VALUES(username), jabatan = VALUES(jabatan), seksi = VALUES(seksi),
           role = VALUES(role), no_hp = VALUES(no_hp), email = VALUES(email),
           password = IF(? IS NULL, password, VALUES(password))"
    );
    $stmt->execute([
        $d['id'], $d['nama'], $d['nip'], $d['username'], $insertHash,
        $d['jabatan'], $d['seksi'], $d['role'], $d['noHp'], $d['email'] ?? null,
        $hash,
    ]);
}

function save_student(PDO $pdo, array $d): void
{
    $pw = trim((string) ($d['password'] ?? ''));
    $hash = $pw !== '' ? md5($pw) : null;
    $insertHash = $hash ?? md5('password123');
    $status = in_array($d['status'], ['Aktif', 'Selesai', 'Berhenti/Pindah'], true) ? $d['status'] : 'Aktif';
    $stmt = $pdo->prepare(
        "INSERT INTO students
          (client_id, photo, username, password, nama, nisn, tempat_lahir, tanggal_lahir, kelas,
           program_keahlian, no_hp, asal_sekolah, pembimbing_sekolah, no_hp_pembimbing, alamat,
           tempat_penugasan, pembimbing_kantor, nip_pembimbing, status, tahun, tanggal_mulai, tanggal_selesai)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           client_id = VALUES(client_id), photo = VALUES(photo), username = VALUES(username),
           nama = VALUES(nama), nisn = VALUES(nisn), tempat_lahir = VALUES(tempat_lahir),
           tanggal_lahir = VALUES(tanggal_lahir), kelas = VALUES(kelas),
           program_keahlian = VALUES(program_keahlian), no_hp = VALUES(no_hp),
           asal_sekolah = VALUES(asal_sekolah), pembimbing_sekolah = VALUES(pembimbing_sekolah),
           no_hp_pembimbing = VALUES(no_hp_pembimbing), alamat = VALUES(alamat),
           tempat_penugasan = VALUES(tempat_penugasan), pembimbing_kantor = VALUES(pembimbing_kantor),
           nip_pembimbing = VALUES(nip_pembimbing), status = VALUES(status), tahun = VALUES(tahun),
           tanggal_mulai = VALUES(tanggal_mulai), tanggal_selesai = VALUES(tanggal_selesai),
           password = IF(? IS NULL, password, VALUES(password))"
    );
    $stmt->execute([
        $d['id'], $d['photo'] ?? '', $d['username'], $insertHash, $d['nama'], $d['nisn'],
        $d['tempatLahir'], valid_date($d['tanggalLahir'] ?? '') ?? '2000-01-01', $d['kelas'],
        $d['programKeahlian'], $d['noHp'], $d['asalSekolah'], $d['pembimbingSekolah'],
        $d['noHpPembimbing'], $d['alamat'], $d['tempatPenugasan'], $d['pembimbingKantor'],
        $d['nipPembimbing'], $status, $d['tahun'] ?: date('Y'),
        valid_date($d['tanggalMulai'] ?? ''), valid_date($d['tanggalSelesai'] ?? ''),
        $hash,
    ]);
}

function save_attendance(PDO $pdo, array $d): void
{
    $studentId = student_db_id($pdo, (string) ($d['studentId'] ?? ''));
    $date = valid_date($d['tanggal'] ?? '');
    if (!$studentId || !$date) {
        return;
    }
    $status = in_array($d['status'], ['Hadir', 'Sakit', 'Alfa', 'Izin'], true) ? $d['status'] : 'Hadir';
    $stmt = $pdo->prepare(
        "INSERT INTO attendance (client_id, student_id, tanggal, jam_masuk, jam_pulang, status, keterangan)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           student_id = VALUES(student_id), tanggal = VALUES(tanggal),
           jam_masuk = VALUES(jam_masuk), jam_pulang = VALUES(jam_pulang),
           status = VALUES(status), keterangan = VALUES(keterangan)"
    );
    $stmt->execute([
        $d['id'], $studentId, $date, $d['jamMasuk'] ?? '-', $d['jamPulang'] ?? '-',
        $status, $d['keterangan'] ?? '',
    ]);
}

function save_activity(PDO $pdo, array $d): void
{
    $studentId = student_db_id($pdo, (string) ($d['studentId'] ?? ''));
    $date = valid_date($d['tanggal'] ?? '');
    if (!$studentId || !$date) {
        return;
    }
    $status = in_array($d['statusVerifikasi'], ['Disetujui', 'Menunggu', 'Perlu Revisi'], true)
        ? $d['statusVerifikasi'] : 'Menunggu';
    $stmt = $pdo->prepare(
        "INSERT INTO activities
          (client_id, student_id, tanggal, uraian_kegiatan, jam_mulai, jam_selesai,
           output_kegiatan, kendala, status_verifikasi, catatan_pembimbing)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           student_id = VALUES(student_id), tanggal = VALUES(tanggal),
           uraian_kegiatan = VALUES(uraian_kegiatan), jam_mulai = VALUES(jam_mulai),
           jam_selesai = VALUES(jam_selesai), output_kegiatan = VALUES(output_kegiatan),
           kendala = VALUES(kendala), status_verifikasi = VALUES(status_verifikasi),
           catatan_pembimbing = VALUES(catatan_pembimbing)"
    );
    $stmt->execute([
        $d['id'], $studentId, $date, $d['uraianKegiatan'], $d['jamMulai'], $d['jamSelesai'],
        $d['outputKegiatan'], $d['kendala'] ?? '', $status, $d['catatanPembimbing'] ?? '',
    ]);
}

function save_assessment(PDO $pdo, array $d): void
{
    $studentId = student_db_id($pdo, (string) ($d['studentId'] ?? ''));
    if (!$studentId) {
        return;
    }
    $stmt = $pdo->prepare(
        "INSERT INTO assessments
          (client_id, student_id, disiplin_waktu, tanggung_jawab, kebersihan_kerapihan,
           kerjasama_tim, inisiatif, nama_bidang_keahlian, nilai_bidang_keahlian,
           nilai_rata_rata, grade, predikat, catatan, tanggal_penilaian, penilai_nama, penilai_nip)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           client_id = VALUES(client_id), disiplin_waktu = VALUES(disiplin_waktu),
           tanggung_jawab = VALUES(tanggung_jawab), kebersihan_kerapihan = VALUES(kebersihan_kerapihan),
           kerjasama_tim = VALUES(kerjasama_tim), inisiatif = VALUES(inisiatif),
           nama_bidang_keahlian = VALUES(nama_bidang_keahlian),
           nilai_bidang_keahlian = VALUES(nilai_bidang_keahlian),
           nilai_rata_rata = VALUES(nilai_rata_rata), grade = VALUES(grade),
           predikat = VALUES(predikat), catatan = VALUES(catatan),
           tanggal_penilaian = VALUES(tanggal_penilaian), penilai_nama = VALUES(penilai_nama),
           penilai_nip = VALUES(penilai_nip)"
    );
    $stmt->execute([
        $d['id'], $studentId, $d['kedisiplinan'] ?? 0, $d['tanggungJawab'] ?? 0,
        $d['kebersihan'] ?? 0, $d['kerjasama'] ?? 0, $d['inisiatif'] ?? 0,
        $d['namaBidangKeahlian'] ?? '', $d['nilaiBidangKeahlian'] ?? 0,
        $d['nilaiRataRata'] ?? 0, $d['grade'] ?? 'D', $d['predikat'] ?? 'Kurang',
        $d['catatan'] ?? '', valid_date($d['tanggalPenilaian'] ?? ''),
        $d['penilaiNama'] ?? '', $d['penilaiNip'] ?? '',
    ]);
}

function backfill_client_ids(PDO $pdo): void
{
    $pdo->exec("UPDATE users SET client_id = CONCAT('usr-', id) WHERE client_id IS NULL");
    $pdo->exec("UPDATE students SET client_id = CONCAT('std-', id) WHERE client_id IS NULL");
    $pdo->exec("UPDATE attendance SET client_id = CONCAT('att-', id) WHERE client_id IS NULL");
    $pdo->exec("UPDATE activities SET client_id = CONCAT('act-', id) WHERE client_id IS NULL");
    $pdo->exec("UPDATE assessments SET client_id = CONCAT('ass-', id) WHERE client_id IS NULL");
}

function save_settings(PDO $pdo, array $rt, array $al, array $gps): void
{
    $stmt = $pdo->prepare(
        "INSERT INTO settings
           (id, running_text, auto_logout_minutes, auto_logout_enabled, gps_enabled, gps_lat, gps_lng, gps_radius,
            running_speed_seconds, running_theme, running_enabled)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           running_text = VALUES(running_text), auto_logout_minutes = VALUES(auto_logout_minutes),
           auto_logout_enabled = VALUES(auto_logout_enabled),
           gps_enabled = VALUES(gps_enabled), gps_lat = VALUES(gps_lat), gps_lng = VALUES(gps_lng),
           gps_radius = VALUES(gps_radius), running_speed_seconds = VALUES(running_speed_seconds),
           running_theme = VALUES(running_theme), running_enabled = VALUES(running_enabled)"
    );
    $stmt->execute([
        $rt['text'] ?? '', (int) ($al['timeoutMinutes'] ?? 15),
        !empty($al['isEnabled']) ? 1 : 0,
        !empty($gps['isEnabled']) ? 1 : 0, $gps['latitude'] ?? 0, $gps['longitude'] ?? 0,
        (int) ($gps['radiusMeters'] ?? 100), (int) ($rt['speedSeconds'] ?? 22),
        $rt['theme'] ?? 'emerald', !empty($rt['isEnabled']) ? 1 : 0,
    ]);

    $stmt = $pdo->prepare(
        "INSERT INTO gps_config (id, is_enabled, latitude, longitude, radius_meters, office_name, office_address)
         VALUES (1, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           is_enabled = VALUES(is_enabled), latitude = VALUES(latitude), longitude = VALUES(longitude),
           radius_meters = VALUES(radius_meters), office_name = VALUES(office_name),
           office_address = VALUES(office_address)"
    );
    $stmt->execute([
        !empty($gps['isEnabled']) ? 1 : 0, $gps['latitude'] ?? 0, $gps['longitude'] ?? 0,
        (int) ($gps['radiusMeters'] ?? 100), $gps['officeName'] ?? '', $gps['officeAddress'] ?? '',
    ]);
}

function run_bootstrap(PDO $pdo, array $in): bool
{
    $pdo->beginTransaction();
    try {
        // Klaim sekali secara atomik; rollback juga membatalkan klaim jika gagal.
        $claim = $pdo->prepare("INSERT IGNORE INTO app_meta (k, v) VALUES ('react_migrated', '1')");
        $claim->execute();
        if ($claim->rowCount() === 0) {
            $pdo->rollBack();
            return false;
        }

        foreach ($in['users'] ?? [] as $row) {
            save_user($pdo, $row);
        }
        foreach ($in['students'] ?? [] as $row) {
            save_student($pdo, $row);
        }
        foreach ($in['assessments'] ?? [] as $row) {
            save_assessment($pdo, $row);
        }
        foreach ($in['attendance'] ?? [] as $row) {
            save_attendance($pdo, $row);
        }
        foreach ($in['activities'] ?? [] as $row) {
            save_activity($pdo, $row);
        }
        save_settings(
            $pdo,
            $in['runningText'] ?? [],
            $in['autoLogout'] ?? [],
            $in['gpsConfig'] ?? []
        );
        $pdo->commit();
        return true;
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

$action = $_GET['action'] ?? '';
$in = input();

try {
    switch ($action) {
        case 'bootstrap':
            out(['seeded' => run_bootstrap($pdo, $in)]);

        case 'login':
            $type = $in['type'] ?? 'admin';
            $username = trim((string) ($in['username'] ?? ''));
            $hash = md5(trim((string) ($in['password'] ?? '')));

            if ($type === 'siswa') {
                $stmt = $pdo->prepare("SELECT * FROM students WHERE username = ? AND password = ?");
                $stmt->execute([$username, $hash]);
                $row = $stmt->fetch();
                if (!$row) {
                    out(['error' => 'Username atau password siswa salah.'], 401);
                }
                $_SESSION['user_id'] = $row['id'];
                $_SESSION['nama'] = $row['nama'];
                $_SESSION['nisn'] = $row['nisn'];
                $_SESSION['role'] = 'siswa';
                $_SESSION['seksi'] = $row['tempat_penugasan'];
                out(['user' => array_merge(map_student($row), ['role' => 'siswa'])]);
            }

            $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ? AND password = ?");
            $stmt->execute([$username, $hash]);
            $row = $stmt->fetch();
            if (!$row) {
                out(['error' => 'Username atau password pegawai salah.'], 401);
            }
            $_SESSION['user_id'] = $row['id'];
            $_SESSION['nama'] = $row['nama'];
            $_SESSION['nip'] = $row['nip'];
            $_SESSION['role'] = $row['role'];
            $_SESSION['seksi'] = $row['seksi'];
            out(['user' => map_user($row)]);

        case 'logout':
            $_SESSION = [];
            session_destroy();
            out(['ok' => true]);

        case 'load':
            require_login();
            backfill_client_ids($pdo);

            $users = $pdo->query("SELECT * FROM users ORDER BY id")->fetchAll();
            $students = $pdo->query("SELECT * FROM students ORDER BY id")->fetchAll();
            $attendance = $pdo->query(
                "SELECT a.*, s.client_id AS student_client_id, s.nama, s.nisn,
                        s.tempat_penugasan, s.pembimbing_sekolah, s.no_hp_pembimbing
                 FROM attendance a JOIN students s ON s.id = a.student_id
                 ORDER BY a.tanggal DESC, a.id DESC"
            )->fetchAll();
            $activities = $pdo->query(
                "SELECT a.*, s.client_id AS student_client_id, s.nama, s.nisn, s.tempat_penugasan
                 FROM activities a JOIN students s ON s.id = a.student_id
                 ORDER BY a.tanggal DESC, a.id DESC"
            )->fetchAll();
            $assessments = $pdo->query(
                "SELECT a.*, s.client_id AS student_client_id, s.nama, s.nisn, s.tempat_penugasan
                 FROM assessments a JOIN students s ON s.id = a.student_id
                 ORDER BY a.id DESC"
            )->fetchAll();

            $setting = $pdo->query("SELECT * FROM settings WHERE id = 1")->fetch() ?: [];
            $gps = $pdo->query("SELECT * FROM gps_config WHERE id = 1")->fetch() ?: [];
            if (!$setting) {
                $pdo->exec("INSERT INTO settings (id, running_text) VALUES (1, '')");
                $setting = $pdo->query("SELECT * FROM settings WHERE id = 1")->fetch();
            }
            if (!$gps) {
                $pdo->exec("INSERT INTO gps_config (id) VALUES (1)");
                $gps = $pdo->query("SELECT * FROM gps_config WHERE id = 1")->fetch();
            }

            out([
                'users' => array_map('map_user', $users),
                'students' => array_map('map_student', $students),
                'attendance' => array_map('map_attendance', $attendance),
                'activities' => array_map('map_activity', $activities),
                'assessments' => array_map('map_assessment', $assessments),
                'runningText' => [
                    'text' => $setting['running_text'] ?? '',
                    'speedSeconds' => (int) ($setting['running_speed_seconds'] ?? 22),
                    'theme' => $setting['running_theme'] ?? 'emerald',
                    'isEnabled' => (bool) ($setting['running_enabled'] ?? true),
                ],
                'autoLogout' => [
                    'isEnabled' => (bool) ($setting['auto_logout_enabled'] ?? true),
                    'timeoutMinutes' => (int) ($setting['auto_logout_minutes'] ?? 15),
                ],
                'gpsConfig' => [
                    'isEnabled' => (bool) ($gps['is_enabled'] ?? true),
                    'latitude' => (float) ($gps['latitude'] ?? 0),
                    'longitude' => (float) ($gps['longitude'] ?? 0),
                    'radiusMeters' => (int) ($gps['radius_meters'] ?? 100),
                    'officeName' => $gps['office_name'] ?? '',
                    'officeAddress' => $gps['office_address'] ?? '',
                ],
            ]);

        case 'sync':
            require_login();
            $entity = $in['entity'] ?? '';
            $upserts = $in['upserts'] ?? [];
            $deletes = $in['deletes'] ?? [];
            $allowed = ['users', 'students', 'attendance', 'activities', 'assessments'];
            if (!in_array($entity, $allowed, true)) {
                out(['error' => 'Entity tidak dikenal.'], 400);
            }

            $pdo->beginTransaction();
            try {
                foreach ($upserts as $row) {
                    if (!is_array($row) || empty($row['id'])) {
                        continue;
                    }
                    match ($entity) {
                        'users' => save_user($pdo, $row),
                        'students' => save_student($pdo, $row),
                        'attendance' => save_attendance($pdo, $row),
                        'activities' => save_activity($pdo, $row),
                        'assessments' => save_assessment($pdo, $row),
                    };
                }
                if ($deletes) {
                    $placeholders = implode(',', array_fill(0, count($deletes), '?'));
                    $stmt = $pdo->prepare("DELETE FROM {$entity} WHERE client_id IN ($placeholders)");
                    $stmt->execute(array_values($deletes));
                }
                $pdo->commit();
            } catch (Throwable $e) {
                $pdo->rollBack();
                throw $e;
            }
            out(['ok' => true]);

        case 'settings':
            require_login();
            save_settings($pdo, $in['runningText'] ?? [], $in['autoLogout'] ?? [], $in['gpsConfig'] ?? []);
            out(['ok' => true]);

        default:
            out(['error' => 'Action tidak dikenal.'], 404);
    }
} catch (Throwable $e) {
    out(['error' => 'Server error: ' . $e->getMessage()], 500);
}
