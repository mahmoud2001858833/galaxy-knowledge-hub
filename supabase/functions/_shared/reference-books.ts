// أدوات مشتركة لمكتبة المراجع: عميل الخدمة، هوية المستدعي وأدواره، تواقيع Cloudflare R2، والبحث للذكاء الاصطناعي.
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { AwsClient } from "https://esm.sh/aws4fetch@1.0.20";

export const MAX_BOOK_BYTES = 500 * 1024 * 1024;
export const BOOK_MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

export const serviceClient = (): SupabaseClient =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

export interface Caller { userId: string; isLead: boolean; isUploader: boolean }

/** يتحقق من الجلسة ثم يسأل قاعدة البيانات (بصلاحيات المستخدم نفسه) عن أدواره. null إن لم يكن مسجّلاً. */
export async function getCaller(req: Request): Promise<Caller | null> {
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return null;
  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const userClient = createClient(url, anon, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data: u, error } = await userClient.auth.getUser(auth.slice(7));
  if (error || !u?.user?.id) return null;
  const [lead, uploader] = await Promise.all([
    userClient.rpc("team_is_lead"),
    userClient.rpc("team_has_role", { p_role: "file_manager" }),
  ]);
  return { userId: u.user.id, isLead: lead.data === true, isUploader: uploader.data === true };
}

function r2Config() {
  // أسرار R2 تُنسخ كثيراً مع مسافة أو سطر جديد زائد فيفسد التوقيع، فننظّفها.
  const env = (k: string) => (Deno.env.get(k) ?? "").replace(/\s+/g, "");
  const accountId = env("R2_ACCOUNT_ID");
  const accessKeyId = env("R2_ACCESS_KEY_ID");
  const secretAccessKey = env("R2_SECRET_ACCESS_KEY");
  const bucket = env("R2_BUCKET_NAME");
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("تخزين Cloudflare R2 غير مُعدّ بعد: أضف R2_ACCOUNT_ID وR2_ACCESS_KEY_ID وR2_SECRET_ACCESS_KEY وR2_BUCKET_NAME في أسرار دوال Supabase");
  }
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" });
  const base = `https://${accountId}.r2.cloudflarestorage.com/${bucket}`;
  return { client, base };
}

const encodeKey = (key: string) => key.split("/").map(encodeURIComponent).join("/");

/** رابط موقَّع مؤقت (PUT للرفع أو GET للتنزيل) مباشرة مع R2. */
export async function presignR2(method: "PUT" | "GET", key: string, expiresSec: number, extraQuery: Record<string, string> = {}): Promise<string> {
  const { client, base } = r2Config();
  const u = new URL(`${base}/${encodeKey(key)}`);
  u.searchParams.set("X-Amz-Expires", String(expiresSec));
  for (const [k, v] of Object.entries(extraQuery)) u.searchParams.set(k, v);
  const signed = await client.sign(new Request(u, { method }), { aws: { signQuery: true } });
  return signed.url;
}

// ---- الرفع المتعدد الأجزاء (S3 multipart على R2): الملفات الكبيرة بتنرفع قطعاً متوازية، وكل قطعة
// بتنعاد لحالها إذا علقت، بدل طلب PUT واحد طويل بيعلق للأبد إذا انقطع النت لحظة.
export const R2_PART_BYTES = 8 * 1024 * 1024;

export async function createMultipart(key: string, contentType: string): Promise<string> {
  const { client, base } = r2Config();
  const r = await client.fetch(`${base}/${encodeKey(key)}?uploads`, { method: "POST", headers: { "Content-Type": contentType } });
  const xml = await r.text();
  const id = xml.match(/<UploadId>([^<]+)<\/UploadId>/)?.[1];
  if (!r.ok || !id) throw new Error(`تعذّر بدء الرفع (${r.status})`);
  return id;
}

/** روابط موقّعة لكل قطعة (partNumber يبدأ من 1). */
export async function presignParts(key: string, uploadId: string, parts: number, expiresSec: number): Promise<string[]> {
  const urls: string[] = [];
  for (let n = 1; n <= parts; n++) urls.push(await presignR2("PUT", key, expiresSec, { partNumber: String(n), uploadId }));
  return urls;
}

/** يجمع القطع المرفوعة (ListParts بيعطينا ETag كل قطعة، فما بنحتاج المتصفح يقراها) ويكمّل الملف. */
export async function completeMultipart(key: string, uploadId: string, expectedParts: number): Promise<void> {
  const { client, base } = r2Config();
  const url = `${base}/${encodeKey(key)}`;
  const parts: { n: number; etag: string }[] = [];
  let marker = "";
  for (let page = 0; page < 20; page++) {
    const r = await client.fetch(`${url}?uploadId=${encodeURIComponent(uploadId)}&max-parts=1000${marker ? `&part-number-marker=${marker}` : ""}`);
    const xml = await r.text();
    if (!r.ok) throw new Error(`تعذّر قراءة القطع المرفوعة (${r.status})`);
    for (const m of xml.matchAll(/<Part>([\s\S]*?)<\/Part>/g)) {
      const n = Number(m[1].match(/<PartNumber>(\d+)<\/PartNumber>/)?.[1]);
      const etag = m[1].match(/<ETag>([^<]+)<\/ETag>/)?.[1];
      if (n && etag) parts.push({ n, etag });
    }
    if (!/<IsTruncated>true<\/IsTruncated>/.test(xml)) break;
    marker = xml.match(/<NextPartNumberMarker>(\d+)<\/NextPartNumberMarker>/)?.[1] ?? "";
    if (!marker) break;
  }
  parts.sort((a, b) => a.n - b.n);
  if (parts.length !== expectedParts) throw new Error(`وصل ${parts.length} من ${expectedParts} قطعة فقط، أعد المحاولة`);
  const body = `<CompleteMultipartUpload>${parts.map((p) => `<Part><PartNumber>${p.n}</PartNumber><ETag>${p.etag}</ETag></Part>`).join("")}</CompleteMultipartUpload>`;
  const r = await client.fetch(`${url}?uploadId=${encodeURIComponent(uploadId)}`, { method: "POST", body, headers: { "Content-Type": "application/xml" } });
  const xml = await r.text();
  if (!r.ok || /<Error>/.test(xml)) throw new Error(`تعذّر إكمال الملف (${r.status})`);
}

export async function abortMultipart(key: string, uploadId: string): Promise<void> {
  const { client, base } = r2Config();
  await client.fetch(`${base}/${encodeKey(key)}?uploadId=${encodeURIComponent(uploadId)}`, { method: "DELETE" }).catch(() => undefined);
}

export async function deleteR2Object(key: string): Promise<void> {
  const { client, base } = r2Config();
  const r = await client.fetch(`${base}/${encodeKey(key)}`, { method: "DELETE" });
  if (!r.ok && r.status !== 404) throw new Error(`تعذّر حذف الملف من التخزين (${r.status})`);
}
