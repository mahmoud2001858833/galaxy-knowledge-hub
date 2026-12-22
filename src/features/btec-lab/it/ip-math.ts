/**
 * Pure IPv4/IPv6 subnetting, VLSM, and practice question generator.
 * No React and no `@/` imports so scripts can test this module directly.
 */

export type IpClass = 'A' | 'B' | 'C' | 'D' | 'E';
export type IpScope = 'private' | 'loopback' | 'link-local' | 'multicast' | 'public' | 'reserved';

export interface SubnetInfo {
  network: string;
  broadcast: string;
  first: string;
  last: string;
  hosts: number;
  total: number;
  mask: string;
  wildcard: string;
  class: IpClass;
  scope: IpScope;
}

export interface SplitSubnet extends SubnetInfo {
  index: number;
  prefix: number;
}

export interface VlsmNeed {
  name: string;
  hosts: number;
}

export interface VlsmRow extends VlsmNeed {
  id: string;
}

export const DEFAULT_SCHOOL_VLSM: { network: string; prefix: number; rows: VlsmRow[] } = {
  network: '192.168.10.0',
  prefix: 24,
  rows: [
    { id: 'd1', name: 'شبكة الواي فاي للطلبة', hosts: 100 },
    { id: 'd2', name: 'مختبر الحاسوب', hosts: 50 },
    { id: 'd3', name: 'أجهزة المعلمين', hosts: 25 },
    { id: 'd4', name: 'الإدارة والمحاسبة', hosts: 12 },
    { id: 'd5', name: 'ربط الموجّهين (WAN)', hosts: 2 },
  ],
};

export interface VlsmBlock extends SubnetInfo {
  name: string;
  requestedHosts: number;
  prefix: number;
  wastedHosts: number;
  startOffset: number;
  size: number;
}

export interface VlsmResult {
  ok: boolean;
  message?: string;
  blocks: VlsmBlock[];
  totalSpace?: number;
  usedSpace?: number;
}

export interface CommonPort {
  port: string;
  protocol: 'TCP' | 'UDP' | 'TCP/UDP';
  service: string;
  arabicName: string;
  description: string;
  encrypted: boolean;
}

export type IpQuestionKind = 'network' | 'broadcast' | 'hosts' | 'mask' | 'same-subnet' | 'first-last';
export type IpQuestionLevel = 1 | 2 | 3;

export interface IpQuestion {
  id: string;
  seed: number;
  level: IpQuestionLevel;
  kind: IpQuestionKind;
  prompt: string;
  code: string;
  inputType: 'text' | 'choice';
  choices?: string[];
  placeholder?: string;
  answer: string;
  hint: string;
  steps: string[];
}

