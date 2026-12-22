/**
 * نموذج مخطط الكيانات والعلاقات (ERD):
 * التحقق من صحة التصميم، فك علاقات متعدد إلى متعدد (N:M)،
 * توليد شيفرة SQL (SQLite وMySQL) بترتيب الاعتماديات، وقاموس البيانات.
 * لا يعتمد على React ولا على استيرادات @/.
 */

export type FieldDataType = 'INT' | 'VARCHAR' | 'TEXT' | 'DECIMAL' | 'DATE' | 'BOOLEAN';

export interface Field {
  id: string;
  name: string;
  type: FieldDataType | string;
  pk: boolean;
  required: boolean;
  unique: boolean;
}

export interface Table {
  id: string;
  name: string;
  x: number;
  y: number;
  fields: Field[];
}

export type RelationKind = '1-1' | '1-n' | 'n-m';

export interface Relation {
  id: string;
  from: string;
  to: string;
  kind: RelationKind;
  required: boolean;
}

export interface Model {
  tables: Table[];
  relations: Relation[];
}

export interface ValidationIssue {
  level: 'error' | 'warning';
  message: string;
  tableId?: string;
}

export interface SampleErdModel {
  id: string;
  title: string;
  description: string;
  model: Model;
}

export interface DataDictionaryEntry {
  table: string;
  field: string;
  type: string;
  key: string;
  required: string;
  unique: string;
  notes: string;
}

const MULTI_VALUED_HINTS = [
  'phones', 'numbers', 'emails', 'tags', 'skills', 'hobbies', 'subjects',
  'courses', 'items', 'products', 'authors', 'categories', 'addresses',
  'هواتف', 'أرقام', 'مهارات', 'مواد', 'هوايات', 'وسوم', 'عناوين',
];

function isInvalidIdentifier(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'الاسم فارغ.';
  if (/\s/.test(trimmed)) return `الاسم «${trimmed}» يحتوي على مسافات؛ استخدم الشرطة السفلية (_) بدلا من المسافة.`;
  if (/^[0-9٠-٩]/.test(trimmed)) return `الاسم «${trimmed}» يبدأ برقم؛ يجب أن يبدأ الاسم بحرف.`;
  return null;
}

