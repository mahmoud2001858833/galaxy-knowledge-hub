/**
 * Pure visual network simulator: devices, links, L2/L3 ping & routing, DHCP, audit, topologies, and unit costs.
 * No React and no `@/` imports so scripts can test this module directly.
 */

import { formatIp, maskFromPrefix, parseIp, prefixFromMask } from './ip-math';

export type DeviceKind =
  | 'pc'
  | 'laptop'
  | 'phone'
  | 'server'
  | 'printer'
  | 'switch'
  | 'router'
  | 'ap'
  | 'firewall'
  | 'cloud';

export type LinkMedium = 'copper' | 'fibre' | 'wifi';
export type ServerService = 'web' | 'dns' | 'dhcp' | 'file';

export interface RouterInterface {
  ip: string;
  mask: string;
}

export interface FirewallRule {
  id: string;
  action: 'allow' | 'deny';
  src?: string;
  dst?: string;
  protocol?: 'icmp' | 'http' | 'any';
}

export interface Device {
  id: string;
  kind: DeviceKind;
  name: string;
  x: number;
  y: number;
  ip?: string;
  mask?: string;
  gateway?: string;
  on: boolean;
  interfaces?: RouterInterface[];
  services?: ServerService[];
  rules?: FirewallRule[];
  /** Applies to access points (ap); defaults to true unless explicitly false. */
  wifiEncrypted?: boolean;
}

export interface Link {
  id: string;
  a: string;
  b: string;
  medium: LinkMedium;
  up: boolean;
}

export interface Network {
  devices: Device[];
  links: Link[];
}

export interface PingStep {
  deviceId: string;
  text: string;
  layer?: string;
}

export interface PingResult {
  ok: boolean;
  path: string[];
  steps: PingStep[];
  reason?: string;
}

export interface AuditIssue {
  id: string;
  severity: 'error' | 'warning';
  kind: 'duplicate-ip' | 'no-gateway' | 'spof' | 'open-wifi' | 'bad-mask' | 'link-down';
  title: string;
  detail: string;
  deviceIds: string[];
}

export interface DhcpLease {
  deviceId: string;
  ip: string;
  mask: string;
  gateway?: string;
}

export interface DhcpResult {
  net: Network;
  assigned: DhcpLease[];
  message: string;
}

export type TopologyKind = 'star' | 'bus' | 'ring' | 'mesh' | 'tree' | 'hybrid';

export interface NetworkCost {
  cables: number;
  copper: number;
  fibre: number;
  wifi: number;
  ports: number;
  devices: number;
  totalUnits: number;
}

export interface TopologyMeta {
  id: TopologyKind;
  name: string;
  english: string;
  linkFormula: string;
  advantages: string;
  drawbacks: string;
}

export const TOPOLOGY_META: readonly TopologyMeta[] = [
  {
    id: 'star',
    name: 'نجمي',
    english: 'Star',
    linkFormula: 'n',
    advantages: 'عطل كابل طرفي لا يؤثر على بقية الأجهزة؛ سهل التركيب واكتشاف الأعطال.',
    drawbacks: 'المبدّل المركزي نقطة فشل واحدة، ويحتاج إلى كابلات أكثر من الخطي.',
  },
  {
    id: 'bus',
    name: 'خطي',
    english: 'Bus',
    linkFormula: 'n − 1',
    advantages: 'أقل عدد من الكابلات وتكلفة منخفضة للشبكات الصغيرة جدا.',
    drawbacks: 'انقطاع الكابل الرئيس يوقف الشبكة، وتكثر التصادمات مع زيادة الأجهزة.',
  },
  {
    id: 'ring',
    name: 'حلقي',
    english: 'Ring',
    linkFormula: 'n',
    advantages: 'توزيع منتظم لحركة البيانات دون جهاز مركزي؛ كابلات معتدلة.',
    drawbacks: 'انقطاع رابط واحد (في الحلقة الأحادية) أو توقف جهاز يضعف الاتصال أو يقطعه.',
  },
  {
    id: 'mesh',
    name: 'شبكي كامل',
    english: 'Full Mesh',
    linkFormula: 'n(n − 1) / 2',
    advantages: 'أعلى موثوقية وتسامح مع الأعطال؛ كل جهاز متصل مباشرة بكل جهاز آخر.',
    drawbacks: 'عدد الكابلات والمنافذ ينمو تربيعيا، مما يجعله مكلفا وصعب التوسعة.',
  },
  {
    id: 'tree',
    name: 'شجري',
    english: 'Tree',
    linkFormula: 'n + الفروع',
    advantages: 'تنظيم هرمي يناسب المباني والطوابق المتعددة مع سهولة التوسعة.',
    drawbacks: 'توقف المبدّل الجذري يعزل الفروع عن بعضها البعض.',
  },
  {
    id: 'hybrid',
    name: 'هجين',
    english: 'Hybrid',
    linkFormula: 'حسب الفروع',
    advantages: 'يجمع مزايا أكثر من طوبولوجيا (مثل نجمي + حلقي) ليناسب احتياجات المؤسسات.',
    drawbacks: 'أكثر تعقيدا في التصميم والإدارة واكتشاف الأعطال.',
  },
];

export const DEVICE_LABELS: Record<DeviceKind, { ar: string; en: string }> = {
  pc: { ar: 'حاسوب مكتبي', en: 'PC' },
  laptop: { ar: 'حاسوب محمول', en: 'Laptop' },
  phone: { ar: 'هاتف ذكي', en: 'Phone' },
  server: { ar: 'خادم', en: 'Server' },
  printer: { ar: 'طابعة شبكية', en: 'Printer' },
  switch: { ar: 'مبدّل', en: 'Switch' },
  router: { ar: 'موجّه', en: 'Router' },
  ap: { ar: 'نقطة وصول', en: 'AP' },
  firewall: { ar: 'جدار حماية', en: 'Firewall' },
  cloud: { ar: 'سحابة / إنترنت', en: 'Cloud' },
};

export function isHostKind(kind: DeviceKind): boolean {
  return kind === 'pc' || kind === 'laptop' || kind === 'phone' || kind === 'server' || kind === 'printer';
}

export function isL2Forwarder(kind: DeviceKind): boolean {
  return kind === 'switch' || kind === 'ap' || kind === 'firewall';
}

export function isL3Router(kind: DeviceKind): boolean {
  return kind === 'router' || kind === 'cloud';
}

