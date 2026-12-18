import React, { useRef, useState } from 'react';
import {
  Users,
  Upload,
  Trophy,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Code2,
  Eye,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Award,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { LESSONS } from '../data/lessons';
import { DECODER_CASES } from '../data/decoderCases';
import { PROBLEMS } from '../data/problems';
import TeacherAiStudioPanel from './TeacherAiStudioPanel';

export default function TeacherDashboardView({
  store,
  allProblems = PROBLEMS,
  customProblems = [],
  currentUsername,
  backendInfo,
  onImportReports,
  onRefreshStudents,
  onCreateTeacher,
  onDeleteTeacher,
  onSaveCustomProblem,
  onDeleteCustomProblem,
  onOpenProblemInJudge,
  onOpenSelfChangePassword,
  onOpenResetStudentPassword,
  onOpenResetTeacherPassword,
}) {
  const fileInputRef = useRef(null);
  const [subTab, setSubTab] = useState('students');
  const [importMsg, setImportMsg] = useState('');
  const [teacherErr, setTeacherErr] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [teacherForm, setTeacherForm] = useState({
    fullName: '',
    school: 'THCS TP.HCM',
    grade: 'Tổ Tin học THCS',
    username: '',
    password: '',
  });

  const students = Object.values(store.users || {}).filter((u) => u.role !== 'teacher');
  const teachers = Object.values(store.users || {}).filter((u) => u.role === 'teacher');

  const stats = students.map((st) => {
    const p = st.progress || {};
    const lessonsDone = Object.keys(p.completedLessons || {}).length;
    const decodersDone = Object.values(p.decoderProgress || {}).filter((d) => d.score >= 3).length;
    const acCount = Object.values(p.problemScores || {}).filter((x) => x.verdict === 'AC').length;
    const totalThemisPts = Object.values(p.problemScores || {}).reduce(
      (s, x) => s + (Number(x.bestScore) || 0),
      0
    );
    const bestExam = Math.max(
      0,
      ...Object.values(p.examResults || {}).map((e) => Number(e.bestTotal) || 0)
    );
    const readiness = Math.round(
      (lessonsDone / LESSONS.length) * 30 +
        (decodersDone / DECODER_CASES.length) * 25 +
        (acCount / Math.max(1, allProblems.length)) * 30 +
        Math.min(1, bestExam / 12) * 15
    );
    return {
      user: st,
      lessonsDone,
      decodersDone,
      acCount,
      totalThemisPts: Number(totalThemisPts.toFixed(1)),
      bestExam: Number(bestExam.toFixed(2)),
      readiness,
      subCount: (p.submissions || []).length,
    };
  });

  const handleImportFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const parsedList = [];
    for (const f of files) {
      try {
        const text = await f.text();
        parsedList.push(JSON.parse(text));
      } catch {
        // skip invalid json
      }
    }
    const count = await onImportReports(parsedList);
    setImportMsg(`Đã nhập và cập nhật tiến độ thành công cho ${count} học sinh!`);
    e.target.value = '';
  };

  const handleRefresh = async () => {
    if (!onRefreshStudents) return;
    setRefreshing(true);
    try {
      await onRefreshStudents();
      setImportMsg('Đã đồng bộ danh sách & điểm mới nhất của cả lớp!');
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreateTeacherSubmit = async (e) => {
    e.preventDefault();
    if (!onCreateTeacher) return;
    setTeacherErr('');
    setImportMsg('');
    const res = await onCreateTeacher(teacherForm);
    if (!res?.ok) {
      setTeacherErr(res?.error || 'Không thể tạo tài khoản giáo viên.');
    } else {
      setImportMsg(res.message || 'Đã tạo tài khoản giáo viên mới thành công!');
      setTeacherForm({ fullName: '', school: 'THCS TP.HCM', grade: 'Tổ Tin học THCS', username: '', password: '' });
    }
  };

  const handleDeleteTeacherClick = async (t) => {
    if (!onDeleteTeacher) return;
    setTeacherErr('');
    setImportMsg('');
    const res = await onDeleteTeacher(t.username);
    if (!res?.ok) setTeacherErr(res?.error || 'Không thể xóa tài khoản giáo viên.');
    else setImportMsg(res.message || `Đã xóa tài khoản @${t.username}.`);
  };

  const thirdPrizeReady = stats.filter((s) => s.bestExam >= 12).length;
  const avgAc =
    stats.length > 0
      ? (stats.reduce((sum, s) => sum + s.acCount, 0) / stats.length).toFixed(1)
      : '0';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-bold mb-2">
            <Users className="w-4 h-4" /> Góc Giáo Viên — Quản lý Đội tuyển HSG C++ THCS
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold">
            Theo Dõi Tiến Độ Tự Học & Bảng Điểm Chấm Themis Cả Lớp
          </h1>
          <p className="text-emerald-100/80 text-sm mt-1 max-w-2xl">
            Khi chạy trên PC phòng máy, dữ liệu tự đồng bộ. Khi học sinh tự học tại nhà qua GitHub Pages, các em bấm <em>"Xuất file báo cáo .json"</em> gửi Zalo/Classroom, thầy/cô chọn nhiều file cùng lúc ở nút bên phải để tổng hợp tức thì!
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenSelfChangePassword && (
            <button
              type="button"
              onClick={onOpenSelfChangePassword}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm border border-white/20 transition"
            >
              <KeyRound className="w-4 h-4" /> Đổi mật khẩu GV
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            multiple
            onChange={handleImportFiles}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition shadow-sm"
          >
            <Upload className="w-4 h-4" /> Nhập file báo cáo (.json) của HS
          </button>
        </div>
      </div>

      {backendInfo?.initialized && (
        backendInfo.liveDb ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-950">
            <div>
              <strong>
                ✓ Đang bật Dữ liệu Sống (
                {backendInfo.mode === 'github-db'
                  ? `Lưu trực tiếp trên GitHub Repo${backendInfo.repo ? `: ${backendInfo.repo}` : ''}`
                  : backendInfo.mode === 'cloudflare-d1'
                  ? 'Cloudflare D1 Cloud'
                  : 'Máy chủ Local PC'}
                ):
              </strong>{' '}
              Học sinh tự đăng ký tài khoản và làm bài từ bất kỳ thiết bị nào đều tự động đồng bộ về bảng điểm Giáo viên.
            </div>
            {onRefreshStudents && (
              <button
                type="button"
                disabled={refreshing}
                onClick={handleRefresh}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Đang tải...' : 'Làm mới danh sách ngay'}
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <div className="font-bold text-sm">
              ⚠ Chế độ Dữ liệu Tạm trên trình duyệt — Bật lưu Database Cách 2 trên GitHub để nhận tài khoản học sinh từ mọi nơi!
            </div>
            <p className="mt-1">
              Để Worker <code className="font-mono font-bold">hsg-cpp-hcm</code> lưu toàn bộ học sinh &amp; bài chấm Themis lên kho riêng tư GitHub (<code className="font-mono font-bold">votamlong/hsg-cpp-db</code>):
            </p>
            <ol className="mt-1.5 list-decimal space-y-0.5 pl-5">
              <li>Trên GitHub → <strong>Developer settings → Fine-grained tokens → Generate new token</strong>, chọn <strong>Only select repositories</strong> → <code className="font-mono font-bold">votamlong/hsg-cpp-db</code>, quyền <strong>Contents: Read and write</strong>.</li>
              <li>Vào <strong>dash.cloudflare.com → Workers &amp; Pages → hsg-cpp-hcm → Settings → Runtime variables and secrets → + Add</strong>.</li>
              <li>Chọn <strong>Type: Secret</strong>, <strong>Name:</strong> <code className="rounded bg-white px-1 font-mono font-bold">GITHUB_TOKEN</code>, dán token vào Value rồi bấm <strong>Deploy / Save</strong>.</li>
            </ol>
          </div>
        )
      )}

      {importMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-4 py-3 text-sm font-bold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" /> {importMsg}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Tổng số học sinh đội tuyển</div>
          <div className="text-3xl font-black text-slate-900 font-mono mt-1">{stats.length}</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Trung bình số bài AC (Themis)</div>
          <div className="text-3xl font-black text-indigo-700 font-mono mt-1">
            {avgAc} / {allProblems.length}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Đạt mốc thi thử Giải Ba (≥ 12/20đ)</div>
          <div className="text-3xl font-black text-emerald-700 font-mono mt-1">
            {thirdPrizeReady} / {stats.length} em
          </div>
        </div>
      </div>

      {/* Sub-navigation between Students, Selection Analytics, AI Author, & Multi-Teacher Accounts */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('students')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === 'students' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" /> Bảng điểm Đội tuyển ({stats.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('selection')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === 'selection' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Award className="w-4 h-4" /> Tuyển chọn &amp; Tiến bộ HSG
        </button>
        <button
          type="button"
          onClick={() => setSubTab('ai-author')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === 'ai-author' ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Sparkles className="w-4 h-4" /> AI Gemini Soạn Bài Tập ({customProblems.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('teachers')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            subTab === 'teachers' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" /> Quản lý Giáo viên ({teachers.length})
        </button>
      </div>

      {/* AI Problem Authoring & HSG Selection Panels */}
      {(subTab === 'ai-author' || subTab === 'selection') && (
        <TeacherAiStudioPanel
          mode={subTab}
          store={store}
          allProblems={allProblems}
          customProblems={customProblems}
          backendInfo={backendInfo}
          onSaveCustomProblem={onSaveCustomProblem}
          onDeleteCustomProblem={onDeleteCustomProblem}
          onOpenProblemInJudge={onOpenProblemInJudge}
          onSwitchToAiAuthor={() => setSubTab('ai-author')}
        />
      )}

      {/* Student Progress Table */}
      {subTab === 'students' && (
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-extrabold text-slate-900 text-base">Bảng tiến độ chi tiết từng học sinh</h2>
          <span className="text-xs text-slate-500">Bấm "Chi tiết" để xem bài học & lịch sử chấm Themis</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-4 py-3 font-bold">Học sinh</th>
                <th className="px-4 py-3 font-bold">Lớp / Trường</th>
                <th className="px-4 py-3 font-bold">Lý thuyết</th>
                <th className="px-4 py-3 font-bold">Đọc đề</th>
                <th className="px-4 py-3 font-bold">Themis AC</th>
                <th className="px-4 py-3 font-bold">Thi thử max</th>
                <th className="px-4 py-3 font-bold">Sẵn sàng Giải Ba</th>
                <th className="px-4 py-3 font-bold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.map((row) => (
                <tr key={row.user.username} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{row.user.fullName}</div>
                    <div className="font-mono text-[11px] text-slate-500">@{row.user.username}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{row.user.grade}</div>
                    <div className="text-xs text-slate-400">{row.user.school}</div>
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-indigo-700">
                    {row.lessonsDone}/{LESSONS.length}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-violet-700">
                    {row.decodersDone}/{DECODER_CASES.length}
                  </td>
                  <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                    {row.acCount}/{allProblems.length}
                  </td>
                  <td className="px-4 py-3 font-mono font-extrabold">
                    <span className={row.bestExam >= 12 ? 'text-emerald-700' : 'text-amber-700'}>
                      {row.bestExam.toFixed(1)}/20
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            row.readiness >= 70 ? 'bg-emerald-500' : row.readiness >= 40 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                          style={{ width: `${Math.max(5, row.readiness)}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs font-bold">{row.readiness}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5 justify-end">
                      {onOpenResetStudentPassword && (
                        <button
                          type="button"
                          onClick={() => onOpenResetStudentPassword(row.user)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-bold text-xs transition"
                          title="Đặt lại mật khẩu cho học sinh này"
                        >
                          <KeyRound className="w-3.5 h-3.5" /> Đặt lại MK
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedStudent(row.user)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs transition"
                      >
                        <Eye className="w-3.5 h-3.5" /> Chi tiết
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Multi-Teacher Account Management */}
      {subTab === 'teachers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleCreateTeacherSubmit} className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3.5">
            <h2 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-indigo-600" /> Thêm tài khoản Giáo viên quản trị
            </h2>
            <p className="text-xs text-slate-500">
              Giáo viên mới tạo có toàn quyền xem tiến độ học sinh, nhập báo cáo Themis, đặt lại mật khẩu cho học sinh và tự đổi mật khẩu cá nhân.
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Họ và tên Giáo viên</label>
              <input
                type="text"
                required
                value={teacherForm.fullName}
                onChange={(e) => setTeacherForm({ ...teacherForm, fullName: e.target.value })}
                placeholder="VD: Thầy Trần Văn Minh"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Trường</label>
                <input
                  type="text"
                  value={teacherForm.school}
                  onChange={(e) => setTeacherForm({ ...teacherForm, school: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tổ / Chức vụ</label>
                <input
                  type="text"
                  value={teacherForm.grade}
                  onChange={(e) => setTeacherForm({ ...teacherForm, grade: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tên đăng nhập (viết liền không dấu)</label>
              <input
                type="text"
                required
                minLength={3}
                value={teacherForm.username}
                onChange={(e) => setTeacherForm({ ...teacherForm, username: e.target.value })}
                placeholder="VD: gv_minhtran"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mật khẩu khởi tạo (tối thiểu 4 ký tự)</label>
              <input
                type="password"
                required
                minLength={4}
                value={teacherForm.password}
                onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
            {teacherErr && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {teacherErr}
              </div>
            )}
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm py-2.5 shadow-sm transition"
            >
              <UserPlus className="w-4 h-4" /> Tạo tài khoản Giáo viên
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-extrabold text-slate-900 text-base">
                Danh sách Giáo viên quản trị ({teachers.length})
              </h2>
              {onRefreshStudents && (
                <button
                  type="button"
                  onClick={handleRefresh}
                  className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700"
                >
                  Làm mới
                </button>
              )}
            </div>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {teachers.map((t) => {
                const isSelf = t.username === currentUsername;
                const isRoot = t.username === 'giaovien';
                return (
                  <div key={t.username} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{t.fullName}</span>
                        {isSelf && (
                          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            Đang đăng nhập
                          </span>
                        )}
                        {isRoot && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Quản trị gốc
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        @{t.username} • {t.grade || 'Tổ Tin học'} • {t.school || 'THCS TP.HCM'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {onOpenResetTeacherPassword && (
                        <button
                          type="button"
                          onClick={() => onOpenResetTeacherPassword(t)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          <KeyRound className="w-3 h-3" /> Đặt lại MK
                        </button>
                      )}
                      {!isSelf && !isRoot && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTeacherClick(t)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa tài khoản giáo viên"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Selected Student Detail Drawer/Card */}
      {subTab === 'students' && selectedStudent && (
        <div className="rounded-2xl bg-white border-2 border-indigo-300 p-5 shadow-md space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">
                Hồ sơ chi tiết: {selectedStudent.fullName} ({selectedStudent.grade})
              </h3>
              <p className="text-xs text-slate-500">
                Điểm từng bài Themis & các bài còn bị WA/TLE cần nhắc nhở
              </p>
            </div>
            <button
              onClick={() => setSelectedStudent(null)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
            >
              Đóng
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="text-xs font-extrabold text-slate-600 uppercase mb-2 flex items-center gap-1.5">
                <Code2 className="w-4 h-4 text-indigo-600" /> Kết quả {allProblems.length} bài Themis
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {allProblems.map((p) => {
                  const sc = selectedStudent.progress?.problemScores?.[p.id];
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl border p-2 text-xs ${
                        sc?.verdict === 'AC'
                          ? 'bg-emerald-50 border-emerald-200'
                          : sc
                          ? 'bg-amber-50 border-amber-200'
                          : 'bg-slate-50 border-slate-200 opacity-60'
                      }`}
                    >
                      <div className="font-mono font-extrabold text-slate-900">{p.id}</div>
                      <div className="font-mono text-[11px] font-bold mt-0.5">
                        {sc ? `${sc.verdict} (${sc.bestScore}/${sc.maxScore})` : 'Chưa làm'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs font-extrabold text-slate-600 uppercase mb-2 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-emerald-600" /> Chuyên đề lý thuyết đã hoàn thành
              </div>
              <div className="space-y-1.5">
                {LESSONS.map((l) => {
                  const done = selectedStudent.progress?.completedLessons?.[l.id];
                  return (
                    <div
                      key={l.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-slate-800 truncate pr-2">
                        {l.id}: {l.title}
                      </span>
                      {done ? (
                        <span className="text-emerald-700 font-bold shrink-0">✓ Xong ({done.quizScore}/3)</span>
                      ) : (
                        <span className="text-slate-400 shrink-0">Chưa học</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