export function validateModel(model: Model): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const tableById = new Map<string, Table>();
  const seenTableNames = new Map<string, Table>();

  for (const t of model.tables) {
    tableById.set(t.id, t);
    const nameErr = isInvalidIdentifier(t.name);
    if (nameErr) {
      issues.push({ level: 'error', message: `الجدول (${t.name || 'بلا اسم'}): ${nameErr}`, tableId: t.id });
    } else {
      const key = t.name.trim().toLowerCase();
      if (seenTableNames.has(key)) {
        issues.push({ level: 'error', message: `اسم الجدول «${t.name}» مكرر؛ يجب أن يكون لكل جدول اسم فريد.`, tableId: t.id });
      } else {
        seenTableNames.set(key, t);
      }
    }

    if (!t.fields.some((f) => f.pk)) {
      issues.push({ level: 'error', message: `الجدول «${t.name}» بلا مفتاح أساسي (Primary Key). عيّن حقلا واحدا على الأقل مفتاحا أساسيا.`, tableId: t.id });
    }

    const seenFields = new Set<string>();
    const groupPrefixes = new Map<string, string[]>();

    for (const f of t.fields) {
      const fErr = isInvalidIdentifier(f.name);
      if (fErr) {
        issues.push({ level: 'error', message: `في الجدول «${t.name}»: ${fErr}`, tableId: t.id });
      } else {
        const fKey = f.name.trim().toLowerCase();
        if (seenFields.has(fKey)) {
          issues.push({ level: 'error', message: `في الجدول «${t.name}»: اسم الحقل «${f.name}» مكرر.`, tableId: t.id });
        } else {
          seenFields.add(fKey);
        }

        // Detect repeated groups like phone1, phone2, phone3
        const repMatch = /^([a-zA-Z\u0621-\u064A_]{2,}?)[_-]?([0-9]+)$/.exec(f.name.trim());
        if (repMatch) {
          const base = repMatch[1].toLowerCase();
          const list = groupPrefixes.get(base) ?? [];
          list.push(f.name.trim());
          groupPrefixes.set(base, list);
        }

        // Detect multi-valued field hints
        if (MULTI_VALUED_HINTS.some((hint) => fKey === hint || fKey.endsWith(`_${hint}`))) {
          issues.push({
            level: 'warning',
            message: `في الجدول «${t.name}»: الحقل «${f.name}» يبدو متعدد القيم (Multi-valued). لتطبيق التطبيع الأول (1NF)، يفضّل نقله إلى جدول مرتبط.`,
            tableId: t.id,
          });
        }
      }
    }

    for (const [, fields] of groupPrefixes.entries()) {
      if (fields.length >= 2) {
        issues.push({
          level: 'warning',
          message: `في الجدول «${t.name}»: مجموعة حقول متكررة (${fields.join('، ')}) تخالف التطبيع الأول (1NF). أنشئ جدولا منفصلا بدلا من ترقيم الأعمدة.`,
          tableId: t.id,
        });
      }
    }
  }

  // Relations checks
  const connected = new Set<string>();
  for (const rel of model.relations) {
    const fromT = tableById.get(rel.from);
    const toT = tableById.get(rel.to);
    if (!fromT || !toT) {
      issues.push({ level: 'error', message: 'توجد علاقة مرتبطة بجدول محذوف أو غير موجود.' });
      continue;
    }
    connected.add(rel.from);
    connected.add(rel.to);

    if (rel.kind === 'n-m') {
      issues.push({
        level: 'warning',
        message: `العلاقة متعدد إلى متعدد (N:M) بين «${fromT.name}» و«${toT.name}» تحتاج إلى جدول وسيط (Linking Table) قبل التنفيذ في SQL.`,
        tableId: fromT.id,
      });
    }
  }

  if (model.tables.length > 1) {
    for (const t of model.tables) {
      if (!connected.has(t.id)) {
        issues.push({
          level: 'warning',
          message: `الجدول «${t.name}» غير مرتبط بأي جدول آخر في المخطط.`,
          tableId: t.id,
        });
      }
    }
  }

  return issues;
}

export function resolveManyToMany(model: Model, relationId: string): Model {
  const rel = model.relations.find((r) => r.id === relationId);
  if (!rel || rel.kind !== 'n-m') return model;

  const fromT = model.tables.find((t) => t.id === rel.from);
  const toT = model.tables.find((t) => t.id === rel.to);
  if (!fromT || !toT) return model;

  const existingNames = new Set(model.tables.map((t) => t.name.toLowerCase()));
  let linkName = `${fromT.name}_${toT.name}`;
  let suffix = 2;
  while (existingNames.has(linkName.toLowerCase())) {
    linkName = `${fromT.name}_${toT.name}_${suffix++}`;
  }

  const existingIds = new Set(model.tables.map((t) => t.id));
  let linkId = `t_${linkName}`;
  let idSuffix = 2;
  while (existingIds.has(linkId)) {
    linkId = `t_${linkName}_${idSuffix++}`;
  }

  const fromPks = fromT.fields.filter((f) => f.pk);
  const toPks = toT.fields.filter((f) => f.pk);
  const usedColNames = new Set<string>();

  const makeFkName = (tableName: string, pkName: string): string => {
    const base = pkName.toLowerCase().startsWith(tableName.toLowerCase()) ? pkName : `${tableName}_${pkName}`;
    let candidate = base;
    let n = 2;
    while (usedColNames.has(candidate.toLowerCase())) {
      candidate = `${base}_${n++}`;
    }
    usedColNames.add(candidate.toLowerCase());
    return candidate;
  };

  const fields: Field[] = [];
  const srcA = fromPks.length ? fromPks : [{ id: 'fallback_a', name: 'id', type: 'INT', pk: true, required: true, unique: true }];
  const srcB = toPks.length ? toPks : [{ id: 'fallback_b', name: 'id', type: 'INT', pk: true, required: true, unique: true }];

  srcA.forEach((pk, idx) => {
    fields.push({
      id: `${linkId}_fk_a_${idx}`,
      name: makeFkName(fromT.name, pk.name),
      type: pk.type,
      pk: true,
      required: true,
      unique: false,
    });
  });

  srcB.forEach((pk, idx) => {
    fields.push({
      id: `${linkId}_fk_b_${idx}`,
      name: makeFkName(toT.name, pk.name),
      type: pk.type,
      pk: true,
      required: true,
      unique: false,
    });
  });

  const linkTable: Table = {
    id: linkId,
    name: linkName,
    x: Math.round((fromT.x + toT.x) / 2),
    y: Math.round((fromT.y + toT.y) / 2) + 90,
    fields,
  };

  const remainingRels = model.relations.filter((r) => r.id !== relationId);
  const newRels: Relation[] = [
    ...remainingRels,
    { id: `${rel.id}_a`, from: fromT.id, to: linkId, kind: '1-n', required: true },
    { id: `${rel.id}_b`, from: toT.id, to: linkId, kind: '1-n', required: true },
  ];

  return {
    tables: [...model.tables, linkTable],
    relations: newRels,
  };
}