function sameSubnet(ipA: string, maskA: string, ipB: string): boolean {
  const a = parseIp(ipA);
  const m = parseIp(maskA);
  const b = parseIp(ipB);
  if (a === null || m === null || b === null) return false;
  if (prefixFromMask(maskA) === null) return false;
  return ((a & m) >>> 0) === ((b & m) >>> 0);
}

function getAllIpEntries(net: Network): { device: Device; ip: string; mask?: string }[] {
  const entries: { device: Device; ip: string; mask?: string }[] = [];
  for (const d of net.devices) {
    if (d.ip && d.ip.trim()) {
      entries.push({ device: d, ip: d.ip.trim(), mask: d.mask?.trim() });
    }
    if (d.interfaces) {
      for (const iface of d.interfaces) {
        if (iface.ip && iface.ip.trim()) {
          entries.push({ device: d, ip: iface.ip.trim(), mask: iface.mask?.trim() });
        }
      }
    }
  }
  return entries;
}

function firewallBlocks(fw: Device, srcIp: string, dstIp: string): FirewallRule | null {
  if (fw.kind !== 'firewall' || !fw.rules || fw.rules.length === 0) return null;
  for (const rule of fw.rules) {
    const protoMatch = !rule.protocol || rule.protocol === 'any' || rule.protocol === 'icmp';
    if (!protoMatch) continue;
    const srcMatch = !rule.src || rule.src === 'any' || rule.src === '*' || rule.src === srcIp;
    const dstMatch = !rule.dst || rule.dst === 'any' || rule.dst === '*' || rule.dst === dstIp;
    if (srcMatch && dstMatch) {
      return rule.action === 'deny' ? rule : null;
    }
  }
  return null;
}

function buildAdjacency(net: Network, requireUp: boolean): Map<string, { neighbor: string; link: Link }[]> {
  const adj = new Map<string, { neighbor: string; link: Link }[]>();
  for (const d of net.devices) adj.set(d.id, []);
  for (const l of net.links) {
    if (requireUp && !l.up) continue;
    if (!adj.has(l.a) || !adj.has(l.b)) continue;
    adj.get(l.a)!.push({ neighbor: l.b, link: l });
    adj.get(l.b)!.push({ neighbor: l.a, link: l });
  }
  return adj;
}

interface L2SearchResult {
  found: boolean;
  path: string[];
  blockedByFirewall?: Device;
}

/** Loop-safe BFS across Layer 2 (switches, APs, firewalls) without crossing routers unless target is that router. */
function findL2Path(
  net: Network,
  startId: string,
  targetId: string,
  srcIp: string,
  dstIp: string,
  requireUpAndOn: boolean,
): L2SearchResult {
  const byId = new Map(net.devices.map((d) => [d.id, d]));
  const adj = buildAdjacency(net, requireUpAndOn);
  const visited = new Set<string>([startId]);
  const parent = new Map<string, string>();
  const queue: string[] = [startId];
  let blockedFw: { fw: Device; path: string[] } | null = null;

  const reconstruct = (endId: string): string[] => {
    const out: string[] = [];
    let cur: string | undefined = endId;
    while (cur !== undefined) {
      out.push(cur);
      cur = parent.get(cur);
    }
    return out.reverse();
  };

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === targetId) {
      return { found: true, path: reconstruct(cur) };
    }
    const curDev = byId.get(cur);
    // Do not transit through intermediate endpoints or routers at L2 (only startId or L2 forwarders)
    if (cur !== startId && curDev && !isL2Forwarder(curDev.kind)) {
      continue;
    }
    for (const edge of adj.get(cur) ?? []) {
      const nextId = edge.neighbor;
      if (visited.has(nextId)) continue;
      const nextDev = byId.get(nextId);
      if (!nextDev) continue;
      if (requireUpAndOn && nextId !== targetId && !nextDev.on) continue;

      if (requireUpAndOn && nextDev.kind === 'firewall' && firewallBlocks(nextDev, srcIp, dstIp)) {
        visited.add(nextId);
        parent.set(nextId, cur);
        if (!blockedFw) blockedFw = { fw: nextDev, path: reconstruct(nextId) };
        continue;
      }

      if (nextId === targetId || isL2Forwarder(nextDev.kind)) {
        visited.add(nextId);
        parent.set(nextId, cur);
        queue.push(nextId);
      }
    }
  }

  if (blockedFw) {
    return { found: false, path: blockedFw.path, blockedByFirewall: blockedFw.fw };
  }
  return { found: false, path: [] };
}

/** Diagnoses why an L2 path failed when links are down or switches/APs are powered off. */
function diagnoseBrokenL2(net: Network, startId: string, targetId: string, srcIp: string, dstIp: string): string {
  const relaxed = findL2Path(net, startId, targetId, srcIp, dstIp, false);
  if (!relaxed.found) {
    return 'لا يوجد مسار سلكي أو لاسلكي يربط الجهازين داخل الشبكة المحلية. صِل الأجهزة عبر كابل أو مبدّل.';
  }
  const byId = new Map(net.devices.map((d) => [d.id, d]));
  for (let i = 0; i < relaxed.path.length; i++) {
    const dev = byId.get(relaxed.path[i]);
    if (i > 0 && i < relaxed.path.length - 1 && dev && !dev.on) {
      return `الجهاز الوسيط «${dev.name}» مطفأ، مما أوقف مرور الإطارات في الشبكة المحلية.`;
    }
    if (i < relaxed.path.length - 1) {
      const u = relaxed.path[i];
      const v = relaxed.path[i + 1];
      const link = net.links.find((l) => (l.a === u && l.b === v) || (l.a === v && l.b === u));
      if (link && !link.up) {
        return `الكابل الواصل بين «${byId.get(u)?.name ?? u}» و«${byId.get(v)?.name ?? v}» مقطوع أو معطّل.`;
      }
    }
  }
  return 'تعذر وصول الحزمة عبر الشبكة المحلية. تحقق من الروابط وتشغيل الأجهزة.';
}

