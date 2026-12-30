import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Brain,
  Code2,
  Trophy,
  Users,
  LogOut,
  Menu,
  X,
  Cpu,
  Box,
  KeyRound,
  Database,
} from 'lucide-react';
import {
  loadStore,
  syncStoreFromLocalServer,
  getSavedSessionUsername,
  setSavedSessionUsername,
  loginAccount,
  registerAccount,
  updateUserProgress,
  importStudentReports,
  changeAccountPassword,
  resetStudentPasswordLocal,
  createTeacherLocal,
  resetTeacherPasswordLocal,
  deleteTeacherLocal,
  saveCustomProblemLocal,
  deleteCustomProblemLocal,
} from './utils/storage';
import {
  initBackendMode,
  getBackendState,
  getStoredToken,
  setStoredToken,
  apiLogin,
  apiRegister,
  apiGetMe,
  apiChangePassword,
  apiSaveProgress,
  apiTeacherStudents,
  apiTeacherImportReports,
  apiResetStudentPassword,
  apiTeacherAccounts,
  apiCreateTeacherAccount,
  apiResetTeacherAccountPassword,
  apiDeleteTeacherAccount,
  apiGetCustomProblems,
  apiSaveCustomProblem,
  apiDeleteCustomProblem,
} from './utils/cloudApi';
import { PROBLEMS } from './data/problems';
import { mergeAllProblems } from './utils/studentAnalytics';
import { checkJudgeHealth } from './utils/judgeClient';
import { parseDeepLinkFromLocation, syncProblemUrl } from './utils/problemLinks';
import AuthScreen from './components/AuthScreen';
import DashboardView from './components/DashboardView';
import CurriculumView from './components/CurriculumView';
import Simulations3DView from './components/Simulations3DView';
import DecoderLabView from './components/DecoderLabView';
import ThemisJudgeView from './components/ThemisJudgeView';
import MockExamView from './components/MockExamView';
import TeacherDashboardView from './components/TeacherDashboardView';
import ChangePasswordModal from './components/ChangePasswordModal';

