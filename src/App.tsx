import React, { useState, useEffect, useRef } from 'react';
import {
  AppUser,
  Student,
  AttendanceRecord,
  DailyActivity,
  Assessment,
  RunningTextConfig,
  AutoLogoutConfig,
  GpsLocationConfig,
  UserRole
} from './types';
import {
  INITIAL_RUNNING_TEXT,
  INITIAL_AUTO_LOGOUT,
  INITIAL_GPS_CONFIG,
} from './data/initialData';

// Components
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { RunningTextBar } from './components/RunningTextBar';
import { Footer } from './components/Footer';
import { PrintOfficialModal, DocumentType } from './components/PrintOfficialModal';
import { getJakartaDateString } from './utils/timeUtils';
import { api, setApiErrorHandler } from './utils/api';
import { WaMessageModal } from './components/WaMessageModal';

// Daftar tab valid per role agar tab tersimpan tidak menampilkan halaman kosong.
const ADMIN_TABS = ['dashboard', 'admin_siswa', 'admin_absensi', 'admin_kegiatan', 'admin_penilaian', 'admin_laporan', 'admin_settings'];
const STUDENT_TABS = ['dashboard', 'siswa_profile', 'siswa_absensi', 'siswa_kegiatan', 'siswa_laporan', 'siswa_password'];


// Views
import { LoginView } from './views/auth/LoginView';
import { StudentDashboardView } from './views/student/StudentDashboardView';
import { StudentProfileView } from './views/student/StudentProfileView';
import { StudentPasswordView } from './views/student/StudentPasswordView';
import { StudentAttendanceView } from './views/student/StudentAttendanceView';
import { StudentActivityView } from './views/student/StudentActivityView';
import { StudentReportView } from './views/student/StudentReportView';

import { AdminDashboardView } from './views/admin/AdminDashboardView';
import { AdminStudentsView } from './views/admin/AdminStudentsView';
import { AdminAttendanceView } from './views/admin/AdminAttendanceView';
import { AdminActivityView } from './views/admin/AdminActivityView';
import { AdminAssessmentView } from './views/admin/AdminAssessmentView';
import { AdminReportsView } from './views/admin/AdminReportsView';
import { AdminSettingsView } from './views/admin/AdminSettingsView';

function normalizeStudents(list: Student[]): Student[] {
  const today = new Date().toISOString().split('T')[0];
  return list.map((s) => {
    if (s.status === 'Aktif' && s.tanggalSelesai && today >= s.tanggalSelesai) {
      return { ...s, status: 'Selesai' as const };
    }
    return s;
  });
}

function useCollectionSync<T extends { id: string }>(
  entity: string,
  data: T[],
  ready: boolean
) {
  const previous = useRef<Map<string, T> | null>(null);

  useEffect(() => {
    if (!ready) {
      previous.current = null;
      return;
    }
    const current = new Map(data.map((item) => [item.id, item]));
    if (previous.current === null) {
      previous.current = current;
      return;
    }
    const upserts = data.filter((item) => {
      const old = previous.current!.get(item.id);
      return !old || JSON.stringify(old) !== JSON.stringify(item);
    });
    const deletes = [...previous.current.keys()].filter((id) => !current.has(id));
    previous.current = current;
    if (upserts.length || deletes.length) {
      api.sync(entity, upserts, deletes).catch(() => undefined);
    }
  }, [entity, data, ready]);
}