function quoteId(name: string, dialect: 'sqlite' | 'mysql'): string {
  const clean = name.trim() || 'unnamed';
  if (dialect === 'mysql') return `\`${clean.replace(/`/g, '``')}\``;
  return `"${clean.replace(/"/g, '""')}"`;
}

function sqlType(type: string, dialect: 'sqlite' | 'mysql'): string {
  const up = type.trim().toUpperCase();
  if (dialect === 'sqlite') {
    if (up === 'INT' || up === 'INTEGER') return 'INTEGER';
    if (up === 'DECIMAL' || up === 'FLOAT' || up === 'REAL') return 'REAL';
    if (up === 'BOOLEAN' || up === 'BOOL') return 'INTEGER';
    return 'TEXT';
  }
  if (up === 'INT' || up === 'INTEGER') return 'INT';
  if (up === 'VARCHAR') return 'VARCHAR(255)';
  if (up === 'TEXT') return 'TEXT';
  if (up === 'DECIMAL') return 'DECIMAL(10, 2)';
  if (up === 'DATE') return 'DATE';
  if (up === 'BOOLEAN' || up === 'BOOL') return 'BOOLEAN';
  return 'VARCHAR(255)';
}

interface FkSpec {
  childCols: string[];
  parentTable: Table;
  parentCols: string[];
  unique: boolean;
  required: boolean;
  extraColumns: Field[];
}

function resolveForeignKeysForTable(
  table: Table,
  model: Model,
  tableById: Map<string, Table>,
): FkSpec[] {
  const specs: FkSpec[] = [];
  const existingFieldMap = new Map(table.fields.map((f) => [f.name.toLowerCase(), f]));

  const incoming = model.relations.filter((r) => r.to === table.id && r.kind !== 'n-m' && r.from !== table.id);

  for (const rel of incoming) {
    const parent = tableById.get(rel.from);
    if (!parent) continue;
    const parentPks = parent.fields.filter((f) => f.pk);
    if (parentPks.length === 0) continue;

    const childCols: string[] = [];
    const parentCols: string[] = [];
    const extraColumns: Field[] = [];

    for (const pk of parentPks) {
      const candidatePrefixed = pk.name.toLowerCase().startsWith(parent.name.toLowerCase())
        ? pk.name
        : `${parent.name}_${pk.name}`;
      // Check if the child table already explicitly defines a matching FK field
      const match =
        existingFieldMap.get(candidatePrefixed.toLowerCase()) ??
        (pk.name.toLowerCase() !== 'id' ? existingFieldMap.get(pk.name.toLowerCase()) : undefined);

      if (match) {
        childCols.push(match.name);
        parentCols.push(pk.name);
      } else {
        let colName = candidatePrefixed;
        let idx = 2;
        while (existingFieldMap.has(colName.toLowerCase())) {
          colName = `${candidatePrefixed}_${idx++}`;
        }
        const synthetic: Field = {
          id: `fk_${rel.id}_${pk.id}`,
          name: colName,
          type: pk.type,
          pk: false,
          required: rel.required,
          unique: rel.kind === '1-1',
        };
        existingFieldMap.set(colName.toLowerCase(), synthetic);
        extraColumns.push(synthetic);
        childCols.push(colName);
        parentCols.push(pk.name);
      }
    }

    specs.push({
      childCols,
      parentTable: parent,
      parentCols,
      unique: rel.kind === '1-1',
      required: rel.required,
      extraColumns,
    });
  }

  return specs;
}

