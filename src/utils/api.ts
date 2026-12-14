import {
  AppUser,
  Student,
  AttendanceRecord,
  DailyActivity,
  Assessment,
  RunningTextConfig,
  AutoLogoutConfig,
  GpsLocationConfig,
} from '../types';

export interface DbSnapshot {
  users: AppUser[];
  students: Student[];
  attendance: AttendanceRecord[];
  activities: DailyActivity[];
  assessments: Assessment[];
  runningText: RunningTextConfig;
  autoLogout: AutoLogoutConfig;
  gpsConfig: GpsLocationConfig;
}

const BASE = '/php/api.php';

let errorHandler: ((message: string) => void) | null = null;
export function setApiErrorHandler(fn: (message: string) => void) {
  errorHandler = fn;
}

async function request<T>(
  action: string,
  payload?: unknown,
  method: 'GET' | 'POST' = 'POST'
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}?action=${encodeURIComponent(action)}`, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
      body: method === 'POST' ? JSON.stringify(payload ?? {}) : undefined,
    });
  } catch {
    throw new Error('Tidak dapat terhubung ke server database.');
  }

  const data = await res.json().catch(() => ({ error: 'Respons server tidak valid.' }));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Server error (${res.status}).`);
  }
  return data as T;
}

// Satu antrean agar simpan siswa selalu selesai sebelum absensi/kegiatan.
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run.catch((err) => {
    errorHandler?.(err instanceof Error ? err.message : String(err));
    throw err;
  });
}

export const api = {
  bootstrap: (data: DbSnapshot) => enqueue(() => request<{ seeded: boolean }>('bootstrap', data)),
  login: (username: string, password: string, type: 'admin' | 'siswa') =>
    enqueue(() => request<{ user: AppUser | (Student & { role: 'siswa' }) }>('login', { username, password, type })),
  logout: () => enqueue(() => request<{ ok: boolean }>('logout')),
  load: () => enqueue(() => request<DbSnapshot>('load', undefined, 'GET')),
  sync: (entity: string, upserts: unknown[], deletes: string[]) =>
    enqueue(() => request<{ ok: boolean }>('sync', { entity, upserts, deletes })),
  saveSettings: (
    runningText: RunningTextConfig,
    autoLogout: AutoLogoutConfig,
    gpsConfig: GpsLocationConfig
  ) => enqueue(() => request<{ ok: boolean }>('settings', { runningText, autoLogout, gpsConfig })),
};
