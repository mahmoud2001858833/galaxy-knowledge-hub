// مكتبة الصور التعليمية (vl-*): روابط Cloudflare R2 الموقّعة لصور الحصص.
//   vl-upload-url  { lessonId, filename, sizeBytes, caption? }  → المعلم صاحب الصف فقط
//   vl-complete    { imageId }                                  → يعلّم الصورة جاهزة بعد ما ينجح الرفع
//   vl-delete      { imageId }                                  → المعلم صاحب الصف
//   vl-purge       { lessonId } | { classId }                → المعلم: يحذف الحصة/الصف مع صوره من R2
//   vl-view        { lessonId }                                 → المعلم أو طالب منضم للصف: روابط عرض مؤقتة
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { jsonResponse } from "../_shared/exam-common.ts";
import { deleteR2Object, presignR2, serviceClient } from "../_shared/reference-books.ts";

const IMAGE_MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_IMAGES_PER_LESSON = 60;
const UUID = /^[0-9a-f-]{36}$/i;

async function callerId(req: Request): Promise<string | null> {
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return null;
  const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data, error } = await userClient.auth.getUser(auth.slice(7));
  return error || !data?.user?.id ? null : data.user.id;
}

/** The lesson's class, and whether the caller teaches it / belongs to it. */
async function lessonAccess(lessonId: string, uid: string) {
  const db = serviceClient();
  const { data: lesson } = await db.from("vl_lessons").select("id, class_id, vl_classes!inner(teacher_id)").eq("id", lessonId).maybeSingle();
  if (!lesson) return null;
  // deno-lint-ignore no-explicit-any
  const teacherId = (lesson as any).vl_classes?.teacher_id as string;
  const isTeacher = teacherId === uid;
  let isMember = false;
  if (!isTeacher) {
    const { data: m } = await db.from("vl_class_members").select("student_id").eq("class_id", lesson.class_id).eq("student_id", uid).maybeSingle();
    isMember = !!m;
  }
  return { classId: lesson.class_id as string, isTeacher, isMember };
}

