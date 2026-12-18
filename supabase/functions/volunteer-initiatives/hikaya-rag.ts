import {
  GOVERNORATES,
  GUIDE_SITES,
  HERITAGE_SEED,
} from "./hikaya-sites.ts";
import {
  fail,
  getGeminiKey,
  json,
  l2Normalize,
  requirePlatformAdmin,
  type Row,
  service,
  str,
  TABLE,
  vectorLiteral,
} from "./hikaya-shared.ts";

const EMBED_DIM = 1536;

export interface RagMatch {
  source_key: string;
  source_type: string;
  entry_kind: string | null;
  entry_id: string | null;
  gov: string;
  gov_ar: string;
  title: string;
  content: string;
  attribution: string;
  score: number;
}

export async function embedText(
  text: string,
  taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY" = "RETRIEVAL_QUERY",
): Promise<number[] | null> {
  const clean = text.trim().slice(0, 4000);
  if (!clean) return null;
  const key = getGeminiKey();
  const models = ["gemini-embedding-2", "gemini-embedding-001"];

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${key}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: { parts: [{ text: clean }] },
            taskType,
            outputDimensionality: EMBED_DIM,
          }),
        },
      );
      if (!res.ok) {
        const msg = await res.text().catch(() => "");
        console.warn(`embed ${model} HTTP ${res.status}: ${msg.slice(0, 160)}`);
        continue;
      }
      const data = (await res.json()) as { embedding?: { values?: number[] } };
      const vals = data?.embedding?.values;
      if (Array.isArray(vals) && vals.length === EMBED_DIM) {
        return l2Normalize(vals);
      }
    } catch (e) {
      console.warn(`embed ${model}:`, (e as Error).message);
    }
  }
  return null;
}

export function buildEntryDocument(
  kind: string,
  id: string,
  doc: Row,
): { sourceKey: string; gov: string; title: string; content: string; attribution: string } | null {
  if (kind === "memories") {
    const gov = typeof doc.gov === "string" && GOVERNORATES[doc.gov] ? doc.gov : "jordan";
    const govAr = GOVERNORATES[gov] || "الأردن";
    const q = str(doc.q, 140) || "ذكرى عائلية";
    const text = str(doc.text, 450);
    const who = str(doc.who, 30) || "أحد كبار العائلة";
    const grade = str(doc.grade, 20);
    if (!text) return null;
    const attr = `${who}${grade ? ` — مشاركة طالب من الصف ${grade}` : ""}`;
    return {
      sourceKey: `entry:memories:${id}`,
      gov,
      title: `قصة من ${govAr}: ${q}`,
      content: `المحافظة: ${govAr}. السؤال: ${q}. الرواية: ${text}`,
      attribution: attr,
    };
  }

  if (kind === "museum") {
    const title = str(doc.title, 80);
    const by = str(doc.by, 50) || "مشاركة طلابية";
    const story = str(doc.story, 550);
    if (!title || !story) return null;
    return {
      sourceKey: `entry:museum:${id}`,
      gov: "jordan",
      title: `قطعة في المتحف المصغّر: ${title}`,
      content: `اسم القطعة التراثية: ${title}. الحكاية: ${story}`,
      attribution: `المتحف المصغّر — ${by}`,
    };
  }

  if (kind === "fazaa") {
    const fKind = str(doc.kind, 20) || "مبادرة";
    const text = str(doc.text, 260);
    const cls = str(doc.cls, 20);
    if (!text) return null;
    return {
      sourceKey: `entry:fazaa:${id}`,
      gov: "jordan",
      title: `موقف ${fKind} من سجل الفزعة`,
      content: `نوع الموقف: ${fKind}. التفاصيل: ${text}`,
      attribution: cls ? `سجل الفزعة — الصف ${cls}` : "سجل الفزعة الطلابي",
    };
  }

  return null;
}

export async function indexApprovedEntry(kind: string, id: string, doc: Row): Promise<boolean> {
  const built = buildEntryDocument(kind, id, doc);
  if (!built) return false;
  const vec = await embedText(`${built.title}\n${built.content}\n${built.attribution}`, "RETRIEVAL_DOCUMENT");
  if (!vec) return false;

  const { error } = await service.from("hikaya_knowledge_chunks").upsert(
    {
      source_key: built.sourceKey,
      source_type: "hikaya_entry",
      entry_kind: kind,
      entry_id: id,
      gov: built.gov,
      title: built.title,
      content: built.content,
      attribution: built.attribution,
      embedding: vectorLiteral(vec),
      is_active: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "source_key" },
  );
  if (error) {
    console.warn("indexApprovedEntry:", error.message);
    return false;
  }
  return true;
}

export async function deactivateIndexedEntry(kind: string, id: string): Promise<void> {
  const sourceKey = `entry:${kind}:${id}`;
  await service
    .from("hikaya_knowledge_chunks")
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq("source_key", sourceKey);
}

