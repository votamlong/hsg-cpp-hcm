import React, { useEffect, useState } from 'react';
import {
  Trophy,
  Timer,
  Play,
  Flag,
  CheckCircle2,
  Award,
  ArrowLeft,
  Target,
} from 'lucide-react';
import { MOCK_EXAMS } from '../data/exams';
import { PROBLEMS } from '../data/problems';
import ThemisJudgeView from './ThemisJudgeView';

function classifyHcmAward(score) {
  if (score >= 18) return { label: 'Dự kiến: GIẢI NHẤT TP.HCM!', color: 'bg-amber-100 text-amber-900 border-amber-300' };
  if (score >= 16) return { label: 'Dự kiến: GIẢI NHÌ TP.HCM!', color: 'bg-indigo-100 text-indigo-900 border-indigo-300' };
  if (score >= 12) return { label: 'ĐẠT MỤC TIÊU: GIẢI BA TP.HCM!', color: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
  if (score >= 8) return { label: 'Dự kiến: Khuyến khích (cần thêm vài Subtask nữa!)', color: 'bg-sky-100 text-sky-900 border-sky-300' };
  return { label: 'Cần củng cố nền tảng & Bài 1-2', color: 'bg-slate-100 text-slate-700 border-slate-300' };
}

export default function MockExamView({
  progress,
  onSaveDraft,
  onRecordSubmission,
  onRecordExamResult,
}) {
  const [activeExamId, setActiveExamId] = useState(null);
  const [activeProblemIdx, setActiveProblemIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(120 * 60);
  const [sessionScores, setSessionScores] = useState({});
  const [finishedSummary, setFinishedSummary] = useState(null);

  const activeExam = MOCK_EXAMS.find((e) => e.id === activeExamId);

  useEffect(() => {
    if (!activeExamId || finishedSummary) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [activeExamId, finishedSummary]);

  const startExam = (exam) => {
    setActiveExamId(exam.id);
    setActiveProblemIdx(0);
    setSecondsLeft(exam.durationMinutes * 60);
    setSessionScores({});
    setFinishedSummary(null);
  };

  const handleExamSubmission = (problem, code, report) => {
    onRecordSubmission?.(problem, code, report);
    setSessionScores((prev) => {
      const nextScore = Math.max(prev[problem.id] || 0, Number(report.totalScore) || 0);
      const updated = { ...prev, [problem.id]: nextScore };
      const total = Object.values(updated).reduce((a, b) => a + b, 0);
      if (activeExam) {
        onRecordExamResult?.(activeExam.id, total, activeExam.totalPoints, updated);
      }
      return updated;
    });
  };

  const finishExam = () => {
    if (!activeExam) return;
    const total = activeExam.problemIds.reduce((s, pid) => s + (sessionScores[pid] || 0), 0);
    onRecordExamResult?.(activeExam.id, total, activeExam.totalPoints, sessionScores);
    setFinishedSummary({
      total: Number(total.toFixed(2)),
      max: activeExam.totalPoints,
      breakdown: activeExam.problemIds.map((pid) => {
        const p = PROBLEMS.find((x) => x.id === pid);
        return {
          id: pid,
          title: p?.title || pid,
          score: Number((sessionScores[pid] || 0).toFixed(2)),
          max: p?.maxScore || 0,
        };
      }),
    });
  };

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Exam List Overview
  if (!activeExam) {
    return (
      <div className="space-y-5">
        <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-6 shadow-md">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold mb-2">
            <Trophy className="w-4 h-4" /> Phòng Thi Thử Chuẩn HSG Tin Học THCS TP.HCM
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold">
            Luyện Đề Thi Thử Cấp Thành Phố (Thang 20.0 điểm — 120 phút — Chấm Themis)
          </h1>
          <p className="text-slate-300 text-sm mt-1.5 max-w-3xl leading-relaxed">
            Mỗi đề gồm đúng 3 bài theo tỷ lệ điểm chuẩn TP.HCM (Bài 1: 6đ, Bài 2: 7đ, Bài 3: 7đ). Trong phòng thi sẽ <strong>ẩn phần gợi ý & code mẫu</strong> để em rèn bản lĩnh phòng thi thực sự. Mục tiêu <strong>Giải Ba TP.HCM: đạt từ 12.0/20.0 điểm trở lên!</strong>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {MOCK_EXAMS.map((exam) => {
            const best = progress?.examResults?.[exam.id];
            const award = best ? classifyHcmAward(best.bestTotal) : null;
            return (
              <div
                key={exam.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-indigo-300 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-extrabold text-xs">
                        {exam.durationMinutes}p • {exam.totalPoints}đ
                      </span>
                      {exam.level && (
                        <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                          {exam.level}
                        </span>
                      )}
                    </div>
                    {best && (
                      <span className="font-mono font-extrabold text-sm text-emerald-700">
                        Cao nhất: {Number(best.bestTotal).toFixed(2)}/{exam.totalPoints}đ
                      </span>
                    )}
                  </div>
                  <h2 className="font-extrabold text-slate-900 text-base leading-snug">{exam.title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{exam.subtitle}</p>

                  <div className="space-y-1.5 pt-1">
                    {exam.problemIds.map((pid, idx) => {
                      const p = PROBLEMS.find((x) => x.id === pid);
                      return (
                        <div
                          key={pid}
                          className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs"
                        >
                          <span className="font-bold text-slate-800 truncate pr-2">
                            Bài {idx + 1}: <span className="font-mono text-indigo-600">{pid}</span> — {p?.title}
                          </span>
                          <span className="font-mono font-bold text-slate-500 shrink-0">
                            {p?.maxScore.toFixed(1)}đ
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 leading-relaxed">
                    <strong className="flex items-center gap-1 mb-0.5">
                      <Target className="w-3.5 h-3.5 text-amber-600" /> Chiến thuật Giải Ba:
                    </strong>
                    {exam.strategyTip}
                  </div>

                  {award && (
                    <div className={`rounded-xl border px-3 py-2 text-xs font-extrabold ${award.color}`}>
                      {award.label}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => startExam(exam)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm transition shadow-sm"
                >
                  <Play className="w-4 h-4" /> Bắt đầu làm {exam.id} (Bấm giờ 120p)
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Live Exam Mode
  const currentTotal = activeExam.problemIds.reduce((s, pid) => s + (sessionScores[pid] || 0), 0);
  const currentPid = activeExam.problemIds[activeProblemIdx];

  return (
    <div className="space-y-4">
      {/* Top Exam Control Bar */}
      <div className="rounded-2xl bg-slate-900 text-white p-4 shadow-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveExamId(null)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
            title="Thoát phòng thi"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="text-xs text-amber-300 font-bold uppercase">Đang trong phòng thi thử TP.HCM</div>
            <div className="font-extrabold text-sm sm:text-base">{activeExam.title}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 font-mono font-bold text-amber-300 text-sm">
            <Timer className="w-4 h-4" /> {formatTimer(secondsLeft)}
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 font-mono font-extrabold text-emerald-300 text-sm">
            Tổng: {currentTotal.toFixed(2)} / {activeExam.totalPoints.toFixed(1)}đ
          </div>
          {!finishedSummary && (
            <button
              onClick={finishExam}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs sm:text-sm transition"
            >
              <Flag className="w-4 h-4" /> Kết thúc & Xếp loại
            </button>
          )}
        </div>
      </div>

      {/* Finished Summary Modal Banner */}
      {finishedSummary && (
        <div className="rounded-2xl bg-white border-2 border-emerald-400 p-6 shadow-md space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Award className="w-10 h-10 text-emerald-600" />
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  Tổng điểm thi thử: {finishedSummary.total.toFixed(2)} / {finishedSummary.max.toFixed(1)} điểm
                </h2>
                <div className={`inline-block mt-1 px-3 py-1 rounded-full border text-xs font-extrabold ${classifyHcmAward(finishedSummary.total).color}`}>
                  {classifyHcmAward(finishedSummary.total).label}
                </div>
              </div>
            </div>
            <button
              onClick={() => setActiveExamId(null)}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm"
            >
              Quay lại danh sách Đề thi
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {finishedSummary.breakdown.map((b, i) => (
              <div key={b.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <div className="text-xs font-bold text-indigo-600 font-mono">Bài {i + 1}: {b.id}</div>
                <div className="font-bold text-sm text-slate-900 mt-0.5">{b.title}</div>
                <div className="font-mono font-black text-lg text-emerald-700 mt-1">
                  {b.score.toFixed(2)} / {b.max.toFixed(2)}đ
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3-Problem Exam Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {activeExam.problemIds.map((pid, idx) => {
          const p = PROBLEMS.find((x) => x.id === pid);
          const sc = sessionScores[pid] || 0;
          const active = idx === activeProblemIdx;
          return (
            <button
              key={pid}
              onClick={() => setActiveProblemIdx(idx)}
              className={`p-3.5 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                  : 'bg-white border-slate-200 text-slate-800 hover:border-indigo-300'
              }`}
            >
              <div className="min-w-0">
                <div className={`text-xs font-mono font-extrabold ${active ? 'text-amber-300' : 'text-indigo-600'}`}>
                  BÀI {idx + 1}: {pid}
                </div>
                <div className="font-bold text-sm truncate">{p?.title}</div>
              </div>
              <div
                className={`px-2.5 py-1 rounded-lg font-mono text-xs font-extrabold shrink-0 ${
                  sc >= (p?.maxScore || 6)
                    ? active
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-emerald-100 text-emerald-800'
                    : active
                    ? 'bg-white/15 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {sc.toFixed(1)}/{p?.maxScore.toFixed(1)}đ
              </div>
            </button>
          );
        })}
      </div>

      {/* Embedded Themis Judge IDE in Exam Mode */}
      <ThemisJudgeView
        examMode={true}
        forcedProblemId={currentPid}
        progress={progress}
        onSaveDraft={onSaveDraft}
        onRecordSubmission={handleExamSubmission}
      />
    </div>
  );
}