/** Returns all routers reachable from a given router via shared L2 subnets (loop-safe BFS). */
function findRouterChain(
  net: Network,
  startRouterId: string,
  targetIp: string,
  srcIp: string,
): { found: boolean; routerIds: string[]; segmentPaths: string[][]; blockedByFirewall?: Device; blockedPath?: string[] } {
  const routers = net.devices.filter((d) => isL3Router(d.kind) && d.on && (d.interfaces?.length ?? 0) > 0);
  const byId = new Map(routers.map((r) => [r.id, r]));

  const hasTargetSubnet = (r: Device) =>
    (r.interfaces ?? []).some((ifc) => prefixFromMask(ifc.mask) !== null && sameSubnet(ifc.ip, ifc.mask, targetIp));

  const visited = new Set<string>([startRouterId]);
  const queue: { id: string; routers: string[]; segs: string[][] }[] = [
    { id: startRouterId, routers: [startRouterId], segs: [] },
  ];
  let blockedInfo: { fw: Device; path: string[] } | null = null;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curRouter = byId.get(cur.id);
    if (!curRouter) continue;

    if (hasTargetSubnet(curRouter)) {
      return { found: true, routerIds: cur.routers, segmentPaths: cur.segs };
    }

    for (const nextRouter of routers) {
      if (visited.has(nextRouter.id)) continue;
      // Check if curRouter and nextRouter share a valid subnet on their interfaces
      const shareSubnet = (curRouter.interfaces ?? []).some((i1) =>
        (nextRouter.interfaces ?? []).some(
          (i2) =>
            prefixFromMask(i1.mask) !== null &&
            prefixFromMask(i2.mask) !== null &&
            sameSubnet(i1.ip, i1.mask, i2.ip) &&
            sameSubnet(i2.ip, i2.mask, i1.ip),
        ),
      );
      if (!shareSubnet) continue;

      const hop = findL2Path(net, curRouter.id, nextRouter.id, srcIp, targetIp, true);
      if (hop.found) {
        visited.add(nextRouter.id);
        queue.push({
          id: nextRouter.id,
          routers: [...cur.routers, nextRouter.id],
          segs: [...cur.segs, hop.path],
        });
      } else if (hop.blockedByFirewall && !blockedInfo) {
        blockedInfo = { fw: hop.blockedByFirewall, path: hop.path };
      }
    }
  }

  return {
    found: false,
    routerIds: [],
    segmentPaths: [],
    blockedByFirewall: blockedInfo?.fw,
    blockedPath: blockedInfo?.path,
  };
}

function appendStepsForL2Segment(
  net: Network,
  segment: string[],
  steps: PingStep[],
  skipFirst: boolean,
  skipLast: boolean,
) {
  const byId = new Map(net.devices.map((d) => [d.id, d]));
  const startIdx = skipFirst ? 1 : 0;
  const endIdx = skipLast ? segment.length - 1 : segment.length;
  for (let i = startIdx; i < endIdx; i++) {
    const dev = byId.get(segment[i]);
    if (!dev) continue;
    if (dev.kind === 'switch') {
      steps.push({
        deviceId: dev.id,
        layer: 'الطبقة 2 (ربط البيانات)',
        text: `المبدّل «${dev.name}» يفحص جدول عناوين MAC ويمرّر الإطار نحو المنفذ المناسب.`,
      });
    } else if (dev.kind === 'ap') {
      steps.push({
        deviceId: dev.id,
        layer: 'الطبقة 2 (لاسلكي Wi-Fi)',
        text: `نقطة الوصول «${dev.name}» تنقل الإطار بين الشبكة اللاسلكية والسلكية.`,
      });
    } else if (dev.kind === 'firewall') {
      steps.push({
        deviceId: dev.id,
        layer: 'الطبقة 3/4 (الأمن والتصفية)',
        text: `جدار الحماية «${dev.name}» يفحص القواعد الأمنية ويسمح بمرور حزمة ICMP.`,
      });
    }
  }
}

/**
 * Simulates an ICMP ping from `fromId` to `toIp` with real L2 switching, ARP, L3 routing,
 * return path verification, duplicate IP checks, firewall rules, and educational Arabic reasons.
 */
