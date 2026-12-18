import React, { useMemo } from 'react';
import {
  BookOpen,
  Brain,
  Code2,
  Trophy,
  Download,
  ArrowRight,
  Flame,
  Target,
  CheckCircle2,
  Clock,
  Box,
} from 'lucide-react';
import { LESSONS } from '../data/lessons';
import { DECODER_CASES } from '../data/decoderCases';
import { PROBLEMS } from '../data/problems';
import { MOCK_EXAMS } from '../data/exams';
import { exportStudentReport } from '../utils/storage';
import { mergeAllProblems } from '../utils/studentAnalytics';

export default function DashboardView({ user, customProblems = [], onNavigate, onOpenProblem }) {
  const allProblems = useMemo(() => mergeAllProblems(PROBLEMS, customProblems), [customProblems]);
  const prog = user?.progress || {};
  const doneLessons = Object.keys(prog.completedLessons || {}).length;
  const masteredDecoders = Object.values(prog.decoderProgress || {}).filter((d) => d.score >= 3).length;
  const acProblems = Object.values(prog.problemScores || {}).filter((p) => p.verdict === 'AC').length;
  const bestExamScore = Math.max(
    0,
    ...Object.values(prog.examResults || {}).map((e) => Number(e.bestTotal) || 0)
  );
  const studyDays = (prog.studyDays || []).length;

  // Overall readiness percentage toward Giải Ba TP.HCM
  const readiness = Math.round(
    (doneLessons / LESSONS.length) * 30 +
      (masteredDecoders / DECODER_CASES.length) * 25 +
      (acProblems / Math.max(1, allProblems.length)) * 30 +
      Math.min(1, bestExamScore / 12) * 15
  );

  // Smart Next Step recommendation
  const nextLesson = LESSONS.find((l) => !prog.completedLessons?.[l.id]);
  const nextDecoder = DECODER_CASES.find((d) => !(prog.decoderProgress?.[d.id]?.score >= 3));
  const nextProblem = allProblems.find((p) => prog.problemScores?.[p.id]?.verdict !== 'AC');

  const recentSubs = (prog.submissions || []).slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Welcome & Giải Ba Readiness Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-7 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" /> Mục tiêu: {user.target || 'Giải Ba HSG TP.HCM'}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-xs font-bold inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-orange-400" /> {studyDays} ngày đã ôn luyện
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Chào {user.fullName}!
            </h1>
            <p className="text-indigo-200 text-sm">
              {user.grade} • {user.school} — Hãy đi từng bước chắc chắn: <strong>Hiểu Lý thuyết → Luyện Đọc Đề Nhận Diện → Code chấm Themis → Thi thử đạt ≥ 12/20 điểm!</strong>
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-2">
            <button
              onClick={() => onNavigate('sim3d')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs sm:text-sm font-extrabold transition shadow-sm"
            >
              <Box className="w-4 h-4" />
              Mở Phòng Mô Phỏng 3D (6 Thuật toán)
            </button>
            <button
              onClick={() => exportStudentReport(user)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-bold transition"
            >
              <Download className="w-4 h-4 text-amber-300" />
              Xuất file báo cáo tiến độ (.json) gửi Thầy/Cô
            </button>
          </div>
        </div>

        {/* Readiness Progress Bar */}
        <div className="mt-6 bg-white/10 rounded-2xl p-4 border border-white/10">
          <div className="flex items-center justify-between text-xs sm:text-sm font-bold mb-2">
            <span>Mức độ sẵn sàng chinh phục Giải Ba HSG Tin học THCS TP.HCM</span>
            <span className="font-mono text-amber-300 text-base">{readiness}%</span>
          </div>
          <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(4, readiness)}%` }}
            />
          </div>
          <div className="flex flex-wrap justify-between text-[11px] text-indigo-200/80 mt-2 gap-2">
            <span>0% — Khởi động</span>
            <span>40% — Vững Bài 1 (6đ)</span>
            <span>75% — Chắc Giải Ba (≥12đ)</span>
            <span>100% — Sẵn sàng Giải Nhì+</span>
          </div>
        </div>
      </div>

      {/* 4 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('curriculum')}
          className="text-left rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:border-indigo-400 transition group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {doneLessons}/{LESSONS.length}
          </div>
          <div className="text-sm font-bold text-slate-700 mt-0.5">Chuyên đề Lý thuyết</div>
          <div className="text-xs text-slate-500 mt-1">Từ freopen đến DP & STL</div>
        </button>

        <button
          onClick={() => onNavigate('decoder')}
          className="text-left rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:border-violet-400 transition group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
              <Brain className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-violet-600 transition" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {masteredDecoders}/{DECODER_CASES.length}
          </div>
          <div className="text-sm font-bold text-slate-700 mt-0.5">Đọc đề & Nhận diện</div>
          <div className="text-xs text-slate-500 mt-1">Kiểu DL, CTDL, Thuật toán & Lý do</div>
        </button>

        <button
          onClick={() => onNavigate('judge')}
          className="text-left rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:border-emerald-400 transition group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Code2 className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 transition" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {acProblems}/{allProblems.length}
          </div>
          <div className="text-sm font-bold text-slate-700 mt-0.5">Bài C++ đạt AC (Themis)</div>
          <div className="text-xs text-slate-500 mt-1">Chấm 8 Test chia 3 Subtask</div>
        </button>

        <button
          onClick={() => onNavigate('exams')}
          className="text-left rounded-2xl bg-white border border-slate-200 p-5 shadow-sm hover:border-amber-400 transition group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition" />
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {bestExamScore.toFixed(1)}/20đ
          </div>
          <div className="text-sm font-bold text-slate-700 mt-0.5">Đề thi thử TP.HCM</div>
          <div className="text-xs text-slate-500 mt-1">
            {bestExamScore >= 12 ? '🎉 Đã vượt mốc Giải Ba!' : `Cần thêm ${(12 - bestExamScore).toFixed(1)}đ để chạm Giải Ba`}
          </div>
        </button>
      </div>

      {/* Recommended Next Steps + Recent Themis History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Next Steps */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="font-extrabold text-slate-900 text-base">
            🎯 Gợi ý kế hoạch tự học hôm nay cho {user.fullName}
          </h2>
          <div className="space-y-3">
            {nextLesson && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-extrabold uppercase text-indigo-600">
                    Bước 1 — Học Lý thuyết ({nextLesson.week})
                  </span>
                  <div className="font-bold text-sm text-slate-900 mt-0.5">{nextLesson.title}</div>
                </div>
                <button
                  onClick={() => onNavigate('curriculum')}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold transition"
                >
                  Học ngay
                </button>
              </div>
            )}

            {nextDecoder && (
              <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-extrabold uppercase text-violet-600">
                    Bước 2 — Luyện Đọc Đề Nhận Diện ({nextDecoder.code})
                  </span>
                  <div className="font-bold text-sm text-slate-900 mt-0.5">{nextDecoder.title}</div>
                </div>
                <button
                  onClick={() => onNavigate('decoder')}
                  className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold transition"
                >
                  Phân tích đề
                </button>
              </div>
            )}

            {nextProblem && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-extrabold uppercase text-emerald-700">
                    Bước 3 — Code & Chấm Themis ({nextProblem.id}.CPP)
                  </span>
                  <div className="font-bold text-sm text-slate-900 mt-0.5">
                    {nextProblem.title} ({nextProblem.difficulty})
                  </div>
                </div>
                <button
                  onClick={() => onOpenProblem(nextProblem.id)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition"
                >
                  Mở Themis
                </button>
              </div>
            )}

            {!nextLesson && !nextDecoder && !nextProblem && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 flex items-center gap-3 text-emerald-900 text-sm font-bold">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                Xuất sắc! Em đã hoàn thành toàn bộ lộ trình cơ bản & nâng cao. Hãy vào Phòng Thi Thử TP.HCM để bứt phá điểm số!
              </div>
            )}
          </div>
        </div>

        {/* Recent Themis Submissions */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <h2 className="font-extrabold text-slate-900 text-base mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            Lịch sử nộp bài Themis gần nhất
          </h2>
          {recentSubs.length === 0 ? (
            <div className="text-sm text-slate-500 py-8 text-center">
              Chưa có bài nộp nào. Hãy vào <strong>Máy chấm Themis</strong> để nộp bài đầu tiên!
            </div>
          ) : (
            <div className="space-y-2">
              {recentSubs.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onOpenProblem(s.problemId)}
                  className="w-full text-left flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 hover:border-indigo-300 bg-slate-50/70 transition text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-extrabold text-indigo-700">{s.problemId}</div>
                    <div className="text-slate-600 truncate">{s.problemTitle}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded font-mono font-extrabold ${
                        s.verdict === 'AC'
                          ? 'bg-emerald-100 text-emerald-800'
                          : s.verdict === 'TLE'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {s.verdict} • {Number(s.totalScore).toFixed(1)}/{Number(s.maxScore).toFixed(1)}
                    </span>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {new Date(s.submittedAt).toLocaleDateString('vi-VN')}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
