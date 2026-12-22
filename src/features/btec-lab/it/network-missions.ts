/**
 * Guided network missions and planted-fault troubleshooting scenarios.
 * Pure module: no React and no `@/` imports.
 */

import { audit, ping, type Network } from './network-sim';

export interface NetworkMission {
  id: string;
  title: string;
  difficulty: 'مبتدئ' | 'متوسط' | 'متقدم';
  mode: 'mission' | 'troubleshoot';
  brief: string;
  hint: string;
  initial: Network;
  check: (net: Network) => { ok: boolean; message: string };
}

export const NETWORK_MISSIONS: readonly NetworkMission[] = [
  {
    id: 'm1-connect-two',
    title: 'وصّل جهازين',
    difficulty: 'مبتدئ',
    mode: 'mission',
    brief: 'اربط الحاسوب 1 (192.168.1.10) بالحاسوب 2 (192.168.1.11) بكابل نحاسي ثم اختبر الاتصال بينهما.',
    hint: 'اضغط على زر «ربط» ثم اختر الحاسوب 1 ثم الحاسوب 2 لتوصيل كابل بينهما.',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب 1', x: 200, y: 210, ip: '192.168.1.10', mask: '255.255.255.0', on: true },
        { id: 'pc2', kind: 'pc', name: 'حاسوب 2', x: 540, y: 210, ip: '192.168.1.11', mask: '255.255.255.0', on: true },
      ],
      links: [],
    },
    check: (net) => {
      const r = ping(net, 'pc1', '192.168.1.11');
      return r.ok
        ? { ok: true, message: 'ممتاز! نجح الاتصال بين الحاسوب 1 والحاسوب 2.' }
        : { ok: false, message: r.reason ?? 'لم ينجح الاتصال بين الجهازين بعد.' };
    },
  },
  {
    id: 'm2-dup-ip',
    title: 'أصلح عنوانا مكررا',
    difficulty: 'مبتدئ',
    mode: 'mission',
    brief: 'حاسوب المعلم والطابعة يحملان العنوان نفسه 192.168.1.20. غيّر عنوان الطابعة إلى عنوان فريد ضمن الشبكة نفسها ليعمل الاتصال.',
    hint: 'اختر «الطابعة» وعدّل عنوان IP إلى 192.168.1.21 مثلا.',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب المعلم', x: 160, y: 210, ip: '192.168.1.20', mask: '255.255.255.0', on: true },
        { id: 'sw1', kind: 'switch', name: 'المبدّل', x: 370, y: 210, on: true },
        { id: 'pr1', kind: 'printer', name: 'الطابعة', x: 580, y: 210, ip: '192.168.1.20', mask: '255.255.255.0', on: true },
      ],
      links: [
        { id: 'l1', a: 'pc1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l2', a: 'sw1', b: 'pr1', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const pr = net.devices.find((d) => d.id === 'pr1');
      if (!pr?.ip) return { ok: false, message: 'اضبط عنوان IP صالحا على الطابعة.' };
      const r = ping(net, 'pc1', pr.ip);
      const dups = audit(net).filter((i) => i.kind === 'duplicate-ip');
      if (dups.length > 0) return { ok: false, message: 'ما زال هناك تعارض عناوين IP في الشبكة.' };
      return r.ok
        ? { ok: true, message: 'أحسنت! أُزيل التعارض وأصبح حاسوب المعلم يصل إلى الطابعة.' }
        : { ok: false, message: r.reason ?? 'تحقق من عنوان الطابعة وقناعها.' };
    },
  },
  {
    id: 'm3-add-gateway',
    title: 'أضف البوابة الافتراضية',
    difficulty: 'مبتدئ',
    mode: 'mission',
    brief: 'حاسوب الطالب في الشبكة 192.168.1.0/24 لا يستطيع الوصول إلى خادم الويب في 192.168.2.10. اضبط البوابة الافتراضية المناسبة على حاسوب الطالب.',
    hint: 'تفقّد واجهة الموجّه في الشبكة الأولى (192.168.1.1) واجعلها البوابة الافتراضية لحاسوب الطالب.',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب الطالب', x: 110, y: 220, ip: '192.168.1.10', mask: '255.255.255.0', on: true },
        { id: 'sw1', kind: 'switch', name: 'مبدّل 1', x: 250, y: 220, on: true },
        {
          id: 'r1',
          kind: 'router',
          name: 'الموجّه الرئيس',
          x: 400,
          y: 220,
          on: true,
          interfaces: [
            { ip: '192.168.1.1', mask: '255.255.255.0' },
            { ip: '192.168.2.1', mask: '255.255.255.0' },
          ],
        },
        { id: 'srv1', kind: 'server', name: 'خادم الويب', x: 600, y: 220, ip: '192.168.2.10', mask: '255.255.255.0', gateway: '192.168.2.1', services: ['web'], on: true },
      ],
      links: [
        { id: 'l1', a: 'pc1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l2', a: 'sw1', b: 'r1', medium: 'copper', up: true },
        { id: 'l3', a: 'r1', b: 'srv1', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const r = ping(net, 'pc1', '192.168.2.10');
      return r.ok
        ? { ok: true, message: 'رائع! عبرت الحزمة الموجّه ووصلت إلى خادم الويب وعاد الرد.' }
        : { ok: false, message: r.reason ?? 'لم يصل الحاسوب إلى الخادم بعد.' };
    },
  },
  {
    id: 'm4-two-subnets-router',
    title: 'اربط شبكتين بموجّه',
    difficulty: 'متوسط',
    mode: 'mission',
    brief: 'توجد شبكتان منفصلتان: المختبر (192.168.1.0/24) والإدارة (192.168.2.0/24). أضف موجّها بواجهتين (192.168.1.1 و192.168.2.1) واربطه بالمبدّلين.',
    hint: 'أضف «موجّه» من القائمة، ثم أضف له واجهتين 192.168.1.1 و192.168.2.1 بقناع 255.255.255.0، واربطه بمبدّل المختبر ومبدّل الإدارة.',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب المختبر', x: 100, y: 220, ip: '192.168.1.10', mask: '255.255.255.0', gateway: '192.168.1.1', on: true },
        { id: 'sw1', kind: 'switch', name: 'مبدّل المختبر', x: 240, y: 220, on: true },
        { id: 'sw2', kind: 'switch', name: 'مبدّل الإدارة', x: 520, y: 220, on: true },
        { id: 'pc2', kind: 'pc', name: 'حاسوب الإدارة', x: 660, y: 220, ip: '192.168.2.10', mask: '255.255.255.0', gateway: '192.168.2.1', on: true },
      ],
      links: [
        { id: 'l1', a: 'pc1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l2', a: 'sw2', b: 'pc2', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const hasRouter = net.devices.some((d) => d.kind === 'router');
      if (!hasRouter) return { ok: false, message: 'أضف موجّها (Router) لربط الشبكتين.' };
      const r = ping(net, 'pc1', '192.168.2.10');
      return r.ok
        ? { ok: true, message: 'ممتاز! نجح التوجيه بين شبكة المختبر وشبكة الإدارة.' }
        : { ok: false, message: r.reason ?? 'تحقق من واجهات الموجّه وروابطه.' };
    },
  },
  {
    id: 'm5-dhcp-lab',
    title: 'وزّع العناوين تلقائيا عبر DHCP',
    difficulty: 'مبتدئ',
    mode: 'mission',
    brief: 'ثلاثة حواسيب في المختبر بلا عناوين IP. استخدم خادم DHCP الموجود لتوزيع العناوين تلقائيا ثم تأكد من تواصل جميع الحواسيب مع الخادم.',
    hint: 'اختر «خادم DHCP» ثم اضغط زر «توزيع العناوين (DHCP)» في لوحة الإعدادات.',
    initial: {
      devices: [
        { id: 'srv1', kind: 'server', name: 'خادم DHCP', x: 380, y: 90, ip: '10.0.1.2', mask: '255.255.255.0', services: ['dhcp'], on: true },
        { id: 'sw1', kind: 'switch', name: 'مبدّل المختبر', x: 380, y: 215, on: true },
        { id: 'pc1', kind: 'pc', name: 'حاسوب 1', x: 180, y: 345, on: true },
        { id: 'pc2', kind: 'pc', name: 'حاسوب 2', x: 380, y: 345, on: true },
        { id: 'pc3', kind: 'pc', name: 'حاسوب 3', x: 580, y: 345, on: true },
      ],
      links: [
        { id: 'l0', a: 'srv1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l1', a: 'sw1', b: 'pc1', medium: 'copper', up: true },
        { id: 'l2', a: 'sw1', b: 'pc2', medium: 'copper', up: true },
        { id: 'l3', a: 'sw1', b: 'pc3', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      for (const id of ['pc1', 'pc2', 'pc3']) {
        const r = ping(net, id, '10.0.1.2');
        if (!r.ok) return { ok: false, message: `الجهاز ${id} لم يصل بعد إلى خادم DHCP: ${r.reason ?? ''}` };
      }
      return { ok: true, message: 'أحسنت! حصلت الأجهزة الثلاثة على عناوين صالحة واتصلت بالخادم.' };
    },
  },
  {
    id: 'm6-secure-wifi',
    title: 'أمّن الواي فاي ووصل الهاتف',
    difficulty: 'متوسط',
    mode: 'mission',
    brief: 'نقطة الوصول غير مشفرة، والهاتف الذكي غير متصل بها. فعّل التشفير على نقطة الوصول ثم صِل الهاتف بها لاسلكيا ليصل إلى الخادم.',
    hint: 'اختر «نقطة الوصول» وفعّل تشفير Wi-Fi، ثم اختر نوع الرابط «لاسلكي» واربط الهاتف بنقطة الوصول.',
    initial: {
      devices: [
        { id: 'srv1', kind: 'server', name: 'خادم الملفات', x: 140, y: 215, ip: '192.168.5.5', mask: '255.255.255.0', services: ['file'], on: true },
        { id: 'sw1', kind: 'switch', name: 'المبدّل', x: 310, y: 215, on: true },
        { id: 'ap1', kind: 'ap', name: 'نقطة الوصول', x: 470, y: 215, on: true, wifiEncrypted: false },
        { id: 'ph1', kind: 'phone', name: 'هاتف الطالب', x: 640, y: 215, ip: '192.168.5.25', mask: '255.255.255.0', on: true },
      ],
      links: [
        { id: 'l1', a: 'srv1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l2', a: 'sw1', b: 'ap1', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const openWifi = audit(net).filter((i) => i.kind === 'open-wifi');
      if (openWifi.length > 0) return { ok: false, message: 'ما زالت نقطة الوصول غير مشفرة. فعّل التشفير أولا.' };
      const r = ping(net, 'ph1', '192.168.5.5');
      return r.ok
        ? { ok: true, message: 'ممتاز! الشبكة اللاسلكية مشفرة والهاتف متصل بخادم الملفات.' }
        : { ok: false, message: r.reason ?? 'صِل الهاتف بنقطة الوصول لاسلكيا.' };
    },
  },
  {
    id: 'm7-firewall-allow',
    title: 'عدّل قاعدة جدار الحماية',
    difficulty: 'متوسط',
    mode: 'mission',
    brief: 'جدار الحماية يمنع حاسوب الطالب من الوصول إلى خادم الويب (192.168.10.50). راجع قواعد جدار الحماية واسمح بالاتصال.',
    hint: 'اختر «جدار الحماية» ثم بدّل قاعدة المنع (deny) إلى سماح (allow) أو احذفها.',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب الطالب', x: 140, y: 215, ip: '192.168.10.10', mask: '255.255.255.0', on: true },
        {
          id: 'fw1',
          kind: 'firewall',
          name: 'جدار الحماية',
          x: 380,
          y: 215,
          on: true,
          rules: [{ id: 'rule-1', action: 'deny', src: 'any', dst: '192.168.10.50', protocol: 'icmp' }],
        },
        { id: 'srv1', kind: 'server', name: 'خادم الويب', x: 620, y: 215, ip: '192.168.10.50', mask: '255.255.255.0', services: ['web'], on: true },
      ],
      links: [
        { id: 'l1', a: 'pc1', b: 'fw1', medium: 'copper', up: true },
        { id: 'l2', a: 'fw1', b: 'srv1', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const r = ping(net, 'pc1', '192.168.10.50');
      return r.ok
        ? { ok: true, message: 'أحسنت! سمح جدار الحماية بالاتصال ونجح الـ Ping.' }
        : { ok: false, message: r.reason ?? 'ما زال الاتصال محظورا.' };
    },
  },
  {
    id: 'm8-mask-mismatch',
    title: 'أصلح عدم تطابق القناع',
    difficulty: 'متوسط',
    mode: 'mission',
    brief: 'حاسوب 1 وحاسوب 2 على المبدّل نفسه، لكن حاسوب 2 يستخدم قناعا خاطئا 255.255.255.128. صحّح القناع لينجح الاتصال.',
    hint: 'اختر «حاسوب 2» وغيّر قناع الشبكة إلى 255.255.255.0 ليطابق حاسوب 1.',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب 1', x: 160, y: 215, ip: '192.168.1.10', mask: '255.255.255.0', on: true },
        { id: 'sw1', kind: 'switch', name: 'المبدّل', x: 380, y: 215, on: true },
        { id: 'pc2', kind: 'pc', name: 'حاسوب 2', x: 600, y: 215, ip: '192.168.1.150', mask: '255.255.255.128', on: true },
      ],
      links: [
        { id: 'l1', a: 'pc1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l2', a: 'sw1', b: 'pc2', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const r = ping(net, 'pc1', '192.168.1.150');
      return r.ok
        ? { ok: true, message: 'ممتاز! تطابق القناعان وأصبح الجهازان يتواصلان محليا.' }
        : { ok: false, message: r.reason ?? 'تحقق من قناع الشبكة على الجهازين.' };
    },
  },
  {
    id: 'm9-redundancy',
    title: 'أضف مسارا احتياطيا',
    difficulty: 'متقدم',
    mode: 'mission',
    brief: 'انقطاع الرابط بين المبدّل 1 والمبدّل 2 يفصل الخادم عن حاسوب المختبر. أضف مسارا بديلا (عبر المبدّل 3) بحيث يبقى الاتصال ناجحا حتى لو قُطع الرابط المباشر.',
    hint: 'صِل «مبدّل 1» بـ«مبدّل 3»، وصِل «مبدّل 3» بـ«مبدّل 2» لإنشاء مسار بديل.',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب المختبر', x: 95, y: 215, ip: '192.168.1.10', mask: '255.255.255.0', on: true },
        { id: 'sw1', kind: 'switch', name: 'مبدّل 1', x: 250, y: 150, on: true },
        { id: 'sw2', kind: 'switch', name: 'مبدّل 2', x: 510, y: 150, on: true },
        { id: 'sw3', kind: 'switch', name: 'مبدّل 3 (احتياطي)', x: 380, y: 315, on: true },
        { id: 'srv1', kind: 'server', name: 'خادم المدرسة', x: 665, y: 215, ip: '192.168.1.50', mask: '255.255.255.0', services: ['file'], on: true },
      ],
      links: [
        { id: 'l1', a: 'pc1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l-main', a: 'sw1', b: 'sw2', medium: 'fibre', up: true },
        { id: 'l2', a: 'sw2', b: 'srv1', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const normal = ping(net, 'pc1', '192.168.1.50');
      if (!normal.ok) return { ok: false, message: normal.reason ?? 'الاتصال الأساسي لا يعمل.' };
      // Simulate cutting the main link l-main
      const cutNet: Network = {
        ...net,
        links: net.links.map((l) => (l.id === 'l-main' ? { ...l, up: false } : l)),
      };
      const failover = ping(cutNet, 'pc1', '192.168.1.50');
      return failover.ok
        ? { ok: true, message: 'رائع! حتى عند انقطاع الرابط الرئيس، يواصل الاتصال العمل عبر المسار الاحتياطي.' }
        : { ok: false, message: 'عند قطع الرابط بين مبدّل 1 ومبدّل 2 ينقطع الاتصال. أضف مسارا بديلا عبر مبدّل 3.' };
    },
  },
  {
    id: 'm10-school-net',
    title: 'شبكة مدرسة متكاملة',
    difficulty: 'متقدم',
    mode: 'mission',
    brief: 'صمّم وأكمل شبكة مدرسة تربط شبكة المختبر (192.168.10.0/24) بشبكة الإدارة (192.168.20.0/24) عبر الموجّه، بحيث يصل حاسوب المختبر وهاتف المعلم إلى خادم المدرسة (192.168.20.5) دون أخطاء تدقيق.',
    hint: 'فعّل تشفير نقطة الوصول، واضبط البوابة 192.168.10.1 على حاسوب المختبر والهاتف، واربط الموجّه بمبدّل الإدارة.',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب المختبر', x: 95, y: 120, ip: '192.168.10.15', mask: '255.255.255.0', on: true },
        { id: 'ph1', kind: 'phone', name: 'هاتف المعلم', x: 95, y: 315, ip: '192.168.10.25', mask: '255.255.255.0', on: true },
        { id: 'ap1', kind: 'ap', name: 'نقطة وصول', x: 225, y: 315, on: true, wifiEncrypted: false },
        { id: 'sw1', kind: 'switch', name: 'مبدّل المختبر', x: 245, y: 170, on: true },
        {
          id: 'r1',
          kind: 'router',
          name: 'موجّه المدرسة',
          x: 400,
          y: 210,
          on: true,
          interfaces: [
            { ip: '192.168.10.1', mask: '255.255.255.0' },
            { ip: '192.168.20.1', mask: '255.255.255.0' },
          ],
        },
        { id: 'sw2', kind: 'switch', name: 'مبدّل الإدارة', x: 545, y: 210, on: true },
        { id: 'srv1', kind: 'server', name: 'خادم المدرسة', x: 675, y: 210, ip: '192.168.20.5', mask: '255.255.255.0', gateway: '192.168.20.1', services: ['web', 'file'], on: true },
      ],
      links: [
        { id: 'l1', a: 'pc1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l2', a: 'ph1', b: 'ap1', medium: 'wifi', up: true },
        { id: 'l3', a: 'ap1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l4', a: 'sw1', b: 'r1', medium: 'fibre', up: true },
        { id: 'l5', a: 'sw2', b: 'srv1', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const p1 = ping(net, 'pc1', '192.168.20.5');
      if (!p1.ok) return { ok: false, message: `حاسوب المختبر لا يصل للخادم: ${p1.reason ?? ''}` };
      const p2 = ping(net, 'ph1', '192.168.20.5');
      if (!p2.ok) return { ok: false, message: `هاتف المعلم لا يصل للخادم: ${p2.reason ?? ''}` };
      const issues = audit(net).filter((i) => i.severity === 'error' || i.kind === 'open-wifi');
      if (issues.length > 0) return { ok: false, message: `ما زالت توجد ملاحظة في التدقيق: ${issues[0].title}` };
      return { ok: true, message: 'إنجاز متكامل! شبكة المدرسة تعمل بأمان وجميع الأجهزة تصل إلى الخادم.' };
    },
  },
  // --- Troubleshooting mode (planted faults) ---
  {
    id: 't1-cut-cable',
    title: 'اكتشف العطل 1: الطابعة لا تستجيب',
    difficulty: 'مبتدئ',
    mode: 'troubleshoot',
    brief: 'توقف حاسوب الطالب عن الوصول إلى الطابعة (192.168.1.40). افحص الشبكة بـ Ping واكتشف العطل وأصلحه.',
    hint: 'انظر إلى حالة الكابلات على المخطط؛ هل يوجد رابط مقطوع باللون الأحمر المتقطع؟',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب الطالب', x: 150, y: 215, ip: '192.168.1.10', mask: '255.255.255.0', on: true },
        { id: 'sw1', kind: 'switch', name: 'مبدّل القاعة', x: 380, y: 215, on: true },
        { id: 'pr1', kind: 'printer', name: 'الطابعة', x: 610, y: 215, ip: '192.168.1.40', mask: '255.255.255.0', on: true },
      ],
      links: [
        { id: 'l1', a: 'pc1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l2', a: 'sw1', b: 'pr1', medium: 'copper', up: false },
      ],
    },
    check: (net) => {
      const r = ping(net, 'pc1', '192.168.1.40');
      return r.ok
        ? { ok: true, message: 'أحسنت! اكتشفت الكابل المعطّل وأعدت تشغيله.' }
        : { ok: false, message: r.reason ?? 'ما زالت الطابعة غير قابلة للوصول.' };
    },
  },
  {
    id: 't2-switch-off',
    title: 'اكتشف العطل 2: انقطاع المختبر',
    difficulty: 'مبتدئ',
    mode: 'troubleshoot',
    brief: 'توقف الاتصال فجأة بين حاسوب 1 وخادم الملفات (10.10.0.5). حدد سبب العطل وأصلحه.',
    hint: 'تفقّد مؤشر التشغيل على الأجهزة الوسيطة.',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب 1', x: 140, y: 215, ip: '10.10.0.11', mask: '255.255.255.0', on: true },
        { id: 'sw1', kind: 'switch', name: 'المبدّل المركزي', x: 380, y: 215, on: false },
        { id: 'srv1', kind: 'server', name: 'خادم الملفات', x: 620, y: 215, ip: '10.10.0.5', mask: '255.255.255.0', services: ['file'], on: true },
      ],
      links: [
        { id: 'l1', a: 'pc1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l2', a: 'sw1', b: 'srv1', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const r = ping(net, 'pc1', '10.10.0.5');
      return r.ok
        ? { ok: true, message: 'أحسنت! أعدت تشغيل المبدّل المركزي وعاد الاتصال للعمل.' }
        : { ok: false, message: r.reason ?? 'ما زال الاتصال مقطوعا.' };
    },
  },
  {
    id: 't3-return-path',
    title: 'اكتشف العطل 3: الحزمة تصل ولا يعود رد',
    difficulty: 'متقدم',
    mode: 'troubleshoot',
    brief: 'حاسوب الطالب (192.168.1.10) يرسل Ping إلى خادم الويب (192.168.2.50) فتصل الحزمة إلى الخادم لكن لا يعود رد. اكتشف الخلل وأصلحه.',
    hint: 'افحص البوابة الافتراضية على خادم الويب في الشبكة الثانية.',
    initial: {
      devices: [
        { id: 'pc1', kind: 'pc', name: 'حاسوب الطالب', x: 110, y: 215, ip: '192.168.1.10', mask: '255.255.255.0', gateway: '192.168.1.1', on: true },
        { id: 'sw1', kind: 'switch', name: 'مبدّل 1', x: 245, y: 215, on: true },
        {
          id: 'r1',
          kind: 'router',
          name: 'الموجّه',
          x: 390,
          y: 215,
          on: true,
          interfaces: [
            { ip: '192.168.1.1', mask: '255.255.255.0' },
            { ip: '192.168.2.1', mask: '255.255.255.0' },
          ],
        },
        { id: 'sw2', kind: 'switch', name: 'مبدّل 2', x: 525, y: 215, on: true },
        { id: 'srv1', kind: 'server', name: 'خادم الويب', x: 660, y: 215, ip: '192.168.2.50', mask: '255.255.255.0', gateway: '192.168.2.99', services: ['web'], on: true },
      ],
      links: [
        { id: 'l1', a: 'pc1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l2', a: 'sw1', b: 'r1', medium: 'copper', up: true },
        { id: 'l3', a: 'r1', b: 'sw2', medium: 'copper', up: true },
        { id: 'l4', a: 'sw2', b: 'srv1', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const r = ping(net, 'pc1', '192.168.2.50');
      return r.ok
        ? { ok: true, message: 'ممتاز! صححت البوابة الافتراضية على الخادم فاكتمل مسار العودة.' }
        : { ok: false, message: r.reason ?? 'مسار العودة ما زال معطّلا.' };
    },
  },
  {
    id: 't4-bad-gateway',
    title: 'اكتشف العطل 4: عزل الشبكة المجاورة',
    difficulty: 'متوسط',
    mode: 'troubleshoot',
    brief: 'الحاسوب المحمول (172.16.1.20) يصل إلى أجهزته المحلية، لكنه يفشل في الوصول إلى الخادم (172.16.2.10). اكتشف الخطأ وأصلحه.',
    hint: 'قارن البوابة الافتراضية على الحاسوب المحمول بواجهة الموجّه في شبكته.',
    initial: {
      devices: [
        { id: 'lap1', kind: 'laptop', name: 'حاسوب محمول', x: 130, y: 215, ip: '172.16.1.20', mask: '255.255.255.0', gateway: '172.16.99.1', on: true },
        { id: 'sw1', kind: 'switch', name: 'مبدّل 1', x: 280, y: 215, on: true },
        {
          id: 'r1',
          kind: 'router',
          name: 'الموجّه',
          x: 440,
          y: 215,
          on: true,
          interfaces: [
            { ip: '172.16.1.1', mask: '255.255.255.0' },
            { ip: '172.16.2.1', mask: '255.255.255.0' },
          ],
        },
        { id: 'srv1', kind: 'server', name: 'الخادم', x: 620, y: 215, ip: '172.16.2.10', mask: '255.255.255.0', gateway: '172.16.2.1', services: ['dns'], on: true },
      ],
      links: [
        { id: 'l1', a: 'lap1', b: 'sw1', medium: 'copper', up: true },
        { id: 'l2', a: 'sw1', b: 'r1', medium: 'copper', up: true },
        { id: 'l3', a: 'r1', b: 'srv1', medium: 'copper', up: true },
      ],
    },
    check: (net) => {
      const r = ping(net, 'lap1', '172.16.2.10');
      return r.ok
        ? { ok: true, message: 'رائع! صحّحت البوابة الافتراضية واتصل الحاسوب المحمول بالخادم.' }
        : { ok: false, message: r.reason ?? 'تحقق من إعدادات البوابة الافتراضية.' };
    },
  },
];
