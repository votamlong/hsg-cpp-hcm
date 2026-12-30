// Shared Gemini Interactions API helper (works identically in Cloudflare Workers, Node.js, and Browser)
// Uses current Gemini 4 / 3.5 models over POST /v1beta/interactions with Structured JSON output.

export const GEMINI_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Nhanh, cân bằng — Khuyên dùng)' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Thông minh vượt trội)' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Suy luận HSG chuyên sâu)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Siêu nhanh, tiết kiệm)' },
];

const ALLOWED_MODELS = new Set(GEMINI_MODELS.map((m) => m.id));

export const HSG_PROBLEM_SCHEMA = {
  type: 'object',
  properties: {
    id: { type: 'string', description: 'Mã bài viết hoa không dấu, 4-12 ký tự A-Z0-9, ví dụ DEMCAPAI' },
    title: { type: 'string', description: 'Tên bài tập tiếng Việt ngắn gọn, rõ ràng' },
    topic: { type: 'string', description: 'Chuyên đề thuật toán chính' },
    difficulty: { type: 'string', description: 'Mức độ: Cơ bản | Trung bình | Khá (Giải Ba) | Nâng cao (Đội tuyển)' },
    maxScore: { type: 'number', description: 'Tổng điểm tối đa của bài, ví dụ 6 hoặc 7 hoặc 10' },
    timeLimitMs: { type: 'integer', description: 'Giới hạn thời gian mili-giây, thường là 1000' },
    statement: { type: 'string', description: 'Đề bài chi tiết bằng tiếng Việt chuẩn thi HSG TP.HCM' },
    inputFormat: { type: 'string', description: 'Mô tả định dạng dữ liệu vào (.INP / stdin)' },
    outputFormat: { type: 'string', description: 'Mô tả định dạng dữ liệu ra (.OUT / stdout)' },
    subtasks: { type: 'array', items: { type: 'string' }, description: '2-3 dòng mô tả chia Subtask theo ràng buộc' },
    samples: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          input: { type: 'string' },
          output: { type: 'string' },
          note: { type: 'string' },
        },
        required: ['input', 'output', 'note'],
      },
    },
    diagnosis: {
      type: 'object',
      properties: {
        dataType: { type: 'string' },
        dataStructure: { type: 'string' },
        algorithm: { type: 'string' },
        clue: { type: 'string' },
      },
      required: ['dataType', 'dataStructure', 'algorithm', 'clue'],
    },
    hints: { type: 'array', items: { type: 'string' }, description: '3 gợi ý từng bước từ dễ đến khó' },
    solutionCode: {
      type: 'string',
      description: 'Code C++17 hoàn chỉnh đạt AC 100%, đọc/ghi cả freopen FILE.INP/OUT và đúng chính xác với toàn bộ tests',
    },
    tests: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          subtask: { type: 'string' },
          input: { type: 'string' },
          expected: { type: 'string' },
          points: { type: 'number' },
          isSample: { type: 'boolean' },
        },
        required: ['id', 'subtask', 'input', 'expected', 'points', 'isSample'],
      },
    },
  },
  required: [
    'id',
    'title',
    'topic',
    'difficulty',
    'maxScore',
    'timeLimitMs',
    'statement',
    'inputFormat',
    'outputFormat',
    'subtasks',
    'samples',
    'diagnosis',
    'hints',
    'solutionCode',
    'tests',
  ],
};

export const SELECTION_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    summaryOverview: { type: 'string', description: 'Nhận xét tổng quan tình hình ôn luyện của cả lớp/đội tuyển' },
    officialTeam: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          fullName: { type: 'string' },
          reason: { type: 'string' },
          strengths: { type: 'string' },
          focusAreas: { type: 'string' },
        },
        required: ['username', 'fullName', 'reason', 'strengths', 'focusAreas'],
      },
    },
    reserveTeam: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          fullName: { type: 'string' },
          reason: { type: 'string' },
          potential: { type: 'string' },
        },
        required: ['username', 'fullName', 'reason', 'potential'],
      },
    },
    mostImproved: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          fullName: { type: 'string' },
          progressNote: { type: 'string' },
        },
        required: ['username', 'fullName', 'progressNote'],
      },
    },
    needSupport: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          fullName: { type: 'string' },
          weakTopics: { type: 'string' },
          recommendedAction: { type: 'string' },
        },
        required: ['username', 'fullName', 'weakTopics', 'recommendedAction'],
      },
    },
    recommendedProblemsToAssign: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          topic: { type: 'string' },
          difficulty: { type: 'string' },
          why: { type: 'string' },
        },
        required: ['topic', 'difficulty', 'why'],
      },
    },
  },
  required: [
    'summaryOverview',
    'officialTeam',
    'reserveTeam',
    'mostImproved',
    'needSupport',
    'recommendedProblemsToAssign',
  ],
};

