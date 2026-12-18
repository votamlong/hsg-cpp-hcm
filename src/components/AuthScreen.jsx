import React, { useState } from 'react';
import {
  Code2,
  UserPlus,
  LogIn,
  GraduationCap,
  ShieldCheck,
  Award,
  Brain,
  Cpu,
} from 'lucide-react';

export default function AuthScreen({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [school, setSchool] = useState('THCS Bình Tân');
  const [grade, setGrade] = useState('Lớp 9');
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res =
        mode === 'login'
          ? await onLogin({ username, password })
          : await onRegister({ username, password, fullName, school, grade, role });
      if (!res?.ok) setError(res?.error || 'Không thể đăng nhập.');
    } catch (err) {
      setError(err.message || 'Không thể kết nối máy chủ.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async (creds) => {
    setError('');
    setBusy(true);
    try {
      const res = await onLogin(creds);
      if (!res?.ok) setError(res?.error || 'Không thể đăng nhập tài khoản mẫu.');
    } catch (err) {
      setError(err.message || 'Không thể kết nối máy chủ.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-white shadow-2xl border border-white/10">
        {/* Left Hero Column */}
        <div className="lg:col-span-6 bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 text-white p-8 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-extrabold">
              <Award className="w-4 h-4" /> Mục tiêu: Giải Ba HSG Tin học THCS TP.HCM
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg">
                <Code2 className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight">C++ HSG TP.HCM Studio</h1>
                <p className="text-indigo-200 text-xs font-semibold">
                  Hệ thống tự học C++ & Chấm bài chuẩn Themis
                </p>
              </div>
            </div>
            <p className="text-sm text-indigo-100 leading-relaxed">
              Thiết kế dành riêng cho học sinh đội tuyển Tin học THCS tự học từ con số 0 đến vững vàng chinh phục Giải Ba cấp Thành phố — ngay cả khi thầy/cô không có nhiều thời gian kèm trực tiếp.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 bg-white/10 rounded-xl p-3">
                <Brain className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <strong className="text-white block text-sm">Phòng luyện Đọc Đề → Nhận Diện Thuật Toán</strong>
                  Đọc đề biết ngay dùng int hay long long, mảng hay map, Prefix Sum hay Binary Search và TẠI SAO dùng nó!
                </div>
              </div>
              <div className="flex items-start gap-3 bg-white/10 rounded-xl p-3">
                <Cpu className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <strong className="text-white block text-sm">Chấm C++17 thực tế theo chuẩn Themis</strong>
                  Hỗ trợ đọc/ghi file <code className="text-amber-200">.INP/.OUT</code>, chia Subtask, chấm AC/WA/TLE/RTE/CE kèm điểm & gợi ý lỗi.
                </div>
              </div>
              <div className="flex items-start gap-3 bg-white/10 rounded-xl p-3">
                <GraduationCap className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <strong className="text-white block text-sm">Theo dõi tiến độ & Luyện 3 bộ đề thi thử 20đ</strong>
                  Lưu toàn bộ lịch sử học tập và hỗ trợ Góc Giáo viên quản lý tiến độ cả đội tuyển.
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 text-[11px] text-indigo-200/80">
            Bám sát lộ trình bồi dưỡng HSG Tin học THCS TP.HCM (Tuần 1–3, Sàng SNT, Prefix Sum, Binary Search, Two Pointers, Greedy, STL, DP).
          </div>
        </div>

        {/* Right Form Column */}
        <div className="lg:col-span-6 p-7 sm:p-9 bg-white flex flex-col justify-center">
          <div className="flex rounded-xl bg-slate-100 p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-extrabold flex items-center justify-center gap-1.5 transition ${
                mode === 'login' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <LogIn className="w-4 h-4" /> Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-extrabold flex items-center justify-center gap-1.5 transition ${
                mode === 'register' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Đăng ký tài khoản mới
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Họ và tên</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ví dụ: Lê Hoàng Nam"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Trường THCS</label>
                    <input
                      type="text"
                      value={school}
                      onChange={(e) => setSchool(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Lớp</label>
                    <input
                      type="text"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      placeholder="Lớp 8A1 / 9A2"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vai trò</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('student')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                        role === 'student'
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-800'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <GraduationCap className="w-4 h-4" /> Học sinh đội tuyển
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('teacher')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                        role === 'teacher'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4" /> Giáo viên quản lý
                    </button>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tên đăng nhập (viết liền không dấu)</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Ví dụ: hoangnam9a1"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mật khẩu</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ít nhất 4 ký tự"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm transition shadow-md disabled:opacity-60"
            >
              {busy
                ? 'Đang kết nối...'
                : mode === 'login'
                ? 'Đăng nhập vào hệ thống'
                : 'Tạo tài khoản & Bắt đầu học ngay'}
            </button>
          </form>

          {/* One-click Demo Logins for Teacher Preview */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <div className="text-xs font-bold text-slate-500 mb-2.5 text-center">
              Vào xem thử nhanh (dành cho Thầy/Cô trải nghiệm ngay):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDemo({ username: 'minhanh', password: '123456' })}
                className="px-3 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-extrabold transition disabled:opacity-60"
              >
                🎓 Học sinh mẫu (minhanh / 123456)
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleDemo({ username: 'giaovien', password: 'hsg2026' })}
                className="px-3 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-extrabold transition disabled:opacity-60"
              >
                👨‍🏫 Giáo viên (giaovien / hsg2026)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