/** Topological order: parent tables first so FOREIGN KEY references are always valid. */
function sortTablesByDependency(model: Model): Table[] {
  const tableById = new Map(model.tables.map((t) => [t.id, t]));
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();

  for (const t of model.tables) {
    inDegree.set(t.id, 0);
    children.set(t.id, []);
  }

  const seenEdges = new Set<string>();
  for (const rel of model.relations) {
    if (rel.kind === 'n-m' || rel.from === rel.to) continue;
    if (!tableById.has(rel.from) || !tableById.has(rel.to)) continue;
    const edgeKey = `${rel.from}->${rel.to}`;
    if (seenEdges.has(edgeKey)) continue;
    seenEdges.add(edgeKey);
    children.get(rel.from)!.push(rel.to);
    inDegree.set(rel.to, (inDegree.get(rel.to) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const t of model.tables) {
    if ((inDegree.get(t.id) ?? 0) === 0) queue.push(t.id);
  }

  const ordered: Table[] = [];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    ordered.push(tableById.get(id)!);
    for (const nextId of children.get(id) ?? []) {
      const deg = (inDegree.get(nextId) ?? 1) - 1;
      inDegree.set(nextId, deg);
      if (deg <= 0 && !visited.has(nextId)) queue.push(nextId);
    }
  }

  // Append any remaining tables (e.g. mutual cycle) in declaration order
  for (const t of model.tables) {
    if (!visited.has(t.id)) ordered.push(t);
  }
  return ordered;
}

export function toSql(model: Model, dialect: 'sqlite' | 'mysql' = 'sqlite'): string {
  const tableById = new Map(model.tables.map((t) => [t.id, t]));
  const ordered = sortTablesByDependency(model);
  const blocks: string[] = [];

  if (dialect === 'sqlite') {
    blocks.push('PRAGMA foreign_keys = ON;');
  }

  const unresolvedNm = model.relations.filter((r) => r.kind === 'n-m');
  if (unresolvedNm.length > 0) {
    const notes = unresolvedNm.map((r) => {
      const a = tableById.get(r.from)?.name ?? r.from;
      const b = tableById.get(r.to)?.name ?? r.to;
      return `-- تنبيه: العلاقة N:M بين ${a} و${b} تحتاج إلى فك بجدول وسيط قبل التنفيذ.`;
    });
    blocks.push(notes.join('\n'));
  }

  for (const table of ordered) {
    const fkSpecs = resolveForeignKeysForTable(table, model, tableById);
    const allFields = [...table.fields, ...fkSpecs.flatMap((s) => s.extraColumns)];
    const pkFields = table.fields.filter((f) => f.pk);
    const lines: string[] = [];

    for (const f of allFields) {
      const parts = [`  ${quoteId(f.name, dialect)} ${sqlType(f.type, dialect)}`];
      if (f.pk && pkFields.length === 1) {
        parts.push('PRIMARY KEY');
      } else {
        if (f.required || f.pk) parts.push('NOT NULL');
        if (f.unique) parts.push('UNIQUE');
      }
      lines.push(parts.join(' '));
    }

    if (pkFields.length > 1) {
      const pkCols = pkFields.map((f) => quoteId(f.name, dialect)).join(', ');
      lines.push(`  PRIMARY KEY (${pkCols})`);
    }

    for (const fk of fkSpecs) {
      const childCols = fk.childCols.map((c) => quoteId(c, dialect)).join(', ');
      const parentCols = fk.parentCols.map((c) => quoteId(c, dialect)).join(', ');
      lines.push(
        `  FOREIGN KEY (${childCols}) REFERENCES ${quoteId(fk.parentTable.name, dialect)} (${parentCols})`,
      );
    }

    const suffix = dialect === 'mysql' ? ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;' : ');';
    blocks.push(`CREATE TABLE ${quoteId(table.name, dialect)} (\n${lines.join(',\n')}\n${suffix}`);
  }

  return blocks.join('\n\n');
}