export const COMMON_PORTS: readonly CommonPort[] = [
  { port: '20/21', protocol: 'TCP', service: 'FTP', arabicName: 'نقل الملفات', description: 'المنفذ 21 لأوامر التحكم والمنفذ 20 لنقل البيانات بين العميل والخادم.', encrypted: false },
  { port: '22', protocol: 'TCP', service: 'SSH', arabicName: 'الصدفة الآمنة', description: 'إدارة الأجهزة والخوادم عن بعد عبر اتصال مشفر بالكامل.', encrypted: true },
  { port: '25', protocol: 'TCP', service: 'SMTP', arabicName: 'إرسال البريد الإلكتروني', description: 'نقل رسائل البريد الإلكتروني بين خوادم البريد.', encrypted: false },
  { port: '53', protocol: 'TCP/UDP', service: 'DNS', arabicName: 'نظام أسماء النطاقات', description: 'ترجمة أسماء المواقع إلى عناوين IP رقمية (UDP للاستعلامات وTCP لنقل المناطق).', encrypted: false },
  { port: '67/68', protocol: 'UDP', service: 'DHCP', arabicName: 'توزيع العناوين التلقائي', description: 'المنفذ 67 للخادم والمنفذ 68 للعميل لتوزيع عناوين IP والأقنعة والبوابات تلقائيا.', encrypted: false },
  { port: '80', protocol: 'TCP', service: 'HTTP', arabicName: 'تصفح الويب غير المشفر', description: 'نقل صفحات الويب بنص واضح دون تشفير.', encrypted: false },
  { port: '110', protocol: 'TCP', service: 'POP3', arabicName: 'استلام البريد (نسخة محلية)', description: 'تنزيل رسائل البريد الإلكتروني من الخادم إلى جهاز المستخدم.', encrypted: false },
  { port: '143', protocol: 'TCP', service: 'IMAP', arabicName: 'مزامنة البريد الإلكتروني', description: 'قراءة رسائل البريد ومزامنة المجلدات مباشرة على الخادم.', encrypted: false },
  { port: '443', protocol: 'TCP', service: 'HTTPS', arabicName: 'تصفح الويب الآمن', description: 'نقل صفحات الويب عبر طبقة التشفير TLS لحماية البيانات.', encrypted: true },
  { port: '3389', protocol: 'TCP/UDP', service: 'RDP', arabicName: 'سطح المكتب البعيد', description: 'الاتصال بواجهة سطح مكتب جهاز آخر والتحكم به عن بعد.', encrypted: true },
];

export const SCOPE_LABELS: Record<IpScope, string> = {
  private: 'خاص (Private)',
  loopback: 'إرجاع محلي (Loopback)',
  'link-local': 'محلي للرابط (Link-Local)',
  multicast: 'بث متعدد (Multicast)',
  public: 'عام (Public)',
  reserved: 'محجوز (Reserved)',
};

const OCTET_RE = /^(0|[1-9][0-9]{0,2})$/;

/** Strict IPv4 parser: rejects spaces, leading zeros, and values outside 0..255. */
export function parseIp(s: string): number | null {
  if (typeof s !== 'string' || s.length < 7 || s.length > 15 || /\s/.test(s)) return null;
  const parts = s.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (let i = 0; i < 4; i++) {
    const part = parts[i];
    if (!OCTET_RE.test(part)) return null;
    const num = Number(part);
    if (num < 0 || num > 255) return null;
    value = ((value << 8) | num) >>> 0;
  }
  return value >>> 0;
}

/** Formats an unsigned 32-bit integer as dotted-decimal IPv4. */
export function formatIp(n: number): string {
  const u = n >>> 0;
  return `${(u >>> 24) & 255}.${(u >>> 16) & 255}.${(u >>> 8) & 255}.${u & 255}`;
}

/** Converts a CIDR prefix length (0..32) into a 32-bit unsigned subnet mask. */
export function maskFromPrefix(p: number): number {
  if (!Number.isInteger(p) || p < 0 || p > 32) {
    throw new RangeError(`Invalid prefix length: ${p}`);
  }
  if (p === 0) return 0;
  if (p === 32) return 0xffffffff >>> 0;
  return (0xffffffff << (32 - p)) >>> 0;
}

/** Converts a contiguous dotted-decimal subnet mask into its CIDR prefix length, or null if invalid. */
export function prefixFromMask(s: string): number | null {
  const parsed = parseIp(s);
  if (parsed === null) return null;
  const m = parsed >>> 0;
  if (m === 0) return 0;
  const inv = (~m) >>> 0;
  // Valid mask has inv of form 2^k - 1 -> inv & (inv + 1) === 0 (note inv < 0xffffffff because m !== 0)
  if (((inv & ((inv + 1) >>> 0)) >>> 0) !== 0) return null;
  let bits = 0;
  let cur = m;
  while ((cur & 0x80000000) !== 0) {
    bits += 1;
    cur = (cur << 1) >>> 0;
  }
  return bits;
}

/** Formats a 32-bit unsigned integer as four dot-separated 8-bit binary octets. */
export function toBinary(n: number): string {
  const u = n >>> 0;
  return [24, 16, 8, 0]
    .map((shift) => ((u >>> shift) & 255).toString(2).padStart(8, '0'))
    .join('.');
}