export function ping(net: Network, fromId: string, toIp: string): PingResult {
  const byId = new Map(net.devices.map((d) => [d.id, d]));
  const from = byId.get(fromId);
  const targetIp = toIp.trim();

  if (!from) {
    return { ok: false, path: [], steps: [], reason: 'الجهاز المصدر غير موجود في الشبكة.' };
  }
  if (!from.on) {
    return {
      ok: false,
      path: [from.id],
      steps: [{ deviceId: from.id, layer: 'الطبقة 1 (الفيزيائية)', text: `الجهاز «${from.name}» مطفأ.` }],
      reason: `الجهاز المصدر «${from.name}» مطفأ. شغّله أولا ثم أعد المحاولة.`,
    };
  }
  if (parseIp(targetIp) === null) {
    return {
      ok: false,
      path: [from.id],
      steps: [],
      reason: `عنوان الوجهة «${targetIp}» غير صالح. اكتب عنوان IPv4 صحيحا مثل 192.168.1.10.`,
    };
  }
  if (!from.ip || parseIp(from.ip) === null) {
    return {
      ok: false,
      path: [from.id],
      steps: [{ deviceId: from.id, layer: 'الطبقة 3 (الشبكة)', text: `لا يوجد عنوان IP مضبوط على «${from.name}».` }],
      reason: `الجهاز المصدر «${from.name}» لا يملك عنوان IP. اضبط عنوانا يدويا أو وزّع العناوين عبر DHCP.`,
    };
  }
  if (!from.mask || prefixFromMask(from.mask) === null) {
    return {
      ok: false,
      path: [from.id],
      steps: [{ deviceId: from.id, layer: 'الطبقة 3 (الشبكة)', text: `قناع الشبكة على «${from.name}» مفقود أو غير صالح.` }],
      reason: `قناع الشبكة على «${from.name}» غير صالح. استخدم قناعا صحيحا مثل 255.255.255.0.`,
    };
  }

  // Duplicate IP detection among powered-on devices
  const activeEntries = getAllIpEntries(net).filter((e) => e.device.on);
  const fromOwners = activeEntries.filter((e) => e.ip === from.ip);
  if (fromOwners.length > 1) {
    const names = fromOwners.map((e) => e.device.name).join(' و ');
    return {
      ok: false,
      path: [from.id],
      steps: [{ deviceId: from.id, layer: 'الطبقة 3 (الشبكة)', text: `تم اكتشاف تعارض عنوان IP (${from.ip}).` }],
      reason: `تعارض عناوين (Duplicate IP): العنوان ${from.ip} مكرر على الأجهزة (${names}). غيّر أحد العنوانين.`,
    };
  }

  if (targetIp === from.ip) {
    return {
      ok: true,
      path: [from.id],
      steps: [
        {
          deviceId: from.id,
          layer: 'الطبقة 3 (الشبكة)',
          text: `الجهاز «${from.name}» يرسل حزمة اختبار إلى عنوانه الذاتي ${from.ip} ويستجيب فورا.`,
        },
      ],
    };
  }

  const targetEntries = getAllIpEntries(net).filter((e) => e.ip === targetIp);
  if (targetEntries.length === 0) {
    return {
      ok: false,
      path: [from.id],
      steps: [{ deviceId: from.id, layer: 'الطبقة 3 (الشبكة)', text: `إرسال طلب بحث عن العنوان ${targetIp} دون إجابة.` }],
      reason: `لا يوجد جهاز في الشبكة يحمل العنوان ${targetIp}. تحقق من العنوان المكتوب أو اضبطه على الجهاز المطلوب.`,
    };
  }

  const activeTargetOwners = targetEntries.filter((e) => e.device.on);
  if (activeTargetOwners.length > 1) {
    const names = activeTargetOwners.map((e) => e.device.name).join(' و ');
    return {
      ok: false,
      path: [from.id],
      steps: [{ deviceId: from.id, layer: 'الطبقة 3 (الشبكة)', text: `أكثر من جهاز نشط يدّعي العنوان ${targetIp}.` }],
      reason: `تعارض عناوين (Duplicate IP): العنوان ${targetIp} مستخدم على أكثر من جهاز (${names}). أصلح التكرار أولا.`,
    };
  }

  const targetEntry = activeTargetOwners[0] ?? targetEntries[0];
  const target = targetEntry.device;
  const steps: PingStep[] = [];

  // Case 1: Destination is in the SAME subnet according to source mask
  if (sameSubnet(from.ip, from.mask, targetIp)) {
    steps.push({
      deviceId: from.id,
      layer: 'الطبقة 3 + 2 (الشبكة / ARP)',
      text: `الجهاز «${from.name}» يقارن ${targetIp} بقناعه ${from.mask} فيجد أنه في الشبكة المحلية نفسها، ويرسل طلب ARP لمعرفة عنوان MAC للهدف.`,
    });

    const l2 = findL2Path(net, from.id, target.id, from.ip, targetIp, true);
    if (!l2.found) {
      if (l2.blockedByFirewall) {
        appendStepsForL2Segment(net, l2.path, steps, true, true);
        steps.push({
          deviceId: l2.blockedByFirewall.id,
          layer: 'الطبقة 3/4 (جدار الحماية)',
          text: `جدار الحماية «${l2.blockedByFirewall.name}» حظر الحزمة وفق قاعدة المنع.`,
        });
        return {
          ok: false,
          path: l2.path,
          steps,
          reason: `جدار الحماية «${l2.blockedByFirewall.name}» حظر مرور حزمة Ping إلى ${targetIp}. راجع قواعده.`,
        };
      }
      return {
        ok: false,
        path: [from.id],
        steps,
        reason: diagnoseBrokenL2(net, from.id, target.id, from.ip, targetIp),
      };
    }

    appendStepsForL2Segment(net, l2.path, steps, true, true);

    if (!target.on) {
      steps.push({
        deviceId: target.id,
        layer: 'الطبقة 1 (الفيزيائية)',
        text: `انتهت المهلة: الجهاز «${target.name}» مطفأ ولا يستجيب لطلب ARP أو Ping.`,
      });
      return {
        ok: false,
        path: l2.path,
        steps,
        reason: `الجهاز الهدف «${target.name}» مطفأ حاليا. شغّله ليستجيب للاتصال.`,
      };
    }

    // Check target's mask agreement (if target is a host)
    if (isHostKind(target.kind)) {
      if (!target.mask || prefixFromMask(target.mask) === null) {
        return {
          ok: false,
          path: l2.path,
          steps,
          reason: `قناع الشبكة على الجهاز الهدف «${target.name}» غير صالح، فلم يتمكن من إرسال الرد.`,
        };
      }
      if (!sameSubnet(target.ip!, target.mask, from.ip)) {
        steps.push({
          deviceId: target.id,
          layer: 'الطبقة 3 (الشبكة)',
          text: `الجهاز «${target.name}» يرى أن المصدر ${from.ip} خارج شبكته بسبب اختلاف قناع الشبكة (${target.mask}).`,
        });
        return {
          ok: false,
          path: l2.path,
          steps,
          reason: `اختلاف قناع الشبكة (Subnet Mask Mismatch): «${from.name}» يستخدم ${from.mask} بينما «${target.name}» يستخدم ${target.mask}، فلا يستطيع الهدف الرد محليا.`,
        };
      }
    }

    steps.push({
      deviceId: target.id,
      layer: 'الطبقة 3 (الشبكة — ICMP)',
      text: `استلم «${target.name}» (${targetIp}) الحزمة بنجاح وأرسل رد Echo Reply إلى «${from.name}».`,
    });

    return { ok: true, path: l2.path, steps };
  }

  // Case 2: Destination is in a DIFFERENT subnet -> needs gateway & router
  steps.push({
    deviceId: from.id,
    layer: 'الطبقة 3 (الشبكة)',
    text: `الجهاز «${from.name}» يكتشف أن ${targetIp} خارج شبكته الفرعية (${from.mask})، لذا يحتاج إلى إرسال الحزمة عبر البوابة الافتراضية.`,
  });

  if (!from.gateway || parseIp(from.gateway) === null) {
    return {
      ok: false,
      path: [from.id],
      steps,
      reason: `الوجهة ${targetIp} في شبكة فرعية أخرى، لكن الجهاز «${from.name}» لا يملك بوابة افتراضية (Default Gateway).`,
    };
  }

  if (!sameSubnet(from.ip, from.mask, from.gateway)) {
    return {
      ok: false,
      path: [from.id],
      steps,
      reason: `البوابة الافتراضية (${from.gateway}) على «${from.name}» ليست ضمن شبكته الفرعية. يجب أن تكون البوابة في الشبكة المحلية نفسها.`,
    };
  }

  const gwEntries = getAllIpEntries(net).filter((e) => e.ip === from.gateway && isL3Router(e.device.kind));
  if (gwEntries.length === 0) {
    return {
      ok: false,
      path: [from.id],
      steps,
      reason: `لا يوجد موجّه (Router) يحمل عنوان البوابة الافتراضية ${from.gateway}. أضف واجهة بهذا العنوان على الموجّه.`,
    };
  }

  const gwRouter = gwEntries[0].device;
  const toGw = findL2Path(net, from.id, gwRouter.id, from.ip, targetIp, true);
  if (!toGw.found) {
    if (toGw.blockedByFirewall) {
      appendStepsForL2Segment(net, toGw.path, steps, true, true);
      steps.push({
        deviceId: toGw.blockedByFirewall.id,
        layer: 'الطبقة 3/4 (جدار الحماية)',
        text: `جدار الحماية «${toGw.blockedByFirewall.name}» منع وصول الحزمة إلى البوابة.`,
      });
      return {
        ok: false,
        path: toGw.path,
        steps,
        reason: `جدار الحماية «${toGw.blockedByFirewall.name}» حظر الحزمة قبل وصولها إلى الموجّه.`,
      };
    }
    return {
      ok: false,
      path: [from.id],
      steps,
      reason: diagnoseBrokenL2(net, from.id, gwRouter.id, from.ip, targetIp),
    };
  }

  if (!gwRouter.on) {
    return {
      ok: false,
      path: toGw.path,
      steps: [
        ...steps,
        { deviceId: gwRouter.id, layer: 'الطبقة 1 (الفيزيائية)', text: `الموجّه «${gwRouter.name}» مطفأ.` },
      ],
      reason: `الموجّه البوابة «${gwRouter.name}» (${from.gateway}) مطفأ، فلا يمكن توجيه الحزم بين الشبكات.`,
    };
  }

  appendStepsForL2Segment(net, toGw.path, steps, true, true);

  // If the target itself is an interface of gwRouter
  if (gwRouter.id === target.id) {
    steps.push({
      deviceId: gwRouter.id,
      layer: 'الطبقة 3 (التوجيه — ICMP)',
      text: `استلم الموجّه «${gwRouter.name}» الحزمة على واجهته ${targetIp} وأرسل الرد.`,
    });
    return { ok: true, path: toGw.path, steps };
  }

  // Layer 3 router chain search to target's subnet
  const chain = findRouterChain(net, gwRouter.id, targetIp, from.ip);
  if (!chain.found) {
    if (chain.blockedByFirewall) {
      const partial = [...toGw.path, ...(chain.blockedPath?.slice(1) ?? [])];
      steps.push({
        deviceId: chain.blockedByFirewall.id,
        layer: 'الطبقة 3/4 (جدار الحماية)',
        text: `جدار الحماية «${chain.blockedByFirewall.name}» حظر الحزمة أثناء عبورها بين الشبكات.`,
      });
      return {
        ok: false,
        path: partial,
        steps,
        reason: `جدار الحماية «${chain.blockedByFirewall.name}» حظر مرور الحزمة إلى الشبكة الأخرى.`,
      };
    }
    steps.push({
      deviceId: gwRouter.id,
      layer: 'الطبقة 3 (جدول التوجيه)',
      text: `الموجّه «${gwRouter.name}» بحث في جدول توجيهه ولم يجد واجهة أو مسارا لشبكة ${targetIp}.`,
    });
    return {
      ok: false,
      path: toGw.path,
      steps,
      reason: `الموجّه «${gwRouter.name}» لا يملك واجهة أو مسارا إلى شبكة العنوان ${targetIp}. أضف واجهة للشبكة الثانية على الموجّه.`,
    };
  }

  const fullPath: string[] = [...toGw.path];
  for (let i = 0; i < chain.routerIds.length; i++) {
    const r = byId.get(chain.routerIds[i])!;
    steps.push({
      deviceId: r.id,
      layer: 'الطبقة 3 (التوجيه — Routing)',
      text: `الموجّه «${r.name}» يفحص جدول التوجيه ويوجه الحزمة نحو شبكة ${targetIp}.`,
    });
    if (i < chain.segmentPaths.length) {
      const seg = chain.segmentPaths[i];
      appendStepsForL2Segment(net, seg, steps, true, true);
      fullPath.push(...seg.slice(1));
    }
  }

  const lastRouter = byId.get(chain.routerIds[chain.routerIds.length - 1])!;
  const finalHop = findL2Path(net, lastRouter.id, target.id, from.ip, targetIp, true);
  if (!finalHop.found) {
    if (finalHop.blockedByFirewall) {
      appendStepsForL2Segment(net, finalHop.path, steps, true, true);
      fullPath.push(...finalHop.path.slice(1));
      steps.push({
        deviceId: finalHop.blockedByFirewall.id,
        layer: 'الطبقة 3/4 (جدار الحماية)',
        text: `جدار الحماية «${finalHop.blockedByFirewall.name}» حظر الحزمة قبل وصولها إلى «${target.name}».`,
      });
      return {
        ok: false,
        path: fullPath,
        steps,
        reason: `جدار الحماية «${finalHop.blockedByFirewall.name}» حظر الحزمة في شبكة الوجهة. عدّل قواعد جدار الحماية.`,
      };
    }
    return {
      ok: false,
      path: fullPath,
      steps,
      reason: `وصلت الحزمة إلى الموجّه «${lastRouter.name}»، لكن تعذر إيصالها إلى «${target.name}»: ${diagnoseBrokenL2(net, lastRouter.id, target.id, from.ip, targetIp)}`,
    };
  }

  appendStepsForL2Segment(net, finalHop.path, steps, true, true);
  fullPath.push(...finalHop.path.slice(1));

  if (!target.on) {
    steps.push({
      deviceId: target.id,
      layer: 'الطبقة 1 (الفيزيائية)',
      text: `الجهاز الهدف «${target.name}» مطفأ ولا يستجيب.`,
    });
    return {
      ok: false,
      path: fullPath,
      steps,
      reason: `وصلت الحزمة إلى شبكة الهدف، لكن الجهاز «${target.name}» مطفأ.`,
    };
  }

  // Return path verification on target host
  if (isHostKind(target.kind)) {
    if (!target.mask || prefixFromMask(target.mask) === null) {
      return {
        ok: false,
        path: fullPath,
        steps,
        reason: `قناع الشبكة على الجهاز الهدف «${target.name}» غير صالح، ففشل إرسال الرد.`,
      };
    }
    if (!sameSubnet(target.ip!, target.mask, from.ip)) {
      if (!target.gateway || parseIp(target.gateway) === null) {
        steps.push({
          deviceId: target.id,
          layer: 'الطبقة 3 (مسار العودة)',
          text: `استلم «${target.name}» الطلب، لكنه لا يملك بوابة افتراضية لإرجاع الرد إلى شبكة المصدر.`,
        });
        return {
          ok: false,
          path: fullPath,
          steps,
          reason: `وصلت الحزمة إلى «${target.name}» لكن مسار العودة (Return Path) فشل لأن الهدف لا يملك بوابة افتراضية.`,
        };
      }
      const returnIface = (lastRouter.interfaces ?? []).find(
        (ifc) => ifc.ip === target.gateway && sameSubnet(target.ip!, target.mask!, ifc.ip),
      );
      if (!returnIface) {
        steps.push({
          deviceId: target.id,
          layer: 'الطبقة 3 (مسار العودة)',
          text: `البوابة الافتراضية (${target.gateway}) على «${target.name}» لا تطابق واجهة الموجّه «${lastRouter.name}».`,
        });
        return {
          ok: false,
          path: fullPath,
          steps,
          reason: `فشل مسار العودة (Return Path): البوابة الافتراضية على «${target.name}» (${target.gateway}) غير صحيحة ولا تطابق واجهة الموجّه.`,
        };
      }
    }
  }

  steps.push({
    deviceId: target.id,
    layer: 'الطبقة 3 (الشبكة — ICMP)',
    text: `استلم «${target.name}» (${targetIp}) الحزمة وأرسل رد Echo Reply عبر البوابة الافتراضية بنجاح.`,
  });

  return { ok: true, path: fullPath, steps };
}