function extractInteractionText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  if (Array.isArray(data?.steps)) {
    const chunks = [];
    for (const step of data.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item?.type === 'text' && typeof item.text === 'string') {
            chunks.push(item.text);
          }
        }
      }
    }
    if (chunks.length) return chunks.join('').trim();
  }
  if (Array.isArray(data?.outputs)) {
    const chunks = [];
    for (const out of data.outputs) {
      if (typeof out?.text === 'string') chunks.push(out.text);
    }
    if (chunks.length) return chunks.join('').trim();
  }
  return '';
}

function parseJsonSafe(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function callGeminiStructured({ apiKey, model, input, schema, fetchImpl = fetch }) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Vui lòng nhập Gemini API Key trước khi gọi AI.');
  }
  const chosenModel = ALLOWED_MODELS.has(model) ? model : 'gemini-4-hydrogen';

  const res = await fetchImpl('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey,
    },
    body: JSON.stringify({
      model: chosenModel,
      input,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstErr = Array.isArray(payload) ? payload[0] : payload;
    const rawMsg = firstErr?.error?.message || firstErr?.message || `Lỗi Gemini API (${res.status})`;
    if (/location is not supported/i.test(rawMsg)) {
      throw new Error(
        `Google Gemini từ chối khu vực IP đang gọi API ("${rawMsg}"). Hãy tải lại trang (Ctrl+F5) để trình duyệt tại Việt Nam gọi thẳng Gemini (không qua máy chủ trung gian Hồng Kông), hoặc tắt VPN nếu đang bật.`
      );
    }
    throw new Error(rawMsg);
  }

  const text = extractInteractionText(payload);
  if (!text) {
    throw new Error('Gemini không trả về nội dung JSON hợp lệ.');
  }
  return { data: parseJsonSafe(text), modelUsed: chosenModel };
}

export function normalizeGeneratedProblem(raw) {
  const cleanId =
    String(raw?.id || 'BAI_AI')
      .toUpperCase()
      .replace(/[^A-Z0-9_]/g, '')
      .slice(0, 14) || `BAI_AI_${Date.now().toString().slice(-4)}`;

  const maxScore = Math.max(1, Math.min(20, Number(raw?.maxScore) || 6));
  const rawTests = Array.isArray(raw?.tests) ? raw.tests : [];
  const count = rawTests.length || 6;
  const perPt = Number((maxScore / count).toFixed(2));

  const tests = rawTests.map((t, idx) => ({
    id: String(t?.id || `Test ${String(idx + 1).padStart(2, '0')}`),
    subtask: String(t?.subtask || (idx < Math.ceil(count / 2) ? 'Subtask 1' : 'Subtask 2')),
    input: String(t?.input ?? '').endsWith('\n') ? String(t?.input ?? '') : `${String(t?.input ?? '')}\n`,
    expected: String(t?.expected ?? '').trim(),
    points: Number(t?.points) > 0 ? Number(t.points) : perPt,
    isSample: Boolean(t?.isSample ?? idx < 2),
  }));

  const starterCode = `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    freopen("${cleanId}.INP", "r", stdin);
    freopen("${cleanId}.OUT", "w", stdout);

    // Viết lời giải C++17 của em cho bài ${cleanId} tại đây

    return 0;
}
`;

  return {
    id: cleanId,
    title: String(raw?.title || `Bài tập AI ${cleanId}`).trim(),
    topic: String(raw?.topic || 'Thuật toán tổng hợp').trim(),
    difficulty: String(raw?.difficulty || 'Khá (Giải Ba)').trim(),
    maxScore,
    timeLimitMs: Math.max(500, Math.min(5000, Number(raw?.timeLimitMs) || 1000)),
    statement: String(raw?.statement || '').trim(),
    inputFormat: String(raw?.inputFormat || '').trim(),
    outputFormat: String(raw?.outputFormat || '').trim(),
    subtasks: Array.isArray(raw?.subtasks) ? raw.subtasks : [],
    samples: Array.isArray(raw?.samples) ? raw.samples : [],
    diagnosis: raw?.diagnosis || {
      dataType: 'long long',
      dataStructure: 'Mảng / STL',
      algorithm: raw?.topic || 'Thuật toán',
      clue: 'Đọc kỹ giới hạn N để chọn độ phức tạp O(N) hoặc O(N log N).',
    },
    hints: Array.isArray(raw?.hints) ? raw.hints : [],
    starterCode,
    solutionCode: String(raw?.solutionCode || starterCode),
    tests,
    isCustomAi: true,
    createdAt: new Date().toISOString(),
  };
}