function classifyIp(ipNum: number): IpClass {
  const first = (ipNum >>> 24) & 255;
  if (first <= 127) return 'A';
  if (first <= 191) return 'B';
  if (first <= 223) return 'C';
  if (first <= 239) return 'D';
  return 'E';
}

function scopeOfIp(ipNum: number): IpScope {
  const o1 = (ipNum >>> 24) & 255;
  const o2 = (ipNum >>> 16) & 255;
  const o3 = (ipNum >>> 8) & 255;
  if (o1 === 10) return 'private';
  if (o1 === 172 && o2 >= 16 && o2 <= 31) return 'private';
  if (o1 === 192 && o2 === 168) return 'private';
  if (o1 === 127) return 'loopback';
  if (o1 === 169 && o2 === 254) return 'link-local';
  if (o1 >= 224 && o1 <= 239) return 'multicast';
  if (
    o1 === 0 ||
    (o1 === 100 && o2 >= 64 && o2 <= 127) ||
    (o1 === 192 && o2 === 0 && (o3 === 0 || o3 === 2)) ||
    (o1 === 198 && (o2 === 18 || o2 === 19)) ||
    (o1 === 198 && o2 === 51 && o3 === 100) ||
    (o1 === 203 && o2 === 0 && o3 === 113) ||
    o1 >= 240
  ) {
    return 'reserved';
  }
  return 'public';
}

/** Computes full subnet details for an IPv4 address and CIDR prefix (handles /31 and /32 per RFC 3021). */
export function subnet(ip: string, prefix: number): SubnetInfo {
  const ipNum = parseIp(ip);
  if (ipNum === null) {
    throw new Error(`Invalid IPv4 address: ${ip}`);
  }
  const maskNum = maskFromPrefix(prefix);
  const wildcardNum = (~maskNum) >>> 0;
  const networkNum = (ipNum & maskNum) >>> 0;
  const broadcastNum = (networkNum | wildcardNum) >>> 0;
  const total = Math.pow(2, 32 - prefix);

  let hosts: number;
  let firstNum: number;
  let lastNum: number;

  if (prefix === 32) {
    hosts = 1;
    firstNum = networkNum;
    lastNum = networkNum;
  } else if (prefix === 31) {
    hosts = 2;
    firstNum = networkNum;
    lastNum = broadcastNum;
  } else {
    hosts = total - 2;
    firstNum = (networkNum + 1) >>> 0;
    lastNum = (broadcastNum - 1) >>> 0;
  }

  return {
    network: formatIp(networkNum),
    broadcast: formatIp(broadcastNum),
    first: formatIp(firstNum),
    last: formatIp(lastNum),
    hosts,
    total,
    mask: formatIp(maskNum),
    wildcard: formatIp(wildcardNum),
    class: classifyIp(ipNum),
    scope: scopeOfIp(ipNum),
  };
}

/** Splits a network/prefix into equal subnets (rounds count up to a power of 2). */
export function split(network: string, prefix: number, count: number): SplitSubnet[] {
  const ipNum = parseIp(network);
  if (ipNum === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) return [];
  if (!Number.isInteger(count) || count < 1) return [];

  const borrow = Math.ceil(Math.log2(count));
  const newPrefix = prefix + borrow;
  if (newPrefix > 32) return [];

  const actualCount = Math.pow(2, borrow);
  if (actualCount > 512) return [];

  const baseMask = maskFromPrefix(prefix);
  const baseNet = (ipNum & baseMask) >>> 0;
  const step = Math.pow(2, 32 - newPrefix);

  const result: SplitSubnet[] = [];
  for (let i = 0; i < actualCount; i++) {
    const netNum = (baseNet + i * step) >>> 0;
    const info = subnet(formatIp(netNum), newPrefix);
    result.push({ ...info, index: i + 1, prefix: newPrefix });
  }
  return result;
}