/** Finds articulation points (Single Points of Failure) in the active graph. */
function findArticulationPoints(net: Network): string[] {
  const activeDevices = net.devices.filter((d) => d.on);
  if (activeDevices.length < 3) return [];
  const activeIds = new Set(activeDevices.map((d) => d.id));
  const adj = new Map<string, string[]>();
  for (const id of activeIds) adj.set(id, []);
  for (const l of net.links) {
    if (!l.up || !activeIds.has(l.a) || !activeIds.has(l.b)) continue;
    adj.get(l.a)!.push(l.b);
    adj.get(l.b)!.push(l.a);
  }

  const disc = new Map<string, number>();
  const low = new Map<string, number>();
  const parent = new Map<string, string | null>();
  const ap = new Set<string>();
  let time = 0;

  const dfs = (u: string) => {
    time += 1;
    disc.set(u, time);
    low.set(u, time);
    let children = 0;
    for (const v of adj.get(u) ?? []) {
      if (!disc.has(v)) {
        children += 1;
        parent.set(v, u);
        dfs(v);
        low.set(u, Math.min(low.get(u)!, low.get(v)!));
        if (parent.get(u) === null && children > 1) ap.add(u);
        if (parent.get(u) !== null && low.get(v)! >= disc.get(u)!) ap.add(u);
      } else if (v !== parent.get(u)) {
        low.set(u, Math.min(low.get(u)!, disc.get(v)!));
      }
    }
  };

  for (const id of activeIds) {
    if (!disc.has(id)) {
      parent.set(id, null);
      dfs(id);
    }
  }

  return Array.from(ap);
}