export async function generateHsgProblemWithGemini({
  apiKey,
  model = 'gemini-4-hydrogen',
  topic = 'Prefix Sum & Mảng cộng dồn',
  difficulty = 'Khá (Giải Ba)',
  numTests = 8,
  promptNote = '',
  fetchImpl = fetch,
}) {
  const safeNumTests = Math.max(4, Math.min(12, Number(numTests) || 8));
  const prompt = `Bạn là giáo viên chuyên Tin bồi dưỡng đội tuyển Học sinh Giỏi (HSG) Tin học THCS TP.HCM chuẩn Themis C++17.
Hãy soạn 1 bài tập C++ mới hoàn chỉnh bằng tiếng Việt (không trùng các bài cũ như TONGCHIA, SNTDOAN, CATGO, DEMCAP) với yêu cầu sau:
- Chuyên đề: ${topic}
- Mức độ: ${difficulty}
- Số bộ test: đúng ${safeNumTests} test chia làm 2-3 Subtask rõ ràng (2 test đầu đánh dấu isSample=true khớp với samples, các test sau kiểm tra biên, số âm/0, số lớn tràn int cần long long). Tổng điểm các test cộng lại đúng bằng maxScore (6.0 hoặc 7.0 hoặc 10.0).
- Tên file vào/ra dùng đúng mã bài id: freopen("<ID>.INP", "r", stdin); freopen("<ID>.OUT", "w", stdout); trong solutionCode.
- QUAN TRỌNG: Mỗi test case phải có đáp án \`expected\` TÍNH TOÁN CHÍNH XÁC 100% khớp tuyệt đối với \`solutionCode\` C++17 khi chạy trên \`input\`. Không bịa đáp án sai! Nên giữ kích thước mảng ở các test trong JSON vừa phải (N <= 40 phần tử) để mọi output kiểm chứng chính xác 100% bằng tay & trình biên dịch.
${promptNote ? `- Yêu cầu riêng của giáo viên: ${promptNote}` : ''}

Trả về JSON theo đúng schema quy định.`;

  const { data, modelUsed } = await callGeminiStructured({
    apiKey,
    model,
    input: prompt,
    schema: HSG_PROBLEM_SCHEMA,
    fetchImpl,
  });

  return { problem: normalizeGeneratedProblem(data), modelUsed };
}

export async function analyzeTeamSelectionWithGemini({
  apiKey,
  model = 'gemini-4-hydrogen',
  studentSummaries = [],
  quotaCount = 5,
  customNotes = '',
  fetchImpl = fetch,
}) {
  const prompt = `Bạn là Huấn luyện viên trưởng đội tuyển HSG Tin học THCS TP.HCM (mục tiêu Giải Nhì/Ba cấp Thành phố).
Dưới đây là dữ liệu thống kê thực tế của các học sinh trong lớp/đội tuyển (gồm số bài lý thuyết, đọc đề, số bài Themis AC, tổng điểm, điểm thi thử 20đ, chỉ số tiến bộ gần đây và chuyên đề mạnh/yếu):

${JSON.stringify(studentSummaries, null, 2)}

Hãy phân tích khách quan và lập báo cáo tuyển chọn đội tuyển bằng tiếng Việt (số lượng chỉ tiêu đội tuyển chính thức khoảng ${quotaCount} em):
1. Đánh giá tổng quan trình độ lớp và xu hướng tiến bộ.
2. Chọn nhóm **officialTeam** (ứng viên sáng giá nhất để đi thi chính thức) và giải thích rõ thế mạnh, điểm số, lý do chọn.
3. Chọn nhóm **reserveTeam** (học sinh tiềm năng / đội dự bị cần theo dõi sát).
4. Chỉ rõ nhóm **mostImproved** (những em tiến bộ rõ rệt nhất qua các lần nộp bài gần đây).
5. Chỉ rõ nhóm **needSupport** (những em cần bồi dưỡng gấp chuyên đề nào).
6. Đề xuất 2-3 dạng bài tập nên dùng AI soạn thêm ngay để bù lỗ hổng cho lớp.
${customNotes ? `Ghi chú thêm của giáo viên: ${customNotes}` : ''}

Chỉ sử dụng đúng username & fullName có trong dữ liệu trên, không tự bịa thêm học sinh mới.`;

  const { data, modelUsed } = await callGeminiStructured({
    apiKey,
    model,
    input: prompt,
    schema: SELECTION_ANALYSIS_SCHEMA,
    fetchImpl,
  });

  return { analysis: data, modelUsed };
}
