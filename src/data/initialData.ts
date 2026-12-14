import { RunningTextConfig, AutoLogoutConfig, GpsLocationConfig } from '../types';

// Nilai awal hanya untuk konfigurasi sistem. Seluruh data pengguna, siswa,
// absensi, kegiatan, dan penilaian selalu dimuat dari database.

export const INITIAL_AUTO_LOGOUT: AutoLogoutConfig = {
  isEnabled: true,
  timeoutMinutes: 15,
};

export const INITIAL_GPS_CONFIG: GpsLocationConfig = {
  isEnabled: true,
  latitude: -6.359347,
  longitude: 106.254574,
  radiusMeters: 100,
  officeName: 'Kantor Kementerian Agama Kabupaten Lebak',
  officeAddress: 'Jl. Siliwangi No. 2 Rangkasbitung, Kab. Lebak, Banten 42314',
};

export const INITIAL_RUNNING_TEXT: RunningTextConfig = {
  text: 'Selamat Datang di SIMAGANG KEMENAG LEBAK (Sistem Informasi Anak Magang) Kantor Kementerian Agama Kabupaten Lebak • Ikhlas Beramal • Melayani dengan Sepenuh Hati, Bersih, dan Akuntabel • Jl. Siliwangi No. 2 Rangkasbitung',
  speedSeconds: 22,
  theme: 'emerald',
  isEnabled: true,
};