export function buildDataDictionary(model: Model): DataDictionaryEntry[] {
  const tableById = new Map(model.tables.map((t) => [t.id, t]));
  const entries: DataDictionaryEntry[] = [];

  for (const t of model.tables) {
    const fkSpecs = resolveForeignKeysForTable(t, model, tableById);
    const fkLookup = new Map<string, string>();
    for (const spec of fkSpecs) {
      spec.childCols.forEach((col, i) => {
        fkLookup.set(col.toLowerCase(), `${spec.parentTable.name}.${spec.parentCols[i]}`);
      });
    }

    const allFields = [...t.fields, ...fkSpecs.flatMap((s) => s.extraColumns)];
    for (const f of allFields) {
      const ref = fkLookup.get(f.name.toLowerCase());
      const keys: string[] = [];
      if (f.pk) keys.push('PK');
      if (ref) keys.push('FK');
      entries.push({
        table: t.name,
        field: f.name,
        type: f.type,
        key: keys.length ? keys.join(' / ') : '—',
        required: f.required || f.pk ? 'نعم' : 'لا',
        unique: f.unique || f.pk ? 'نعم' : 'لا',
        notes: ref ? `مفتاح أجنبي يشير إلى ${ref}` : f.pk ? 'مفتاح أساسي للجدول' : 'حقل بيانات',
      });
    }
  }
  return entries;
}

/* ========================= 3 Sample Models ========================= */