/** Audits the network for duplicate IPs, missing gateways, bad masks, SPOFs, open Wi-Fi, and down links. */
export function audit(net: Network): AuditIssue[] {
  const issues: AuditIssue[] = [];

  // 1. Duplicate IPs
  const ipMap = new Map<string, Device[]>();
  for (const entry of getAllIpEntries(net)) {
    const list = ipMap.get(entry.ip) ?? [];
    list.push(entry.device);
    ipMap.set(entry.ip, list);
  }
  for (const [ip, devs] of ipMap.entries()) {
    if (devs.length > 1) {
      issues.push({
        id: `dup-${ip}`,
        severity: 'error',
        kind: 'duplicate-ip',
        title: `عنوان IP مكرر: ${ip}`,
        detail: `العنوان ${ip} معيّن على أكثر من جهاز (${devs.map((d) => d.name).join('، ')}).`,
        deviceIds: devs.map((d) => d.id),
      });
    }
  }

  // 2. Invalid subnet masks
  for (const d of net.devices) {
    if (d.mask && prefixFromMask(d.mask) === null) {
      issues.push({
        id: `mask-${d.id}`,
        severity: 'error',
        kind: 'bad-mask',
        title: `قناع شبكة غير صالح على «${d.name}»`,
        detail: `القناع «${d.mask}» غير صحيح. استخدم قناعا متصلا مثل 255.255.255.0.`,
        deviceIds: [d.id],
      });
    }
  }

  // 3. Missing or wrong gateway (especially when routers exist)
  const hasRouters = net.devices.some((d) => isL3Router(d.kind));
  if (hasRouters) {
    for (const d of net.devices) {
      if (!isHostKind(d.kind) || !d.ip || !d.mask || prefixFromMask(d.mask) === null) continue;
      if (!d.gateway || parseIp(d.gateway) === null) {
        issues.push({
          id: `nogw-${d.id}`,
          severity: 'warning',
          kind: 'no-gateway',
          title: `بوابة افتراضية مفقودة على «${d.name}»`,
          detail: `لا توجد بوابة افتراضية (Default Gateway) مضبوطة، فلن يستطيع الجهاز الوصول إلى الشبكات الأخرى.`,
          deviceIds: [d.id],
        });
      } else if (!sameSubnet(d.ip, d.mask, d.gateway)) {
        issues.push({
          id: `badgw-${d.id}`,
          severity: 'error',
          kind: 'no-gateway',
          title: `بوابة خارج الشبكة الفرعية على «${d.name}»`,
          detail: `البوابة ${d.gateway} لا تنتمي إلى الشبكة الفرعية للجهاز ${d.ip}.`,
          deviceIds: [d.id],
        });
      }
    }
  }

  // 4. Unencrypted Wi-Fi AP
  for (const d of net.devices) {
    if (d.kind === 'ap' && d.wifiEncrypted === false) {
      issues.push({
        id: `wifi-${d.id}`,
        severity: 'warning',
        kind: 'open-wifi',
        title: `شبكة واي فاي غير مشفرة على «${d.name}»`,
        detail: 'نقطة الوصول مفتوحة دون تشفير (WPA2/WPA3)، مما يعرّض حركة البيانات للتنصت.',
        deviceIds: [d.id],
      });
    }
  }

  // 5. Single Point of Failure (SPOF)
  const spofs = findArticulationPoints(net);
  const byId = new Map(net.devices.map((d) => [d.id, d]));
  for (const id of spofs) {
    const dev = byId.get(id);
    if (!dev) continue;
    // Flag switches, routers, APs, firewalls as infrastructure SPOFs
    if (!isHostKind(dev.kind)) {
      issues.push({
        id: `spof-${dev.id}`,
        severity: 'warning',
        kind: 'spof',
        title: `نقطة فشل واحدة (SPOF): «${dev.name}»`,
        detail: `توقف «${dev.name}» يفصل أجزاء الشبكة عن بعضها. أضف مسارا بديلا لزيادة الاعتمادية.`,
        deviceIds: [dev.id],
      });
    }
  }

  // 6. Down links
  for (const l of net.links) {
    if (!l.up) {
      issues.push({
        id: `down-${l.id}`,
        severity: 'warning',
        kind: 'link-down',
        title: `رابط معطّل بين «${byId.get(l.a)?.name ?? l.a}» و«${byId.get(l.b)?.name ?? l.b}»`,
        detail: 'هذا الرابط مقطوع حاليا ولن تمر عبره أي حزم.',
        deviceIds: [l.a, l.b],
      });
    }
  }

  return issues;
}

