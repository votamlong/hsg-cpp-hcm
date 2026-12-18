export function mergeAllProblems(builtinProblems = [], customProblems = []) {
  const customList = Array.isArray(customProblems) ? customProblems : [];
  const normalizedCustom = customList.map((p) => {
    const tests = Array.isArray(p.tests) ? p.tests : [];
    return {
      ...p,
      isCustomAi: true,
      maxScore: Number(p.maxScore) || 6,
      timeLimitMs: Number(p.timeLimitMs) || 1000,
      subtasks: Array.isArray(p.subtasks) ? p.subtasks : [],
      samples: Array.isArray(p.samples)
        ? p.samples
        : tests
            .filter((t) => t.isSample)
            .slice(0, 2)
            .map((t) => ({ input: t.input, output: t.expected, note: t.subtask || '' })),
      hints: Array.isArray(p.hints) ? p.hints : [],
      getTests: () => tests,
    };
  });

  const builtinIds = new Set(builtinProblems.map((p) => p.id));
  const extra = normalizedCustom.filter((c) => !builtinIds.has(c.id));
  const overridden = builtinProblems.map((bp) => {
    const ov = normalizedCustom.find((c) => c.id === bp.id);
    return ov || bp;
  });
  return [...extra, ...overridden];
}

export function computeStudentAnalytics(
  usersMap = {},
  allProblems = [],
  { totalLessons = 14, totalDecoders = 18 } = {}
) {
  const students = Object.values(usersMap || {}).filter((u) => u && u.role !== 'teacher');
  const probMap = new Map(allProblems.map((p) => [p.id, p]));
  const totalProblems = Math.max(1, allProblems.length);

  // Gather all core topics present in curriculum
  const allTopics = Array.from(new Set(allProblems.map((p) => p.topic).filter(Boolean)));

  const rows = students.map((st) => {
    const p = st.progress || {};
    const lessonsDone = Object.keys(p.completedLessons || {}).length;
    const decodersDone = Object.values(p.decoderProgress || {}).filter((d) => d.score >= 3).length;
    const problemScores = p.problemScores || {};
    const acCount = Object.values(problemScores).filter((x) => x.verdict === 'AC').length;
    const totalThemisPts = Object.values(problemScores).reduce((s, x) => s + (Number(x.bestScore) || 0), 0);
    const maxPossiblePts = Math.max(1, allProblems.reduce((s, pr) => s + (Number(pr.maxScore) || 6), 0));
    const bestExam = Math.max(0, ...Object.values(p.examResults || {}).map((e) => Number(e.bestTotal) || 0));
    const studyDays = Array.isArray(p.studyDays) ? p.studyDays.length : 0;
    const subs = Array.isArray(p.submissions) ? p.submissions : [];

    // Trend calculation: newest 3 vs older submissions (% score)
    let trendDelta = 0;
    let trendLabel = 'Mới bắt đầu';
    if (subs.length >= 2) {
      const pctOf = (s) => ((Number(s.totalScore) || 0) / Math.max(1, Number(s.maxScore) || 6)) * 100;
      const recent = subs.slice(0, Math.min(3, Math.ceil(subs.length / 2)));
      const earlier = subs.slice(recent.length);
      if (earlier.length > 0) {
        const avgRecent = recent.reduce((a, b) => a + pctOf(b), 0) / recent.length;
        const avgEarlier = earlier.reduce((a, b) => a + pctOf(b), 0) / earlier.length;
        trendDelta = Math.round(avgRecent - avgEarlier);
        if (trendDelta >= 12) trendLabel = `Bứt phá (+${trendDelta}%)`;
        else if (trendDelta >= 4) trendLabel = `Tiến bộ (+${trendDelta}%)`;
        else if (trendDelta <= -10) trendLabel = `Cần ổn định (${trendDelta}%)`;
        else trendLabel = 'Ổn định';
      } else {
        const avgRecent = Math.round(recent.reduce((a, b) => a + pctOf(b), 0) / recent.length);
        trendLabel = avgRecent >= 80 ? 'Khởi đầu xuất sắc' : 'Đang tích lũy';
      }
    }

    // Topic mastery
    const topicBuckets = new Map(allTopics.map((t) => [t, { topic: t, total: 0, attempted: 0, ac: 0, pts: 0, maxPts: 0 }]));
    for (const pr of allProblems) {
      const bucket = topicBuckets.get(pr.topic);
      if (!bucket) continue;
      bucket.total += 1;
      bucket.maxPts += Number(pr.maxScore) || 6;
      const rec = problemScores[pr.id];
      if (rec) {
        bucket.attempted += 1;
        bucket.pts += Number(rec.bestScore) || 0;
        if (rec.verdict === 'AC') bucket.ac += 1;
      }
    }
    const topicMastery = [...topicBuckets.values()].map((b) => ({
      ...b,
      pct: b.maxPts > 0 ? Math.round((b.pts / b.maxPts) * 100) : 0,
    }));

    const strongTopics = topicMastery.filter((t) => t.attempted > 0 && t.pct >= 70).map((t) => t.topic);
    const weakTopics = topicMastery
      .filter((t) => (t.attempted > 0 && t.pct < 55) || (t.attempted === 0 && ['Lý thuyết số & Sàng Eratosthenes', 'Mảng cộng dồn & Mảng hiệu', 'Tìm kiếm nhị phân (Binary Search)'].includes(t.topic)))
      .slice(0, 3)
      .map((t) => t.topic);

    const readiness = Math.round(
      (lessonsDone / Math.max(1, totalLessons)) * 30 +
        (decodersDone / Math.max(1, totalDecoders)) * 25 +
        (acCount / totalProblems) * 30 +
        Math.min(1, bestExam / 12) * 15
    );

    const themisRatio = Math.min(1, totalThemisPts / (maxPossiblePts * 0.65));
    const examRatio = Math.min(1, bestExam / 16);
    const theoryRatio = Math.min(1, (lessonsDone / Math.max(1, totalLessons)) * 0.6 + (decodersDone / Math.max(1, totalDecoders)) * 0.4);
    const topicBreadth = Math.min(1, strongTopics.length / Math.max(1, Math.min(5, allTopics.length)));
    const momentumBonus = Math.min(1, (Math.max(0, trendDelta) / 25) * 0.6 + Math.min(1, studyDays / 7) * 0.4);

    const selectionScore = Math.min(
      100,
      Math.round(themisRatio * 38 + examRatio * 27 + theoryRatio * 15 + topicBreadth * 12 + momentumBonus * 8)
    );

    let selectionTier = 'support';
    let selectionBadge = 'Cần bồi dưỡng nền';
    if (selectionScore >= 65 || (bestExam >= 12 && acCount >= 4)) {
      selectionTier = 'official';
      selectionBadge = 'Đề xuất ĐỘI TUYỂN';
    } else if (selectionScore >= 38 || trendDelta >= 12 || acCount >= 2) {
      selectionTier = 'reserve';
      selectionBadge = 'Tiềm năng / Dự bị';
    }

    // Track custom AI problem scores specifically
    const aiProblemsDone = allProblems
      .filter((pr) => pr.isCustomAi)
      .filter((pr) => problemScores[pr.id]?.verdict === 'AC').length;

    return {
      user: st,
      lessonsDone,
      decodersDone,
      acCount,
      aiProblemsDone,
      totalThemisPts: Number(totalThemisPts.toFixed(1)),
      bestExam: Number(bestExam.toFixed(2)),
      readiness,
      subCount: subs.length,
      studyDays,
      trendDelta,
      trendLabel,
      strongTopics,
      weakTopics,
      topicMastery,
      selectionScore,
      selectionTier,
      selectionBadge,
      recentVerdicts: subs.slice(0, 5).map((s) => `${s.problemId}:${s.verdict}(${s.totalScore})`),
      probMap,
    };
  });

  rows.sort((a, b) => b.selectionScore - a.selectionScore || b.bestExam - a.bestExam || b.totalThemisPts - a.totalThemisPts);
  return rows;
}

