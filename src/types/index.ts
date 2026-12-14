export type UserRole = 'super_admin' | 'admin' | 'admin_seksi' | 'opr_pembimbing' | 'siswa';

export const SUBBAG_SEKSI_OPTIONS = [
  'Subbag TU - PTSP',
  'Subbag TU - Umum dan Kerumahtanggaan',
  'Subbag TU - Keuangan dan BMN',
  'Subbag TU - SDM/Kepegawaian',
  'Subbag TU - Pusdatin',
  'Subbag TU - Perencanaan',
  'Subbag TU - Kehumasan',
  'Subbag TU - Arsiparis',
  'Seksi Bimas Islam',
  'Penyelenggaraan Zakat dan Wakaf',
  'Seksi Pendidikan Madrasah',
  'Seksi Pendidikan Agama Islam',
  'Seksi Pendidikan Diniyah dan Pondok Pesantren'
] as const;

export type SubbagSeksiType = typeof SUBBAG_SEKSI_OPTIONS[number];

export interface AppUser {
  id: string;
  nama: string;
  nip: string;
  username: string;
  password?: string;
  jabatan: string;
  seksi: SubbagSeksiType | 'Semua Subbag / Seksi';
  role: UserRole;
  noHp: string;
  email?: string;
}

export type StudentStatus = 'Aktif' | 'Selesai' | 'Berhenti/Pindah';

export interface Student {
  id: string;
  photo: string;
  username: string;
  password?: string;
  nama: string;
  nisn: string;
  tempatLahir: string;
  tanggalLahir: string;
  kelas: string;
  programKeahlian: string;
  noHp: string;
  asalSekolah: string;
  pembimbingSekolah: string;
  noHpPembimbing: string;
  alamat: string;
  tempatPenugasan: SubbagSeksiType;
  pembimbingKantor: string;
  nipPembimbing: string;
  status: StudentStatus;
  tahun: string;
  tanggalMulai: string;
  tanggalSelesai: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentNama: string;
  nisn: string;
  seksi: SubbagSeksiType;
  tanggal: string; // YYYY-MM-DD
  jamMasuk: string;
  jamPulang: string;
  status: 'Hadir' | 'Sakit' | 'Alfa' | 'Izin';
  keterangan: string;
  pembimbingSekolah: string;
  noHpPembimbing: string;
}

export interface DailyActivity {
  id: string;
  studentId: string;
  studentNama: string;
  nisn: string;
  seksi: SubbagSeksiType;
  tanggal: string; // YYYY-MM-DD
  uraianKegiatan: string;
  jamMulai: string;
  jamSelesai: string;
  outputKegiatan: string;
  kendala: string;
  statusVerifikasi: 'Disetujui' | 'Menunggu' | 'Perlu Revisi';
  catatanPembimbing?: string;
}

export interface Assessment {
  id: string;
  studentId: string;
  studentNama: string;
  nisn: string;
  seksi: SubbagSeksiType;
  kedisiplinan: number;
  inisiatif: number;
  kerjasama: number;
  tanggungJawab: number;
  kebersihan: number;
  namaBidangKeahlian: string;
  nilaiBidangKeahlian: number;
  nilaiRataRata: number;
  grade: 'A' | 'B' | 'C' | 'D';
  predikat: 'Amat Baik' | 'Baik' | 'Cukup' | 'Kurang';
  catatan: string;
  tanggalPenilaian: string;
  penilaiNama: string;
  penilaiNip: string;
}

export interface RunningTextConfig {
  text: string;
  speedSeconds: number;
  theme: 'emerald' | 'dark' | 'gold';
  isEnabled: boolean;
}

export interface AutoLogoutConfig {
  isEnabled: boolean;
  timeoutMinutes: number; // e.g. 5, 10, 15, 30, 60
}

export interface GpsLocationConfig {
  isEnabled: boolean;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  officeName: string;
  officeAddress: string;
}

export interface SupervisorOption {
  nama: string;
  nip: string;
  jabatan: string;
}

