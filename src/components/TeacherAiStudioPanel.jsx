import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  Play,
  Send,
  Trash2,
  Award,
  TrendingUp,
  AlertTriangle,
  Brain,
  Target,
  PlusCircle,
  Code2,
  Copy,
  Check,
  Link2,
  ExternalLink,
} from 'lucide-react';
import { GEMINI_MODELS, normalizeGeneratedProblem } from '../../worker/geminiAi';
import {
  apiAnalyzeTeamSelection,
  apiGenerateAiProblem,
  getSavedGeminiKey,
  setSavedGeminiKey,
} from '../utils/cloudApi';
import { judgeThemis } from '../utils/judgeClient';
import { buildProblemLink, copyTextToClipboard } from '../utils/problemLinks';
import {
  buildFallbackTeamAnalysis,
  computeStudentAnalytics,
} from '../utils/studentAnalytics';

const TOPICS = [
  'Lý thuyết số & Sàng Eratosthenes',
  'Mảng cộng dồn & Mảng hiệu',
  'Tìm kiếm nhị phân (Binary Search)',
  'Hai con trỏ (Two Pointers)',
  'Tham lam & Sắp xếp',
  'Quy hoạch động (DP)',
  'Ngăn xếp / Hàng đợi / Map',
  'Đồ thị & Loang BFS/DFS',
];

const DIFFICULTIES = [
  'Cơ bản',
  'Trung bình',
  'Khá (Giải Ba)',
  'Nâng cao (Đội tuyển)',
];