// deno-lint-ignore no-explicit-any
export async function handleVisualLibrary(req: Request, body: any): Promise<Response> {
  try {
    const uid = await callerId(req);
    if (!uid) return jsonResponse({ error: "سجّل الدخول أولاً" }, 401);
    const db = serviceClient();

    if (body.action === "vl-upload-url") {
      const lessonId = String(body.lessonId ?? "");
      if (!UUID.test(lessonId)) return jsonResponse({ error: "الحصة غير صالحة" }, 400);
      const access = await lessonAccess(lessonId, uid);
      if (!access?.isTeacher) return jsonResponse({ error: "رفع الصور لمعلم الصف فقط" }, 403);
      const name = String(body.filename ?? "").trim();
      const ext = name.split(".").pop()?.toLowerCase() ?? "";
      const mime = IMAGE_MIME[ext];
      if (!mime) return jsonResponse({ error: "الصيغ المسموحة: PNG وJPG وWEBP وGIF" }, 400);
      const size = Number(body.sizeBytes);
      if (!Number.isFinite(size) || size <= 0) return jsonResponse({ error: "حجم الملف غير صالح" }, 400);
      if (size > MAX_IMAGE_BYTES) return jsonResponse({ error: "الحد الأقصى للصورة 15 ميجابايت" }, 400);
      const { count } = await db.from("vl_images").select("id", { count: "exact", head: true }).eq("lesson_id", lessonId);
      if ((count ?? 0) >= MAX_IMAGES_PER_LESSON) return jsonResponse({ error: `الحد ${MAX_IMAGES_PER_LESSON} صورة للحصة` }, 400);

      const key = `visual-library/${access.classId}/${lessonId}/${crypto.randomUUID()}.${ext}`;
      const { data, error } = await db.from("vl_images").insert({
        lesson_id: lessonId, uploaded_by: uid, storage_key: key, caption: String(body.caption ?? "").trim().slice(0, 200),
        mime_type: mime, size_bytes: Math.floor(size),
      }).select("id").single();
      if (error || !data) throw new Error(`تعذّر تسجيل الصورة: ${error?.message}`);
      const uploadUrl = await presignR2("PUT", key, 3600);
      return jsonResponse({ imageId: data.id, uploadUrl, mimeType: mime });
    }

    if (body.action === "vl-complete" || body.action === "vl-delete") {
      const imageId = String(body.imageId ?? "");
      if (!UUID.test(imageId)) return jsonResponse({ error: "الصورة غير صالحة" }, 400);
      const { data: img } = await db.from("vl_images").select("id, lesson_id, storage_key").eq("id", imageId).maybeSingle();
      if (!img) return jsonResponse({ error: "الصورة غير موجودة" }, 404);
      const access = await lessonAccess(img.lesson_id, uid);
      if (!access?.isTeacher) return jsonResponse({ error: "لمعلم الصف فقط" }, 403);
      if (body.action === "vl-complete") {
        await db.from("vl_images").update({ status: "ready" }).eq("id", imageId);
        return jsonResponse({ ok: true });
      }
      await deleteR2Object(img.storage_key);
      await db.from("vl_images").delete().eq("id", imageId);
      return jsonResponse({ ok: true });
    }

    if (body.action === "vl-purge") {
      const lessonId = body.lessonId ? String(body.lessonId) : null;
      const classId = body.classId ? String(body.classId) : null;
      if ((lessonId && !UUID.test(lessonId)) || (classId && !UUID.test(classId)) || (!lessonId && !classId)) return jsonResponse({ error: "طلب غير صالح" }, 400);
      let lessonIds: string[];
      if (lessonId) {
        const access = await lessonAccess(lessonId, uid);
        if (!access?.isTeacher) return jsonResponse({ error: "لمعلم الصف فقط" }, 403);
        lessonIds = [lessonId];
      } else {
        const { data: cls } = await db.from("vl_classes").select("teacher_id").eq("id", classId).maybeSingle();
        if (!cls || cls.teacher_id !== uid) return jsonResponse({ error: "لمعلم الصف فقط" }, 403);
        const { data: ls } = await db.from("vl_lessons").select("id").eq("class_id", classId);
        lessonIds = (ls ?? []).map((l) => l.id as string);
      }
      if (lessonIds.length) {
        const { data: imgs } = await db.from("vl_images").select("storage_key").in("lesson_id", lessonIds);
        for (const img of imgs ?? []) await deleteR2Object(img.storage_key as string).catch((e) => console.error("vl-purge r2:", e));
      }
      if (lessonId) await db.from("vl_lessons").delete().eq("id", lessonId);
      else await db.from("vl_classes").delete().eq("id", classId);
      return jsonResponse({ ok: true });
    }

    if (body.action === "vl-view") {
      const lessonId = String(body.lessonId ?? "");
      if (!UUID.test(lessonId)) return jsonResponse({ error: "الحصة غير صالحة" }, 400);
      const access = await lessonAccess(lessonId, uid);
      if (!access || (!access.isTeacher && !access.isMember)) return jsonResponse({ error: "انضم للصف أولاً" }, 403);
      let q = db.from("vl_images").select("id, caption, mime_type, size_bytes, status, created_at, storage_key").eq("lesson_id", lessonId).order("created_at");
      if (!access.isTeacher) q = q.eq("status", "ready");
      const { data: rows, error } = await q;
      if (error) throw error;
      const images = await Promise.all((rows ?? []).map(async (r) => ({
        id: r.id, caption: r.caption, mimeType: r.mime_type, sizeBytes: r.size_bytes, status: r.status, createdAt: r.created_at,
        url: r.status === "ready" ? await presignR2("GET", r.storage_key, 3600) : null,
      })));
      return jsonResponse({ images, isTeacher: access.isTeacher });
    }

    return jsonResponse({ error: "إجراء غير معروف" }, 400);
  } catch (e) {
    console.error("visual-library error:", e);
    return jsonResponse({ error: e instanceof Error ? e.message : "حدث خطأ" }, 500);
  }
}
