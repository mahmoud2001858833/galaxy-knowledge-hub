/**
 * Pure WebLab page checker, accessibility/structure auditor, and sandboxed preview/export builders.
 * NO React, NO @/ imports. Accepts a parsed Document so it can be unit-tested cleanly.
 */

export type WebRule =
  | {
      kind: 'selector';
      selector: string;
      min?: number;
      max?: number;
      message: string;
    }
  | {
      kind: 'attr';
      selector: string;
      attr: string;
      value?: string;
      nonEmpty?: boolean;
      message: string;
    }
  | {
      kind: 'text';
      selector: string;
      pattern?: string;
      message: string;
    }
  | {
      kind: 'css';
      pattern: string;
      message: string;
    }
  | {
      kind: 'js';
      pattern: string;
      message: string;
    };

export interface WebCheckResult {
  ok: boolean;
  message: string;
}

export interface WebAuditIssue {
  level: 'error' | 'warning';
  message: string;
  tip: string;
}

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function stripJsComments(js: string): string {
  return js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

export function checkPage(
  doc: Document,
  css: string,
  js: string,
  rules: WebRule[],
): WebCheckResult[] {
  const cleanCss = stripCssComments(css);
  const cleanJs = stripJsComments(js);

  return rules.map((rule) => {
    if (rule.kind === 'selector') {
      let count = 0;
      try {
        count = doc.querySelectorAll(rule.selector).length;
      } catch {
        count = 0;
      }
      const min = rule.min ?? 1;
      const ok = count >= min && (rule.max === undefined || count <= rule.max);
      return { ok, message: rule.message };
    }

    if (rule.kind === 'attr') {
      let els: Element[] = [];
      try {
        els = Array.from(doc.querySelectorAll(rule.selector));
      } catch {
        els = [];
      }
      const ok =
        els.length > 0 &&
        els.some((el) => {
          if (!el.hasAttribute(rule.attr)) return false;
          const val = (el.getAttribute(rule.attr) ?? '').trim();
          if (rule.value !== undefined) {
            return val.toLowerCase() === rule.value.toLowerCase();
          }
          if (rule.nonEmpty) {
            return val.length > 0;
          }
          return true;
        });
      return { ok, message: rule.message };
    }

    if (rule.kind === 'text') {
      let els: Element[] = [];
      try {
        els = Array.from(doc.querySelectorAll(rule.selector));
      } catch {
        els = [];
      }
      const ok = els.some((el) => {
        const text = (el.textContent ?? '').trim();
        if (!text) return false;
        if (rule.pattern) {
          return new RegExp(rule.pattern, 'i').test(text);
        }
        return true;
      });
      return { ok, message: rule.message };
    }

    if (rule.kind === 'css') {
      const ok = new RegExp(rule.pattern, 'i').test(cleanCss);
      return { ok, message: rule.message };
    }

    const ok = new RegExp(rule.pattern, 'i').test(cleanJs);
    return { ok, message: rule.message };
  });
}

function hasAccessibleLabel(doc: Document, el: Element): boolean {
  if ((el.getAttribute('aria-label') ?? '').trim().length > 0) return true;
  if ((el.getAttribute('aria-labelledby') ?? '').trim().length > 0) return true;
  if (el.closest('label')) return true;
  const id = (el.getAttribute('id') ?? '').trim();
  if (id) {
    const labels = Array.from(doc.querySelectorAll('label[for]'));
    if (labels.some((lbl) => (lbl.getAttribute('for') ?? '').trim() === id)) {
      return true;
    }
  }
  return false;
}

/**
 * Audits a parsed HTML Document for common accessibility and structural issues.
 */
export function auditPage(doc: Document): WebAuditIssue[] {
  const issues: WebAuditIssue[] = [];
  const htmlEl = doc.documentElement;

  // 1. lang and dir attributes
  const lang = (htmlEl?.getAttribute('lang') ?? '').trim();
  const dir = (htmlEl?.getAttribute('dir') ?? '').trim().toLowerCase();
  if (!lang) {
    issues.push({
      level: 'error',
      message: 'وسم <html> يفتقد خاصية اللغة (lang).',
      tip: 'أضف lang="ar" إلى وسم <html lang="ar" dir="rtl"> لمساعدة قارئات الشاشة ومحركات البحث.',
    });
  }
  if (!dir) {
    issues.push({
      level: 'warning',
      message: 'وسم <html> لا يحدد اتجاه النص (dir).',
      tip: 'أضف dir="rtl" للصفحات العربية أو dir="ltr" للصفحات الإنجليزية.',
    });
  } else if (lang.toLowerCase().startsWith('ar') && dir !== 'rtl') {
    issues.push({
      level: 'warning',
      message: 'لغة الصفحة عربية لكن اتجاهها ليس من اليمين إلى اليسار (dir="rtl").',
      tip: 'اضبط dir="rtl" في وسم <html> ليتوافق الاتجاه مع اللغة العربية.',
    });
  }

  // 2. <title>
  const titleEl = doc.querySelector('head title') ?? doc.querySelector('title');
  if (!titleEl || !(titleEl.textContent ?? '').trim()) {
    issues.push({
      level: 'error',
      message: 'الصفحة بلا عنوان <title> داخل <head>.',
      tip: 'أضف وسما مثل <title>عنوان صفحتي</title> داخل <head>.',
    });
  }

  // 3. viewport meta
  const viewport = doc.querySelector('meta[name="viewport"]');
  if (!viewport || !(viewport.getAttribute('content') ?? '').includes('width=device-width')) {
    issues.push({
      level: 'warning',
      message: 'وسم <meta name="viewport"> غير موجود أو غير مكتمل.',
      tip: 'أضف <meta name="viewport" content="width=device-width, initial-scale=1.0"> لتعمل الصفحة جيدا على الهاتف.',
    });
  }

  // 4. Exactly one <h1>
  const h1s = doc.querySelectorAll('h1');
  if (h1s.length === 0) {
    issues.push({
      level: 'error',
      message: 'لا يوجد عنوان رئيسي <h1> في الصفحة.',
      tip: 'ضع عنوانا رئيسيا واحدا <h1> يصف موضوع الصفحة.',
    });
  } else if (h1s.length > 1) {
    issues.push({
      level: 'warning',
      message: `تحتوي الصفحة على ${h1s.length} من عناوين <h1> والأفضل الاكتفاء بواحد.`,
      tip: 'استخدم <h1> مرة واحدة للعنوان الرئيس، و<h2> و<h3> للأقسام الفرعية.',
    });
  }

  // 5. Heading order
  const headings = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'));
  let prevLevel = 0;
  for (const h of headings) {
    const level = Number(h.tagName.slice(1));
    if (prevLevel > 0 && level > prevLevel + 1) {
      issues.push({
        level: 'warning',
        message: `قفز تسلسل العناوين من <h${prevLevel}> إلى <h${level}> مباشرة.`,
        tip: 'حافظ على الترتيب الهرمي للعناوين (h1 ثم h2 ثم h3) دون تخطي مستوى.',
      });
      break;
    }
    prevLevel = level;
  }

  // 6. img alt
  const imgs = Array.from(doc.querySelectorAll('img'));
  let missingAlt = 0;
  let emptyAlt = 0;
  for (const img of imgs) {
    if (!img.hasAttribute('alt')) {
      missingAlt += 1;
    } else if (
      (img.getAttribute('alt') ?? '').trim() === '' &&
      img.getAttribute('aria-hidden') !== 'true' &&
      img.getAttribute('role') !== 'presentation'
    ) {
      emptyAlt += 1;
    }
  }
  if (missingAlt > 0) {
    issues.push({
      level: 'error',
      message: `يوجد ${missingAlt} من عناصر <img> دون خاصية alt.`,
      tip: 'أضف نصا بديلا يصف الصورة في خاصية alt="..." لكل صورة.',
    });
  } else if (emptyAlt > 0) {
    issues.push({
      level: 'warning',
      message: `يوجد ${emptyAlt} من الصور بنص بديل فارغ (alt="").`,
      tip: 'اكتب وصفا مفيدا للصورة، أو أضف aria-hidden="true" إذا كانت زخرفية فقط.',
    });
  }

  // 7. Labels for inputs
  const formControls = Array.from(doc.querySelectorAll('input, textarea, select')).filter((el) => {
    if (el.tagName === 'INPUT') {
      const t = (el.getAttribute('type') ?? 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image'].includes(t)) return false;
    }
    return true;
  });
  const unlabeledCount = formControls.filter((el) => !hasAccessibleLabel(doc, el)).length;
  if (unlabeledCount > 0) {
    issues.push({
      level: 'error',
      message: `يوجد ${unlabeledCount} من حقول الإدخال دون تسمية <label> مرتبطة به.`,
      tip: 'اربط كل حقل بوسم <label for="id"> مطابق لمعرّف الحقل id، أو ضع الحقل داخل <label>.',
    });
  }

  // 8. Link text
  const links = Array.from(doc.querySelectorAll('a'));
  const emptyLinks = links.filter((a) => {
    const text = (a.textContent ?? '').trim();
    const aria = (a.getAttribute('aria-label') ?? '').trim();
    const imgAlt = Array.from(a.querySelectorAll('img')).some(
      (i) => (i.getAttribute('alt') ?? '').trim().length > 0,
    );
    return !text && !aria && !imgAlt;
  }).length;
  if (emptyLinks > 0) {
    issues.push({
      level: 'error',
      message: `يوجد ${emptyLinks} من الروابط <a> بلا نص واضح.`,
      tip: 'اكتب نصا وصفيا داخل الرابط يوضح وجهته بدلا من تركه فارغا.',
    });
  }

  // 9. Button text
  const buttons = Array.from(doc.querySelectorAll('button'));
  const emptyButtons = buttons.filter((b) => {
    const text = (b.textContent ?? '').trim();
    const aria = (b.getAttribute('aria-label') ?? '').trim();
    return !text && !aria;
  }).length;
  if (emptyButtons > 0) {
    issues.push({
      level: 'error',
      message: `يوجد ${emptyButtons} من الأزرار <button> بلا نص أو تسمية.`,
      tip: 'أضف نصا داخل الزر أو خاصية aria-label توضّح وظيفته.',
    });
  }

  return issues;
}

/** Ensures student HTML can be parsed cleanly even if written as a partial snippet. */
export function normalizeHtmlForAudit(html: string): string {
  const trimmed = html.trim();
  if (/<html[\s>]/i.test(trimmed)) return html;
  return `<!DOCTYPE html><html><head></head><body>${html}</body></html>`;
}

function safeCss(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style');
}

function safeJs(js: string): string {
  return js.replace(/<\/script/gi, '<\\/script');
}

/**
 * Builds the sandboxed iframe srcDoc with a rate-limited postMessage console bridge.
 */
export function buildPreviewDocument(
  html: string,
  css: string,
  js: string,
  channelId: string,
): string {
  const bridgeScript = `<script>
(function(){
  var ch = ${JSON.stringify(channelId)};
  var sent = 0;
  var MAX = 100;
  function fmt(v){
    if (v === null) return 'null';
    if (v === undefined) return 'undefined';
    if (typeof v === 'object') {
      try { return JSON.stringify(v); } catch(e) { return String(v); }
    }
    return String(v);
  }
  function emit(level, args){
    if (sent >= MAX) {
      if (sent === MAX) {
        sent++;
        try { parent.postMessage({ __btecWebConsole: true, channel: ch, level: 'warn', text: 'تم إيقاف السجل بعد 100 رسالة لحماية الصفحة.' }, '*'); } catch(e){}
      }
      return;
    }
    sent++;
    var text = '';
    for (var i = 0; i < args.length; i++) {
      text += (i ? ' ' : '') + fmt(args[i]);
    }
    try { parent.postMessage({ __btecWebConsole: true, channel: ch, level: level, text: text.slice(0, 1000) }, '*'); } catch(e){}
  }
  ['log', 'info', 'warn', 'error'].forEach(function(lv){
    var orig = console[lv];
    console[lv] = function(){
      emit(lv, arguments);
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function(e){
    emit('error', [e.message || 'خطأ في جافاسكربت']);
  });
  window.addEventListener('unhandledrejection', function(e){
    emit('error', ['Promise error:', e.reason]);
  });
})();
</script>`;

  const styleTag = `<style>\n${safeCss(css)}\n</style>`;
  const userScript = js.trim() ? `<script>\n${safeJs(js)}\n</script>` : '';

  let doc = html.trim();
  if (!/<html[\s>]/i.test(doc)) {
    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
${bridgeScript}
${styleTag}
</head>
<body>
${doc}
${userScript}
</body>
</html>`;
  }

  if (/<head[^>]*>/i.test(doc)) {
    doc = doc.replace(/<head[^>]*>/i, (m) => `${m}\n${bridgeScript}`);
  } else {
    doc = doc.replace(/<html[^>]*>/i, (m) => `${m}\n<head>${bridgeScript}</head>`);
  }

  if (/<\/head>/i.test(doc)) {
    doc = doc.replace(/<\/head>/i, `${styleTag}\n</head>`);
  } else {
    doc = `${styleTag}\n${doc}`;
  }

  if (userScript) {
    if (/<\/body>/i.test(doc)) {
      doc = doc.replace(/<\/body>/i, `${userScript}\n</body>`);
    } else {
      doc = `${doc}\n${userScript}`;
    }
  }
  return doc;
}

/**
 * Builds a clean, standalone single-file HTML document for download (no bridge script).
 */
export function buildExportHtml(html: string, css: string, js: string): string {
  const styleTag = css.trim() ? `<style>\n${safeCss(css)}\n</style>` : '';
  const scriptTag = js.trim() ? `<script>\n${safeJs(js)}\n</script>` : '';
  let doc = html.trim();

  if (!/<html[\s>]/i.test(doc)) {
    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>صفحتي</title>
  ${styleTag}
</head>
<body>
${doc}
${scriptTag}
</body>
</html>`;
  }

  if (styleTag) {
    doc = /<\/head>/i.test(doc)
      ? doc.replace(/<\/head>/i, `${styleTag}\n</head>`)
      : `${styleTag}\n${doc}`;
  }
  if (scriptTag) {
    doc = /<\/body>/i.test(doc)
      ? doc.replace(/<\/body>/i, `${scriptTag}\n</body>`)
      : `${doc}\n${scriptTag}`;
  }
  return doc;
}