export default function App() {
  // Data utama hanya bersumber dari database. localStorage hanya untuk sesi login.
  const [users, setUsers] = useState<AppUser[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceList, setAttendanceList] = useState<AttendanceRecord[]>([]);
  const [activityList, setActivityList] = useState<DailyActivity[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);

  const [runningTextConfig, setRunningTextConfig] = useState<RunningTextConfig>(INITIAL_RUNNING_TEXT);
  const [autoLogoutConfig, setAutoLogoutConfig] = useState<AutoLogoutConfig>(INITIAL_AUTO_LOGOUT);
  const [gpsConfig, setGpsConfig] = useState<GpsLocationConfig>(INITIAL_GPS_CONFIG);

  // Current logged in user (Default to null so LoginView is displayed when not logged in)
  const [currentUser, setCurrentUser] = useState<
    AppUser | (Student & { role: 'siswa' }) | null
  >(() => {
    const saved = localStorage.getItem('sim_pkl_current_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null; // Login screen presented by default
  });

  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const refreshFromDb = async () => {
    try {
      const data = await api.load();
      setUsers(data.users);
      setStudents(normalizeStudents(data.students));
      setAttendanceList(data.attendance);
      setActivityList(data.activities);
      setAssessments(data.assessments);
      setRunningTextConfig(data.runningText);
      setAutoLogoutConfig(data.autoLogout);
      setGpsConfig(data.gpsConfig);
      setDbError(null);
      setDbReady(true);
    } catch (err) {
      setDbReady(false);
      setDbError(err instanceof Error ? err.message : String(err));
      if (err instanceof Error && err.message.toLowerCase().includes('login')) {
        localStorage.removeItem('sim_pkl_current_user');
        setCurrentUser(null);
      }
    }
  };

  // Muat seluruh data dari database saat sesi login masih aktif.
  useEffect(() => {
    ['sim_pkl_users', 'sim_pkl_students', 'sim_pkl_attendance', 'sim_pkl_activities',
      'sim_pkl_assessments', 'sim_pkl_running_text', 'simagang_auto_logout', 'sim_pkl_gps_config']
      .forEach((key) => localStorage.removeItem(key));
    setApiErrorHandler((message) => setDbError(message));
    if (currentUser) void refreshFromDb();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sinkronkan perubahan data ke MySQL (hanya record yang berubah).
  useCollectionSync('students', students, dbReady);
  useCollectionSync('attendance', attendanceList, dbReady);
  useCollectionSync('activities', activityList, dbReady);
  useCollectionSync('assessments', assessments, dbReady);
  useCollectionSync('users', users, dbReady);

  const settingsSnapshot = useRef<string | null>(null);
  useEffect(() => {
    if (!dbReady) {
      settingsSnapshot.current = null;
      return;
    }
    const snapshot = JSON.stringify({ runningTextConfig, autoLogoutConfig, gpsConfig });
    if (settingsSnapshot.current === null) {
      settingsSnapshot.current = snapshot;
      return;
    }
    if (settingsSnapshot.current === snapshot) return;
    settingsSnapshot.current = snapshot;
    api.saveSettings(runningTextConfig, autoLogoutConfig, gpsConfig).catch(() => undefined);
  }, [dbReady, runningTextConfig, autoLogoutConfig, gpsConfig]);

  const [activeTab, setActiveTab] = useState(() => localStorage.getItem('sim_pkl_active_tab') || 'dashboard');
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [idleLogoutNotice, setIdleLogoutNotice] = useState<string | null>(null);

  // Modals state

  const [printModalState, setPrintModalState] = useState<{
    isOpen: boolean;
    type: DocumentType;
    student: Student | null;
    rekapFilter?: {
      status: string;
      month: string;
      year: string;
    };
  }>({
    isOpen: false,
    type: 'rekap_kehadiran_siswa',
    student: null,
  });

  const [waModalState, setWaModalState] = useState<{
    isOpen: boolean;
    record: AttendanceRecord | null;
    student: Student | null;
  }>({
    isOpen: false,
    record: null,
    student: null,
  });

  // Hanya sesi login yang disimpan di browser; data lain selalu dari database.
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('sim_pkl_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('sim_pkl_current_user');
    }
  }, [currentUser]);

  // Simpan tab aktif agar refresh tetap di halaman yang sama, dengan validasi per role.
  useEffect(() => {
    if (!currentUser) return;
    const allowed = currentUser.role === 'siswa' ? STUDENT_TABS : ADMIN_TABS;
    if (!allowed.includes(activeTab)) {
      setActiveTab('dashboard');
      return;
    }
    localStorage.setItem('sim_pkl_active_tab', activeTab);
  }, [activeTab, currentUser]);

  // Inactivity Auto Logout listener
  useEffect(() => {
    if (!currentUser || !autoLogoutConfig.isEnabled) return;

    let lastActivity = Date.now();
    const updateActivity = () => {
      lastActivity = Date.now();
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, updateActivity, { passive: true }));

    const checkInterval = setInterval(() => {
      const idleTime = Date.now() - lastActivity;
      const maxIdleMs = autoLogoutConfig.timeoutMinutes * 60 * 1000;
      if (idleTime >= maxIdleMs) {
        localStorage.removeItem('sim_pkl_current_user');
        setCurrentUser(null);
        setIdleLogoutNotice(
          `Anda telah otomatis keluar dari SIMAGANG KEMENAG LEBAK karena tidak ada aktivitas selama ${autoLogoutConfig.timeoutMinutes} menit.`
        );
      }
    }, 2000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, updateActivity));
      clearInterval(checkInterval);
    };
  }, [currentUser, autoLogoutConfig]);

  // Auth Handlers
  const handleLoginSuccess = (user: AppUser | (Student & { role: 'siswa' })) => {
    setCurrentUser(user);
    setActiveTab('dashboard');
    setIdleLogoutNotice(null);
    void refreshFromDb();
  };

  const handleLogout = () => {
    void api.logout().catch(() => undefined);
    setDbReady(false);
    setDbError(null);
    localStorage.removeItem('sim_pkl_current_user');
    setCurrentUser(null);
    setActiveTab('dashboard');
    setIdleLogoutNotice(null);
  };

  // Student CRUD
  const handleAddStudent = (newStd: Omit<Student, 'id'>) => {
    const today = new Date().toISOString().split('T')[0];
    const finalStatus =
      newStd.status === 'Aktif' && newStd.tanggalSelesai && today >= newStd.tanggalSelesai
        ? ('Selesai' as const)
        : newStd.status;
    const id = 'std-' + (Date.now() % 100000);
    const created: Student = { ...newStd, status: finalStatus, id };
    setStudents([created, ...students]);

    // Rule: Nilai default untuk penilaian pada saat tambah siswa magang yaitu 0
    const defaultAssessment: Assessment = {
      id: 'ass-' + id,
      studentId: id,
      studentNama: created.nama,
      nisn: created.nisn,
      seksi: created.tempatPenugasan,
      kedisiplinan: 0,
      inisiatif: 0,
      kerjasama: 0,
      tanggungJawab: 0,
      kebersihan: 0,
      namaBidangKeahlian: created.programKeahlian
        ? `Kompetensi Kejuruan ${created.programKeahlian}`
        : 'Kompetensi Kejuruan',
      nilaiBidangKeahlian: 0,
      nilaiRataRata: 0,
      grade: 'D',
      predikat: 'Kurang',
      catatan: '',
      tanggalPenilaian: today,
      penilaiNama: created.pembimbingKantor,
      penilaiNip: created.nipPembimbing,
    };
    setAssessments((prev) => [defaultAssessment, ...prev]);
  };

  const handleUpdateStudent = (updated: Student) => {
    const today = new Date().toISOString().split('T')[0];
    const finalStatus =
      updated.status === 'Aktif' && updated.tanggalSelesai && today >= updated.tanggalSelesai
        ? ('Selesai' as const)
        : updated.status;
    const finalStudent: Student = { ...updated, status: finalStatus };

    setStudents(students.map((s) => (s.id === finalStudent.id ? finalStudent : s)));
    // If current user is this student, sync profile
    if (currentUser && currentUser.role === 'siswa' && currentUser.id === finalStudent.id) {
      setCurrentUser({ ...finalStudent, role: 'siswa' });
    }
  };

  const handleDeleteStudent = (id: string) => {
    setStudents(students.filter((s) => s.id !== id));
    setAssessments((prev) => prev.filter((a) => a.studentId !== id));
    setAttendanceList((prev) => prev.filter((a) => a.studentId !== id));
    setActivityList((prev) => prev.filter((a) => a.studentId !== id));
  };

  // Attendance CRUD
  const handleAddOrUpdateAttendance = (rec: Partial<AttendanceRecord>) => {
    const todayStr = getJakartaDateString();
    const targetDate = rec.tanggal || todayStr;
    const existingIndex = attendanceList.findIndex(
      (a) =>
        (a.studentId === rec.studentId || a.nisn === rec.nisn) &&
        a.tanggal === targetDate
    );

    if (existingIndex >= 0) {
      const updated = [...attendanceList];
      updated[existingIndex] = {
        ...updated[existingIndex],
        ...rec,
      } as AttendanceRecord;
      setAttendanceList(updated);
    } else {
      const newRecord: AttendanceRecord = {
        id: 'att-' + Date.now(),
        studentId: rec.studentId || '',
        studentNama: rec.studentNama || '',
        nisn: rec.nisn || '',
        seksi: rec.seksi || 'Subbag TU - Pusdatin',
        tanggal: targetDate,
        jamMasuk: rec.jamMasuk || '07:30',
        jamPulang: rec.jamPulang || '-',
        status: rec.status || 'Hadir',
        keterangan: rec.keterangan || '',
        pembimbingSekolah: rec.pembimbingSekolah || '',
        noHpPembimbing: rec.noHpPembimbing || '',
      };
      setAttendanceList([newRecord, ...attendanceList]);
    }
  };

  // Activity CRUD
  const handleAddActivity = (act: Omit<DailyActivity, 'id'>) => {
    const newAct: DailyActivity = {
      ...act,
      id: 'act-' + Date.now(),
    };
    setActivityList([newAct, ...activityList]);
  };

  const handleUpdateActivity = (act: DailyActivity) => {
    setActivityList(activityList.map((a) => (a.id === act.id ? act : a)));
  };

  const handleDeleteActivity = (id: string) => {
    setActivityList(activityList.filter((a) => a.id !== id));
  };

  // Assessment CRUD
  const handleSaveAssessment = (ass: Assessment) => {
    const existingIndex = assessments.findIndex(
      (a) => a.studentId === ass.studentId || a.nisn === ass.nisn
    );
    if (existingIndex >= 0) {
      const updated = [...assessments];
      updated[existingIndex] = ass;
      setAssessments(updated);
    } else {
      setAssessments([ass, ...assessments]);
    }
  };

  // User CRUD
  const handleAddUser = (user: Omit<AppUser, 'id'>) => {
    const id = 'usr-' + (Date.now() % 100000);
    setUsers([...users, { ...user, id }]);
  };

  const handleUpdateUser = (user: AppUser) => {
    setUsers(users.map((u) => (u.id === user.id ? user : u)));
    if (currentUser && currentUser.id === user.id) {
      setCurrentUser(user);
    }
  };

  const handleDeleteUser = (id: string) => {
    setUsers(users.filter((u) => u.id !== id));
  };

  // Title translation
  const getPageTitle = () => {
    if (!currentUser) return 'Login SIMAGANG KEMENAG LEBAK';
    if (currentUser.role === 'siswa') {
      switch (activeTab) {
        case 'dashboard':
          return 'Dashboard Siswa';
        case 'siswa_profile':
          return 'Biodata & Profil Siswa';
        case 'siswa_absensi':
          return 'Presensi Kehadiran';
        case 'siswa_kegiatan':
          return 'Jurnal Kegiatan Harian';
        case 'siswa_laporan':
          return 'Laporan & Prestasi Siswa';
        case 'siswa_password':
          return 'Ubah Password Akun Siswa';
        default:
          return 'Dashboard Siswa';
      }
    } else {
      switch (activeTab) {
        case 'dashboard':
          return 'Dashboard Analisis Performa';
        case 'admin_siswa':
          return 'Manajemen Data Siswa';
        case 'admin_absensi':
          return 'Manajemen Absensi & Kirim WA';
        case 'admin_kegiatan':
          return 'Laporan Kegiatan Siswa';
        case 'admin_penilaian':
          return 'Penilaian Siswa PKL';
        case 'admin_laporan':
          return 'Laporan & Cetak Dokumen Resmi';
        case 'admin_settings':
          return 'Pengaturan Sistem';
        default:
          return 'Dashboard Admin';
      }
    }
  };

  const isStudent = currentUser?.role === 'siswa';

  // Check if current student is completed or has already been assessed
  const currentStudentData = isStudent && currentUser
    ? students.find((s) => s.id === currentUser.id) || (currentUser as Student)
    : null;
  const currentStudentAssessment = currentStudentData
    ? assessments.find(
        (ass) => ass.studentId === currentStudentData.id || ass.nisn === currentStudentData.nisn
      )
    : null;

  // Student is considered finished if status is 'Selesai' OR already evaluated (nilaiRataRata > 0)
  const isStudentCompletedOrAssessed = Boolean(
    isStudent &&
      (currentStudentData?.status === 'Selesai' ||
        (currentStudentAssessment && currentStudentAssessment.nilaiRataRata > 0))
  );

  // Guard: if student has completed or has been evaluated, they can only access dashboard, laporan & nilai saya, and ubah password
  useEffect(() => {
    if (
      currentUser &&
      isStudentCompletedOrAssessed &&
      (activeTab === 'siswa_absensi' || activeTab === 'siswa_kegiatan' || activeTab === 'siswa_profile')
    ) {
      setActiveTab('dashboard');
    }
  }, [currentUser, isStudentCompletedOrAssessed, activeTab]);

  const dbErrorBanner = dbError ? (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] max-w-md w-[calc(100%-1.5rem)] bg-rose-600 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg flex items-start gap-2 no-print">
      <span className="flex-1">{dbError}</span>
      <button onClick={() => setDbError(null)} className="text-white/80 hover:text-white">
        &times;
      </button>
    </div>
  ) : null;

  // If not logged in, render modern Login View
  if (!currentUser) {
    return (
      <>
        {dbErrorBanner}
        <LoginView
          onLoginSuccess={handleLoginSuccess}
          idleLogoutNotice={idleLogoutNotice}
          onClearIdleNotice={() => setIdleLogoutNotice(null)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans antialiased text-slate-800">
      {dbErrorBanner}
      {/* Running Text Marquee at the very top */}
      <RunningTextBar config={runningTextConfig} />

      {/* Main Workspace Layout with Sidebar on the Left */}
      <div className="flex-1 flex min-h-0 no-print">
        {/* Sidebar Nav (Left) */}
        <Sidebar
          currentUser={currentUser}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onLogout={handleLogout}
          isOpenMobile={isOpenMobile}
          setIsOpenMobile={setIsOpenMobile}
          isCompletedStudent={isStudentCompletedOrAssessed}
        />

        {/* Content Viewport (offset by 288px on lg screens for fixed sidebar) */}
        <div className="flex-1 flex flex-col min-w-0 lg:pl-72 transition-all">
          {/* Top Navbar */}
          <Navbar
            onToggleMobileSidebar={() => setIsOpenMobile(true)}
            onLogout={handleLogout}
            activeTitle={getPageTitle()}
          />

          {/* Main Views Container */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
            {/* SISWA VIEWS */}
            {isStudent && (
              <>
                {activeTab === 'dashboard' && (
                  <StudentDashboardView
                    student={currentStudentData || (currentUser as Student)}
                    attendanceList={attendanceList}
                    activityList={activityList}
                    assessments={assessments}
                    onNavigateTab={setActiveTab}
                    isCompletedStudent={isStudentCompletedOrAssessed}
                    onQuickAttend={(status, ket) =>
                      handleAddOrUpdateAttendance({
                        studentId: currentUser.id,
                        studentNama: currentUser.nama,
                        nisn: (currentUser as Student).nisn,
                        seksi: (currentUser as Student).tempatPenugasan,
                        status,
                        keterangan: ket,
                        pembimbingSekolah: (currentUser as Student).pembimbingSekolah,
                        noHpPembimbing: (currentUser as Student).noHpPembimbing,
                      })
                    }
                  />
                )}

                {activeTab === 'siswa_profile' && (
                  <StudentProfileView
                    student={currentStudentData || (currentUser as Student)}
                    onUpdateStudent={handleUpdateStudent}
                    onNavigateTab={setActiveTab}
                  />
                )}

                {activeTab === 'siswa_password' && (
                  <StudentPasswordView
                    student={currentStudentData || (currentUser as Student)}
                    onUpdateStudent={handleUpdateStudent}
                  />
                )}

                {activeTab === 'siswa_absensi' && (
                  <StudentAttendanceView
                    student={currentStudentData || (currentUser as Student)}
                    attendanceList={attendanceList}
                    onAddOrUpdateAttendance={handleAddOrUpdateAttendance}
                    gpsConfig={gpsConfig}
                  />
                )}

                {activeTab === 'siswa_kegiatan' && (
                  <StudentActivityView
                    student={currentStudentData || (currentUser as Student)}
                    activityList={activityList}
                    onAddActivity={handleAddActivity}
                    onUpdateActivity={handleUpdateActivity}
                    onDeleteActivity={handleDeleteActivity}
                  />
                )}

                {activeTab === 'siswa_laporan' && (
                  <StudentReportView
                    student={currentStudentData || (currentUser as Student)}
                    attendanceList={attendanceList}
                    activityList={activityList}
                    assessments={assessments}
                    onOpenPrintModal={(type) =>
                      setPrintModalState({
                        isOpen: true,
                        type,
                        student: currentStudentData || (currentUser as Student),
                      })
                    }
                  />
                )}
              </>
            )}

            {/* ADMIN / PEGAWAI VIEWS */}
            {!isStudent && (
              <>
                {activeTab === 'dashboard' && (
                  <AdminDashboardView
                    currentUser={currentUser as AppUser}
                    students={students}
                    attendanceList={attendanceList}
                    activityList={activityList}
                    assessments={assessments}
                    onNavigateTab={setActiveTab}
                    onOpenWaModal={(record, student) =>
                      setWaModalState({
                        isOpen: true,
                        record,
                        student,
                      })
                    }
                  />
                )}

                {activeTab === 'admin_siswa' && (
                  <AdminStudentsView
                    currentUser={currentUser as AppUser}
                    students={students}
                    assessments={assessments}
                    allUsers={users}
                    onAddStudent={handleAddStudent}
                    onUpdateStudent={handleUpdateStudent}
                    onDeleteStudent={handleDeleteStudent}
                  />
                )}

                {activeTab === 'admin_absensi' && (
                  <AdminAttendanceView
                    currentUser={currentUser as AppUser}
                    students={students}
                    attendanceList={attendanceList}
                    onAddAttendance={handleAddOrUpdateAttendance}
                    onOpenWaModal={(record, student) =>
                      setWaModalState({
                        isOpen: true,
                        record,
                        student,
                      })
                    }
                  />
                )}

                {activeTab === 'admin_kegiatan' && (
                  <AdminActivityView
                    currentUser={currentUser as AppUser}
                    students={students}
                    activityList={activityList}
                    onUpdateActivity={handleUpdateActivity}
                    onOpenPrintModal={(type, student) =>
                      setPrintModalState({
                        isOpen: true,
                        type,
                        student: student || null,
                      })
                    }
                  />
                )}

                {activeTab === 'admin_penilaian' && (
                  <AdminAssessmentView
                    currentUser={currentUser as AppUser}
                    students={students}
                    assessments={assessments}
                    onSaveAssessment={handleSaveAssessment}
                    onUpdateStudent={handleUpdateStudent}
                    onOpenPrintModal={(type, student) =>
                      setPrintModalState({
                        isOpen: true,
                        type,
                        student: student || null,
                      })
                    }
                  />
                )}

                {activeTab === 'admin_laporan' && (
                  <AdminReportsView
                    currentUser={currentUser as AppUser}
                    students={students}
                    attendanceList={attendanceList}
                    assessments={assessments}
                    onOpenPrintModal={(type, student, rekapFilter) =>
                      setPrintModalState({
                        isOpen: true,
                        type,
                        student: student || null,
                        rekapFilter,
                      })
                    }
                  />
                )}

                {activeTab === 'admin_settings' && (
                  <AdminSettingsView
                    currentUser={currentUser as AppUser}
                    users={users}
                    runningTextConfig={runningTextConfig}
                    onUpdateRunningText={setRunningTextConfig}
                    autoLogoutConfig={autoLogoutConfig}
                    onUpdateAutoLogout={setAutoLogoutConfig}
                    gpsConfig={gpsConfig}
                    onUpdateGpsConfig={setGpsConfig}
                    onAddUser={handleAddUser}
                    onUpdateUser={handleUpdateUser}
                    onDeleteUser={handleDeleteUser}
                  />
                )}
              </>
            )}
          </main>

          {/* Official Footer at the bottom of every page */}
          <Footer />
        </div>
      </div>

      {/* Official Print Modal (With Kop Surat and Official Layout) */}
      <PrintOfficialModal
        isOpen={printModalState.isOpen}
        onClose={() => setPrintModalState({ ...printModalState, isOpen: false })}
        documentType={printModalState.type}
        selectedStudent={printModalState.student}
        rekapFilter={printModalState.rekapFilter}
        allUsers={users}
        currentUser={currentUser && currentUser.role !== 'siswa' ? (currentUser as AppUser) : undefined}
        allStudents={students}
        allAttendance={attendanceList}
        allAssessments={assessments}
        allActivities={activityList}
        isStudent={isStudent}
        userRole={currentUser?.role}
      />

      {/* WhatsApp Message Modal */}
      <WaMessageModal
        isOpen={waModalState.isOpen}
        onClose={() => setWaModalState({ ...waModalState, isOpen: false })}
        record={waModalState.record}
        student={waModalState.student}
      />

    </div>
  );
}