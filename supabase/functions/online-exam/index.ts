// online-exam: واجهة عامة للطلاب. تعرض الأسئلة بدون إجاباتها، وتصحّح التسليم من جهة الخادم.
// الإجابات الصحيحة لا تغادر الخادم إلا إذا سمح المعلم بإظهارها بعد التسليم.
// إجراءات المعلم (results, grade) لصاحب الامتحان أو الأدمن فقط.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders, jsonResponse, requireUser } from "../_shared/exam-common.ts";
import { gradeAnswer, normText } from "../_shared/exam-normalize.ts";

const MAX_BODY_CHARS = 400_000;

type Grade = "correct" | "wrong" | "manual" | "blank";

/** نتيجة كل سؤال؛ «blank» = لم يُجب (يُحتسب خطأً في العلامة ويُفصل في التحليل). */
function gradeAll(questions: any[], answers: Record<string, string>): Record<string, Grade> {
  const out: Record<string, Grade> = {};
  for (const q of questions) {
    const a = answers[String(q.id)];
    out[String(q.id)] = !a?.trim() && q.type !== "short_answer" && q.type !== "essay" ? "blank" : gradeAnswer(q, a);
  }
  return out;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_CHARS) return jsonResponse({ error: "حجم الطلب كبير جداً" }, 413);
    const body = JSON.parse(raw);

    const token = String(body.token ?? "");
    if (!/^[A-Za-z0-9]{8,32}$/.test(token)) return jsonResponse({ error: "رابط الامتحان غير صحيح" }, 400);

    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const { data: row, error } = await db.from("online_exams").select("*").eq("token", token).maybeSingle();
    if (error) throw error;
    if (!row) return jsonResponse({ error: "لم يُعثر على هذا الامتحان" }, 404);

    const exam = row.exam as { title: string; questions: any[]; meta?: any };
    const settings = (row.settings ?? {}) as Record<string, any>;
    const questions: any[] = Array.isArray(exam.questions) ? exam.questions : [];
    // الطالب المسجّل (اختياري): يربط التسليم بحسابه وبملف نموّه.
    const userId = await requireUser(req);

    // ───────── إجراءات المعلم ─────────
    if (body.action === "results" || body.action === "grade") {
      if (!userId) return jsonResponse({ error: "سجّل الدخول أولاً" }, 401);
      let allowed = userId === row.owner_id;
      if (!allowed) {
        const { data: isAdmin } = await db.rpc("is_platform_admin", { _user_id: userId });
        allowed = isAdmin === true;
      }
      if (!allowed) return jsonResponse({ error: "هذا الامتحان ليس لك" }, 403);

      if (body.action === "results") {
        const { data: subs, error: sErr } = await db.from("online_exam_submissions").select("*")
          .eq("exam_id", row.id).order("submitted_at", { ascending: false }).limit(2000);
        if (sErr) throw sErr;
        // التسليمات القديمة (قبل حفظ نتيجة كل سؤال) تُصحَّح الآن وتُحفظ مرة واحدة.
        for (const s of subs ?? []) {
          if (s.results && Object.keys(s.results).length) continue;
          s.results = gradeAll(questions, s.answers ?? {});
          await db.from("online_exam_submissions").update({ results: s.results }).eq("id", s.id);
        }
        return jsonResponse({ submissions: subs ?? [] });
      }

      // grade: درجات يدوية (0..1) لأسئلة الإجابة القصيرة والمقالية
      const subId = String(body.submissionId ?? "");
      const { data: sub, error: gErr } = await db.from("online_exam_submissions").select("*")
        .eq("id", subId).eq("exam_id", row.id).maybeSingle();
      if (gErr) throw gErr;
      if (!sub) return jsonResponse({ error: "لم يُعثر على التسليم" }, 404);
      const manualIds = questions.filter((q) => q.type === "short_answer" || q.type === "essay").map((q) => String(q.id));
      const scores: Record<string, number> = { ...(sub.manual_scores ?? {}) };
      for (const [qid, v] of Object.entries(body.scores ?? {})) {
        const n = Number(v);
        if (manualIds.includes(qid) && Number.isFinite(n)) scores[qid] = Math.min(1, Math.max(0, Math.round(n * 100) / 100));
      }
      const pending = manualIds.filter((qid) => scores[qid] === undefined).length;
      const manualSum = Object.values(scores).reduce((a, b) => a + b, 0);
      const finalScore = pending ? null : Math.round((sub.auto_score + manualSum) * 100) / 100;
      const { error: uErr } = await db.from("online_exam_submissions").update({
        manual_scores: scores, manual_pending: pending, final_score: finalScore, graded_at: new Date().toISOString(),
      }).eq("id", sub.id);
      if (uErr) throw uErr;
      if (sub.user_id) {
        for (const [qid, sc] of Object.entries(scores)) {
          await db.from("learning_events").update({ correct: sc >= 0.5, score: sc })
            .eq("user_id", sub.user_id).eq("source_id", row.id).eq("item_ref", `${row.id}:${qid}`);
        }
      }
      return jsonResponse({ manual_scores: scores, manual_pending: pending, final_score: finalScore });
    }

    if (!row.is_active) return jsonResponse({ error: "هذا الامتحان مغلق حالياً" }, 410);

    // ───────── عرض الامتحان للطالب ─────────
    if (body.action === "get") {
      let studentName = "";
      if (userId) {
        const { data: prof } = await db.from("profiles").select("full_name, username").eq("id", userId).maybeSingle();
        studentName = String(prof?.full_name || prof?.username || "");
      }
      return jsonResponse({
        title: row.title,
        subject: row.subject,
        grade: row.grade,
        schoolName: exam.meta?.schoolName ?? "",
        signedIn: !!userId,
        studentName,
        settings: {
          durationMinutes: Number(settings.durationMinutes) || 0,
          shuffleQuestions: !!settings.shuffleQuestions,
          shuffleOptions: !!settings.shuffleOptions,
          requireClass: !!settings.requireClass,
          instructions: String(settings.instructions ?? ""),
        },
        questions: questions.map((q) => ({
          id: q.id,
          type: q.type,
          question: q.question,
          options: q.options,
          table: q.table,
          figure: q.figure?.url ? { url: q.figure.url, caption: q.figure.caption } : undefined,
        })),
      });
    }

    // ───────── تسليم وتصحيح ─────────
    if (body.action === "submit") {
      const name = String(body.student?.name ?? "").trim().slice(0, 120);
      if (!name) return jsonResponse({ error: "اكتب اسمك قبل التسليم" }, 400);
      const cls = String(body.student?.class ?? "").trim().slice(0, 60);
      if (settings.requireClass && !cls) return jsonResponse({ error: "اكتب صفك/شعبتك قبل التسليم" }, 400);

      const rawAnswers = body.answers && typeof body.answers === "object" ? body.answers : {};
      const answers: Record<string, string> = {};
      for (const q of questions) {
        const v = rawAnswers[String(q.id)];
        if (typeof v === "string" && v.trim()) answers[String(q.id)] = v.slice(0, 4000);
      }

      const nameNorm = normText(name);
      if (!settings.allowRetake) {
        // مسجّل: مرة لكل حساب (اسمان متشابهان لطالبين مختلفين مسموحان). زائر: مرة لكل اسم.
        const base = db.from("online_exam_submissions").select("id").eq("exam_id", row.id).limit(1);
        const { data: dup } = await (userId ? base.eq("user_id", userId) : base.eq("student_name_norm", nameNorm));
        if (dup && dup.length) return jsonResponse({ error: "سبق أن سلّمت هذا الامتحان" }, 409);
      }

      const results = gradeAll(questions, answers);
      let score = 0, autoTotal = 0, pending = 0;
      for (const g of Object.values(results)) {
        if (g === "manual") pending++;
        else { autoTotal++; if (g === "correct") score++; }
      }

      const timeTaken = Math.max(0, Math.min(86_400, Math.floor(Number(body.timeTakenSeconds) || 0)));
      const { error: insErr } = await db.from("online_exam_submissions").insert({
        exam_id: row.id,
        user_id: userId,
        student_name: name,
        student_name_norm: nameNorm,
        student_info: { class: cls, id: String(body.student?.id ?? "").slice(0, 60) },
        answers,
        results,
        auto_score: score,
        auto_total: autoTotal,
        manual_pending: pending,
        final_score: pending ? null : score,
        time_taken_seconds: timeTaken,
      });
      if (insErr) throw insErr;

      // ملف النمو: سطر لكل سؤال للطالب المسجّل (لا يُوقف التسليم إن فشل).
      if (userId) {
        const perQ = Math.round(timeTaken / Math.max(1, questions.length));
        const { error: evErr } = await db.from("learning_events").insert(questions.map((q) => {
          const g = results[String(q.id)];
          return {
            user_id: userId, kind: "exam_answer", subject: row.subject, grade: row.grade,
            unit: q.unit ? String(q.unit).slice(0, 200) : null, item_ref: `${row.id}:${q.id}`,
            correct: g === "manual" ? null : g === "correct", score: g === "correct" ? 1 : 0, max_score: 1,
            duration_s: perQ, source_id: row.id, verified: true,
            meta: { type: q.type, difficulty: q.difficulty ?? null, level: q.level ?? null, blank: g === "blank" },
          };
        }));
        if (evErr) console.error("learning_events insert failed:", evErr.message);
      }

      const mode = String(settings.showResult ?? "score");
      const out: any = { submitted: true, showResult: mode, recorded: !!userId };
      if (mode === "score" || mode === "score_answers") {
        out.score = score; out.total = autoTotal; out.pendingManual = pending;
      }
      if (mode === "score_answers") {
        out.review = questions.map((q) => {
          const g = results[String(q.id)];
          return {
            id: q.id, grade: g === "blank" ? "wrong" : g, correctAnswer: q.answer, explanation: q.explanation ?? "",
            yourAnswer: answers[String(q.id)] ?? "",
          };
        });
      }
      return jsonResponse(out);
    }

    return jsonResponse({ error: "إجراء غير معروف" }, 400);
  } catch (e: any) {
    console.error("online-exam error:", e);
    return jsonResponse({ error: "حدث خطأ غير متوقع، حاول مجدداً" }, 500);
  }
});