export const sampleModels: SampleErdModel[] = [
  {
    id: 'school-library',
    title: 'مكتبة المدرسة',
    description: 'الطلبة، الكتب، وسجل الإعارات بعلاقات واحد إلى متعدد (1:N).',
    model: {
      tables: [
        {
          id: 't_students',
          name: 'students',
          x: 40,
          y: 50,
          fields: [
            { id: 'f1', name: 'student_id', type: 'INT', pk: true, required: true, unique: true },
            { id: 'f2', name: 'full_name', type: 'VARCHAR', pk: false, required: true, unique: false },
            { id: 'f3', name: 'grade_level', type: 'VARCHAR', pk: false, required: true, unique: false },
            { id: 'f4', name: 'email', type: 'VARCHAR', pk: false, required: false, unique: true },
          ],
        },
        {
          id: 't_books',
          name: 'books',
          x: 520,
          y: 50,
          fields: [
            { id: 'f5', name: 'book_id', type: 'INT', pk: true, required: true, unique: true },
            { id: 'f6', name: 'isbn', type: 'VARCHAR', pk: false, required: true, unique: true },
            { id: 'f7', name: 'title', type: 'VARCHAR', pk: false, required: true, unique: false },
            { id: 'f8', name: 'author', type: 'VARCHAR', pk: false, required: true, unique: false },
          ],
        },
        {
          id: 't_loans',
          name: 'loans',
          x: 280,
          y: 250,
          fields: [
            { id: 'f9', name: 'loan_id', type: 'INT', pk: true, required: true, unique: true },
            { id: 'f10', name: 'loan_date', type: 'DATE', pk: false, required: true, unique: false },
            { id: 'f11', name: 'due_date', type: 'DATE', pk: false, required: true, unique: false },
            { id: 'f12', name: 'returned', type: 'BOOLEAN', pk: false, required: true, unique: false },
          ],
        },
      ],
      relations: [
        { id: 'r1', from: 't_students', to: 't_loans', kind: '1-n', required: true },
        { id: 'r2', from: 't_books', to: 't_loans', kind: '1-n', required: true },
      ],
    },
  },
  {
    id: 'clinic',
    title: 'عيادة طبية',
    description: 'المرضى والأطباء والمواعيد والوصفات الطبية.',
    model: {
      tables: [
        {
          id: 't_patients',
          name: 'patients',
          x: 40,
          y: 45,
          fields: [
            { id: 'c1', name: 'patient_id', type: 'INT', pk: true, required: true, unique: true },
            { id: 'c2', name: 'full_name', type: 'VARCHAR', pk: false, required: true, unique: false },
            { id: 'c3', name: 'birth_date', type: 'DATE', pk: false, required: true, unique: false },
            { id: 'c4', name: 'phone', type: 'VARCHAR', pk: false, required: true, unique: false },
          ],
        },
        {
          id: 't_doctors',
          name: 'doctors',
          x: 520,
          y: 45,
          fields: [
            { id: 'c5', name: 'doctor_id', type: 'INT', pk: true, required: true, unique: true },
            { id: 'c6', name: 'doctor_name', type: 'VARCHAR', pk: false, required: true, unique: false },
            { id: 'c7', name: 'specialty', type: 'VARCHAR', pk: false, required: true, unique: false },
          ],
        },
        {
          id: 't_appointments',
          name: 'appointments',
          x: 280,
          y: 235,
          fields: [
            { id: 'c8', name: 'appointment_id', type: 'INT', pk: true, required: true, unique: true },
            { id: 'c9', name: 'visit_date', type: 'DATE', pk: false, required: true, unique: false },
            { id: 'c10', name: 'diagnosis', type: 'TEXT', pk: false, required: false, unique: false },
          ],
        },
      ],
      relations: [
        { id: 'cr1', from: 't_patients', to: 't_appointments', kind: '1-n', required: true },
        { id: 'cr2', from: 't_doctors', to: 't_appointments', kind: '1-n', required: true },
      ],
    },
  },
  {
    id: 'ecommerce',
    title: 'متجر إلكتروني',
    description: 'العملاء والطلبات والمنتجات — يتضمن علاقة N:M جاهزة للتجربة وفكها بجدول وسيط.',
    model: {
      tables: [
        {
          id: 't_customers',
          name: 'customers',
          x: 40,
          y: 55,
          fields: [
            { id: 'e1', name: 'customer_id', type: 'INT', pk: true, required: true, unique: true },
            { id: 'e2', name: 'customer_name', type: 'VARCHAR', pk: false, required: true, unique: false },
            { id: 'e3', name: 'email', type: 'VARCHAR', pk: false, required: true, unique: true },
          ],
        },
        {
          id: 't_orders',
          name: 'orders',
          x: 285,
          y: 55,
          fields: [
            { id: 'e4', name: 'order_id', type: 'INT', pk: true, required: true, unique: true },
            { id: 'e5', name: 'order_date', type: 'DATE', pk: false, required: true, unique: false },
            { id: 'e6', name: 'total_jod', type: 'DECIMAL', pk: false, required: true, unique: false },
          ],
        },
        {
          id: 't_products',
          name: 'products',
          x: 530,
          y: 55,
          fields: [
            { id: 'e7', name: 'product_id', type: 'INT', pk: true, required: true, unique: true },
            { id: 'e8', name: 'product_name', type: 'VARCHAR', pk: false, required: true, unique: false },
            { id: 'e9', name: 'price_jod', type: 'DECIMAL', pk: false, required: true, unique: false },
          ],
        },
      ],
      relations: [
        { id: 'er1', from: 't_customers', to: 't_orders', kind: '1-n', required: true },
        { id: 'er2', from: 't_orders', to: 't_products', kind: 'n-m', required: true },
      ],
    },
  },
];