/** Local keyword fallback when pgvector table isn't seeded yet (includes live approved student entries). */
async function localKeywordFallback(query: string, gov: string | null, limit: number): Promise<RagMatch[]> {
  const q = query.trim().toLowerCase();
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  const pool: RagMatch[] = [];

  for (const s of GUIDE_SITES) {
    if (gov && s.gov !== gov) continue;
    const hay = `${s.n} ${s.en} ${s.x} ${GOVERNORATES[s.gov] || ""}`.toLowerCase();
    const hits = tokens.filter((t) => hay.includes(t)).length;
    if (hits > 0 || (gov && s.gov === gov)) {
      pool.push({
        source_key: `site:${s.id}`,
        source_type: "landmark_seed",
        entry_kind: null,
        entry_id: null,
        gov: s.gov,
        gov_ar: GOVERNORATES[s.gov] || "الأردن",
        title: `${s.n} (${s.en})`,
        content: `${s.x}${s.u ? " مُدرج على قائمة التراث العالمي لليونسكو." : ""}`,
        attribution: "دليل معالم الأردن الموثّق — حكاية وطن",
        score: Math.min(0.95, 0.35 + hits * 0.16 + (gov && s.gov === gov ? 0.2 : 0)),
      });
    }
  }

  for (const h of HERITAGE_SEED) {
    if (gov && h.gov !== gov && h.gov !== "jordan") continue;
    const hay = `${h.title} ${h.content} ${GOVERNORATES[h.gov] || ""}`.toLowerCase();
    const hits = tokens.filter((t) => hay.includes(t)).length;
    if (hits > 0 || (gov && h.gov === gov)) {
      pool.push({
        source_key: h.key,
        source_type: "folklore_note",
        entry_kind: null,
        entry_id: null,
        gov: h.gov,
        gov_ar: GOVERNORATES[h.gov] || "الأردن",
        title: h.title,
        content: h.content,
        attribution: h.attribution,
        score: Math.min(0.94, 0.32 + hits * 0.16 + (gov && h.gov === gov ? 0.18 : 0)),
      });
    }
  }

  // Also check live approved student entries in hikaya_entries even before reindex
  const { data: liveEntries } = await service
    .from(TABLE)
    .select("kind,id,doc")
    .eq("status", "approved")
    .in("kind", ["memories", "museum", "fazaa"])
    .limit(120);

  for (const row of (liveEntries ?? []) as Row[]) {
    const built = buildEntryDocument(String(row.kind), String(row.id), (row.doc ?? {}) as Row);
    if (!built) continue;
    if (gov && built.gov !== gov && built.gov !== "jordan") continue;
    const hay = `${built.title} ${built.content} ${built.attribution}`.toLowerCase();
    const hits = tokens.filter((t) => hay.includes(t)).length;
    if (hits > 0 || (gov && built.gov === gov)) {
      pool.push({
        source_key: built.sourceKey,
        source_type: "hikaya_entry",
        entry_kind: String(row.kind),
        entry_id: String(row.id),
        gov: built.gov,
        gov_ar: GOVERNORATES[built.gov] || "الأردن",
        title: built.title,
        content: built.content,
        attribution: built.attribution,
        score: Math.min(0.98, 0.4 + hits * 0.18 + (gov && built.gov === gov ? 0.2 : 0)),
      });
    }
  }

  return pool.sort((a, b) => b.score - a.score).slice(0, limit);
}

export async function searchHeritage(
  query: string,
  gov?: string | null,
  limit = 5,
): Promise<{ matches: RagMatch[]; mode: "hybrid_vector" | "keyword_fallback" }> {
  const cleanQuery = str(query, 400);
  const cleanGov = gov && GOVERNORATES[gov] ? gov : null;
  const maxRows = Math.min(8, Math.max(1, limit));

  if (!cleanQuery && !cleanGov) {
    return { matches: [], mode: "keyword_fallback" };
  }

  const effectiveQuery = cleanQuery || `تراث ومعالم وقصص ${GOVERNORATES[cleanGov!] || "الأردن"}`;
  const vec = await embedText(effectiveQuery, "RETRIEVAL_QUERY");

  if (vec) {
    const { data, error } = await service.rpc("match_hikaya_knowledge", {
      query_embedding: vectorLiteral(vec),
      query_text: effectiveQuery,
      filter_gov: cleanGov,
      match_count: maxRows,
      min_similarity: 0.34,
    });

    if (!error && Array.isArray(data) && data.length > 0) {
      const matches: RagMatch[] = data.map((r: Row) => ({
        source_key: String(r.source_key),
        source_type: String(r.source_type),
        entry_kind: r.entry_kind ?? null,
        entry_id: r.entry_id ?? null,
        gov: String(r.gov || "jordan"),
        gov_ar: GOVERNORATES[String(r.gov)] || "الأردن",
        title: String(r.title),
        content: String(r.content),
        attribution: String(r.attribution || "حكاية وطن"),
        score: Number(r.score ?? 0),
      }));
      return { matches, mode: "hybrid_vector" };
    }
  }

  // Fallback to verified in-memory seed + approved entries text match
  const fallback = await localKeywordFallback(effectiveQuery, cleanGov, maxRows);
  return { matches: fallback, mode: "keyword_fallback" };
}

