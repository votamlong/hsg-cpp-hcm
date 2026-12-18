import { createGithubDbClient } from './githubDb.js';
import {
  analyzeTeamSelectionWithGemini,
  generateHsgProblemWithGemini,
  normalizeGeneratedProblem,
} from './geminiAi.js';

export async function handleGithubDbApi({
  request,
  env,
  url,
  authUser,
  secret,
  hashPassword,
  verifyPassword,
  signJwt,
  jsonResponse,
  fetchImpl = fetch,
}) {
  const gh = createGithubDbClient(env, hashPassword, fetchImpl);
  const pathname = url.pathname;
  const method = request.method;

  // AUTH: REGISTER
  if (pathname === '/api/auth/register' && method === 'POST') {
    const body = await request.json();
    const cleanUser = String(body.username || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, '');
    const fullName = String(body.fullName || '').trim();
    const password = String(body.password || '');
    const role = body.role === 'teacher' ? 'teacher' : 'student';

    if (cleanUser.length < 3) {
      return jsonResponse(
        { error: 'Tên đăng nhập cần ít nhất 3 ký tự (chữ không dấu, số hoặc dấu gạch dưới).' },
        400,
        request
      );
    }
    if (password.length < 4) {
      return jsonResponse({ error: 'Mật khẩu cần ít nhất 4 ký tự.' }, 400, request);
    }
    if (fullName.length < 2) {
      return jsonResponse({ error: 'Vui lòng nhập họ và tên học sinh.' }, 400, request);
    }

    const passwordHash = await hashPassword(password);
    const { result: outcome } = await gh.mutateDb((db) => {
      db.users = db.users || {};
      if (db.users[cleanUser]) {
        return { conflict: true };
      }
      const newUser = {
        username: cleanUser,
        passwordHash,
        fullName,
        role,
        school: String(body.school || 'THCS TP.HCM').trim(),
        grade: String(body.grade || 'Lớp 9').trim(),
        target: 'Giải Ba TP.HCM',
        createdAt: new Date().toISOString(),
        progress: gh.createEmptyProgress(),
      };
      db.users[cleanUser] = newUser;
      return {
        conflict: false,
        user: gh.sanitizeUser(newUser),
        students: role === 'teacher' ? gh.buildStudentsMap(db.users) : null,
      };
    }, `Register ${role} ${cleanUser}`);

    if (outcome.conflict) {
      return jsonResponse(
        { error: 'Tên đăng nhập này đã tồn tại. Hãy chọn tên khác hoặc đăng nhập.' },
        409,
        request
      );
    }

    const token = await signJwt({ username: outcome.user.username, role: outcome.user.role }, secret);
    return jsonResponse(
      { token, user: outcome.user, ...(outcome.students ? { students: outcome.students } : {}) },
      201,
      request
    );
  }

  // AUTH: LOGIN
  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await request.json();
    const cleanUser = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!cleanUser || !password) {
      return jsonResponse({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu.' }, 400, request);
    }

    const { db } = await gh.readDb();
    const found = db.users?.[cleanUser];
    if (!found || !(await verifyPassword(password, found.passwordHash))) {
      return jsonResponse({ error: 'Sai tên đăng nhập hoặc mật khẩu.' }, 401, request);
    }

    // Log today's study day if missing
    const today = gh.todayStr();
    const days = Array.isArray(found.progress?.studyDays) ? found.progress.studyDays : [];
    let finalUser = found;
    if (!days.includes(today)) {
      const { result } = await gh.mutateDb((wdb) => {
        const u = wdb.users?.[cleanUser];
        if (!u) return null;
        u.progress = { ...gh.createEmptyProgress(), ...(u.progress || {}) };
        const dList = Array.isArray(u.progress.studyDays) ? u.progress.studyDays : [];
        if (!dList.includes(today)) u.progress.studyDays = [...dList, today];
        return u;
      }, `Log study day for ${cleanUser}`);
      if (result) finalUser = result;
    }

    const safeUser = gh.sanitizeUser(finalUser);
    const token = await signJwt({ username: safeUser.username, role: safeUser.role }, secret);
    return jsonResponse(
      {
        token,
        user: safeUser,
        customProblems: db.customProblems || [],
        ...(safeUser.role === 'teacher' ? { students: gh.buildStudentsMap(db.users) } : {}),
      },
      200,
      request
    );
  }

  // AUTH: ME
  if (pathname === '/api/auth/me' && method === 'GET') {
    if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập.' }, 401, request);
    const { db } = await gh.readDb();
    const user = db.users?.[authUser.username];
    if (!user) return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 401, request);
    const safeUser = gh.sanitizeUser(user);
    return jsonResponse(
      {
        user: safeUser,
        customProblems: db.customProblems || [],
        ...(safeUser.role === 'teacher' ? { students: gh.buildStudentsMap(db.users) } : {}),
      },
      200,
      request
    );
  }

  // AUTH: CHANGE PASSWORD (Teacher & Student)
  if (pathname === '/api/auth/change-password' && method === 'POST') {
    if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập.' }, 401, request);
    const { currentPassword, newPassword } = await request.json();
    if (!currentPassword || !newPassword) {
      return jsonResponse({ error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.' }, 400, request);
    }
    if (String(newPassword).length < 4) {
      return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
    }
    const { db } = await gh.readDb();
    const user = db.users?.[authUser.username];
    if (!user) return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 404, request);
    if (!(await verifyPassword(String(currentPassword), user.passwordHash))) {
      return jsonResponse({ error: 'Mật khẩu hiện tại không đúng.' }, 401, request);
    }

    const nextHash = await hashPassword(String(newPassword));
    await gh.mutateDb((wdb) => {
      if (wdb.users?.[authUser.username]) {
        wdb.users[authUser.username].passwordHash = nextHash;
      }
    }, `Change password for ${authUser.username}`);
    return jsonResponse({ message: 'Đã đổi mật khẩu thành công!' }, 200, request);
  }

  // PROGRESS: SAVE CURRENT USER PROGRESS
  if (pathname === '/api/progress' && method === 'PUT') {
    if (!authUser) return jsonResponse({ error: 'Vui lòng đăng nhập.' }, 401, request);
    const { progress } = await request.json();
    if (!progress || typeof progress !== 'object') {
      return jsonResponse({ error: 'Dữ liệu tiến độ không hợp lệ.' }, 400, request);
    }
    const today = gh.todayStr();
    const { result: saved } = await gh.mutateDb((db) => {
      const u = db.users?.[authUser.username];
      if (!u) return null;
      const mergedProg = { ...gh.createEmptyProgress(), ...progress };
      const days = Array.isArray(mergedProg.studyDays) ? mergedProg.studyDays : [];
      if (!days.includes(today)) mergedProg.studyDays = [...days, today];
      u.progress = mergedProg;
      return gh.sanitizeUser(u);
    }, `Save progress for ${authUser.username}`);

    if (!saved) return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 404, request);
    return jsonResponse({ ok: true, user: saved }, 200, request);
  }

  // TEACHER: GET ALL STUDENTS
  if (pathname === '/api/teacher/students' && method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới có quyền xem danh sách đội tuyển.' }, 403, request);
    }
    const { db } = await gh.readDb();
    return jsonResponse({ students: gh.buildStudentsMap(db.users) }, 200, request);
  }

  // TEACHER: IMPORT STUDENT JSON REPORTS
  if (pathname === '/api/teacher/import-reports' && method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới có quyền nhập báo cáo.' }, 403, request);
    }
    const { reports } = await request.json();
    const list = Array.isArray(reports) ? reports : [];
    const defaultHash = await hashPassword('123456');

    const { result } = await gh.mutateDb((db) => {
      db.users = db.users || {};
      let importedCount = 0;
      for (const obj of list) {
        if (obj?.format === 'HSG_CPP_HCM_STUDENT_REPORT_V1' && obj.student?.username) {
          const uname = String(obj.student.username).trim().toLowerCase();
          const existing = db.users[uname];
          db.users[uname] = {
            ...(existing || {}),
            ...obj.student,
            username: uname,
            role: existing?.role || 'student',
            passwordHash: existing?.passwordHash || defaultHash,
          };
          importedCount += 1;
        }
      }
      return { importedCount, students: gh.buildStudentsMap(db.users) };
    }, `Teacher ${authUser.username} imported ${list.length} report(s)`);

    return jsonResponse(result, 200, request);
  }

  // TEACHER: RESET STUDENT PASSWORD
  const resetMatch = pathname.match(/^\/api\/teacher\/students\/([^/]+)\/reset-password$/);
  if (resetMatch && method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới có quyền đặt lại mật khẩu.' }, 403, request);
    }
    const targetUsername = decodeURIComponent(resetMatch[1]).trim().toLowerCase();
    const { newPassword } = await request.json();
    if (!newPassword || String(newPassword).length < 4) {
      return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
    }
    const nextHash = await hashPassword(String(newPassword));
    const { result: info } = await gh.mutateDb((db) => {
      const st = db.users?.[targetUsername];
      if (!st || st.role === 'teacher') return null;
      st.passwordHash = nextHash;
      return { fullName: st.fullName, username: st.username };
    }, `Teacher ${authUser.username} reset password for ${targetUsername}`);

    if (!info) return jsonResponse({ error: 'Không tìm thấy tài khoản học sinh.' }, 404, request);
    return jsonResponse(
      { message: `Đã đặt lại mật khẩu cho học sinh ${info.fullName} (@${info.username}).` },
      200,
      request
    );
  }

  // TEACHER: MULTI-TEACHER ACCOUNT MANAGEMENT
  if (pathname === '/api/teacher/teachers' && method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới xem được danh sách giáo viên.' }, 403, request);
    }
    const { db } = await gh.readDb();
    return jsonResponse({ teachers: gh.buildTeachersList(db.users) }, 200, request);
  }

  if (pathname === '/api/teacher/teachers' && method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới có quyền thêm tài khoản giáo viên.' }, 403, request);
    }
    const body = await request.json();
    const cleanUser = String(body.username || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, '');
    const fullName = String(body.fullName || '').trim();
    const password = String(body.password || '');
    if (cleanUser.length < 3) {
      return jsonResponse({ error: 'Tên đăng nhập giáo viên cần ít nhất 3 ký tự (chữ không dấu, số, _ . -).' }, 400, request);
    }
    if (fullName.length < 2) {
      return jsonResponse({ error: 'Vui lòng nhập đầy đủ Họ và tên giáo viên.' }, 400, request);
    }
    if (password.length < 4) {
      return jsonResponse({ error: 'Mật khẩu khởi tạo cần ít nhất 4 ký tự.' }, 400, request);
    }
    const passwordHash = await hashPassword(password);
    const { result: outcome } = await gh.mutateDb((db) => {
      db.users = db.users || {};
      if (db.users[cleanUser]) return { conflict: true };
      const newTeacher = {
        username: cleanUser,
        passwordHash,
        fullName,
        role: 'teacher',
        school: String(body.school || 'THCS TP.HCM').trim(),
        grade: String(body.grade || 'GV phụ trách').trim(),
        createdAt: new Date().toISOString(),
        progress: gh.createEmptyProgress(),
      };
      db.users[cleanUser] = newTeacher;
      return { conflict: false, teacher: gh.sanitizeUser(newTeacher) };
    }, `Teacher ${authUser.username} created teacher ${cleanUser}`);

    if (outcome.conflict) return jsonResponse({ error: 'Tên đăng nhập này đã tồn tại.' }, 409, request);
    return jsonResponse(
      { message: `Đã tạo tài khoản giáo viên ${outcome.teacher.fullName} (@${outcome.teacher.username}).`, teacher: outcome.teacher },
      201,
      request
    );
  }

  const resetTeaMatch = pathname.match(/^\/api\/teacher\/teachers\/([^/]+)\/reset-password$/);
  if (resetTeaMatch && method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới có quyền đặt lại mật khẩu.' }, 403, request);
    }
    const targetUsername = decodeURIComponent(resetTeaMatch[1]).trim().toLowerCase();
    const { newPassword } = await request.json();
    if (!newPassword || String(newPassword).length < 4) {
      return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
    }
    const nextHash = await hashPassword(String(newPassword));
    const { result: info } = await gh.mutateDb((db) => {
      const t = db.users?.[targetUsername];
      if (!t || t.role !== 'teacher') return null;
      t.passwordHash = nextHash;
      return { fullName: t.fullName, username: t.username };
    }, `Teacher ${authUser.username} reset password for teacher ${targetUsername}`);

    if (!info) return jsonResponse({ error: 'Không tìm thấy tài khoản giáo viên.' }, 404, request);
    return jsonResponse({ message: `Đã đặt lại mật khẩu cho giáo viên ${info.fullName} (@${info.username}).` }, 200, request);
  }

  const delTeaMatch = pathname.match(/^\/api\/teacher\/teachers\/([^/]+)$/);
  if (delTeaMatch && method === 'DELETE') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới có quyền xóa tài khoản giáo viên.' }, 403, request);
    }
    const targetUsername = decodeURIComponent(delTeaMatch[1]).trim().toLowerCase();
    if (targetUsername === authUser.username) {
      return jsonResponse({ error: 'Không thể tự xóa tài khoản đang đăng nhập.' }, 400, request);
    }
    if (targetUsername === 'giaovien') {
      return jsonResponse({ error: 'Không thể xóa tài khoản giáo viên quản trị gốc (giaovien).' }, 400, request);
    }
    const { result: ok } = await gh.mutateDb((db) => {
      const t = db.users?.[targetUsername];
      if (!t || t.role !== 'teacher') return false;
      delete db.users[targetUsername];
      return true;
    }, `Teacher ${authUser.username} deleted teacher ${targetUsername}`);

    if (!ok) return jsonResponse({ error: 'Không tìm thấy tài khoản giáo viên.' }, 404, request);
    return jsonResponse({ ok: true, message: `Đã xóa tài khoản giáo viên @${targetUsername}.` }, 200, request);
  }

  // CUSTOM / AI PROBLEMS (LIST, SAVE, DELETE)
  if (pathname === '/api/problems' && method === 'GET') {
    const { db } = await gh.readDb();
    return jsonResponse({ problems: db.customProblems || [] }, 200, request);
  }

  if (pathname === '/api/teacher/problems' && method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới có quyền giao bài tập mới.' }, 403, request);
    }
    const body = await request.json();
    const problem = normalizeGeneratedProblem(body.problem || body);
    problem.createdBy = authUser.username;
    const { result: problems } = await gh.mutateDb((db) => {
      db.customProblems = Array.isArray(db.customProblems) ? db.customProblems : [];
      db.customProblems = db.customProblems.filter((p) => p.id !== problem.id);
      db.customProblems.unshift(problem);
      return db.customProblems;
    }, `Teacher ${authUser.username} published AI problem ${problem.id}`);
    return jsonResponse({ message: `Đã giao bài tập ${problem.id} — ${problem.title} cho cả lớp!`, problem, problems }, 201, request);
  }

  const delProbMatch = pathname.match(/^\/api\/teacher\/problems\/([^/]+)$/);
  if (delProbMatch && method === 'DELETE') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới có quyền xóa bài tập.' }, 403, request);
    }
    const probId = decodeURIComponent(delProbMatch[1]).toUpperCase();
    const { result: problems } = await gh.mutateDb((db) => {
      db.customProblems = (db.customProblems || []).filter((p) => p.id !== probId);
      return db.customProblems;
    }, `Teacher ${authUser.username} deleted custom problem ${probId}`);
    return jsonResponse({ ok: true, problems }, 200, request);
  }

  // TEACHER: AI GEMINI GENERATE PROBLEM & ANALYZE SELECTION
  if (pathname === '/api/teacher/ai/generate-problem' && method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới có quyền dùng trợ lý AI soạn đề.' }, 403, request);
    }
    const body = await request.json();
    const apiKey = String(body.apiKey || env.GEMINI_API_KEY || '').trim();
    const res = await generateHsgProblemWithGemini({
      apiKey,
      model: body.model || 'gemini-4-hydrogen',
      topic: body.topic,
      difficulty: body.difficulty,
      numTests: body.numTests,
      promptNote: body.promptNote,
      fetchImpl,
    });
    return jsonResponse(res, 200, request);
  }

  if (pathname === '/api/teacher/ai/analyze-students' && method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ giáo viên mới có quyền phân tích tuyển chọn.' }, 403, request);
    }
    const body = await request.json();
    const apiKey = String(body.apiKey || env.GEMINI_API_KEY || '').trim();
    const res = await analyzeTeamSelectionWithGemini({
      apiKey,
      model: body.model || 'gemini-4-hydrogen',
      studentSummaries: body.studentSummaries || [],
      quotaCount: body.quotaCount || 5,
      customNotes: body.customNotes || '',
      fetchImpl,
    });
    return jsonResponse(res, 200, request);
  }

  return jsonResponse({ error: 'API endpoint not found' }, 404, request);
}
