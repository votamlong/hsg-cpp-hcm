import React, { useState } from 'react';
import {
  Brain,
  Search,
  CheckCircle2,
  Eye,
  EyeOff,
  Compass,
  ArrowRight,
  Sparkles,
  BookMarked,
  RotateCcw,
} from 'lucide-react';
import { DECODER_CASES, DECODER_CHEATSHEET } from '../data/decoderCases';

export default function DecoderLabView({ progress, onSaveDecoderResult, onOpenProblem }) {
  const [selectedId, setSelectedId] = useState(DECODER_CASES[0].id);
  const [showCheatsheet, setShowCheatsheet] = useState(false);
  const [showClues, setShowClues] = useState(false);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const cur = DECODER_CASES.find((c) => c.id === selectedId) || DECODER_CASES[0];
  const decoderMap = progress?.decoderProgress || {};

  const selectCase = (id) => {
    setSelectedId(id);
    setAnswers({});
    setSubmitted(false);
    setShowClues(false);
  };

  const handleCheckAll = () => {
    setSubmitted(true);
    setShowClues(true);
    let score = 0;
    cur.steps.forEach((st, idx) => {
      if (answers[idx] === st.answer) score++;
    });
    onSaveDecoderResult(cur.id, score, cur.steps.length);
  };

  const currentScore = cur.steps.reduce(
    (s, st, idx) => s + (answers[idx] === st.answer ? 1 : 0),
    0
  );

  // Highlight clues in statement when showClues is enabled
  const renderStatement = () => {
    if (!showClues) return cur.statement;
    let parts = [cur.statement];
    cur.clues.forEach((clue) => {
      const next = [];
      parts.forEach((part) => {
        if (typeof part !== 'string') {
          next.push(part);
          return;
        }
        const split = part.split(clue);
        split.forEach((s, i) => {
          if (s) next.push(s);
          if (i < split.length - 1) {
            next.push(
              <mark
                key={`${clue}-${i}`}
                className="px-1.5 py-0.5 rounded bg-amber-200 text-amber-950 font-bold"
              >
                {clue}
              </mark>
            );
          }
        });
      });
      parts = next;
    });
    return parts;
  };

  const masteredCount = Object.values(decoderMap).filter((d) => d.score >= 3).length;

  return (
    <div className="space-y-5">
      {/* Banner + Cheatsheet Toggle */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-900 via-violet-900 to-slate-900 text-white p-5 sm:p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold mb-2">
            <Brain className="w-4 h-4" /> Kỹ năng quan trọng nhất của HSG Tin học THCS
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold">
            Phòng Luyện Đọc Đề → Nhận Diện Kiểu Dữ Liệu, CTDL & Thuật Toán
          </h1>
          <p className="text-indigo-100/90 text-sm mt-1.5 leading-relaxed">
            Trước khi mở Dev-C++ gõ code, hãy luyện phản xạ phân tích 4 bước: <strong>Dùng kiểu dữ liệu nào? Cấu trúc dữ liệu gì? Thuật toán nào kịp 1 giây? Và TẠI SAO dùng nó?</strong>
          </p>
        </div>
        <div className="flex flex-col sm:items-end gap-2">
          <div className="text-xs font-bold text-emerald-300">
            Đã làm chủ: {masteredCount}/{DECODER_CASES.length} dạng đề TP.HCM
          </div>
          <button
            onClick={() => setShowCheatsheet((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition shadow-sm"
          >
            <BookMarked className="w-4 h-4" />
            {showCheatsheet ? 'Ẩn Bảng Tra Cứu Đọc Đề' : 'Mở Bảng Tra Cứu Đọc Đề Nhanh'}
          </button>
        </div>
      </div>

      {/* Collapsible Master Cheatsheet */}
      {showCheatsheet && (
        <div className="rounded-2xl bg-white border-2 border-amber-300 p-5 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
              <Compass className="w-5 h-5 text-amber-600" />
              Bản đồ Tư Duy Đọc Đề HSG THCS TP.HCM (Mang theo trong đầu vào phòng thi!)
            </h2>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div>
              <h3 className="font-bold text-sm text-indigo-700 mb-2 uppercase tracking-wide">
                1. Nhìn giới hạn N → Biết ngay Độ phức tạp & Thuật toán
              </h3>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead className="bg-slate-100 text-slate-800">
                    <tr>
                      <th className="px-3 py-2 font-bold">Giới hạn N</th>
                      <th className="px-3 py-2 font-bold">Độ phức tạp</th>
                      <th className="px-3 py-2 font-bold">Công cụ gợi ý</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {DECODER_CHEATSHEET.limitsMap.map((r, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-mono font-bold text-indigo-700 whitespace-nowrap">{r.limit}</td>
                        <td className="px-3 py-2 font-mono text-emerald-700 font-semibold whitespace-nowrap">{r.complexity}</td>
                        <td className="px-3 py-2 text-slate-700">{r.tools}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-sm text-violet-700 mb-2 uppercase tracking-wide">
                2. Nhìn Từ khóa đề bài → Chọn đúng CTDL & Thuật toán
              </h3>
              <div className="space-y-2">
                {DECODER_CHEATSHEET.keywordMap.map((k, i) => (
                  <div key={i} className="rounded-xl border border-slate-200 p-2.5 bg-slate-50/60">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-800">{k.keyword}</span>
                      <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 text-[11px] font-extrabold">
                        {k.tool}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">→ Tại sao: {k.why}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main 2-column Decoder Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List of 12 Cases */}
        <aside className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-2">
          <div className="font-extrabold text-slate-900 text-sm flex items-center gap-2 mb-2">
            <Search className="w-4 h-4 text-indigo-600" />
            Chọn bài luyện đọc đề ({DECODER_CASES.length} bài)
          </div>
          {DECODER_CASES.map((c, idx) => {
            const active = c.id === cur.id;
            const rec = decoderMap[c.id];
            const passed = rec && rec.score >= 3;
            return (
              <button
                key={c.id}
                onClick={() => selectCase(c.id)}
                className={`w-full text-left p-3 rounded-xl border transition flex items-start gap-2.5 ${
                  active
                    ? 'bg-indigo-50 border-indigo-400 shadow-sm'
                    : 'bg-white border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                    passed
                      ? 'bg-emerald-500 text-white'
                      : active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {passed ? '✓' : idx + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold text-indigo-600">{c.code}</span>
                    <span className="text-[11px] font-semibold text-slate-500">{c.examSlot}</span>
                  </div>
                  <div className="font-bold text-sm text-slate-900 leading-snug mt-0.5">{c.title}</div>
                  {rec && (
                    <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                      Điểm cao nhất: {rec.score}/{rec.maxScore}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right Interactive Analysis Panel */}
        <div className="lg:col-span-8 space-y-4">
          {/* Problem Statement Card */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-800 font-mono font-extrabold text-xs">
                  {cur.code}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs">
                  {cur.examSlot}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold text-xs">
                  {cur.difficulty}
                </span>
              </div>
              <button
                onClick={() => setShowClues((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition"
              >
                {showClues ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showClues ? 'Ẩn từ khóa gợi ý' : 'Bôi sáng dấu hiệu trong đề'}
              </button>
            </div>

            <h2 className="text-lg font-extrabold text-slate-900 mb-2">{cur.title}</h2>
            <p className="text-sm sm:text-base text-slate-800 leading-relaxed bg-slate-50 border border-slate-200/80 rounded-xl p-4">
              {renderStatement()}
            </p>
            {showClues && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-amber-800">Các dấu hiệu vàng vừa phát hiện:</span>
                {cur.clues.map((cl, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                    {cl}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 4-Step Interactive Diagnostic */}
          <div className="space-y-3.5">
            {cur.steps.map((st, sIdx) => {
              const picked = answers[sIdx];
              return (
                <div key={sIdx} className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-indigo-600 mb-1">
                    {st.label}
                  </div>
                  <div className="font-bold text-sm sm:text-base text-slate-900 mb-3">{st.question}</div>
                  <div className="grid grid-cols-1 gap-2">
                    {st.options.map((opt, oIdx) => {
                      const isSel = picked === oIdx;
                      const isRight = oIdx === st.answer;
                      let cls = 'bg-slate-50/70 border-slate-200 text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/40';
                      if (submitted) {
                        if (isRight) cls = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                        else if (isSel && !isRight) cls = 'bg-rose-50 border-rose-400 text-rose-950';
                      } else if (isSel) {
                        cls = 'bg-indigo-50 border-indigo-500 text-indigo-950 font-semibold ring-1 ring-indigo-300';
                      }
                      return (
                        <button
                          key={oIdx}
                          onClick={() => {
                            if (submitted) return;
                            setAnswers((prev) => ({ ...prev, [sIdx]: oIdx }));
                          }}
                          className={`text-left px-3.5 py-2.5 rounded-xl border text-sm transition ${cls}`}
                        >
                          <span className="font-mono font-bold mr-2">{String.fromCharCode(65 + oIdx)}.</span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <div
                      className={`mt-3 p-3 rounded-xl text-xs sm:text-sm leading-relaxed ${
                        picked === st.answer
                          ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                          : 'bg-amber-50 border border-amber-200 text-amber-950'
                      }`}
                    >
                      <strong>Giải thích bản chất:</strong> {st.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Submit / Summary Anatomy Card */}
          {!submitted ? (
            <div className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="text-sm text-slate-600">
                Đã chọn <strong>{Object.keys(answers).length}/{cur.steps.length}</strong> bước phân tích.
              </div>
              <button
                onClick={handleCheckAll}
                disabled={Object.keys(answers).length < cur.steps.length}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm disabled:opacity-40 transition shadow-sm"
              >
                <Sparkles className="w-4 h-4" /> Chấm tư duy phân tích đề
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-indigo-50 border-2 border-emerald-300 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  <div>
                    <div className="font-extrabold text-slate-900 text-base">
                      Kết quả phân tích: {currentScore}/{cur.steps.length} bước chính xác!
                    </div>
                    <div className="text-xs text-slate-600">
                      Sơ đồ "Giải phẫu đề bài {cur.code}" — Hãy ghi nhớ mẫu tư duy này trước khi code:
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setAnswers({});
                    setSubmitted(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Luyện lại
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="bg-white rounded-xl p-3 border border-slate-200">
                  <div className="text-xs font-bold text-slate-500 uppercase">Kiểu dữ liệu</div>
                  <div className="font-bold text-slate-900 mt-0.5">{cur.summary.dataType}</div>
                </div>
                <div className="bg-white rounded-xl p-3 border border-slate-200">
                  <div className="text-xs font-bold text-slate-500 uppercase">Cấu trúc dữ liệu</div>
                  <div className="font-bold text-slate-900 mt-0.5">{cur.summary.dataStructure}</div>
                </div>
                <div className="bg-white rounded-xl p-3 border border-slate-200 sm:col-span-2">
                  <div className="text-xs font-bold text-slate-500 uppercase">Thuật toán & Độ phức tạp</div>
                  <div className="font-bold text-indigo-700 mt-0.5">{cur.summary.algorithm}</div>
                </div>
                <div className="bg-slate-900 text-emerald-300 rounded-xl p-3 font-mono text-xs sm:col-span-2">
                  <div className="text-[11px] text-slate-400 uppercase mb-1 font-sans font-bold">
                    Ý tưởng code cốt lõi:
                  </div>
                  {cur.summary.formula}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                <button
                  onClick={() => onOpenProblem(cur.code)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm transition shadow-sm"
                >
                  Chuyển sang Máy chấm Themis để code bài {cur.code}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