export async function handleRagStats(): Promise<Response> {
  const [{ count: vectorCount }, { count: approvedCount }] = await Promise.all([
    service.from("hikaya_knowledge_chunks").select("id", { count: "exact", head: true }).eq("is_active", true),
    service.from(TABLE).select("id", { count: "exact", head: true }).eq("status", "approved").in("kind", ["memories", "museum", "fazaa"]),
  ]);
  return json({
    ok: true,
    sites: GUIDE_SITES.length,
    folklore: HERITAGE_SEED.length,
    approvedEntries: approvedCount ?? 0,
    vectorChunks: vectorCount ?? 0,
  });
}

export async function handleRagSearch(b: Row): Promise<Response> {
  const query = str(b.query, 400);
  const gov = typeof b.gov === "string" && GOVERNORATES[b.gov] ? b.gov : null;
  const limit = Number(b.limit) || 5;
  if (!query && !gov) return fail("أدخل سؤالاً أو اختر محافظة للبحث.");

  const { matches, mode } = await searchHeritage(query, gov, limit);
  return json({ ok: true, mode, matches });
}

async function runInBatches<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) {
    const chunk = await Promise.all(items.slice(i, i + size).map(fn));
    out.push(...chunk);
  }
  return out;
}

export async function handleAdminReindex(req: Request): Promise<Response> {
  const auth = await requirePlatformAdmin(req);
  if (!auth.ok) return auth.res;

  const nowIso = new Date().toISOString();

  const siteRowsRaw = await runInBatches(GUIDE_SITES, 8, async (s) => {
    const govAr = GOVERNORATES[s.gov] || "الأردن";
    const title = `${s.n} (${s.en}) — ${govAr}`;
    const content = `الموقع: ${s.n} (${s.en}) في محافظة ${govAr}. الوصف: ${s.x}${s.u ? " مصنف ضمن التراث العالمي لليونسكو." : ""}${s.season ? ` تنبيه موسمي: ${s.season}.` : ""} المدة المقترحة للزيارة: ${s.min} دقيقة.`;
    const vec = await embedText(`${title}\n${content}`, "RETRIEVAL_DOCUMENT");
    if (!vec) return null;
    return {
      source_key: `site:${s.id}`,
      source_type: "landmark_seed",
      gov: s.gov,
      title,
      content,
      attribution: "دليل معالم الأردن الموثّق — حكاية وطن",
      embedding: vectorLiteral(vec),
      is_active: true,
      updated_at: nowIso,
    };
  });
  const siteRows = siteRowsRaw.filter((r): r is NonNullable<typeof r> => Boolean(r));
  if (siteRows.length) {
    await service.from("hikaya_knowledge_chunks").upsert(siteRows, { onConflict: "source_key" });
  }

  const folkRowsRaw = await runInBatches(HERITAGE_SEED, 8, async (h) => {
    const vec = await embedText(`${h.title}\n${h.content}\n${h.attribution}`, "RETRIEVAL_DOCUMENT");
    if (!vec) return null;
    return {
      source_key: h.key,
      source_type: "folklore_note",
      gov: h.gov,
      title: h.title,
      content: h.content,
      attribution: h.attribution,
      embedding: vectorLiteral(vec),
      is_active: true,
      updated_at: nowIso,
    };
  });
  const folkRows = folkRowsRaw.filter((r): r is NonNullable<typeof r> => Boolean(r));
  if (folkRows.length) {
    await service.from("hikaya_knowledge_chunks").upsert(folkRows, { onConflict: "source_key" });
  }

  const { data: entries } = await service
    .from(TABLE)
    .select("kind,id,doc")
    .eq("status", "approved")
    .in("kind", ["memories", "museum", "fazaa"])
    .limit(500);

  const entryResults = await runInBatches((entries ?? []) as Row[], 6, (row) =>
    indexApprovedEntry(String(row.kind), String(row.id), (row.doc ?? {}) as Row),
  );
  const indexedEntries = entryResults.filter(Boolean).length;

  return json({
    ok: true,
    indexed: {
      sites: siteRows.length,
      folklore: folkRows.length,
      entries: indexedEntries,
      total: siteRows.length + folkRows.length + indexedEntries,
    },
  });
}