/** Variable Length Subnet Masking (VLSM): allocates largest departments first inside network/prefix. */
export function vlsm(network: string, prefix: number, needs: VlsmNeed[]): VlsmResult {
  const ipNum = parseIp(network);
  if (ipNum === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 30) {
    return { ok: false, message: 'تحقق من عنوان الشبكة الأصلية وطول البادئة (بين 0 و30).', blocks: [] };
  }
  if (!Array.isArray(needs) || needs.length === 0) {
    return { ok: false, message: 'أضف قسما واحدا على الأقل لتوزيع العناوين.', blocks: [] };
  }
  for (const n of needs) {
    if (!Number.isFinite(n.hosts) || n.hosts < 1 || !Number.isInteger(n.hosts)) {
      return { ok: false, message: `عدد المضيفين للقسم «${n.name || 'دون اسم'}» يجب أن يكون عددا صحيحا أكبر من الصفر.`, blocks: [] };
    }
  }

  const baseMask = maskFromPrefix(prefix);
  const baseNet = (ipNum & baseMask) >>> 0;
  const totalSpace = Math.pow(2, 32 - prefix);
  const baseEnd = baseNet + totalSpace - 1;

  const sorted = needs
    .map((n, idx) => ({ name: n.name.trim() || `قسم ${idx + 1}`, hosts: n.hosts, idx }))
    .sort((a, b) => (b.hosts !== a.hosts ? b.hosts - a.hosts : a.idx - b.idx));

  let cursor = baseNet;
  const blocks: VlsmBlock[] = [];
  let usedSpace = 0;

  for (const item of sorted) {
    let hostBits = 2;
    while (Math.pow(2, hostBits) - 2 < item.hosts && hostBits < 32) {
      hostBits += 1;
    }
    const subPrefix = 32 - hostBits;
    const size = Math.pow(2, hostBits);

    if (subPrefix < prefix) {
      return {
        ok: false,
        message: `القسم «${item.name}» يحتاج إلى ${item.hosts} مضيفا (${size} عنوانا)، وهو أكبر من كامل الشبكة الأصلية (/${prefix}).`,
        blocks: [],
        totalSpace,
        usedSpace,
      };
    }

    // Align cursor to block size boundary
    const rem = (cursor - baseNet) % size;
    if (rem !== 0) cursor += size - rem;

    if (cursor + size - 1 > baseEnd) {
      return {
        ok: false,
        message: `المساحة المتبقية لا تكفي للقسم «${item.name}» (${item.hosts} مضيفا). جرب بادئة أصغر مثل /${Math.max(8, prefix - 1)}.`,
        blocks: [],
        totalSpace,
        usedSpace,
      };
    }

    const info = subnet(formatIp(cursor >>> 0), subPrefix);
    blocks.push({
      ...info,
      name: item.name,
      requestedHosts: item.hosts,
      prefix: subPrefix,
      wastedHosts: info.hosts - item.hosts,
      startOffset: cursor - baseNet,
      size,
    });
    cursor += size;
    usedSpace += size;
  }

  return { ok: true, blocks, totalSpace, usedSpace };
}

/** Parses an IPv6 address (including :: and optional IPv4 tail) into 8 unsigned 16-bit numbers, or null. */
function parseIpv6Groups(raw: string): number[] | null {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s || /\s/.test(s)) return null;

  // Reject more than one '::' or ':::'
  if (s.includes(':::')) return null;
  const doubleColonParts = s.split('::');
  if (doubleColonParts.length > 2) return null;

  const parseSegmentList = (part: string, allowIpv4Tail: boolean): number[] | null => {
    if (part === '') return [];
    const tokens = part.split(':');
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!tok) return null;
      if (allowIpv4Tail && i === tokens.length - 1 && tok.includes('.')) {
        const ipv4 = parseIp(tok);
        if (ipv4 === null) return null;
        out.push((ipv4 >>> 16) & 0xffff, ipv4 & 0xffff);
      } else {
        if (!/^[0-9a-fA-F]{1,4}$/.test(tok)) return null;
        out.push(parseInt(tok, 16));
      }
    }
    return out;
  };

  if (doubleColonParts.length === 1) {
    const groups = parseSegmentList(doubleColonParts[0], true);
    if (!groups || groups.length !== 8) return null;
    return groups;
  }

  const left = parseSegmentList(doubleColonParts[0], false);
  const right = parseSegmentList(doubleColonParts[1], true);
  if (!left || !right) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...Array<number>(missing).fill(0), ...right];
}