/** Assigns IP addresses, subnet masks, and default gateways from a DHCP server to reachable L2 hosts. */
export function assignDhcp(net: Network, serverId: string): DhcpResult {
  const byId = new Map(net.devices.map((d) => [d.id, d]));
  const server = byId.get(serverId);
  if (!server || server.kind !== 'server' || !(server.services ?? []).includes('dhcp')) {
    return { net, assigned: [], message: 'الجهاز المحدد ليس خادم DHCP.' };
  }
  if (!server.on) {
    return { net, assigned: [], message: `خادم DHCP «${server.name}» مطفأ. شغّله أولا.` };
  }
  if (!server.ip || !server.mask || parseIp(server.ip) === null || prefixFromMask(server.mask) === null) {
    return { net, assigned: [], message: `يجب ضبط عنوان IP وقناع شبكة صالحين على خادم DHCP «${server.name}» أولا.` };
  }

  const serverIpNum = parseIp(server.ip)!;
  const prefix = prefixFromMask(server.mask)!;
  const maskNum = maskFromPrefix(prefix);
  const netNum = (serverIpNum & maskNum) >>> 0;
  const bcastNum = (netNum | ((~maskNum) >>> 0)) >>> 0;

  // Collect all reachable L2 devices from DHCP server
  const adj = buildAdjacency(net, true);
  const visited = new Set<string>([server.id]);
  const queue: string[] = [server.id];
  const reachableHosts: Device[] = [];
  let detectedGateway: string | undefined = server.gateway && sameSubnet(server.ip, server.mask, server.gateway) ? server.gateway : undefined;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curDev = byId.get(cur);
    if (cur !== server.id && curDev && !isL2Forwarder(curDev.kind)) continue;
    for (const edge of adj.get(cur) ?? []) {
      const nid = edge.neighbor;
      if (visited.has(nid)) continue;
      const nd = byId.get(nid);
      if (!nd || !nd.on) continue;
      visited.add(nid);
      if (isL2Forwarder(nd.kind)) {
        queue.push(nid);
      } else if (isL3Router(nd.kind) && !detectedGateway) {
        const matchIfc = (nd.interfaces ?? []).find((ifc) => sameSubnet(server.ip!, server.mask!, ifc.ip));
        if (matchIfc) detectedGateway = matchIfc.ip;
      } else if (isHostKind(nd.kind) && nd.id !== server.id) {
        reachableHosts.push(nd);
      }
    }
  }

  // Collect used IPs in the entire network
  const usedIps = new Set<string>(getAllIpEntries(net).map((e) => e.ip));
  const assigned: DhcpLease[] = [];
  let candidate = (netNum + 10) >>> 0;
  if (candidate >= bcastNum) candidate = (netNum + 1) >>> 0;

  const updates = new Map<string, { ip: string; mask: string; gateway?: string }>();
  for (const host of reachableHosts) {
    // Only assign if missing IP, invalid IP, or outside server subnet
    const needsIp = !host.ip || parseIp(host.ip) === null || !sameSubnet(server.ip, server.mask, host.ip);
    if (!needsIp && host.mask === server.mask && (!detectedGateway || host.gateway === detectedGateway)) {
      continue;
    }

    let chosenIp = host.ip;
    if (needsIp) {
      let foundIp: string | null = null;
      let tries = 0;
      const maxSpan = Math.min(254, Math.max(1, bcastNum - netNum - 1));
      while (tries < maxSpan + 2) {
        if (candidate > netNum && candidate < bcastNum) {
          const formatted = formatIp(candidate);
          if (!usedIps.has(formatted)) {
            foundIp = formatted;
            usedIps.add(formatted);
            break;
          }
        }
        candidate = candidate + 1 >= bcastNum ? (netNum + 1) >>> 0 : (candidate + 1) >>> 0;
        tries += 1;
      }
      if (!foundIp) break;
      chosenIp = foundIp;
    }

    if (chosenIp) {
      const lease: DhcpLease = {
        deviceId: host.id,
        ip: chosenIp,
        mask: server.mask,
        gateway: detectedGateway,
      };
      assigned.push(lease);
      updates.set(host.id, { ip: chosenIp, mask: server.mask, gateway: detectedGateway });
    }
  }

  const nextNet: Network = {
    ...net,
    devices: net.devices.map((d) => {
      const u = updates.get(d.id);
      return u ? { ...d, ip: u.ip, mask: u.mask, gateway: u.gateway ?? d.gateway } : d;
    }),
  };

  const message =
    assigned.length === 0
      ? 'جميع الأجهزة المتصلة بخادم DHCP تملك عناوين صالحة بالفعل أو لا توجد أجهزة متصلة به.'
      : `وزّع خادم DHCP العناوين على ${assigned.length === 1 ? 'جهاز واحد' : assigned.length === 2 ? 'جهازين' : `${assigned.length} أجهزة`} بنجاح.`;

  return { net: nextNet, assigned, message };
}