export function buildFallbackTeamAnalysis(analyticsList = [], quotaCount = 5) {
  const sorted = [...analyticsList].sort((a, b) => b.selectionScore - a.selectionScore);
  const official = sorted.slice(0, Math.max(1, Number(quotaCount) || 5)).filter((r) => r.selectionScore >= 35 || r.acCount >= 1);
  const officialSet = new Set(official.map((r) => r.user.username));
  const reserve = sorted.filter((r) => !officialSet.has(r.user.username) && (r.selectionScore >= 25 || r.trendDelta >= 5)).slice(0, 5);
  const mostImproved = [...analyticsList]
    .filter((r) => r.trendDelta > 0 || r.subCount >= 2)
    .sort((a, b) => b.trendDelta - a.trendDelta || b.subCount - a.subCount)
    .slice(0, 4);
  const needSupport = sorted.filter((r) => !officialSet.has(r.user.username) && r.selectionTier === 'support').slice(0, 5);

  const weakCounts = new Map();
  for (const r of analyticsList) {
    for (const w of r.weakTopics) weakCounts.set(w, (weakCounts.get(w) || 0) + 1);
  }
  const topWeak = [...weakCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  return {
    summaryOverview: `Đội tuyển hiện có ${analyticsList.length} học sinh. Có ${official.length} ứng viên nổi bật đạt tiêu chí đi thi, ${reserve.length} em nhóm tiềm năng/dự bị và ${needSupport.length} em cần tăng cường luyện tập nền tảng.`,
    officialTeam: official.map((r) => ({
      username: r.user.username,
      fullName: r.user.fullName,
      reason: `Chỉ số tuyển chọn ${r.selectionScore}/100, ${r.acCount} bài Themis AC (${r.totalThemisPts}đ), thi thử cao nhất ${r.bestExam}/20đ.`,
      strengths: r.strongTopics.join(', ') || 'Tiến độ đồng đều',
      focusAreas: r.weakTopics.join(', ') || 'Luyện đề 20đ áp lực thời gian',
    })),
    reserveTeam: reserve.map((r) => ({
      username: r.user.username,
      fullName: r.user.fullName,
      reason: `Điểm tuyển chọn ${r.selectionScore}/100, xu hướng: ${r.trendLabel}.`,
      potential: r.strongTopics.length ? `Có nền tảng ${r.strongTopics[0]}` : 'Cần thêm 2–3 bài AC để bứt phá',
    })),
    mostImproved: mostImproved.map((r) => ({
      username: r.user.username,
      fullName: r.user.fullName,
      progressNote: `${r.trendLabel} qua ${r.subCount} lần nộp bài (${r.studyDays} ngày học).`,
    })),
    needSupport: needSupport.map((r) => ({
      username: r.user.username,
      fullName: r.user.fullName,
      weakTopics: r.weakTopics.join(', ') || 'Cơ bản & Đọc hiểu đề',
      recommendedAction: 'Giao bài Cơ bản kèm hướng dẫn từng bước và kiểm tra 3 chuyên đề đầu.',
    })),
    recommendedProblemsToAssign: (topWeak.length ? topWeak.map(([t]) => t) : ['Prefix Sum & Mảng cộng dồn', 'Tìm kiếm nhị phân (Binary Search)']).map((topic) => ({
      topic,
      difficulty: 'Khá (Giải Ba)',
      why: `Chuyên đề trọng tâm trong đề thi HSG TP.HCM mà nhiều học sinh trong lớp còn thiếu bài AC.`,
    })),
  };
}