/** Expands a valid IPv6 address to 8 lowercase 4-hex-digit groups. Returns null if invalid. */
export function expandIpv6(s: string): string | null {
  const groups = parseIpv6Groups(s);
  if (!groups) return null;
  return groups.map((g) => g.toString(16).padStart(4, '0')).join(':');
}

/** Compresses a valid IPv6 address strictly following RFC 5952. Returns null if invalid. */
export function compressIpv6(s: string): string | null {
  const groups = parseIpv6Groups(s);
  if (!groups) return null;

  // Find longest consecutive run of 0s with length >= 2 (first wins on tie per RFC 5952 §4.2.3)
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;

  for (let i = 0; i < 8; i++) {
    if (groups[i] === 0) {
      if (curStart === -1) curStart = i;
      curLen += 1;
      if (curLen > bestLen) {
        bestLen = curLen;
        bestStart = curStart;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }

  const hex = groups.map((g) => g.toString(16));
  if (bestLen < 2) {
    return hex.join(':');
  }

  const left = hex.slice(0, bestStart).join(':');
  const right = hex.slice(bestStart + bestLen).join(':');
  if (!left && !right) return '::';
  if (!left) return `::${right}`;
  if (!right) return `${left}::`;
  return `${left}::${right}`;
}

/** Deterministic PRNG (Mulberry32) for pure practice question generation. */
function mulberry32(seed: number): () => number {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

const QUESTION_KINDS: readonly IpQuestionKind[] = [
  'network',
  'broadcast',
  'hosts',
  'mask',
  'same-subnet',
  'first-last',
];

/** Pure deterministic practice question generator: 6 question kinds across 3 difficulty levels. */
export function makeQuestion(seed: number, level: IpQuestionLevel = 1, fixedKind?: IpQuestionKind): IpQuestion {
  const normalizedLevel: IpQuestionLevel = level === 1 || level === 2 || level === 3 ? level : 1;
  const rng = mulberry32(((seed * 2654435761) ^ (normalizedLevel * 97)) >>> 0);
  const kind = fixedKind ?? QUESTION_KINDS[Math.abs(seed) % QUESTION_KINDS.length];

  const prefixesByLevel: Record<IpQuestionLevel, readonly number[]> = {
    1: [8, 16, 24],
    2: [25, 26, 27, 28, 29, 30],
    3: [18, 19, 20, 21, 22, 23, 25, 27, 30, 31],
  };

  const prefix = pick(rng, prefixesByLevel[normalizedLevel]);
  const baseFamily = pick(rng, [
    [192, 168],
    [10, randInt(rng, 0, 50)],
    [172, randInt(rng, 16, 31)],
  ] as const);
  const o3 = randInt(rng, 1, 220);
  const o4 = randInt(rng, 1, 250);
  const ip = `${baseFamily[0]}.${baseFamily[1]}.${o3}.${o4}`;
  const info = subnet(ip, prefix);
  const ipNum = parseIp(ip)!;
  const maskNum = maskFromPrefix(prefix);
  const hostBits = 32 - prefix;
  const id = `ip-q-l${normalizedLevel}-${kind}-${seed}`;

  if (kind === 'network') {
    return {
      id,
      seed,
      level: normalizedLevel,
      kind,
      prompt: 'ما عنوان الشبكة (Network Address) لهذا العنوان؟',
      code: `${ip}/${prefix}`,
      inputType: 'text',
      placeholder: 'مثال: 192.168.1.0',
      answer: info.network,
      hint: `القناع هو ${info.mask}؛ صفّر بتّات المضيف (${hostBits} بت).`,
      steps: [
        `القناع الموافق للبادئة /${prefix} هو ${info.mask}.`,
        `نجري عملية AND الثنائية بين العنوان ${ip} والقناع ${info.mask}.`,
        `العنوان بالثنائي: ${toBinary(ipNum)}`,
        `القناع بالثنائي: ${toBinary(maskNum)}`,
        `الناتج (عنوان الشبكة): ${info.network}`,
      ],
    };
  }

  if (kind === 'broadcast') {
    return {
      id,
      seed,
      level: normalizedLevel,
      kind,
      prompt: 'ما عنوان البث (Broadcast Address) لهذه الشبكة؟',
      code: `${ip}/${prefix}`,
      inputType: 'text',
      placeholder: 'مثال: 192.168.1.255',
      answer: info.broadcast,
      hint: `ابدأ من عنوان الشبكة ${info.network} واجعل جميع بتّات المضيف (${hostBits} بت) تساوي 1.`,
      steps: [
        `أولا نجد عنوان الشبكة: ${info.network} وحجم الكتلة = 2^${hostBits} = ${info.total}.`,
        `القناع المعكوس (Wildcard) هو ${info.wildcard}.`,
        `نضيف القناع المعكوس إلى عنوان الشبكة (عملية OR) فنحصل على عنوان البث: ${info.broadcast}.`,
      ],
    };
  }

  if (kind === 'hosts') {
    const hostsPrefix = normalizedLevel === 1
      ? pick(rng, [24, 25, 26, 30])
      : normalizedLevel === 2
        ? pick(rng, [25, 26, 27, 28, 29, 30])
        : pick(rng, [20, 21, 22, 23, 27, 29, 31, 32]);
    const hInfo = subnet(ip, hostsPrefix);
    const hBits = 32 - hostsPrefix;
    const rule = hostsPrefix === 32
      ? 'في /32 يوجد عنوان واحد فقط لمضيف واحد.'
      : hostsPrefix === 31
        ? 'في /31 (روابط نقطة إلى نقطة RFC 3021) يوجد مضيفان صالحان.'
        : `نحسب 2^${hBits} − 2 = ${hInfo.total} − 2 = ${hInfo.hosts} (نطرح عنوان الشبكة وعنوان البث).`;
    return {
      id,
      seed,
      level: normalizedLevel,
      kind,
      prompt: 'كم عدد المضيفين الصالحين (Usable Hosts) في شبكة بهذه البادئة؟',
      code: `/${hostsPrefix} (${hInfo.mask})`,
      inputType: 'text',
      placeholder: 'أدخل رقما صحيحا',
      answer: String(hInfo.hosts),
      hint: `عدد بتّات المضيف هو 32 − ${hostsPrefix} = ${hBits}.`,
      steps: [
        `عدد بتّات المضيف = 32 − ${hostsPrefix} = ${hBits}.`,
        `إجمالي العناوين = 2^${hBits} = ${hInfo.total}.`,
        rule,
      ],
    };
  }

  if (kind === 'mask') {
    return {
      id,
      seed,
      level: normalizedLevel,
      kind,
      prompt: 'ما قناع الشبكة العشري (Subnet Mask) المقابل لهذه البادئة؟',
      code: `/${prefix}`,
      inputType: 'text',
      placeholder: 'مثال: 255.255.255.0',
      answer: info.mask,
      hint: `ضع ${prefix} بت بقيمة 1 من اليسار والباقي أصفار، ثم حوّل كل ثماني (Octet) إلى عشري.`,
      steps: [
        `البادئة /${prefix} تعني ${prefix} بت للشبكة بقيمة 1 و${hostBits} بت للمضيف بقيمة 0.`,
        `التمثيل الثنائي للقناع: ${toBinary(maskNum)}`,
        `بعد تحويل كل 8 بتّات إلى النظام العشري نحصل على: ${info.mask}.`,
      ],
    };
  }

  if (kind === 'same-subnet') {
    const makeSame = rng() < 0.5;
    const netNum = parseIp(info.network)!;
    const step = Math.pow(2, hostBits);
    const maxOffset = Math.max(1, Math.min(step - 1, 250));
    const offset1 = randInt(rng, 1, Math.max(1, maxOffset - 1));
    const ip1Num = (netNum + offset1) >>> 0;
    let ip2Num: number;
    if (makeSame) {
      let offset2 = randInt(rng, 1, Math.max(1, maxOffset - 1));
      if (offset2 === offset1 && maxOffset > 2) offset2 = offset1 === 1 ? 2 : offset1 - 1;
      ip2Num = (netNum + offset2) >>> 0;
    } else {
      const shift = Math.min(step, 1 << 24);
      ip2Num = (ip1Num + shift) >>> 0;
    }
    const ip1 = formatIp(ip1Num);
    const ip2 = formatIp(ip2Num);
    const net1 = subnet(ip1, prefix).network;
    const net2 = subnet(ip2, prefix).network;
    const isSame = net1 === net2;

    return {
      id,
      seed,
      level: normalizedLevel,
      kind,
      prompt: 'هل ينتمي العنوانان التاليان إلى الشبكة الفرعية نفسها؟',
      code: `${ip1} و ${ip2} (قناع /${prefix})`,
      inputType: 'choice',
      choices: ['نعم', 'لا'],
      answer: isSame ? 'نعم' : 'لا',
      hint: `احسب عنوان الشبكة لكل من العنوانين باستخدام القناع ${info.mask} وقارنهما.`,
      steps: [
        `القناع هو ${info.mask} (/${prefix}).`,
        `عنوان شبكة الجهاز الأول (${ip1}) هو ${net1}.`,
        `عنوان شبكة الجهاز الثاني (${ip2}) هو ${net2}.`,
        isSame ? 'العنوانان لهما عنوان الشبكة نفسه، إذن هما في الشبكة الفرعية نفسها (نعم).' : 'عنوانا الشبكة مختلفان، إذن هما في شبكتين فرعيتين مختلفتين (لا).',
      ],
    };
  }

  // kind === 'first-last'
  const askFirst = rng() < 0.5;
  return {
    id,
    seed,
    level: normalizedLevel,
    kind,
    prompt: askFirst
      ? 'ما أول عنوان مضيف صالح (First Usable Host) في هذه الشبكة؟'
      : 'ما آخر عنوان مضيف صالح (Last Usable Host) في هذه الشبكة؟',
    code: `${ip}/${prefix}`,
    inputType: 'text',
    placeholder: 'مثال: 192.168.1.1',
    answer: askFirst ? info.first : info.last,
    hint: askFirst
      ? `أول مضيف صالح يأتي مباشرة بعد عنوان الشبكة ${info.network}${prefix >= 31 ? ' (في /31 و/32 يبدأ من عنوان الشبكة نفسه)' : ''}.`
      : `آخر مضيف صالح يسبق مباشرة عنوان البث ${info.broadcast}${prefix >= 31 ? ' (في /31 و/32 يساوي آخر عنوان في الكتلة)' : ''}.`,
    steps: [
      `عنوان الشبكة: ${info.network}، وعنوان البث: ${info.broadcast}.`,
      prefix >= 31
        ? `في البادئة /${prefix} تستخدم العناوين دون حجز عنوان شبكة وبث منفصلين.`
        : `نطاق المضيفين الصالحين يبدأ من عنوان الشبكة + 1 (${info.first}) وينتهي عند عنوان البث − 1 (${info.last}).`,
      `الإجابة: ${askFirst ? info.first : info.last}.`,
    ],
  };
}