export default function TeacherAiStudioPanel({
  mode = 'ai-author', // 'ai-author' | 'selection'
  store,
  allProblems = [],
  customProblems = [],
  backendInfo,
  onSaveCustomProblem,
  onDeleteCustomProblem,
  onOpenProblemInJudge,
  onSwitchToAiAuthor,
}) {
  const [apiKey, setApiKey] = useState(() => getSavedGeminiKey());
  const [showKey, setShowKey] = useState(false);
  const [model, setModel] = useState(GEMINI_MODELS[0].id);
  const [keyNotice, setKeyNotice] = useState('');

  // AI Author state
  const [topic, setTopic] = useState(TOPICS[1]);
  const [difficulty, setDifficulty] = useState(DIFFICULTIES[2]);
  const [numTests, setNumTests] = useState(8);
  const [promptNote, setPromptNote] = useState('');
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [draftProblem, setDraftProblem] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyReport, setVerifyReport] = useState(null);
  const [publishing, setPublishing] = useState(false);
  const [publishMsg, setPublishMsg] = useState('');
  const [publishedProblem, setPublishedProblem] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');
  const [problemSearch, setProblemSearch] = useState('');

  // Student Selection Analytics state
  const [tierFilter, setTierFilter] = useState('all'); // 'all' | 'official' | 'reserve' | 'improved'
  const [quotaCount, setQuotaCount] = useState(5);
  const [customNotes, setCustomNotes] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [selectionReport, setSelectionReport] = useState(null);
  const [selectionEngineLabel, setSelectionEngineLabel] = useState('');

  const analytics = useMemo(
    () => computeStudentAnalytics(store?.users || {}, allProblems),
    [store?.users, allProblems]
  );

  const filteredAnalytics = useMemo(() => {
    if (tierFilter === 'official') return analytics.filter((r) => r.selectionTier === 'official');
    if (tierFilter === 'reserve') return analytics.filter((r) => r.selectionTier === 'reserve');
    if (tierFilter === 'improved') return [...analytics].sort((a, b) => b.trendDelta - a.trendDelta);
    return analytics;
  }, [analytics, tierFilter]);

  const handleSaveKey = () => {
    setSavedGeminiKey(apiKey);
    setKeyNotice(apiKey.trim() ? 'Đã lưu Gemini API Key trên trình duyệt này.' : 'Đã xóa Gemini API Key khỏi trình duyệt.');
    setTimeout(() => setKeyNotice(''), 3000);
  };

  const handleGenerateProblem = async (e) => {
    e?.preventDefault();
    setAiError('');
    setPublishMsg('');
    setVerifyReport(null);
    if (!apiKey.trim() && !backendInfo?.hasServerGeminiKey) {
      setAiError('Vui lòng dán Gemini API Key (AIza...) vào ô phía trên trước khi bấm Soạn đề AI.');
      return;
    }
    setGenerating(true);
    try {
      const res = await apiGenerateAiProblem({
        apiKey: apiKey.trim(),
        model,
        topic,
        difficulty,
        numTests: Number(numTests) || 8,
        promptNote,
      });
      setDraftProblem(res.problem);
    } catch (err) {
      setAiError(err.message || 'Không thể gọi Gemini API.');
    } finally {
      setGenerating(false);
    }
  };

  const handleVerifySolution = async () => {
    if (!draftProblem) return;
    setVerifying(true);
    setVerifyReport(null);
    try {
      const normalized = normalizeGeneratedProblem(draftProblem);
      const report = await judgeThemis({
        code: normalized.solutionCode,
        fileName: normalized.id,
        timeLimitMs: normalized.timeLimitMs,
        tests: normalized.tests,
      });
      setVerifyReport(report);
    } catch (err) {
      setVerifyReport({
        status: 'CE',
        compilerOutput: err.message,
        totalScore: 0,
        maxScore: draftProblem.maxScore,
        passedCount: 0,
        totalCount: draftProblem.tests?.length || 0,
        results: [],
      });
    } finally {
      setVerifying(false);
    }
  };

  const handlePublishProblem = async () => {
    if (!draftProblem) return;
    setPublishing(true);
    setAiError('');
    setPublishMsg('');
    try {
      const normalized = normalizeGeneratedProblem(draftProblem);
      const res = await onSaveCustomProblem(normalized);
      if (!res?.ok) {
        setAiError(res?.error || 'Không thể lưu bài tập.');
      } else {
        setPublishedProblem(normalized);
        setPublishMsg(res.message || `Đã giao bài ${normalized.id} cho cả lớp!`);
      }
    } finally {
      setPublishing(false);
    }
  };

  const handleCopyProblemLink = async (problemId, key) => {
    const ok = await copyTextToClipboard(buildProblemLink(problemId));
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2200);
    }
  };

  const filteredCustomProblems = useMemo(() => {
    const q = problemSearch.trim().toLowerCase();
    const list = [...(customProblems || [])];
    if (!q) return list;
    return list.filter(
      (cp) =>
        String(cp.id || '').toLowerCase().includes(q) ||
        String(cp.title || '').toLowerCase().includes(q) ||
        String(cp.topic || '').toLowerCase().includes(q)
    );
  }, [customProblems, problemSearch]);

  const handleAnalyzeStudents = async ({ useFallbackOnly = false } = {}) => {
    setAiError('');
    if (useFallbackOnly || (!apiKey.trim() && !backendInfo?.hasServerGeminiKey)) {
      setSelectionReport(buildFallbackTeamAnalysis(analytics, quotaCount));
      setSelectionEngineLabel('Bộ phân tích thống kê nội bộ (không cần API Key)');
      return;
    }

    setAnalyzing(true);
    try {
      const summaries = analytics.map((r) => ({
        username: r.user.username,
        fullName: r.user.fullName,
        grade: r.user.grade,
        school: r.user.school,
        selectionScore: r.selectionScore,
        lessonsDone: r.lessonsDone,
        decodersDone: r.decodersDone,
        acProblems: r.acCount,
        aiProblemsAC: r.aiProblemsDone,
        totalThemisPoints: r.totalThemisPts,
        bestMockExamOutOf20: r.bestExam,
        submissionsCount: r.subCount,
        studyDays: r.studyDays,
        recentTrend: r.trendLabel,
        strongTopics: r.strongTopics,
        weakTopics: r.weakTopics,
        recentVerdicts: r.recentVerdicts,
      }));
      const res = await apiAnalyzeTeamSelection({
        apiKey: apiKey.trim(),
        model,
        studentSummaries: summaries,
        quotaCount: Number(quotaCount) || 5,
        customNotes,
      });
      setSelectionReport(res.analysis);
      setSelectionEngineLabel(`Trợ lý AI Gemini (${res.modelUsed || model})`);
    } catch (err) {
      setAiError(err.message || 'Lỗi khi gọi Gemini API phân tích.');
    } finally {
      setAnalyzing(false);
    }
  };

  const updateTestField = (idx, field, val) => {
    setDraftProblem((prev) => {
      if (!prev) return prev;
      const nextTests = [...(prev.tests || [])];
      nextTests[idx] = { ...nextTests[idx], [field]: val };
      return { ...prev, tests: nextTests };
    });
  };

  return (
    <div className="space-y-6">
      {/* Shared Gemini API Key Bar */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-violet-50 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Cấu hình Gemini API Key (Google AI Studio)
              </h3>
              <p className="text-[11px] text-slate-500">
                Dùng chung cho cả Soạn bài tập C++ bằng AI và Phân tích tuyển chọn HS đi thi. Lấy key tại{' '}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-600 font-bold hover:underline"
                >
                  aistudio.google.com/apikey
                </a>
              </p>
            </div>
          </div>
          {backendInfo?.hasServerGeminiKey && (
            <span className="rounded-full bg-emerald-100 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-800">
              ✓ Máy chủ đã gắn sẵn GEMINI_API_KEY (có thể để trống ô dưới)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <div className="md:col-span-5 relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                backendInfo?.hasServerGeminiKey
                  ? 'Để trống để dùng Key máy chủ, hoặc nhập Key riêng (AIza...)'
                  : 'Dán Gemini API Key của thầy/cô (AIza...)'
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 pr-10 font-mono text-xs focus:outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700"
              title={showKey ? 'Ẩn API Key' : 'Hiện API Key'}
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <div className="md:col-span-4">
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 flex gap-2">
            <button
              type="button"
              onClick={handleSaveKey}
              className="flex-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-2 transition"
            >
              Lưu Key trên máy
            </button>
          </div>
        </div>
        {keyNotice && <div className="mt-2 text-xs font-bold text-emerald-700">{keyNotice}</div>}
      </div>

      {aiError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{aiError}</span>
        </div>
      )}

      {publishMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 space-y-2">
          <div className="font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{publishMsg}</span>
          </div>
          {publishedProblem && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-white border border-emerald-200 p-2.5">
              <Link2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <input
                readOnly
                value={buildProblemLink(publishedProblem.id)}
                onClick={(e) => e.target.select()}
                className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 font-mono text-[11px] text-slate-800"
              />
              <button
                type="button"
                onClick={() => handleCopyProblemLink(publishedProblem.id, `pub-${publishedProblem.id}`)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1 text-[11px]"
              >
                {copiedKey === `pub-${publishedProblem.id}` ? (
                  <><Check className="w-3.5 h-3.5" /> Đã chép Link</>
                ) : (
                  <><Copy className="w-3.5 h-3.5" /> Sao chép Link</>
                )}
              </button>
              <button
                type="button"
                onClick={() => onOpenProblemInJudge?.(publishedProblem.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1 text-[11px]"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Mở OJ Themis
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 1: AI PROBLEM GENERATOR & CUSTOM PROBLEM LIST                */}
      {/* ================================================================= */}
      {mode === 'ai-author' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Prompt Controls */}
            <form
              onSubmit={handleGenerateProblem}
              className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                <h2 className="font-extrabold text-slate-900 text-base">
                  Xưởng AI Soạn Đề Thi C++ Chuẩn Themis
                </h2>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                AI tự sinh đề bài tiếng Việt, chia Subtask, bộ Test chấm tự động, lời giải chuẩn C++17 và gợi ý. Thầy/cô có thể chạy test kiểm chứng ngay trước khi giao cho cả lớp.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Chuyên đề HSG</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
                >
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mức độ</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
                  >
                    {DIFFICULTIES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Số bộ Test</label>
                  <select
                    value={numTests}
                    onChange={(e) => setNumTests(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold"
                  >
                    <option value={6}>6 Test (nhanh)</option>
                    <option value={8}>8 Test (chuẩn HSG)</option>
                    <option value={10}>10 Test (tuyển chọn)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mô tả dạng bài / yêu cầu thêm (tùy chọn)
                </label>
                <textarea
                  rows={3}
                  value={promptNote}
                  onChange={(e) => setPromptNote(e.target.value)}
                  placeholder="VD: Ra bài toán thực tế về phân công trực nhật hoặc tìm đoạn con dài nhất có tổng không vượt quá S..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={generating}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-extrabold text-sm py-3 shadow-md transition disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                {generating ? 'AI đang soạn đề + test + code...' : 'AI Gemini Soạn Đề & Test Ngay'}
              </button>
            </form>

            {/* Preview / Edit / Verify / Publish Draft */}
            <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
              {!draftProblem ? (
                <div className="py-12 text-center space-y-2">
                  <Brain className="w-10 h-10 text-indigo-300 mx-auto" />
                  <div className="font-bold text-slate-700 text-sm">
                    Chưa có bản nháp đề bài nào
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Chọn chuyên đề ở khung bên trái, dán Gemini API Key rồi bấm <strong>"AI Gemini Soạn Đề &amp; Test Ngay"</strong> để xem trước, chạy thử và giao cho học sinh.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div>
                      <span className="text-[11px] font-bold uppercase text-indigo-600">
                        Xem trước &amp; Chỉnh sửa đề bài AI
                      </span>
                      <h3 className="font-extrabold text-slate-900 text-base">
                        [{draftProblem.id}] {draftProblem.title}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={handleVerifySolution}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs px-3.5 py-2 transition disabled:opacity-60"
                      >
                        <Play className="w-3.5 h-3.5" />
                        {verifying ? 'Đang chạy test...' : 'Chạy thử Lời giải chuẩn'}
                      </button>
                      <button
                        type="button"
                        disabled={publishing}
                        onClick={handlePublishProblem}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2 shadow-sm transition disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {publishing ? 'Đang lưu...' : 'Giao bài cho cả lớp'}
                      </button>
                    </div>
                  </div>

                  {verifyReport && (
                    <div
                      className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                        verifyReport.status === 'AC'
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-rose-50 border-rose-300 text-rose-900'
                      }`}
                    >
                      Kết quả chạy thử Lời giải chuẩn: {verifyReport.status} — {verifyReport.passedCount}/
                      {verifyReport.totalCount} test đúng ({verifyReport.totalScore}/{verifyReport.maxScore}đ)
                      {verifyReport.compilerOutput ? ` | ${verifyReport.compilerOutput.slice(0, 180)}` : ''}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600">Mã bài (.INP/.OUT)</label>
                      <input
                        type="text"
                        value={draftProblem.id}
                        onChange={(e) => setDraftProblem({ ...draftProblem, id: e.target.value.toUpperCase() })}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs font-bold"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600">Tên bài tập</label>
                      <input
                        type="text"
                        value={draftProblem.title}
                        onChange={(e) => setDraftProblem({ ...draftProblem, title: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600">Đề bài</label>
                    <textarea
                      rows={3}
                      value={draftProblem.statement}
                      onChange={(e) => setDraftProblem({ ...draftProblem, statement: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600">Dữ liệu vào</label>
                      <textarea
                        rows={2}
                        value={draftProblem.inputFormat}
                        onChange={(e) => setDraftProblem({ ...draftProblem, inputFormat: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600">Dữ liệu ra</label>
                      <textarea
                        rows={2}
                        value={draftProblem.outputFormat}
                        onChange={(e) => setDraftProblem({ ...draftProblem, outputFormat: e.target.value })}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600">
                      Lời giải chuẩn C++17 (tùy chỉnh nếu cần)
                    </label>
                    <textarea
                      rows={6}
                      value={draftProblem.solutionCode}
                      onChange={(e) => setDraftProblem({ ...draftProblem, solutionCode: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-950 text-emerald-300 px-3 py-2 font-mono text-[11px]"
                    />
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-600 mb-1.5">
                      Bộ Test Cases ({draftProblem.tests?.length || 0} test — chỉnh sửa trực tiếp input/expected)
                    </div>
                    <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                      {(draftProblem.tests || []).map((t, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 items-center text-[11px]">
                          <div className="col-span-3 font-mono font-bold text-slate-800">
                            {t.id}
                            <div className="text-[10px] font-normal text-slate-500">{t.subtask}</div>
                          </div>
                          <textarea
                            rows={2}
                            value={t.input}
                            onChange={(e) => updateTestField(idx, 'input', e.target.value)}
                            className="col-span-4 rounded border border-slate-300 bg-white px-2 py-1 font-mono"
                            placeholder="Input"
                          />
                          <textarea
                            rows={2}
                            value={t.expected}
                            onChange={(e) => updateTestField(idx, 'expected', e.target.value)}
                            className="col-span-4 rounded border border-slate-300 bg-white px-2 py-1 font-mono"
                            placeholder="Expected"
                          />
                          <input
                            type="number"
                            step="0.25"
                            value={t.points}
                            onChange={(e) => updateTestField(idx, 'points', Number(e.target.value))}
                            className="col-span-1 rounded border border-slate-300 bg-white px-1 py-1 font-mono text-center"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Published Custom AI Problems & Direct Link Manager */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <Link2 className="w-4 h-4 text-indigo-600" />
                Bài tập AI / Giáo viên đã giao &amp; Link chia sẻ ({customProblems.length})
              </h3>
              <span className="text-xs text-slate-500">
                Copy link gửi cho học sinh để mở thẳng vào đúng bài ở mục <strong>OJ Themis</strong>
              </span>
            </div>

            {customProblems.length > 0 && (
              <input
                type="text"
                value={problemSearch}
                onChange={(e) => setProblemSearch(e.target.value)}
                placeholder="Tìm theo mã bài, tên bài hoặc chuyên đề..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:border-indigo-500"
              />
            )}

            {filteredCustomProblems.length === 0 ? (
              <p className="text-xs text-slate-500">
                Chưa có bài tập AI nào được xuất bản. Hãy soạn thử 1 bài ở trên rồi bấm <strong>Giao bài cho cả lớp</strong>!
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredCustomProblems.map((cp) => {
                  const directUrl = buildProblemLink(cp.id);
                  return (
                    <div key={cp.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-extrabold text-indigo-700">{cp.id}</span>
                          <span className="rounded-full bg-indigo-100 text-indigo-800 px-2 py-0.5 text-[10px] font-bold">
                            {cp.difficulty}
                          </span>
                        </div>
                        <div className="font-bold text-slate-900 text-sm mt-1">{cp.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {cp.topic} • {cp.tests?.length || 0} tests • {cp.maxScore}đ
                        </div>
                        <input
                          readOnly
                          value={directUrl}
                          onClick={(e) => e.target.select()}
                          className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-700"
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyProblemLink(cp.id, `card-${cp.id}`)}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-2.5 py-1 text-[11px]"
                          >
                            {copiedKey === `card-${cp.id}` ? (
                              <><Check className="w-3 h-3" /> Đã chép</>
                            ) : (
                              <><Copy className="w-3 h-3" /> Copy Link</>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenProblemInJudge?.(cp.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 py-1 text-[11px]"
                          >
                            <ExternalLink className="w-3 h-3" /> Mở OJ Themis
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Xóa bài "${cp.title}" (${cp.id}) khỏi lớp?`)) {
                              onDeleteCustomProblem?.(cp.id);
                            }
                          }}
                          className="p-1.5 rounded-lg border border-rose-200 bg-white text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa bài tập này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 2: STUDENT PROGRESS ANALYTICS & HSG TEAM SELECTION           */}
      {/* ================================================================= */}
      {mode === 'selection' && (
        <div className="space-y-6">
          {/* Quantitative Ranking & Momentum Table */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  Bảng Xếp Hạng Chỉ Số Tuyển Chọn &amp; Đà Tiến Bộ Đội Tuyển
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tự động tổng hợp từ điểm AC Themis, bài GV giao, điểm thi thử 20đ, mức phủ chuyên đề và xu hướng các lần nộp gần nhất.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: `Tất cả (${analytics.length})` },
                  { id: 'official', label: 'Đề xuất Đội tuyển' },
                  { id: 'reserve', label: 'Tiềm năng / Dự bị' },
                  { id: 'improved', label: 'Tiến bộ nhanh nhất' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setTierFilter(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      tierFilter === f.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-bold">Hạng</th>
                    <th className="px-4 py-3 font-bold">Học sinh</th>
                    <th className="px-4 py-3 font-bold">Chỉ số Tuyển chọn</th>
                    <th className="px-4 py-3 font-bold">Đà Tiến bộ</th>
                    <th className="px-4 py-3 font-bold">Themis / Thi thử</th>
                    <th className="px-4 py-3 font-bold">Thế mạnh / Cần bù</th>
                    <th className="px-4 py-3 font-bold text-right">Xếp loại Đề xuất</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAnalytics.map((r, idx) => (
                    <tr key={r.user.username} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-black text-slate-700">#{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{r.user.fullName}</div>
                        <div className="text-[11px] text-slate-500">
                          {r.user.grade} • {r.studyDays} ngày học • {r.subCount} lần nộp
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                r.selectionScore >= 65
                                  ? 'bg-emerald-500'
                                  : r.selectionScore >= 38
                                  ? 'bg-amber-500'
                                  : 'bg-rose-400'
                              }`}
                              style={{ width: `${Math.max(5, r.selectionScore)}%` }}
                            />
                          </div>
                          <span className="font-mono font-extrabold text-slate-900">{r.selectionScore}/100</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            r.trendDelta >= 4
                              ? 'bg-emerald-100 text-emerald-800'
                              : r.trendDelta <= -10
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          <TrendingUp className="w-3 h-3" />
                          {r.trendLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <div className="font-bold text-emerald-700">
                          {r.acCount} AC ({r.totalThemisPts}đ)
                        </div>
                        <div className="text-slate-500">Thi thử max: {r.bestExam}/20đ</div>
                      </td>
                      <td className="px-4 py-3 text-[11px] max-w-xs">
                        {r.strongTopics.length > 0 && (
                          <div className="text-emerald-700 font-semibold truncate">
                            ✓ Mạnh: {r.strongTopics.slice(0, 2).join(', ')}
                          </div>
                        )}
                        {r.weakTopics.length > 0 && (
                          <div className="text-amber-700 truncate">
                            ⚠ Cần bù: {r.weakTopics.slice(0, 2).join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                            r.selectionTier === 'official'
                              ? 'bg-emerald-600 text-white'
                              : r.selectionTier === 'reserve'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {r.selectionBadge}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* AI Team Selection Advisor */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                  <Target className="w-5 h-5 text-indigo-600" />
                  Trợ lý AI Gemini Tư vấn Tuyển Chọn Đội Tuyển Đi Thi
                </h3>
                <p className="text-xs text-slate-500">
                  Dùng Gemini đánh giá sâu từng em để chốt danh sách dự thi, tìm học sinh bứt phá nhanh và đề xuất bài tập bù lỗ hổng.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">Số chỉ tiêu Đội tuyển</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={quotaCount}
                  onChange={(e) => setQuotaCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
              </div>
              <div className="md:col-span-5">
                <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu chí ưu tiên của Thầy/Cô</label>
                <input
                  type="text"
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="VD: Ưu tiên học sinh lớp 8 có đà tiến bộ cao hoặc đã AC bài Tìm kiếm nhị phân..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div className="md:col-span-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={analyzing}
                  onClick={() => handleAnalyzeStudents({ useFallbackOnly: false })}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-extrabold text-xs px-4 py-2.5 shadow-sm disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  {analyzing ? 'AI đang phân tích...' : 'Phân tích bằng Gemini AI'}
                </button>
                <button
                  type="button"
                  onClick={() => handleAnalyzeStudents({ useFallbackOnly: true })}
                  className="rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs px-3 py-2.5"
                >
                  Phân tích nhanh (Free)
                </button>
              </div>
            </div>

            {selectionReport && (
              <div className="space-y-4 pt-3 border-t border-slate-200">
                <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-4 text-xs text-indigo-950 space-y-1">
                  <div className="font-extrabold text-indigo-700 uppercase text-[11px]">
                    Báo cáo từ: {selectionEngineLabel}
                  </div>
                  <p className="text-sm font-semibold leading-relaxed">{selectionReport.summaryOverview}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Official Team */}
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2.5">
                    <div className="font-extrabold text-emerald-900 text-sm">
                      🏆 Đề xuất Đội tuyển Chính thức ({selectionReport.officialTeam?.length || 0} em)
                    </div>
                    {(selectionReport.officialTeam || []).map((st) => (
                      <div key={st.username} className="rounded-xl bg-white border border-emerald-200 p-3 text-xs space-y-1">
                        <div className="font-extrabold text-slate-900">
                          {st.fullName} <span className="font-mono text-slate-500 font-normal">(@{st.username})</span>
                        </div>
                        <div className="text-slate-700">{st.reason}</div>
                        <div className="text-emerald-700 font-semibold">✓ Thế mạnh: {st.strengths}</div>
                        <div className="text-amber-700">→ Cần luyện thêm: {st.focusAreas}</div>
                      </div>
                    ))}
                  </div>

                  {/* Reserve + Most Improved */}
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-2">
                      <div className="font-extrabold text-amber-900 text-sm">
                        🌱 Đội Dự bị / Tiềm năng ({selectionReport.reserveTeam?.length || 0} em)
                      </div>
                      {(selectionReport.reserveTeam || []).map((st) => (
                        <div key={st.username} className="rounded-xl bg-white border border-amber-200 p-2.5 text-xs">
                          <div className="font-bold text-slate-900">
                            {st.fullName} <span className="font-mono text-slate-500">(@{st.username})</span>
                          </div>
                          <div className="text-slate-700">{st.reason} — {st.potential}</div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 space-y-2">
                      <div className="font-extrabold text-sky-900 text-sm">
                        📈 Học sinh Tiến bộ Vượt bậc Gần đây
                      </div>
                      {(selectionReport.mostImproved || []).map((st) => (
                        <div key={st.username} className="rounded-xl bg-white border border-sky-200 p-2.5 text-xs">
                          <span className="font-bold text-slate-900">{st.fullName}</span>: {st.progressNote}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Support + Recommended AI Assignments */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 space-y-2">
                    <div className="font-extrabold text-rose-900 text-sm">🛠 Nhóm Cần Bồi Dưỡng Thêm</div>
                    {(selectionReport.needSupport || []).map((st) => (
                      <div key={st.username} className="rounded-xl bg-white border border-rose-200 p-2.5 text-xs">
                        <div className="font-bold text-slate-900">{st.fullName}</div>
                        <div className="text-rose-700">Yếu: {st.weakTopics}</div>
                        <div className="text-slate-600">Gợi ý: {st.recommendedAction}</div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2">
                    <div className="font-extrabold text-indigo-900 text-sm">
                      🎯 Đề xuất Bài tập AI nên soạn &amp; giao ngay
                    </div>
                    {(selectionReport.recommendedProblemsToAssign || []).map((rec, idx) => (
                      <div key={idx} className="rounded-xl bg-white border border-indigo-200 p-3 text-xs flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900">
                            {rec.topic} <span className="text-indigo-600">({rec.difficulty})</span>
                          </div>
                          <div className="text-slate-600 mt-0.5">{rec.why}</div>
                        </div>
                        {onSwitchToAiAuthor && (
                          <button
                            type="button"
                            onClick={() => {
                              setTopic(rec.topic);
                              setDifficulty(rec.difficulty);
                              onSwitchToAiAuthor();
                            }}
                            className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-2.5 py-1.5 text-[11px]"
                          >
                            <PlusCircle className="w-3 h-3" /> Soạn bài này
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