export default function App() {
  const deepLinkRef = useRef(parseDeepLinkFromLocation());
  const [store, setStore] = useState(() => loadStore());
  const [currentUsername, setCurrentUsername] = useState(() => getSavedSessionUsername());
  const [activeTab, setActiveTab] = useState(() => {
    const dl = deepLinkRef.current;
    if (dl.problemId) return 'judge';
    if (dl.tab && ['dashboard', 'curriculum', 'sim3d', 'decoder', 'judge', 'exams', 'teacher'].includes(dl.tab)) {
      return dl.tab;
    }
    return 'dashboard';
  });
  const [activeProblemId, setActiveProblemId] = useState(() => deepLinkRef.current.problemId || 'TONGCHIA');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [backendInfo, setBackendInfo] = useState(() => getBackendState());
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [resetTargetStudent, setResetTargetStudent] = useState(null);
  const draftSyncTimerRef = useRef(null);

  const syncTeachersIntoStore = async () => {
    if (!getStoredToken()) return;
    try {
      const { teachers } = await apiTeacherAccounts();
      if (Array.isArray(teachers)) {
        const teaMap = Object.fromEntries(teachers.map((t) => [t.username, t]));
        setStore((prev) => {
          const onlyStudents = Object.fromEntries(
            Object.entries(prev.users || {}).filter(([, u]) => u.role !== 'teacher')
          );
          return { ...prev, users: { ...onlyStudents, ...teaMap } };
        });
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    checkJudgeHealth().then(setHealth);
    initBackendMode().then(async (info) => {
      setBackendInfo(info);
      if (info.liveDb) {
        const token = getStoredToken();
        if (token) {
          try {
            const me = await apiGetMe();
            if (me?.user) {
              setStore((prev) => ({
                ...prev,
                customProblems: me.customProblems || prev.customProblems || [],
                users: {
                  ...prev.users,
                  ...(me.students || {}),
                  [me.user.username]: me.user,
                },
              }));
              setCurrentUsername(me.user.username);
              setSavedSessionUsername(me.user.username);
              if (deepLinkRef.current.problemId) {
                setActiveProblemId(deepLinkRef.current.problemId);
                setActiveTab('judge');
              } else if (deepLinkRef.current.tab && (deepLinkRef.current.tab !== 'teacher' || me.user.role === 'teacher')) {
                setActiveTab(deepLinkRef.current.tab);
              } else if (me.user.role === 'teacher') {
                setActiveTab('teacher');
              }
              if (me.user.role === 'teacher') {
                syncTeachersIntoStore();
              }
            }
          } catch {
            setStoredToken('');
            setCurrentUsername('');
            setSavedSessionUsername('');
          }
        } else {
          apiGetCustomProblems()
            .then((d) => {
              if (Array.isArray(d?.problems)) {
                setStore((prev) => ({ ...prev, customProblems: d.problems }));
              }
            })
            .catch(() => {});
        }
      } else {
        syncStoreFromLocalServer().then((merged) => setStore(merged));
      }
    });
  }, []);

  const allProblems = useMemo(() => mergeAllProblems(PROBLEMS, store.customProblems || []), [store.customProblems]);
  const currentUser = currentUsername ? store.users?.[currentUsername] : null;

  const handleLogin = async (creds) => {
    const info = await initBackendMode();
    setBackendInfo(info);
    if (info.liveDb) {
      try {
        const data = await apiLogin(creds);
        setStoredToken(data.token);
        setStore((prev) => ({
          ...prev,
          customProblems: data.customProblems || prev.customProblems || [],
          users: {
            ...prev.users,
            ...(data.students || {}),
            [data.user.username]: data.user,
          },
        }));
        setCurrentUsername(data.user.username);
        setSavedSessionUsername(data.user.username);
        if (deepLinkRef.current.problemId) {
          setActiveProblemId(deepLinkRef.current.problemId);
          setActiveTab('judge');
        } else {
          setActiveTab(data.user.role === 'teacher' ? 'teacher' : 'dashboard');
        }
        if (data.user.role === 'teacher') syncTeachersIntoStore();
        return { ok: true, user: data.user };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }

    const res = loginAccount(store, creds);
    if (res.ok) {
      setStore(res.store);
      setCurrentUsername(res.user.username);
      setSavedSessionUsername(res.user.username);
      if (deepLinkRef.current.problemId) {
        setActiveProblemId(deepLinkRef.current.problemId);
        setActiveTab('judge');
      } else {
        setActiveTab(res.user.role === 'teacher' ? 'teacher' : 'dashboard');
      }
    }
    return res;
  };

  const handleRegister = async (regInfo) => {
    const info = await initBackendMode();
    setBackendInfo(info);
    if (info.liveDb) {
      try {
        const data = await apiRegister(regInfo);
        setStoredToken(data.token);
        setStore((prev) => ({
          ...prev,
          users: {
            ...prev.users,
            ...(data.students || {}),
            [data.user.username]: data.user,
          },
        }));
        setCurrentUsername(data.user.username);
        setSavedSessionUsername(data.user.username);
        setActiveTab(data.user.role === 'teacher' ? 'teacher' : 'dashboard');
        return { ok: true, user: data.user };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }

    const res = registerAccount(store, regInfo);
    if (res.ok) {
      setStore(res.store);
      setCurrentUsername(res.user.username);
      setSavedSessionUsername(res.user.username);
      setActiveTab(res.user.role === 'teacher' ? 'teacher' : 'dashboard');
    }
    return res;
  };

  const handleLogout = () => {
    setStoredToken('');
    setCurrentUsername('');
    setSavedSessionUsername('');
    setActiveTab('dashboard');
  };

  const syncProgressToCloud = (progress, { debounce = false } = {}) => {
    if (!backendInfo?.liveDb || !getStoredToken()) return;
    if (draftSyncTimerRef.current) clearTimeout(draftSyncTimerRef.current);
    if (debounce) {
      draftSyncTimerRef.current = setTimeout(() => {
        apiSaveProgress(progress).catch(() => {});
      }, 1500);
    } else {
      apiSaveProgress(progress).catch(() => {});
    }
  };

  const applyProgressUpdate = (updaterFn, { debounce = false } = {}) => {
    if (!currentUsername) return;
    setStore((prev) => {
      const nextStore = updateUserProgress(prev, currentUsername, updaterFn);
      const nextProg = nextStore.users?.[currentUsername]?.progress;
      if (nextProg) syncProgressToCloud(nextProg, { debounce });
      return nextStore;
    });
  };

  const handleCompleteLesson = (lessonId, quizScore) => {
    applyProgressUpdate((prog) => ({
      ...prog,
      completedLessons: {
        ...prog.completedLessons,
        [lessonId]: {
          completedAt: new Date().toISOString(),
          quizScore: Math.max(quizScore, prog.completedLessons?.[lessonId]?.quizScore || 0),
        },
      },
    }));
  };

  const handleSaveLessonNote = (lessonId, noteText) => {
    applyProgressUpdate((prog) => ({
      ...prog,
      lessonNotes: {
        ...(prog.lessonNotes || {}),
        [lessonId]: noteText,
      },
    }), { debounce: true });
  };

  const handleSaveDecoderResult = (caseId, score, maxScore) => {
    applyProgressUpdate((prog) => {
      const old = prog.decoderProgress?.[caseId];
      return {
        ...prog,
        decoderProgress: {
          ...prog.decoderProgress,
          [caseId]: {
            score: Math.max(score, old?.score || 0),
            maxScore,
            attempts: (old?.attempts || 0) + 1,
            completedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleSaveDraft = (problemId, code) => {
    applyProgressUpdate((prog) => ({
      ...prog,
      codeDrafts: {
        ...prog.codeDrafts,
        [problemId]: code,
      },
    }), { debounce: true });
  };

  const handleRecordSubmission = (problem, code, report) => {
    applyProgressUpdate((prog) => {
      const oldBest = prog.problemScores?.[problem.id];
      const newScore = Number(report.totalScore) || 0;
      const isBetter = !oldBest || newScore >= oldBest.bestScore;
      const nextBest = {
        bestScore: Math.max(newScore, oldBest?.bestScore || 0),
        maxScore: Number(report.maxScore) || problem.maxScore,
        verdict:
          oldBest?.verdict === 'AC' || report.status === 'AC'
            ? 'AC'
            : isBetter
            ? report.status
            : oldBest.verdict,
        attempts: (oldBest?.attempts || 0) + 1,
        lastSubmittedAt: new Date().toISOString(),
      };
      const subEntry = {
        id: `sub-${Date.now()}`,
        problemId: problem.id,
        problemTitle: problem.title,
        verdict: report.status,
        totalScore: newScore,
        maxScore: Number(report.maxScore) || problem.maxScore,
        passedCount: report.passedCount,
        totalCount: report.totalCount,
        engine: report.engine,
        code,
        submittedAt: new Date().toISOString(),
      };
      return {
        ...prog,
        problemScores: {
          ...prog.problemScores,
          [problem.id]: nextBest,
        },
        submissions: [subEntry, ...(prog.submissions || [])].slice(0, 80),
      };
    });
  };

  const handleRecordExamResult = (examId, total, maxTotal, breakdown) => {
    applyProgressUpdate((prog) => {
      const old = prog.examResults?.[examId];
      return {
        ...prog,
        examResults: {
          ...prog.examResults,
          [examId]: {
            bestTotal: Math.max(total, old?.bestTotal || 0),
            maxTotal,
            breakdown,
            submittedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleImportReports = async (reportObjects) => {
    if (backendInfo?.liveDb && getStoredToken()) {
      const data = await apiTeacherImportReports(reportObjects);
      setStore((prev) => ({
        ...prev,
        users: {
          ...prev.users,
          ...(data.students || {}),
        },
      }));
      return data.importedCount;
    }
    const res = importStudentReports(store, reportObjects);
    setStore(res.store);
    return res.importedCount;
  };

  const handleRefreshStudents = async () => {
    if (backendInfo?.liveDb && getStoredToken()) {
      const data = await apiTeacherStudents();
      setStore((prev) => ({
        ...prev,
        users: {
          ...prev.users,
          ...(data.students || {}),
        },
      }));
      await syncTeachersIntoStore();
    }
  };

  const handleCreateTeacher = async (payload) => {
    if (backendInfo?.liveDb && getStoredToken()) {
      try {
        const res = await apiCreateTeacherAccount(payload);
        if (res.teacher) {
          setStore((prev) => ({
            ...prev,
            users: { ...prev.users, [res.teacher.username]: res.teacher },
          }));
        }
        return { ok: true, message: res.message };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }
    const res = createTeacherLocal(store, payload);
    if (res.ok) setStore(res.store);
    return res;
  };

  const handleDeleteTeacher = async (targetUsername) => {
    if (backendInfo?.liveDb && getStoredToken()) {
      try {
        const res = await apiDeleteTeacherAccount(targetUsername);
        setStore((prev) => {
          const nextUsers = { ...prev.users };
          delete nextUsers[targetUsername];
          return { ...prev, users: nextUsers };
        });
        return { ok: true, message: res.message };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }
    const res = deleteTeacherLocal(store, currentUsername, targetUsername);
    if (res.ok) setStore(res.store);
    return res;
  };

  const handleSaveCustomProblem = async (problem) => {
    if (backendInfo?.liveDb && getStoredToken()) {
      try {
        const res = await apiSaveCustomProblem(problem);
        setStore((prev) => ({ ...prev, customProblems: res.problems || prev.customProblems || [] }));
        return { ok: true, message: res.message };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }
    const res = saveCustomProblemLocal(store, problem);
    if (res.ok) setStore(res.store);
    return { ok: true, message: `Đã giao bài ${problem.id} — ${problem.title} cho cả lớp!` };
  };

  const handleDeleteCustomProblem = async (problemId) => {
    if (backendInfo?.liveDb && getStoredToken()) {
      try {
        const res = await apiDeleteCustomProblem(problemId);
        setStore((prev) => ({ ...prev, customProblems: res.problems || [] }));
        return { ok: true };
      } catch {
        return { ok: false };
      }
    }
    const res = deleteCustomProblemLocal(store, problemId);
    if (res.ok) setStore(res.store);
    return { ok: true };
  };

  const handlePasswordSubmit = async ({ currentPassword, newPassword, targetStudent, targetAccount }) => {
    const target = targetAccount || targetStudent;
    if (backendInfo?.liveDb && getStoredToken()) {
      try {
        const res = target
          ? target.role === 'teacher'
            ? await apiResetTeacherAccountPassword(target.username, newPassword)
            : await apiResetStudentPassword(target.username, newPassword)
          : await apiChangePassword({ currentPassword, newPassword });
        return { ok: true, message: res.message };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    }
    if (target) {
      const res =
        target.role === 'teacher'
          ? resetTeacherPasswordLocal(store, target.username, newPassword)
          : resetStudentPasswordLocal(store, target.username, newPassword);
      if (res.ok) setStore(res.store);
      return res;
    }
    const res = changeAccountPassword(store, currentUsername, { currentPassword, newPassword });
    if (res.ok) setStore(res.store);
    return res;
  };

  const openProblemInJudge = (pid) => {
    setActiveProblemId(pid);
    setActiveTab('judge');
    syncProblemUrl('judge', pid);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!currentUser) {
    return <AuthScreen onLogin={handleLogin} onRegister={handleRegister} />;
  }

  const navItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'curriculum', label: 'Lý thuyết (14)', icon: BookOpen },
    { id: 'sim3d', label: 'Mô phỏng 3D', icon: Box },
    { id: 'decoder', label: 'Đọc đề (18)', icon: Brain },
    { id: 'judge', label: 'OJ Themis (25)', icon: Code2 },
    { id: 'exams', label: 'Luyện đề (6)', icon: Trophy },
    ...(currentUser.role === 'teacher'
      ? [{ id: 'teacher', label: 'Quản lý GV', icon: Users }]
      : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2">
          {/* Brand */}
          <button
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2 text-left shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-700 text-white flex items-center justify-center shadow-sm">
              <Code2 className="w-5 h-5" />
            </div>
            <div className="leading-tight hidden sm:block">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-slate-900 text-sm tracking-tight">C++ HSG TP.HCM</span>
                {backendInfo?.liveDb ? (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {backendInfo.mode === 'github-db'
                      ? 'GitHub Live DB'
                      : backendInfo.mode === 'cloudflare-d1'
                      ? 'Cloud Live DB'
                      : 'Live DB'}
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                    Cần bật DB / Local
                  </span>
                )}
              </div>
              <div className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                Themis OJ • 3D Lab
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right User + Judge Status */}
          <div className="flex items-center gap-2 shrink-0">
            {health && (
              <span
                className={`hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap ${
                  health.mode === 'local'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-sky-50 text-sky-800 border-sky-200'
                }`}
                title={health.detail}
              >
                <Cpu className="w-3 h-3" />
                {health.mode === 'local' ? 'Themis PC' : 'Themis Cloud'}
              </span>
            )}
            <div className="hidden md:block text-right leading-tight">
              <div className="text-xs font-extrabold text-slate-900 max-w-[130px] truncate">
                {currentUser.fullName}
              </div>
              <div className="text-[10px] text-slate-500">
                {currentUser.role === 'teacher' ? 'Giáo viên' : currentUser.grade}
              </div>
            </div>
            <button
              onClick={() => {
                setResetTargetStudent(null);
                setPwModalOpen(true);
              }}
              className="p-2 rounded-xl border border-slate-200 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-200 text-slate-600 transition"
              title="Đổi mật khẩu"
            >
              <KeyRound className="w-4 h-4" />
            </button>
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-600 transition"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-bold ${
                    active ? 'bg-indigo-600 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setResetTargetStudent(null);
                setPwModalOpen(true);
              }}
              className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-bold text-indigo-700 bg-indigo-50"
            >
              <KeyRound className="w-4 h-4" />
              Đổi mật khẩu
            </button>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'dashboard' && (
          <DashboardView
            user={currentUser}
            customProblems={store.customProblems || []}
            onNavigate={(tab) => setActiveTab(tab)}
            onOpenProblem={openProblemInJudge}
          />
        )}
        {activeTab === 'curriculum' && (
          <CurriculumView
            progress={currentUser.progress}
            onCompleteLesson={handleCompleteLesson}
            onSaveLessonNote={handleSaveLessonNote}
            onOpenProblem={openProblemInJudge}
            onOpen3DLab={() => setActiveTab('sim3d')}
          />
        )}
        {activeTab === 'sim3d' && <Simulations3DView onOpenProblem={openProblemInJudge} />}
        {activeTab === 'decoder' && (
          <DecoderLabView
            progress={currentUser.progress}
            onSaveDecoderResult={handleSaveDecoderResult}
            onOpenProblem={openProblemInJudge}
          />
        )}
        {activeTab === 'judge' && (
          <ThemisJudgeView
            initialProblemId={activeProblemId}
            progress={currentUser.progress}
            store={store}
            customProblems={store.customProblems || []}
            onSaveDraft={handleSaveDraft}
            onRecordSubmission={handleRecordSubmission}
          />
        )}
        {activeTab === 'exams' && (
          <MockExamView
            progress={currentUser.progress}
            onSaveDraft={handleSaveDraft}
            onRecordSubmission={handleRecordSubmission}
            onRecordExamResult={handleRecordExamResult}
          />
        )}
        {activeTab === 'teacher' && currentUser.role === 'teacher' && (
          <TeacherDashboardView
            store={store}
            allProblems={allProblems}
            customProblems={store.customProblems || []}
            currentUsername={currentUsername}
            backendInfo={backendInfo}
            onImportReports={handleImportReports}
            onRefreshStudents={handleRefreshStudents}
            onCreateTeacher={handleCreateTeacher}
            onDeleteTeacher={handleDeleteTeacher}
            onSaveCustomProblem={handleSaveCustomProblem}
            onDeleteCustomProblem={handleDeleteCustomProblem}
            onOpenProblemInJudge={openProblemInJudge}
            onOpenSelfChangePassword={() => {
              setResetTargetStudent(null);
              setPwModalOpen(true);
            }}
            onOpenResetStudentPassword={(stu) => {
              setResetTargetStudent({ ...stu, role: stu.role || 'student' });
              setPwModalOpen(true);
            }}
            onOpenResetTeacherPassword={(tea) => {
              setResetTargetStudent({ ...tea, role: 'teacher' });
              setPwModalOpen(true);
            }}
          />
        )}
      </main>

      <ChangePasswordModal
        open={pwModalOpen}
        targetAccount={resetTargetStudent}
        onClose={() => {
          setPwModalOpen(false);
          setResetTargetStudent(null);
        }}
        onSubmitPassword={handlePasswordSubmit}
      />

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Hệ thống Ôn luyện C++ HSG THCS TP.HCM (14 Chuyên đề • 6 Mô phỏng 3D • 18 Đọc đề • 25 Bài OJ Themis • 6 Đề thi thử 20đ)
      </footer>
    </div>
  );
}
