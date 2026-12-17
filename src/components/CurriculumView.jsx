import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Code2,
  Copy,
  Check,
  ArrowRight,
  ArrowLeft,
  Target,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  StickyNote,
  Box,
} from 'lucide-react';
import { LESSONS, LEARNING_STAGES } from '../data/lessons';
import { PROBLEMS } from '../data/problems';
import LessonVisualizer from './LessonVisualizers';
import { Embedded3DSim } from './ThreeSimulations';

export default function CurriculumView({
  progress,
  onCompleteLesson,
  onSaveLessonNote,
  onOpenProblem,
  onOpen3DLab,
}) {
  const [selectedId, setSelectedId] = useState(LESSONS[0].id);
  const [openStages, setOpenStages] = useState(() =>
    Object.fromEntries(LEARNING_STAGES.map((st) => [st, true]))
  );
  const [copied, setCopied] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const curIdx = Math.max(0, LESSONS.findIndex((l) => l.id === selectedId));
  const lesson = LESSONS[curIdx] || LESSONS[0];
  const prevLesson = curIdx > 0 ? LESSONS[curIdx - 1] : null;
  const nextLesson = curIdx < LESSONS.length - 1 ? LESSONS[curIdx + 1] : null;

  const completedMap = progress?.completedLessons || {};
  const notesMap = progress?.lessonNotes || {};
  const isDone = Boolean(completedMap[lesson.id]);
  const doneCount = Object.keys(completedMap).length;
  const overallPct = Math.round((doneCount / LESSONS.length) * 100);

  const handleSelectLesson = (id) => {
    setSelectedId(id);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setCopied(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleStage = (st) => {
    setOpenStages((prev) => ({ ...prev, [st]: !prev[st] }));
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(lesson.templateCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
    let score = 0;
    lesson.quiz.forEach((item, idx) => {
      if (quizAnswers[idx] === item.answer) score++;
    });
    if (score >= 2) {
      onCompleteLesson(lesson.id, score);
    }
  };

  const quizScore = lesson.quiz.reduce(
    (acc, item, idx) => acc + (quizAnswers[idx] === item.answer ? 1 : 0),
    0
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left F8-style 4-Stage Learning Path Sidebar */}
      <aside className="lg:col-span-4 space-y-3 lg:sticky lg:top-20">
        <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-600" />
              Lộ trình {LESSONS.length} Chuyên đề
            </h2>
            <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-mono">
              {doneCount}/{LESSONS.length} ({overallPct}%)
            </span>
          </div>

          {/* F8-style Overall Track Progress Bar */}
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden mb-3">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${Math.max(4, overallPct)}%` }}
            />
          </div>

          <div className="space-y-2.5 max-h-[70vh] overflow-y-auto pr-1">
            {LEARNING_STAGES.map((stageName) => {
              const stageLessons = LESSONS.filter((l) => l.stage === stageName);
              const stageDone = stageLessons.filter((l) => completedMap[l.id]).length;
              const isOpen = openStages[stageName] !== false;
              return (
                <div key={stageName} className="rounded-xl border border-slate-200 overflow-hidden">
                  <button
                    onClick={() => toggleStage(stageName)}
                    className="w-full px-3 py-2.5 bg-slate-50 hover:bg-slate-100 flex items-center justify-between gap-2 text-left transition"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-indigo-600 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className="font-extrabold text-xs text-slate-800 truncate">{stageName}</span>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-emerald-700 shrink-0">
                      {stageDone}/{stageLessons.length}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="divide-y divide-slate-100 bg-white">
                      {stageLessons.map((l) => {
                        const globalIdx = LESSONS.findIndex((x) => x.id === l.id);
                        const active = l.id === lesson.id;
                        const done = Boolean(completedMap[l.id]);
                        return (
                          <button
                            key={l.id}
                            onClick={() => handleSelectLesson(l.id)}
                            className={`w-full text-left px-3 py-2.5 transition flex items-start gap-2.5 ${
                              active ? 'bg-indigo-50/90 border-l-4 border-l-indigo-600' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 font-bold text-[11px] mt-0.5 ${
                                done
                                  ? 'bg-emerald-500 text-white'
                                  : active
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {done ? <Check className="w-3.5 h-3.5" /> : globalIdx + 1}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-xs sm:text-[13px] text-slate-900 leading-snug">
                                {l.title}
                              </div>
                              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                <span className="text-[10px] font-semibold text-slate-500">{l.week}</span>
                                {l.sim3dKey && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-800 text-[10px] font-extrabold">
                                    <Box className="w-2.5 h-2.5" /> 3D
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Lesson Content */}
      <div className="lg:col-span-8 space-y-5">
        {/* Header Card */}
        <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-full bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 text-xs font-bold">
                Bài {curIdx + 1}/{LESSONS.length} • {lesson.stage}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold">
                {lesson.level}
              </span>
            </div>
            {isDone && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" /> Đã hoàn thành
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">{lesson.title}</h1>
          <p className="text-slate-300 text-sm mt-2 leading-relaxed">{lesson.shortDesc}</p>
          <div className="mt-4 pt-4 border-t border-white/10 flex items-start gap-2.5 text-sm text-amber-100">
            <Target className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-amber-300">Tại sao phải học bài này cho kỳ thi HSG TP.HCM? </span>
              {lesson.whyLearn}
            </div>
          </div>
        </div>

        {/* Core Theory Sections */}
        <div className="space-y-4">
          {lesson.coreConcepts.map((sec, idx) => (
            <div key={idx} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mb-2">{sec.heading}</h3>
              {sec.body && <p className="text-sm text-slate-700 leading-relaxed mb-3">{sec.body}</p>}
              {sec.points && (
                <ul className="space-y-2">
                  {sec.points.map((pt, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {pIdx + 1}
                      </span>
                      <span className="leading-relaxed">{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
              {sec.table && (
                <div className="overflow-x-auto mt-3 rounded-xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800">
                        {sec.table.headers.map((h, hIdx) => (
                          <th key={hIdx} className="px-3.5 py-2.5 font-bold border-b border-slate-200">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sec.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-50/80">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`px-3.5 py-2.5 align-top ${
                                cIdx === 0 ? 'font-mono font-bold text-indigo-700 whitespace-nowrap' : 'text-slate-700'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Embedded 3D WebGL Simulation (when available!) */}
        {lesson.sim3dKey && (
          <div className="space-y-2">
            <Embedded3DSim simKey={lesson.sim3dKey} />
            {onOpen3DLab && (
              <div className="text-right">
                <button
                  onClick={onOpen3DLab}
                  className="text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
                >
                  <Box className="w-3.5 h-3.5" /> Mở toàn bộ Phòng Thí Nghiệm 6 Mô Phỏng 3D →
                </button>
              </div>
            )}
          </div>
        )}

        {/* Interactive 2D Step Visualizer (when available) */}
        {lesson.visualizerKey && <LessonVisualizer visualizerKey={lesson.visualizerKey} />}

        {/* Standard Themis C++ Template */}
        <div className="rounded-2xl bg-slate-900 text-slate-100 overflow-hidden shadow-sm border border-slate-800">
          <div className="flex items-center justify-between px-4 py-3 bg-slate-950/70 border-b border-slate-800">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-400">
              <Code2 className="w-4 h-4" />
              Code mẫu chuẩn Themis C++ (tương thích Dev-C++ & GCC 13)
            </div>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Đã sao chép' : 'Sao chép code'}
            </button>
          </div>
          <pre className="p-4 text-xs sm:text-sm overflow-x-auto leading-relaxed font-mono text-slate-100">
            <code>{lesson.templateCode}</code>
          </pre>
        </div>

        {/* Clues & Pitfalls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-5">
            <h3 className="font-extrabold text-amber-950 flex items-center gap-2 mb-3 text-sm sm:text-base">
              <Lightbulb className="w-5 h-5 text-amber-600" />
              Dấu hiệu nhận biết trong đề thi
            </h3>
            <div className="space-y-3">
              {lesson.clues.map((c, idx) => (
                <div key={idx} className="bg-white rounded-xl p-3 border border-amber-200/80">
                  <div className="text-xs font-extrabold text-amber-800 uppercase tracking-wide">
                    Thấy đề ghi: {c.clue}
                  </div>
                  <div className="text-sm text-slate-700 mt-1 leading-relaxed">→ {c.action}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-rose-50/80 border border-rose-200 p-5">
            <h3 className="font-extrabold text-rose-950 flex items-center gap-2 mb-3 text-sm sm:text-base">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              Bẫy chết người gây WA / TLE / RTE
            </h3>
            <ul className="space-y-2.5">
              {lesson.pitfalls.map((p, idx) => (
                <li key={idx} className="text-sm text-rose-950/90 bg-white rounded-xl p-3 border border-rose-200/80 leading-relaxed">
                  • {p}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* F8-style Personal Lesson Notes (auto-saved per student!) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-amber-500" />
              Sổ Ghi Chú Cá Nhân (kiểu F8 — Tự động lưu cho bài {lesson.id})
            </h3>
            <span className="text-[11px] font-semibold text-emerald-600">Tự động lưu</span>
          </div>
          <textarea
            value={notesMap[lesson.id] || ''}
            onChange={(e) => onSaveLessonNote?.(lesson.id, e.target.value)}
            rows={3}
            placeholder="Ghi lại công thức dễ quên, lỗi em từng gặp hoặc mẹo nhận biết đề bài cho riêng em..."
            className="w-full rounded-xl border border-slate-200 bg-amber-50/30 p-3 text-sm text-slate-800 focus:outline-none focus:border-indigo-400"
          />
        </div>

        {/* Mini-Quiz */}
        <div className="rounded-2xl bg-white border-2 border-indigo-200 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="font-extrabold text-slate-900 flex items-center gap-2 text-base">
              <HelpCircle className="w-5 h-5 text-indigo-600" />
              Kiểm tra hiểu bản chất (Đúng ≥ 2/3 câu để hoàn thành bài học)
            </h3>
            {isDone && (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                Đã vượt qua ({completedMap[lesson.id]?.quizScore || 3}/3)
              </span>
            )}
          </div>

          <div className="space-y-4">
            {lesson.quiz.map((item, qIdx) => {
              const picked = quizAnswers[qIdx];
              return (
                <div key={qIdx} className="rounded-xl border border-slate-200 p-4 bg-slate-50/50">
                  <div className="font-bold text-sm text-slate-900 mb-2.5">
                    Câu {qIdx + 1}: {item.q}
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {item.options.map((opt, oIdx) => {
                      const isSelected = picked === oIdx;
                      const isCorrect = oIdx === item.answer;
                      let cls = 'bg-white border-slate-200 text-slate-800 hover:border-indigo-300';
                      if (quizSubmitted) {
                        if (isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                        else if (isSelected && !isCorrect) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                      } else if (isSelected) {
                        cls = 'bg-indigo-50 border-indigo-500 text-indigo-900 font-semibold';
                      }
                      return (
                        <button
                          key={oIdx}
                          onClick={() => {
                            if (quizSubmitted) return;
                            setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }));
                          }}
                          className={`text-left px-3.5 py-2.5 rounded-lg border text-sm transition ${cls}`}
                        >
                          <span className="font-mono font-bold mr-2">{String.fromCharCode(65 + oIdx)}.</span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div
                      className={`mt-2.5 text-xs p-2.5 rounded-lg ${
                        picked === item.answer
                          ? 'bg-emerald-100/80 text-emerald-900'
                          : 'bg-amber-100/80 text-amber-950'
                      }`}
                    >
                      <strong>Giải thích:</strong> {item.explain}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            {!quizSubmitted ? (
              <button
                onClick={handleSubmitQuiz}
                disabled={Object.keys(quizAnswers).length < lesson.quiz.length}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 disabled:opacity-40 transition shadow-sm"
              >
                Chấm bài kiểm tra hiểu bài
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`font-extrabold text-sm px-3.5 py-2 rounded-xl ${
                    quizScore >= 2 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  Kết quả: {quizScore}/{lesson.quiz.length} câu đúng —{' '}
                  {quizScore >= 2 ? 'Tuyệt vời! Đã hoàn thành chuyên đề!' : 'Hãy xem giải thích rồi thử lại nhé!'}
                </span>
                <button
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100"
                >
                  Làm lại Quiz
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Related Practice Problems */}
        <div className="rounded-2xl bg-indigo-50 border border-indigo-200 p-5">
          <h3 className="font-extrabold text-indigo-950 text-sm sm:text-base mb-3">
            Thực hành ngay trên Máy chấm Themis cho chuyên đề này:
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {lesson.relatedProblems.map((pid) => {
              const prob = PROBLEMS.find((p) => p.id === pid);
              if (!prob) return null;
              const best = progress?.problemScores?.[pid];
              return (
                <button
                  key={pid}
                  onClick={() => onOpenProblem(pid)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-indigo-200 hover:border-indigo-500 hover:shadow-sm transition text-left"
                >
                  <div>
                    <div className="font-mono font-extrabold text-xs text-indigo-600">{prob.id}.CPP</div>
                    <div className="font-bold text-sm text-slate-900">{prob.title}</div>
                  </div>
                  {best?.verdict === 'AC' ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                      AC
                    </span>
                  ) : (
                    <ArrowRight className="w-4 h-4 text-indigo-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* F8-style Prev / Next Lesson Footer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {prevLesson ? (
            <button
              onClick={() => handleSelectLesson(prevLesson.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-indigo-400 text-slate-800 text-xs sm:text-sm font-bold transition shadow-xs"
            >
              <ArrowLeft className="w-4 h-4 text-indigo-600" />
              Bài trước: {prevLesson.title.slice(0, 36)}...
            </button>
          ) : (
            <div />
          )}
          {nextLesson && (
            <button
              onClick={() => handleSelectLesson(nextLesson.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-extrabold transition shadow-sm"
            >
              Bài tiếp theo: {nextLesson.title.slice(0, 36)}...
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