/** Generates a positioned network for topology comparison ('star' | 'bus' | 'ring' | 'mesh' | 'tree' | 'hybrid'). */
export function topology(kind: TopologyKind, n: number): Network {
  const count = Math.max(3, Math.min(10, Math.round(n)));
  const devices: Device[] = [];
  const links: Link[] = [];
  const cx = 380;
  const cy = 220;
  const radius = 148;

  const makePc = (idx: number, x: number, y: number): Device => ({
    id: `pc-${idx}`,
    kind: 'pc',
    name: `جهاز ${idx}`,
    x: Math.round(x),
    y: Math.round(y),
    ip: `192.168.1.${10 + idx}`,
    mask: '255.255.255.0',
    on: true,
  });

  if (kind === 'star') {
    devices.push({ id: 'sw-core', kind: 'switch', name: 'مبدّل مركزي', x: cx, y: cy, on: true });
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * i) / count - Math.PI / 2;
      const pc = makePc(i + 1, cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
      devices.push(pc);
      links.push({ id: `l-${i + 1}`, a: 'sw-core', b: pc.id, medium: 'copper', up: true });
    }
  } else if (kind === 'bus') {
    const startX = 90;
    const endX = 670;
    const step = (endX - startX) / Math.max(1, count - 1);
    for (let i = 0; i < count; i++) {
      const x = startX + i * step;
      const y = i % 2 === 0 ? 150 : 290;
      const pc = makePc(i + 1, x, y);
      devices.push(pc);
      if (i > 0) {
        links.push({ id: `l-${i}`, a: `pc-${i}`, b: pc.id, medium: 'copper', up: true });
      }
    }
  } else if (kind === 'ring') {
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * i) / count - Math.PI / 2;
      devices.push(makePc(i + 1, cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)));
    }
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % count;
      links.push({ id: `l-${i + 1}`, a: `pc-${i + 1}`, b: `pc-${next + 1}`, medium: 'copper', up: true });
    }
  } else if (kind === 'mesh') {
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * i) / count - Math.PI / 2;
      devices.push(makePc(i + 1, cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)));
    }
    let li = 1;
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        links.push({ id: `l-${li++}`, a: `pc-${i + 1}`, b: `pc-${j + 1}`, medium: 'copper', up: true });
      }
    }
  } else if (kind === 'tree') {
    devices.push({ id: 'sw-root', kind: 'switch', name: 'مبدّل جذري', x: cx, y: 72, on: true });
    devices.push({ id: 'sw-l', kind: 'switch', name: 'مبدّل فرع 1', x: 210, y: 185, on: true });
    devices.push({ id: 'sw-r', kind: 'switch', name: 'مبدّل فرع 2', x: 550, y: 185, on: true });
    links.push({ id: 'l-rl', a: 'sw-root', b: 'sw-l', medium: 'fibre', up: true });
    links.push({ id: 'l-rr', a: 'sw-root', b: 'sw-r', medium: 'fibre', up: true });
    const leftCount = Math.ceil(count / 2);
    const rightCount = count - leftCount;
    for (let i = 0; i < leftCount; i++) {
      const x = 90 + (leftCount === 1 ? 120 : (i * 240) / (leftCount - 1));
      const pc = makePc(i + 1, x, 340);
      devices.push(pc);
      links.push({ id: `l-pc-${i + 1}`, a: 'sw-l', b: pc.id, medium: 'copper', up: true });
    }
    for (let i = 0; i < rightCount; i++) {
      const x = 430 + (rightCount === 1 ? 120 : (i * 240) / (rightCount - 1));
      const pc = makePc(leftCount + i + 1, x, 340);
      devices.push(pc);
      links.push({ id: `l-pc-${leftCount + i + 1}`, a: 'sw-r', b: pc.id, medium: 'copper', up: true });
    }
  } else {
    // hybrid: star on left + ring on right connected by a backbone link
    const starCount = Math.max(2, Math.floor(count / 2));
    const ringCount = Math.max(2, count - starCount);
    devices.push({ id: 'sw-star', kind: 'switch', name: 'مبدّل النجم', x: 205, y: cy, on: true });
    for (let i = 0; i < starCount; i++) {
      const angle = (2 * Math.PI * i) / starCount - Math.PI / 2;
      const pc = makePc(i + 1, 205 + 115 * Math.cos(angle), cy + 115 * Math.sin(angle));
      devices.push(pc);
      links.push({ id: `l-s-${i + 1}`, a: 'sw-star', b: pc.id, medium: 'copper', up: true });
    }
    for (let i = 0; i < ringCount; i++) {
      const angle = (2 * Math.PI * i) / ringCount - Math.PI / 2;
      const pc = makePc(starCount + i + 1, 555 + 115 * Math.cos(angle), cy + 115 * Math.sin(angle));
      devices.push(pc);
    }
    for (let i = 0; i < ringCount; i++) {
      const aId = `pc-${starCount + i + 1}`;
      const bId = `pc-${starCount + ((i + 1) % ringCount) + 1}`;
      links.push({ id: `l-r-${i + 1}`, a: aId, b: bId, medium: 'copper', up: true });
    }
    links.push({ id: 'l-backbone', a: 'sw-star', b: `pc-${starCount + 1}`, medium: 'fibre', up: true });
  }

  return { devices, links };
}

/** Counts surviving connected end-devices in a topology (used in Topology Comparison fault testing). */
export function measureConnectivity(net: Network): {
  activeHosts: number;
  totalHosts: number;
  largestGroup: number;
  connectedPairs: number;
  totalPairs: number;
} {
  const hosts = net.devices.filter((d) => isHostKind(d.kind));
  const activeHosts = hosts.filter((d) => d.on);
  const activeIds = new Set(net.devices.filter((d) => d.on).map((d) => d.id));
  const adj = new Map<string, string[]>();
  for (const id of activeIds) adj.set(id, []);
  for (const l of net.links) {
    if (!l.up || !activeIds.has(l.a) || !activeIds.has(l.b)) continue;
    adj.get(l.a)!.push(l.b);
    adj.get(l.b)!.push(l.a);
  }

  const visited = new Set<string>();
  const hostSet = new Set(activeHosts.map((h) => h.id));
  let largestGroup = 0;
  let connectedPairs = 0;

  for (const h of activeHosts) {
    if (visited.has(h.id)) continue;
    const queue = [h.id];
    visited.add(h.id);
    let compHosts = 0;
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (hostSet.has(cur)) compHosts += 1;
      for (const n of adj.get(cur) ?? []) {
        if (!visited.has(n)) {
          visited.add(n);
          queue.push(n);
        }
      }
    }
    if (compHosts > largestGroup) largestGroup = compHosts;
    connectedPairs += (compHosts * (compHosts - 1)) / 2;
  }

  const totalPairs = (hosts.length * (hosts.length - 1)) / 2;
  return {
    activeHosts: activeHosts.length,
    totalHosts: hosts.length,
    largestGroup,
    connectedPairs,
    totalPairs,
  };
}

/** Computes hardware cost strictly in units of cables and ports (never money). */
export function costOf(net: Network): NetworkCost {
  let copper = 0;
  let fibre = 0;
  let wifi = 0;
  for (const l of net.links) {
    if (l.medium === 'copper') copper += 1;
    else if (l.medium === 'fibre') fibre += 1;
    else wifi += 1;
  }
  const cables = copper + fibre;
  const ports = copper * 2 + fibre * 2;
  // Unit score: copper=1, fibre=3, each port=1
  const totalUnits = copper * 1 + fibre * 3 + ports;
  return {
    cables,
    copper,
    fibre,
    wifi,
    ports,
    devices: net.devices.length,
    totalUnits,
  };
}
