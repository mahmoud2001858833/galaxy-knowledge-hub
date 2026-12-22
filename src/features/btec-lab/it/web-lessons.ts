/**
 * Guided Web Development course (13 lessons: HTML, CSS, Responsive, JS) + 3 complete starter projects.
 * Student web page styles live here as subject-matter data; all images are inline SVG (zero external URLs).
 * Pure TypeScript: NO React, NO @/ imports.
 */
import type { WebRule } from './web-check';

export interface WebCodeBundle {
  html: string;
  css: string;
  js: string;
}

export interface WebLesson {
  id: string;
  title: string;
  goal: string;
  explain: string[];
  prompt: string;
  hint: string;
  starter: WebCodeBundle;
  solution: WebCodeBundle;
  rules: WebRule[];
}

export interface WebStarterProject {
  id: string;
  title: string;
  description: string;
  code: WebCodeBundle;
}

const SVG_BADGE_URI =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 80'><rect width='120' height='80' rx='12' fill='%231d4ed8'/><circle cx='34' cy='40' r='16' fill='%23f59e0b'/><rect x='58' y='28' width='44' height='8' rx='4' fill='%23ffffff'/><rect x='58' y='44' width='30' height='8' rx='4' fill='%23bfdbfe'/></svg>";

export const WEB_LESSONS: WebLesson[] = [
  {
    id: 'web-01-structure',
    title: '1. بنية صفحة HTML',
    goal: 'إنشاء وثيقة HTML سليمة تحدد اللغة والاتجاه وعنوان الصفحة ووسم العرض للهاتف.',
    explain: [
      'تبدأ كل صفحة حديثة بـ <!DOCTYPE html> يليها وسم <html> مع خاصيتي lang="ar" وdir="rtl" للغة العربية.',
      'داخل <head> نضع <meta name="viewport"> وعنوان الصفحة <title>، وداخل <body> نضع المحتوى المرئي.',
    ],
    prompt: 'أضف lang="ar" وdir="rtl" إلى <html>، وضع عنوانا داخل <title>، وأضف <meta name="viewport" content="width=device-width, initial-scale=1.0"> وعنوانا رئيسيا <h1> داخل <body>.',
    hint: 'عدّل السطر الثاني إلى <html lang="ar" dir="rtl"> ثم أضف وسم <title> ووسم <meta name="viewport" ...> داخل <head> و<h1> داخل <body>.',
    starter: {
      html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
</head>
<body>
  <p>أهلا بك في أول صفحة ويب.</p>
</body>
</html>`,
      css: `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
  background: #f8fafc;
  color: #0f172a;
}`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>صفحتي الأولى</title>
</head>
<body>
  <h1>مرحبا بكم في صفحتي</h1>
  <p>أهلا بك في أول صفحة ويب.</p>
</body>
</html>`,
      css: `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
  background: #f8fafc;
  color: #0f172a;
}`,
      js: '',
    },
    rules: [
      { kind: 'attr', selector: 'html', attr: 'lang', value: 'ar', message: 'إضافة lang="ar" إلى وسم <html>' },
      { kind: 'attr', selector: 'html', attr: 'dir', value: 'rtl', message: 'إضافة dir="rtl" إلى وسم <html>' },
      { kind: 'text', selector: 'title', message: 'كتابة عنوان للصفحة داخل <title>' },
      { kind: 'attr', selector: 'meta[name="viewport"]', attr: 'content', nonEmpty: true, message: 'إضافة وسم meta viewport' },
      { kind: 'text', selector: 'h1', message: 'إضافة عنوان رئيسي <h1> داخل الصفحة' },
    ],
  },
  {
    id: 'web-02-headings',
    title: '2. العناوين والفقرات (Headings & Paragraphs)',
    goal: 'تنظيم المحتوى بتسلسل هرمي واضح باستخدام h1 وh2 وفقرات p.',
    explain: [
      'يُستخدم <h1> مرة واحدة للعنوان الرئيس، ثم <h2> للأقسام الرئيسة و<h3> للعناوين الفرعية دون تخطي المستويات.',
      'تُكتب الفقرات داخل <p> ويمكن إبراز كلمة مهمة باستخدام <strong>.',
    ],
    prompt: 'أضف عنوانا رئيسيا <h1> للمقال، وقسمين فرعيين بعناوين <h2>، وفقرتين <p> على الأقل تشرحان موضوعا في تكنولوجيا المعلومات.',
    hint: 'استخدم <h1> واحد في الأعلى، ثم قسمين لكل منهما <h2> و<p>.',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>مقال تقني</title>
</head>
<body>
  <main>
    <!-- أضف h1 وعنوانين h2 وفقرتين p -->
  </main>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; max-width: 680px; margin: 0 auto; padding: 20px; line-height: 1.7; color: #1e293b; }
h1 { color: #0f4c81; }
h2 { margin-top: 20px; color: #0f766e; }`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>مقال تقني</title>
</head>
<body>
  <main>
    <h1>مقدمة في تصميم المواقع</h1>
    <h2>أهمية البنية الدلالية</h2>
    <p>تساعد الوسوم الدلالية المتصفح وقارئات الشاشة على فهم أقسام الصفحة بوضوح.</p>
    <h2>تجربة المستخدم</h2>
    <p>التنظيم الجيد للعناوين والفقرات يجعل القراءة أسهل على الهاتف والحاسوب.</p>
  </main>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; max-width: 680px; margin: 0 auto; padding: 20px; line-height: 1.7; color: #1e293b; }
h1 { color: #0f4c81; }
h2 { margin-top: 20px; color: #0f766e; }`,
      js: '',
    },
    rules: [
      { kind: 'selector', selector: 'h1', min: 1, max: 1, message: 'وجود عنوان رئيسي واحد <h1>' },
      { kind: 'selector', selector: 'h2', min: 2, message: 'وجود عنوانين فرعيين <h2> على الأقل' },
      { kind: 'selector', selector: 'p', min: 2, message: 'كتابة فقرتين <p> على الأقل' },
    ],
  },
  {
    id: 'web-03-links-images',
    title: '3. الروابط والصور (Links & Images)',
    goal: 'إضافة روابط تنقّل داخلية وصورة مع نص بديل alt لسهولة الوصول.',
    explain: [
      'يُنشأ الرابط بوسم <a href="..."> ونص وصفي واضح يبيّن وجهته.',
      'يجب أن يحمل كل وسم <img> خاصية alt تصف محتوى الصورة، ويمكن استخدام صور SVG المضمّنة دون روابط خارجية.',
    ],
    prompt: 'أضف رابطين <a href="#..."> للتنقل إلى قسمين داخل الصفحة، وأضف صورة <img> تحمل نصا بديلا غير فارغ في خاصية alt.',
    hint: `يمكنك استخدام هذه الصورة المضمّنة في src="${SVG_BADGE_URI}" مع alt="بطاقة مشروع الطالب".`,
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>الروابط والصور</title>
</head>
<body>
  <nav>
    <!-- أضف رابطين هنا -->
  </nav>
  <main>
    <h1>بطاقة المشروع</h1>
    <!-- أضف صورة img مع خاصية alt -->
    <section id="about"><h2>عن المشروع</h2><p>موقع تعريفي لمشروع BTEC.</p></section>
    <section id="contact"><h2>التواصل</h2><p>تواصل عبر البريد المدرسي.</p></section>
  </main>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; color: #0f172a; }
nav { display: flex; gap: 12px; margin-bottom: 16px; }
a { color: #1d4ed8; font-weight: 700; text-decoration: none; }
img { max-width: 180px; border-radius: 12px; display: block; margin: 12px 0; }`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>الروابط والصور</title>
</head>
<body>
  <nav>
    <a href="#about">عن المشروع</a>
    <a href="#contact">التواصل</a>
  </nav>
  <main>
    <h1>بطاقة المشروع</h1>
    <img src="${SVG_BADGE_URI}" alt="شعار بطاقة مشروع الطالب" />
    <section id="about"><h2>عن المشروع</h2><p>موقع تعريفي لمشروع BTEC.</p></section>
    <section id="contact"><h2>التواصل</h2><p>تواصل عبر البريد المدرسي.</p></section>
  </main>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; color: #0f172a; }
nav { display: flex; gap: 12px; margin-bottom: 16px; }
a { color: #1d4ed8; font-weight: 700; text-decoration: none; }
img { max-width: 180px; border-radius: 12px; display: block; margin: 12px 0; }`,
      js: '',
    },
    rules: [
      { kind: 'selector', selector: 'a[href]', min: 2, message: 'إضافة رابطين <a href> على الأقل' },
      { kind: 'attr', selector: 'img', attr: 'src', nonEmpty: true, message: 'إضافة عنصر صورة <img> بمصدر src' },
      { kind: 'attr', selector: 'img', attr: 'alt', nonEmpty: true, message: 'إضافة نص بديل alt غير فارغ للصورة' },
    ],
  },
  {
    id: 'web-04-lists',
    title: '4. القوائم (Lists: ul & ol)',
    goal: 'عرض العناصر غير المرتبة بوسم ul والخطوات المرقّمة بوسم ol.',
    explain: [
      'القائمة غير المرتبة <ul> مناسبة للمتطلبات أو المزايا، أما القائمة المرتبة <ol> فتُستخدم للخطوات المتسلسلة.',
      'يوضع كل عنصر داخل وسم <li>.',
    ],
    prompt: 'أنشئ قائمة غير مرتبة <ul> تحتوي على 3 مهارات على الأقل، وقائمة مرتبة <ol> تحتوي على 3 خطوات لتنفيذ مشروع موقع.',
    hint: 'أضف <ul> وبداخلها 3 وسوم <li>، ثم <ol> وبداخلها 3 وسوم <li>.',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>القوائم</title>
</head>
<body>
  <h1>خطة بناء الموقع</h1>
  <h2>المهارات المطلوبة</h2>
  <!-- أضف ul -->
  <h2>خطوات العمل</h2>
  <!-- أضف ol -->
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; line-height: 1.8; color: #0f172a; }
ul, ol { background: #f1f5f9; padding: 14px 28px; border-radius: 12px; }`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>القوائم</title>
</head>
<body>
  <h1>خطة بناء الموقع</h1>
  <h2>المهارات المطلوبة</h2>
  <ul>
    <li>كتابة هيكل HTML</li>
    <li>تنسيق الصفحات بـ CSS</li>
    <li>برمجة التفاعل بـ JavaScript</li>
  </ul>
  <h2>خطوات العمل</h2>
  <ol>
    <li>تحليل متطلبات المستخدم</li>
    <li>رسم مخطط الشاشات</li>
    <li>البناء والاختبار</li>
  </ol>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; line-height: 1.8; color: #0f172a; }
ul, ol { background: #f1f5f9; padding: 14px 28px; border-radius: 12px; }`,
      js: '',
    },
    rules: [
      { kind: 'selector', selector: 'ul li', min: 3, message: 'إضافة قائمة غير مرتبة <ul> بها 3 عناصر <li> على الأقل' },
      { kind: 'selector', selector: 'ol li', min: 3, message: 'إضافة قائمة مرتبة <ol> بها 3 عناصر <li> على الأقل' },
    ],
  },
  {
    id: 'web-05-tables',
    title: '5. الجداول (Tables)',
    goal: 'عرض البيانات الجدولية المنظمة باستخدام table وthead وtbody وth وtd.',
    explain: [
      'يُفصل رأس الجدول في <thead> باستخدام خلايا عنوان <th>، بينما توضع البيانات في <tbody> داخل خلايا <td>.',
      'تُستخدم الجداول للبيانات فقط، وليس لتخطيط كامل الصفحة.',
    ],
    prompt: 'أنشئ جدولا <table> يحتوي على <thead> به 3 عناوين <th> على الأقل (مثل: اليوم، النشاط، الوقت) و<tbody> به صفّان على الأقل من البيانات <td>.',
    hint: 'استخدم <table><thead><tr><th>...</th></tr></thead><tbody><tr><td>...</td></tr></tbody></table>.',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>جدول المختبر</title>
</head>
<body>
  <h1>جدول حصص المختبر</h1>
  <!-- ابنِ الجدول هنا -->
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; color: #0f172a; }
table { width: 100%; border-collapse: collapse; margin-top: 12px; }
th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: right; }
th { background: #e2e8f0; }`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>جدول المختبر</title>
</head>
<body>
  <h1>جدول حصص المختبر</h1>
  <table>
    <thead>
      <tr>
        <th>اليوم</th>
        <th>النشاط</th>
        <th>الوقت</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>الأحد</td>
        <td>مختبر HTML وCSS</td>
        <td>10:00</td>
      </tr>
      <tr>
        <td>الثلاثاء</td>
        <td>مختبر قواعد البيانات</td>
        <td>11:30</td>
      </tr>
    </tbody>
  </table>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; color: #0f172a; }
table { width: 100%; border-collapse: collapse; margin-top: 12px; }
th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: right; }
th { background: #e2e8f0; }`,
      js: '',
    },
    rules: [
      { kind: 'selector', selector: 'table thead th', min: 3, message: 'إضافة <thead> يحتوي على 3 عناوين <th> على الأقل' },
      { kind: 'selector', selector: 'table tbody tr', min: 2, message: 'إضافة صفين على الأقل داخل <tbody>' },
      { kind: 'selector', selector: 'table tbody td', min: 6, message: 'تعبئة خلايا البيانات <td> في الصفوف' },
    ],
  },
  {
    id: 'web-06-forms',
    title: '6. النماذج والتسميات (Forms & Labels)',
    goal: 'بناء نموذج إدخال سهل الوصول يربط كل حقل بوسم label واضح.',
    explain: [
      'يجمع وسم <form> حقول الإدخال وزر الإرسال. ربط <label for="id"> بمعرّف الحقل يمكّن النقر على التسمية للتركيز داخل الحقل ويخدم قارئات الشاشة.',
      'حدّد نوع الإدخال المناسب مثل type="text" وtype="email" لتحسين تجربة الهاتف.',
    ],
    prompt: 'ابنِ نموذجا <form> يحتوي على حقلين <input> (الاسم والبريد الإلكتروني) مع وسم <label for="..."> لكل منهما وزر <button type="submit">إرسال</button>.',
    hint: 'تأكد أن قيمة for في <label> تطابق تماما قيمة id في <input>.',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>نموذج تسجيل</title>
</head>
<body>
  <h1>التسجيل في النادي التقني</h1>
  <form>
    <!-- أضف الحقلين والتسميتين وزر الإرسال -->
  </form>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; color: #0f172a; }
form { display: grid; gap: 10px; max-width: 360px; }
input { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; }
button { padding: 10px; border: 0; border-radius: 8px; background: #1d4ed8; color: #fff; font-weight: 700; cursor: pointer; }`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>نموذج تسجيل</title>
</head>
<body>
  <h1>التسجيل في النادي التقني</h1>
  <form>
    <label for="student-name">الاسم الكامل</label>
    <input id="student-name" type="text" required />
    <label for="student-email">البريد الإلكتروني</label>
    <input id="student-email" type="email" required />
    <button type="submit">إرسال الطلب</button>
  </form>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; color: #0f172a; }
form { display: grid; gap: 10px; max-width: 360px; }
input { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; }
button { padding: 10px; border: 0; border-radius: 8px; background: #1d4ed8; color: #fff; font-weight: 700; cursor: pointer; }`,
      js: '',
    },
    rules: [
      { kind: 'selector', selector: 'form input', min: 2, message: 'إضافة حقلين <input> داخل النموذج' },
      { kind: 'selector', selector: 'form label[for]', min: 2, message: 'ربط كل حقل بوسم <label for="...">' },
      { kind: 'selector', selector: 'form button[type="submit"]', min: 1, message: 'إضافة زر إرسال <button type="submit">' },
    ],
  },
  {
    id: 'web-07-colors-fonts',
    title: '7. الألوان والخطوط (Colors & Typography)',
    goal: 'تطبيق ألوان متباينة ومريحة للعين وضبط حجم الخط وتباعد الأسطر في CSS.',
    explain: [
      'تتحكم color بلون النص، وbackground-color بلون الخلفية، وfont-size بحجم الخط، وline-height بتباعد الأسطر.',
      'احرص دائما على تباين واضح بين لون النص ولون الخلفية لضمان سهولة القراءة.',
    ],
    prompt: 'في تبويب CSS، نسّق الصفحة بتحديد background-color وcolor للـ body، وحدّد font-size وline-height، وامنح العنوان h1 لونا مميزا.',
    hint: 'اكتب قواعد CSS لـ body تتضمن background-color وcolor وfont-size وline-height.',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>الألوان والخطوط</title>
</head>
<body>
  <article class="card">
    <h1>قراءة مريحة على الشاشة</h1>
    <p>اختيار التباين الصحيح وتباعد الأسطر يجعل المقالات التقنية أسهل للفهم والمراجعة.</p>
  </article>
</body>
</html>`,
      css: `/* أضف تنسيقات الألوان والخطوط هنا */
.card {
  max-width: 520px;
  margin: 24px auto;
  padding: 20px;
}`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>الألوان والخطوط</title>
</head>
<body>
  <article class="card">
    <h1>قراءة مريحة على الشاشة</h1>
    <p>اختيار التباين الصحيح وتباعد الأسطر يجعل المقالات التقنية أسهل للفهم والمراجعة.</p>
  </article>
</body>
</html>`,
      css: `body {
  font-family: system-ui, sans-serif;
  background-color: #f8fafc;
  color: #0f172a;
  font-size: 16px;
  line-height: 1.8;
}
h1 {
  color: #1d4ed8;
  font-size: 26px;
}
.card {
  max-width: 520px;
  margin: 24px auto;
  padding: 20px;
  background-color: #ffffff;
  border-radius: 14px;
}`,
      js: '',
    },
    rules: [
      { kind: 'css', pattern: 'background(-color)?\\s*:', message: 'تحديد لون خلفية باستخدام background أو background-color' },
      { kind: 'css', pattern: '(^|[;{\\s])color\\s*:', message: 'تحديد لون النص باستخدام color' },
      { kind: 'css', pattern: 'font-size\\s*:', message: 'ضبط حجم الخط باستخدام font-size' },
      { kind: 'css', pattern: 'line-height\\s*:', message: 'ضبط تباعد الأسطر باستخدام line-height' },
    ],
  },
  {
    id: 'web-08-box-model',
    title: '8. نموذج الصندوق (Box Model)',
    goal: 'فهم العلاقة بين المحتوى والحشوة (padding) والحدود (border) والهامش الخارجي (margin).',
    explain: [
      'الحشوة padding تترك فراغا داخل حدود العنصر، والحد border يحيط به، والهامش margin يفصل العنصر عما حوله.',
      'استخدام box-sizing: border-box يجعل عرض العنصر شاملا للحشوة والحدود مما يمنع المفاجآت في التخطيط.',
    ],
    prompt: 'في تبويب CSS، طبّق box-sizing: border-box، وأضف للبطاقة .box خصائص padding وborder وmargin وborder-radius.',
    hint: 'أضف داخل .box كلا من padding: 20px; وborder: 2px solid ...; وmargin: 16px auto; وborder-radius: 12px;.',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>نموذج الصندوق</title>
</head>
<body>
  <h1>بطاقات نموذج الصندوق</h1>
  <div class="box">البطاقة الأولى: لاحظ الفراغ الداخلي والخارجي.</div>
  <div class="box">البطاقة الثانية: الحدود تفصل المحتوى بوضوح.</div>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 16px; background: #f8fafc; color: #0f172a; }
.box {
  background: #ffffff;
  max-width: 420px;
}`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>نموذج الصندوق</title>
</head>
<body>
  <h1>بطاقات نموذج الصندوق</h1>
  <div class="box">البطاقة الأولى: لاحظ الفراغ الداخلي والخارجي.</div>
  <div class="box">البطاقة الثانية: الحدود تفصل المحتوى بوضوح.</div>
</body>
</html>`,
      css: `* { box-sizing: border-box; }
body { font-family: system-ui, sans-serif; padding: 16px; background: #f8fafc; color: #0f172a; }
.box {
  background: #ffffff;
  max-width: 420px;
  padding: 20px;
  border: 2px solid #cbd5e1;
  margin: 16px auto;
  border-radius: 12px;
}`,
      js: '',
    },
    rules: [
      { kind: 'css', pattern: 'box-sizing\\s*:\\s*border-box', message: 'تفعيل box-sizing: border-box' },
      { kind: 'css', pattern: '\\.box[\\s\\S]*padding\\s*:', message: 'إضافة padding للبطاقة .box' },
      { kind: 'css', pattern: '\\.box[\\s\\S]*border\\s*:', message: 'إضافة حدود border للبطاقة .box' },
      { kind: 'css', pattern: '\\.box[\\s\\S]*margin\\s*:', message: 'إضافة هامش خارجي margin للبطاقة .box' },
    ],
  },
  {
    id: 'web-09-flexbox',
    title: '9. التخطيط المرن (Flexbox)',
    goal: 'ترتيب العناصر في صف أو عمود ومحاذاة المسافات بينها باستخدام Flexbox.',
    explain: [
      'بإضافة display: flex إلى العنصر الأب تصبح عناصره مرنة ويمكن توزيعها بـ justify-content ومحاذاتها بـ align-items مع مسافة موحدة بـ gap.',
      'تُعد Flexbox مثالية لأشرطة التنقل وصفوف الأزرار والبطاقات المرنة.',
    ],
    prompt: 'في تبويب CSS، حوّل .toolbar إلى حاوية مرنة باستخدام display: flex مع justify-content وalign-items وgap.',
    hint: 'أضف display: flex; justify-content: space-between; align-items: center; gap: 12px; إلى .toolbar.',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>شريط تنقل بـ Flexbox</title>
</head>
<body>
  <header class="toolbar">
    <h1 class="logo">أكاديمية التقنية</h1>
    <nav class="links">
      <a href="#home">الرئيسية</a>
      <a href="#courses">المواد</a>
      <a href="#help">مساعدة</a>
    </nav>
  </header>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; margin: 0; background: #f8fafc; color: #0f172a; }
.toolbar {
  background: #ffffff;
  padding: 14px 20px;
  border-bottom: 1px solid #e2e8f0;
}
.logo { margin: 0; font-size: 18px; color: #1d4ed8; }
.links a { color: #334155; text-decoration: none; font-weight: 700; margin-inline-start: 10px; }`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>شريط تنقل بـ Flexbox</title>
</head>
<body>
  <header class="toolbar">
    <h1 class="logo">أكاديمية التقنية</h1>
    <nav class="links">
      <a href="#home">الرئيسية</a>
      <a href="#courses">المواد</a>
      <a href="#help">مساعدة</a>
    </nav>
  </header>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; margin: 0; background: #f8fafc; color: #0f172a; }
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  background: #ffffff;
  padding: 14px 20px;
  border-bottom: 1px solid #e2e8f0;
}
.logo { margin: 0; font-size: 18px; color: #1d4ed8; }
.links { display: flex; gap: 14px; }
.links a { color: #334155; text-decoration: none; font-weight: 700; }`,
      js: '',
    },
    rules: [
      { kind: 'css', pattern: 'display\\s*:\\s*flex', message: 'استخدام display: flex' },
      { kind: 'css', pattern: 'justify-content\\s*:', message: 'استخدام justify-content لتوزيع العناصر' },
      { kind: 'css', pattern: 'align-items\\s*:', message: 'استخدام align-items للمحاذاة العمودية' },
      { kind: 'css', pattern: 'gap\\s*:', message: 'تحديد مسافة بين العناصر بـ gap' },
    ],
  },
  {
    id: 'web-10-grid',
    title: '10. الشبكة (CSS Grid)',
    goal: 'توزيع البطاقات في أعمدة وصفوف متناسقة باستخدام CSS Grid.',
    explain: [
      'يسمح display: grid مع grid-template-columns بتقسيم المساحة إلى أعمدة متساوية مثل repeat(auto-fit, minmax(160px, 1fr)).',
      'تُعد الشبكة الخيار الأمثل لمعارض المشاريع وبطاقات المنتجات.',
    ],
    prompt: 'في تبويب CSS، نسّق .grid باستخدام display: grid وgrid-template-columns وgap لتظهر البطاقات الأربع في شبكة منظمة.',
    hint: 'أضف display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 14px; إلى .grid.',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>شبكة البطاقات</title>
</head>
<body>
  <h1>وحدات مسار تكنولوجيا المعلومات</h1>
  <section class="grid">
    <article class="item"><h2>البرمجة</h2><p>بناء البرامج ببايثون.</p></article>
    <article class="item"><h2>قواعد البيانات</h2><p>تصميم الجداول وSQL.</p></article>
    <article class="item"><h2>تطوير المواقع</h2><p>HTML وCSS وجافاسكربت.</p></article>
    <article class="item"><h2>الشبكات</h2><p>العنونة والتوجيه والأمن.</p></article>
  </section>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; background: #f8fafc; color: #0f172a; }
.grid {
  margin-top: 16px;
}
.item { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; }
.item h2 { margin: 0 0 6px; font-size: 16px; color: #0f766e; }`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>شبكة البطاقات</title>
</head>
<body>
  <h1>وحدات مسار تكنولوجيا المعلومات</h1>
  <section class="grid">
    <article class="item"><h2>البرمجة</h2><p>بناء البرامج ببايثون.</p></article>
    <article class="item"><h2>قواعد البيانات</h2><p>تصميم الجداول وSQL.</p></article>
    <article class="item"><h2>تطوير المواقع</h2><p>HTML وCSS وجافاسكربت.</p></article>
    <article class="item"><h2>الشبكات</h2><p>العنونة والتوجيه والأمن.</p></article>
  </section>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; background: #f8fafc; color: #0f172a; }
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 14px;
  margin-top: 16px;
}
.item { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; }
.item h2 { margin: 0 0 6px; font-size: 16px; color: #0f766e; }`,
      js: '',
    },
    rules: [
      { kind: 'css', pattern: 'display\\s*:\\s*grid', message: 'تفعيل display: grid' },
      { kind: 'css', pattern: 'grid-template-columns\\s*:', message: 'تحديد الأعمدة بـ grid-template-columns' },
      { kind: 'css', pattern: 'gap\\s*:', message: 'تحديد المسافة بين البطاقات بـ gap' },
    ],
  },
  {
    id: 'web-11-responsive',
    title: '11. التصميم المتجاوب (@media)',
    goal: 'تكييف التخطيط مع شاشة الهاتف واللوحي والحاسوب باستخدام استعلامات الوسائط @media.',
    explain: [
      'يسمح استعلام @media (min-width: 640px) أو @media (max-width: 600px) بتغيير عدد الأعمدة أو حجم الخط حسب عرض الشاشة.',
      'جرّب تبديل مقاسات المعاينة (هاتف 375، لوحي 768، حاسوب) لمشاهدة التغيير مباشرة.',
    ],
    prompt: 'أضف استعلام @media في CSS يغيّر تخطيط .layout إلى عمودين على الشاشات الأكبر (أو عمود واحد على الهاتف) وجرّبه بتبديل عرض المعاينة.',
    hint: 'ابدأ بعمود واحد في .layout ثم أضف @media (min-width: 640px) { .layout { grid-template-columns: 1fr 2fr; } }.',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>صفحة متجاوبة</title>
</head>
<body>
  <h1>تخطيط متجاوب</h1>
  <div class="layout">
    <aside class="panel">قائمة جانبية</aside>
    <main class="panel">المحتوى الرئيس للصفحة يظهر بجانب القائمة على الحاسوب وتحتها على الهاتف.</main>
  </div>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 16px; background: #f8fafc; color: #0f172a; }
.layout { display: grid; grid-template-columns: 1fr; gap: 12px; }
.panel { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; }
/* أضف استعلام @media هنا */`,
      js: '',
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>صفحة متجاوبة</title>
</head>
<body>
  <h1>تخطيط متجاوب</h1>
  <div class="layout">
    <aside class="panel">قائمة جانبية</aside>
    <main class="panel">المحتوى الرئيس للصفحة يظهر بجانب القائمة على الحاسوب وتحتها على الهاتف.</main>
  </div>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 16px; background: #f8fafc; color: #0f172a; }
.layout { display: grid; grid-template-columns: 1fr; gap: 12px; }
.panel { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; }
@media (min-width: 640px) {
  .layout {
    grid-template-columns: 220px 1fr;
  }
}`,
      js: '',
    },
    rules: [
      { kind: 'attr', selector: 'meta[name="viewport"]', attr: 'content', nonEmpty: true, message: 'وجود وسم meta viewport' },
      { kind: 'css', pattern: '@media\\s*\\([^)]*(min-width|max-width)', message: 'إضافة استعلام @media يعتمد على العرض' },
      { kind: 'css', pattern: 'grid-template-columns\\s*:', message: 'تعديل أعمدة التخطيط داخل CSS' },
    ],
  },
  {
    id: 'web-12-js-button',
    title: '12. زر تفاعلي بجافاسكربت (DOM Events)',
    goal: 'ربط زر في الصفحة بحدث click لتحديث محتوى DOM وطباعة رسالة في وحدة التحكم.',
    explain: [
      'نصل إلى العنصر عبر document.getElementById() أو querySelector() ثم نربطه بـ addEventListener("click", ...).',
      'يمكن تحديث النص الظاهر عبر textContent ومتابعة التنفيذ بـ console.log().',
    ],
    prompt: 'في تبويب JS، اربط الزر #inc-btn بحدث click ليزيد العداد في العنصر #count بمقدار 1 عند كل نقرة ويطبع القيمة في console.log.',
    hint: 'استخدم document.getElementById("inc-btn").addEventListener("click", () => { count++; out.textContent = count; console.log(count); });',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>عدّاد تفاعلي</title>
</head>
<body>
  <main class="box">
    <h1>عدّاد النقرات</h1>
    <p>العدد الحالي: <strong id="count">0</strong></p>
    <button id="inc-btn" type="button">زيادة +1</button>
  </main>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; color: #0f172a; }
.box { max-width: 340px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 20px; text-align: center; }
button { padding: 10px 18px; border: 0; border-radius: 10px; background: #1d4ed8; color: #fff; font-weight: 700; cursor: pointer; }`,
      js: `// اربط الزر بحدث click وحدّث #count هنا\n`,
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>عدّاد تفاعلي</title>
</head>
<body>
  <main class="box">
    <h1>عدّاد النقرات</h1>
    <p>العدد الحالي: <strong id="count">0</strong></p>
    <button id="inc-btn" type="button">زيادة +1</button>
  </main>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 24px; background: #f8fafc; color: #0f172a; }
.box { max-width: 340px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 20px; text-align: center; }
button { padding: 10px 18px; border: 0; border-radius: 10px; background: #1d4ed8; color: #fff; font-weight: 700; cursor: pointer; }`,
      js: `let count = 0;
const btn = document.getElementById('inc-btn');
const out = document.getElementById('count');

btn.addEventListener('click', () => {
  count += 1;
  out.textContent = String(count);
  console.log('العدد الجديد:', count);
});`,
    },
    rules: [
      { kind: 'selector', selector: '#inc-btn', min: 1, message: 'وجود الزر #inc-btn في HTML' },
      { kind: 'js', pattern: 'addEventListener\\s*\\(\\s*[\'"]click[\'"]', message: 'ربط الزر بحدث click عبر addEventListener' },
      { kind: 'js', pattern: 'textContent|innerText', message: 'تحديث نص العنصر #count في الصفحة' },
    ],
  },
  {
    id: 'web-13-form-validation',
    title: '13. التحقق من النموذج بجافاسكربت (Form Validation)',
    goal: 'التحقق من صحة المدخلات عند إرسال النموذج وعرض رسالة واضحة للمستخدم دون إعادة تحميل الصفحة.',
    explain: [
      'عند الاستماع لحدث submit على النموذج نستخدم event.preventDefault() لمنع إعادة تحميل الصفحة، ثم نفحص قيم الحقول.',
      'اعرض رسالة الخطأ أو النجاح داخل عنصر يحمل aria-live="polite" ليقرأها الجميع بوضوح.',
    ],
    prompt: 'في تبويب JS، استمع لحدث submit على #signup-form واستخدم preventDefault()، ثم تحقّق من أن الاسم لا يقل عن 3 أحرف وأن البريد يحتوي على @، واعرض النتيجة داخل #msg.',
    hint: 'اربط #signup-form بـ addEventListener("submit", (e) => { e.preventDefault(); ... }) وحدّث msg.textContent.',
    starter: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>التحقق من النموذج</title>
</head>
<body>
  <main class="card">
    <h1>نموذج الاشتراك</h1>
    <form id="signup-form" novalidate>
      <label for="name">الاسم</label>
      <input id="name" type="text" />
      <label for="email">البريد الإلكتروني</label>
      <input id="email" type="email" />
      <button type="submit">تحقّق وأرسل</button>
    </form>
    <p id="msg" aria-live="polite"></p>
  </main>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; background: #f8fafc; color: #0f172a; }
.card { max-width: 380px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 20px; }
form { display: grid; gap: 10px; }
input { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; }
button { padding: 10px; border: 0; border-radius: 8px; background: #0f766e; color: #fff; font-weight: 700; cursor: pointer; }
#msg { margin-top: 12px; font-weight: 700; }`,
      js: `// اكتب التحقق من النموذج هنا\n`,
    },
    solution: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>التحقق من النموذج</title>
</head>
<body>
  <main class="card">
    <h1>نموذج الاشتراك</h1>
    <form id="signup-form" novalidate>
      <label for="name">الاسم</label>
      <input id="name" type="text" />
      <label for="email">البريد الإلكتروني</label>
      <input id="email" type="email" />
      <button type="submit">تحقّق وأرسل</button>
    </form>
    <p id="msg" aria-live="polite"></p>
  </main>
</body>
</html>`,
      css: `body { font-family: system-ui, sans-serif; padding: 20px; background: #f8fafc; color: #0f172a; }
.card { max-width: 380px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 20px; }
form { display: grid; gap: 10px; }
input { padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 8px; }
button { padding: 10px; border: 0; border-radius: 8px; background: #0f766e; color: #fff; font-weight: 700; cursor: pointer; }
#msg { margin-top: 12px; font-weight: 700; }`,
      js: `const form = document.getElementById('signup-form');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const msg = document.getElementById('msg');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  if (name.length < 3) {
    msg.textContent = 'يرجى كتابة اسم من 3 أحرف على الأقل.';
    return;
  }
  if (!email.includes('@')) {
    msg.textContent = 'يرجى إدخال بريد إلكتروني صحيح يحتوي على @.';
    return;
  }
  msg.textContent = 'تم التحقق بنجاح! أهلا بك يا ' + name + '.';
  console.log('Validated:', { name, email });
});`,
    },
    rules: [
      { kind: 'js', pattern: 'addEventListener\\s*\\(\\s*[\'"]submit[\'"]', message: 'الاستماع لحدث submit على النموذج' },
      { kind: 'js', pattern: 'preventDefault\\s*\\(', message: 'استخدام preventDefault() لمنع إعادة التحميل' },
      { kind: 'js', pattern: 'if\\s*\\(', message: 'كتابة شرط للتحقق من صحة البيانات' },
      { kind: 'js', pattern: 'textContent|innerText', message: 'عرض رسالة التحقق داخل #msg' },
    ],
  },
];

export const STARTER_PROJECTS: WebStarterProject[] = [
  {
    id: 'project-portfolio',
    title: 'صفحة شخصية (ملف أعمال طالب)',
    description: 'صفحة تعريفية متجاوبة لطالب تكنولوجيا معلومات مع مهارات ومشاريع ومبدّل تصفية.',
    code: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ملف أعمال | راشد العتوم</title>
</head>
<body>
  <header class="hero">
    <div class="avatar" aria-hidden="true">
      <svg viewBox="0 0 80 80" width="72" height="72"><circle cx="40" cy="40" r="38" fill="#1e3a5f"/><circle cx="40" cy="31" r="13" fill="#f59e0b"/><path d="M18 68c4-14 14-20 22-20s18 6 22 20" fill="#38bdf8"/></svg>
    </div>
    <div>
      <h1>راشد العتوم</h1>
      <p class="subtitle">طالب BTEC تكنولوجيا المعلومات — مهتم بتطوير الويب وقواعد البيانات</p>
      <nav class="nav">
        <a href="#skills">المهارات</a>
        <a href="#projects">المشاريع</a>
        <a href="#contact">التواصل</a>
      </nav>
    </div>
  </header>

  <main class="container">
    <section id="skills">
      <h2>المهارات التقنية</h2>
      <ul class="tags">
        <li>HTML5</li><li>CSS Grid &amp; Flexbox</li><li>JavaScript</li><li>Python</li><li>SQL</li>
      </ul>
    </section>

    <section id="projects">
      <div class="row">
        <h2>أعمالي التطبيقية</h2>
        <div class="filters">
          <button type="button" data-filter="all" class="active">الكل</button>
          <button type="button" data-filter="web">الويب</button>
          <button type="button" data-filter="data">البيانات</button>
        </div>
      </div>
      <div class="cards" id="project-cards">
        <article class="card" data-cat="web">
          <h3>موقع النادي العلمي</h3>
          <p>صفحة متجاوبة تعرض جدول الأنشطة ونموذج تسجيل الطلبة.</p>
        </article>
        <article class="card" data-cat="data">
          <h3>قاعدة بيانات مكتبة المدرسة</h3>
          <p>تصميم 5 جداول مترابطة مع استعلامات تقارير الإعارة.</p>
        </article>
        <article class="card" data-cat="web">
          <h3>حاسبة الميزانية الطلابية</h3>
          <p>أداة ويب تفاعلية لمتابعة المصروف الأسبوعي.</p>
        </article>
      </div>
    </section>

    <section id="contact">
      <h2>تواصل معي</h2>
      <p>يمكنك الاطلاع على ملفات المشاريع أو إرسال ملاحظة عبر البريد المدرسي: <a href="mailto:rashid@school.example">rashid@school.example</a></p>
    </section>
  </main>
</body>
</html>`,
      css: `* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: #f8fafc; color: #0f172a; line-height: 1.7; }
.hero { display: flex; flex-wrap: wrap; align-items: center; gap: 18px; padding: 28px 20px; background: linear-gradient(135deg, #0f4c81, #0f766e); color: #ffffff; }
.hero h1 { margin: 0; font-size: 26px; }
.subtitle { margin: 4px 0 12px; opacity: 0.92; font-size: 14px; }
.nav { display: flex; gap: 12px; flex-wrap: wrap; }
.nav a { color: #ffffff; text-decoration: none; background: rgba(255,255,255,0.16); padding: 5px 12px; border-radius: 999px; font-size: 13px; font-weight: 700; }
.container { max-width: 820px; margin: 0 auto; padding: 20px; display: grid; gap: 24px; }
h2 { margin: 0 0 12px; color: #0f4c81; font-size: 20px; }
.tags { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.tags li { background: #e0f2fe; color: #075985; padding: 6px 12px; border-radius: 999px; font-weight: 700; font-size: 13px; }
.row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px; }
.filters { display: flex; gap: 6px; }
.filters button { border: 1px solid #cbd5e1; background: #fff; padding: 6px 12px; border-radius: 999px; cursor: pointer; font-weight: 700; }
.filters button.active { background: #0f4c81; color: #fff; border-color: #0f4c81; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px; }
.card h3 { margin: 0 0 6px; font-size: 16px; color: #0f766e; }
.hidden { display: none; }`,
      js: `const buttons = document.querySelectorAll('.filters button');
const cards = document.querySelectorAll('#project-cards .card');

buttons.forEach((btn) => {
  btn.addEventListener('click', () => {
    buttons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    cards.forEach((card) => {
      const match = filter === 'all' || card.dataset.cat === filter;
      card.classList.toggle('hidden', !match);
    });
    console.log('تصفية المشاريع:', filter);
  });
});`,
    },
  },
  {
    id: 'project-club',
    title: 'صفحة النادي المدرسي (نادي البرمجة والروبوتات)',
    description: 'موقع النادي المدرسي يضم جدول الفعاليات ونموذج انضمام مع تحقق فوري.',
    code: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>نادي البرمجة والروبوتات</title>
</head>
<body>
  <header class="banner">
    <h1>نادي البرمجة والروبوتات المدرسي</h1>
    <p>نتعلّم معا بناء المواقع وبرمجة بايثون وتصميم الروبوتات التعليمية.</p>
  </header>

  <main class="wrap">
    <section class="panel">
      <h2>جدول اللقاءات الأسبوعية</h2>
      <div class="table-box">
        <table>
          <thead>
            <tr><th>اليوم</th><th>الورشة</th><th>المكان</th></tr>
          </thead>
          <tbody>
            <tr><td>الأحد</td><td>أساسيات بايثون</td><td>مختبر الحاسوب 1</td></tr>
            <tr><td>الثلاثاء</td><td>تصميم صفحات الويب</td><td>مختبر الحاسوب 2</td></tr>
            <tr><td>الخميس</td><td>تحدي الروبوتات</td><td>قاعة الابتكار</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="panel">
      <h2>انضم إلى النادي</h2>
      <form id="club-form" novalidate>
        <label for="member-name">اسم الطالب</label>
        <input id="member-name" type="text" placeholder="مثال: سلمى الحديدي" />
        <label for="member-track">المسار المفضّل</label>
        <select id="member-track">
          <option value="البرمجة">البرمجة ببايثون</option>
          <option value="المواقع">تطوير المواقع</option>
          <option value="الروبوتات">الروبوتات</option>
        </select>
        <button type="submit">تأكيد التسجيل</button>
      </form>
      <p id="club-status" aria-live="polite"></p>
    </section>
  </main>
</body>
</html>`,
      css: `* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: #f5f3ef; color: #1f2937; line-height: 1.7; }
.banner { background: #14532d; color: #fff; padding: 26px 20px; text-align: center; }
.banner h1 { margin: 0 0 6px; font-size: 24px; }
.wrap { max-width: 860px; margin: 0 auto; padding: 20px; display: grid; gap: 18px; }
@media (min-width: 700px) { .wrap { grid-template-columns: 1.3fr 1fr; } }
.panel { background: #fff; border: 1px solid #d6d3d1; border-radius: 16px; padding: 18px; }
h2 { margin: 0 0 12px; color: #14532d; font-size: 18px; }
.table-box { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { border: 1px solid #e5e7eb; padding: 8px 10px; text-align: right; }
th { background: #ecfdf5; }
form { display: grid; gap: 10px; }
input, select { padding: 9px 10px; border: 1px solid #cbd5e1; border-radius: 10px; font-size: 14px; }
button { padding: 10px; border: 0; border-radius: 10px; background: #15803d; color: #fff; font-weight: 700; cursor: pointer; }
#club-status { margin-top: 10px; font-weight: 700; color: #14532d; }`,
      js: `const form = document.getElementById('club-form');
const statusEl = document.getElementById('club-status');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('member-name').value.trim();
  const track = document.getElementById('member-track').value;
  if (name.length < 3) {
    statusEl.textContent = 'اكتب اسمك الكامل (3 أحرف على الأقل).';
    return;
  }
  statusEl.textContent = 'تم تسجيل ' + name + ' في مسار ' + track + ' بنجاح.';
  console.log('عضو جديد:', name, '-', track);
  form.reset();
});`,
    },
  },
  {
    id: 'project-shop',
    title: 'متجر صغير (قرطاسية المدرسة)',
    description: 'واجهة متجر متجاوبة ببطاقات منتجات وسلة مشتريات تفاعلية تحسب الإجمالي.',
    code: {
      html: `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>متجر قرطاسية المدرسة</title>
</head>
<body>
  <header class="top">
    <h1>متجر قرطاسية المدرسة</h1>
    <div class="cart-badge" aria-live="polite">
      السلة: <strong id="cart-count">0</strong> | الإجمالي: <strong id="cart-total">0.00</strong> د.أ
    </div>
  </header>

  <main class="shop">
    <section class="products" aria-label="المنتجات">
      <article class="product">
        <img src="${SVG_BADGE_URI}" alt="صورة دفتر مشاريع BTEC" />
        <h2>دفتر مشاريع BTEC</h2>
        <p class="price">2.50 د.أ</p>
        <button type="button" class="add-btn" data-name="دفتر مشاريع BTEC" data-price="2.5">أضف إلى السلة</button>
      </article>
      <article class="product">
        <img src="${SVG_BADGE_URI}" alt="صورة طقم أقلام ملونة" />
        <h2>طقم أقلام ملونة</h2>
        <p class="price">3.25 د.أ</p>
        <button type="button" class="add-btn" data-name="طقم أقلام ملونة" data-price="3.25">أضف إلى السلة</button>
      </article>
      <article class="product">
        <img src="${SVG_BADGE_URI}" alt="صورة ذاكرة فلاش 64 جيجابايت" />
        <h2>ذاكرة فلاش 64 جيجابايت</h2>
        <p class="price">8.00 د.أ</p>
        <button type="button" class="add-btn" data-name="ذاكرة فلاش 64 جيجابايت" data-price="8">أضف إلى السلة</button>
      </article>
    </section>

    <aside class="summary">
      <h2>ملخص السلة</h2>
      <ul id="cart-list"></ul>
      <button type="button" id="clear-cart" class="clear-btn">إفراغ السلة</button>
    </aside>
  </main>
</body>
</html>`,
      css: `* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, sans-serif; background: #f8fafc; color: #0f172a; }
.top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; padding: 16px 20px; background: #0f172a; color: #fff; }
.top h1 { margin: 0; font-size: 20px; }
.cart-badge { background: rgba(255,255,255,0.14); padding: 6px 14px; border-radius: 999px; font-size: 13px; }
.shop { max-width: 920px; margin: 0 auto; padding: 20px; display: grid; gap: 18px; }
@media (min-width: 720px) { .shop { grid-template-columns: 2fr 1fr; } }
.products { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; }
.product { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 14px; display: grid; gap: 8px; }
.product img { width: 100%; height: 96px; object-fit: cover; border-radius: 10px; }
.product h2 { margin: 0; font-size: 15px; }
.price { margin: 0; font-weight: 800; color: #0f766e; }
.add-btn { padding: 9px; border: 0; border-radius: 10px; background: #1d4ed8; color: #fff; font-weight: 700; cursor: pointer; }
.summary { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 16px; height: fit-content; }
.summary h2 { margin: 0 0 10px; font-size: 17px; }
#cart-list { padding-inline-start: 18px; margin: 0 0 12px; font-size: 13px; }
.clear-btn { width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 10px; background: #f1f5f9; font-weight: 700; cursor: pointer; }`,
      js: `const items = [];
const countEl = document.getElementById('cart-count');
const totalEl = document.getElementById('cart-total');
const listEl = document.getElementById('cart-list');

function renderCart() {
  countEl.textContent = String(items.length);
  const total = items.reduce((s, x) => s + x.price, 0);
  totalEl.textContent = total.toFixed(2);
  listEl.innerHTML = '';
  items.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item.name + ' (' + item.price.toFixed(2) + ' د.أ)';
    listEl.appendChild(li);
  });
}

document.querySelectorAll('.add-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const name = btn.dataset.name;
    const price = Number(btn.dataset.price);
    items.push({ name, price });
    renderCart();
    console.log('أضيف إلى السلة:', name);
  });
});

document.getElementById('clear-cart').addEventListener('click', () => {
  items.length = 0;
  renderCart();
  console.log('تم إفراغ السلة');
});`,
    },
  },
];
