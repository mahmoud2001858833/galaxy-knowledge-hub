# المنصات الأربع — مواقع منفصلة بدخول واحد

| المنصة | النطاق | المستودع | الفرع |
|---|---|---|---|
| الطلاب والمستقبل | future.afaqalilm.com (اليوم students-future.vercel.app، حساب Vercel تبع عمر) | omaralrabbaa515/students-future | PR #1 `feat/althrow-sso-platform-ai` مفتوح، ينتظر عمر |
| مُدام | mudam.afaqalilm.com | mahmoud2001858833/smart-upcycling-platform | `feat/althrow-sso-platform-ai` (غير مدفوع) |
| خطى التطوع | khuta.afaqalilm.com (اليوم www.afaqalilm.com/khuta/) | محلي فقط `~/zarwa-projects/khuta-alhussein` | patch جاهز، لم يُطبّق |
| بيان | bayan.afaqalilm.com | mahmoud2001858833/bayan-platform | `feat/althrow-sso-platform-ai` (غير مدفوع) |

## كيف يعمل الدخول الموحّد

1. كل المنصات تستعمل مشروع Supabase الرئيسي نفسه (`esifpjjehdnpkhyilctv`) فالحساب واحد.
2. الجلسة تُحفظ في كوكي على `.afaqalilm.com` (`src/integrations/supabase/althrowAuth.ts`، ونسخة منه في كل منصة). من سجّل الدخول في www.afaqalilm.com يكون داخلاً في كل نطاق فرعي مباشرة. (الاسم «althrow» بقي في أسماء الملفات والدوال فقط؛ النطاق القديم althrow.com توقّف في 12/2026.)
3. على نطاق ليس تحت afaqalilm.com (معاينة Vercel، localhost): زر الدخول يفتح `https://www.afaqalilm.com/sso?to=<رابط المنصة>`، فيُطلب الدخول إن لزم، ثم تُصدر الدالة `platform-sso` رمزاً لمرة واحدة ويعود المستخدم إلى `<to>#sso_token=…`، فتأخذ المنصة جلستها الخاصة عبر `consumeSsoToken`. لا يُنقل أي refresh token في الرابط.
4. `platform-ai/sso` لا تعيد التوجيه إلا إلى: النطاقات الأربعة، www.afaqalilm.com/khuta، localhost، وما في السر `PLATFORM_ORIGINS`.

## الذكاء الاصطناعي

- `platform-ai`: نقطة واحدة لمستقبل الطلاب وبيان (وأي منصة لاحقاً). تتحقق من JWT المستخدم، وتسمح فقط لأصول المنصة نفسها، وحدّ يومي لكل مستخدم لكل منصة (يتصفّر عند منتصف الليل بتوقيت عمّان)، وتسجّل في `ai_usage_log` بالاسم `platform-ai:<app>`.
  - الحدود الافتراضية يومياً: future 60، mudam 60، khuta 40، bayan 80. تُغيَّر بالسر `PLATFORM_AI_LIMIT_<APP>` أو `PLATFORM_AI_DAILY_LIMIT`.
- `platform-ai/mudam`: بوابة مُدام نفسها منقولة إلى المشروع الرئيسي (أفكار، تطوير، صور، محادثة، أثر) مع حدودها الداخلية، وأصول مسموحة بدل `*`، وتسجيل في `ai_usage_log` باسم `mudam-ai`.
- خطى التطوع تبقى على `volunteer-initiatives` الموجودة أصلاً على مفاتيح المشروع الرئيسي.
- لا يوجد أي مفتاح AI في المتصفح في أي منصة بعد هذه الفروع؛ نوافذ «أدخل مفتاح Gemini» حُذفت.

### gemini-proxy

صار مقفلاً جزئياً: أصول آفاق العلم فقط (لا `*`)، وطلب بلا Origin وبلا مستخدم يُرفض، وحدّ يومي 200 للمستخدم المسجّل (`PLATFORM_AI_LIMIT_GEMINI_PROXY`)، وكل نداء يُسجَّل. الزوار غير المسجّلين على afaqalilm.com ما زالوا يعملون لأن مساعدات مثل دليل المنصة مفتوحة للزوار؛ إقفاله بالكامل يحتاج تسجيل الدخول لتلك المساعدات — قرار للمالك.

## أسرار Supabase (Edge Functions) المطلوبة

| السر | لماذا |
|---|---|
| `PLATFORM_ORIGINS` | أصول المعاينة أثناء الاختبار، مثل `bayan=https://bayan-platform-git-feat-….vercel.app,mudam=https://…vercel.app`. احذفها بعد الانتقال للنطاقات. |
| `PLATFORM_AI_MODEL` (اختياري) | نموذج Gemini لـ platform-ai؛ بدونه يُستعمل الافتراضي. |
| `PLATFORM_AI_LIMIT_FUTURE` … (اختياري) | تغيير الحد اليومي. |
| `MUDAM_ADMIN_EMAIL` / `MUDAM_ADMIN_USER_ID` | لوحة إحصاءات مُدام (كانت `ADMIN_EMAIL` في مشروعها). |
| `MUDAM_OPENROUTER_API_KEY`، `MUDAM_CLOUDFLARE_*`، `MUDAM_DAILY_*` (اختياري) | أي إعداد خاص بمُدام يُعطى بالبادئة `MUDAM_` حتى لا يتعارض مع أسرار المنصة. مفتاح Gemini يُؤخذ من `GOOGLE_API_KEY` الموجود. |

## روابط Supabase Auth (Authentication → URL Configuration → Redirect URLs)

```
https://www.afaqalilm.com/**
https://afaqalilm.com/**
https://future.afaqalilm.com/**
https://mudam.afaqalilm.com/**
https://khuta.afaqalilm.com/**
https://bayan.afaqalilm.com/**
```

و**Site URL** = `https://www.afaqalilm.com`. احذف روابط althrow.com القديمة.

الدخول الموحّد نفسه لا يحتاجها (الرمز يُمرَّر دون redirect من Supabase)، لكنها لازمة لأي رسالة بريد (استعادة كلمة المرور) أو دخول Google يبدأ من منصة. لا تُضف روابط المعاينة إلا مؤقتاً.

## قاعدة البيانات

طُبّقت على الإنتاج في 2026-12-05 كترحيلات في `supabase/migrations/`:

- `20261209100000_platform_ai_usage_index.sql` — فهرس لعدّاد الحد اليومي.
- `20261209100100_future_tables.sql` — جداول `future_*` مع RLS (المحتوى العام قراءة للجميع، الباقي للمشرفَين فقط، رموز الفحص للخادم فقط).
- `20261209100200_mudam_tables.sql` — جداول `mudam_*` (كل مستخدم يرى صفوفه فقط؛ سجلات الاستهلاك للخادم فقط).

ما زال في `docs/connected-platforms/sql/`:

- `03_user_migration.md` — نقل الحسابات والبيانات بمطابقة البريد.

## ما يحتاج موافقة المالك

1. دفع الفروع الثلاثة وفتح PR في كل مستودع (مستودع مستقبل الطلاب يخص عمر).
2. رفع الدالة `platform-ai` (فيها المسارات `/sso` و`/mudam`، دالة واحدة لأن المشروع عند حد 100 دالة) وتعديل `gemini-proxy` — الدمج في main يرفعها تلقائياً عبر `deploy-functions.yml`.
3. ~~تطبيق الجداول~~ (تم). نقل الحسابات والبيانات القديمة (`03_user_migration.md`) يحتاج موافقة منفصلة.
4. إنشاء مستودع GitHub لخطى التطوع، ومشاريع Vercel والنطاقات الفرعية الأربعة.
5. بعد ربط النطاقات: `CONNECTED_SUBDOMAINS_LIVE = true` في `src/config/platformSections.ts` لتشير قائمة «منصاتنا» إليها.

## مخاطر ومتابعات مفتوحة

- **مستقبل الطلاب يحتاج مفتاح service role للمشروع الرئيسي** على خادمه (الفحص الأسبوعي، البيانات العامة، تثبيت المشرف). المستودع يملكه شخص آخر، فيجب أن يبقى المفتاح في إعدادات النشر فقط، أو يُنقل هذا العمل إلى دالة Edge في المشروع الرئيسي.
- الفحص الأسبوعي في مستقبل الطلاب ما زال يستعمل بوابة Lovable بمفتاحه الخاص.
- مستقبل الطلاب يُبنى لـ Cloudflare (nitro)؛ على Vercel يحتاج preset ‏`vercel` لـ nitro.
- مُدام ما زال ينادي `recycling-project-advisor` و`generate-project-image` في المشروع الرئيسي، وهما مفتوحتان بـ CORS `*` — تستحقان القفل نفسه.
- بيان: تخزين `bayan_*` في Supabase و`learning_events` لم يُنقلا (التطبيق يعمل محلياً بدونهما).
- خطى التطوع: الـ patch ‏`khuta-althrow-sso.patch` جاهز (محدّث لـ afaqalilm.com) ولم يُطبَّق بعد على المجلد المحلي.
- فروع `feat/althrow-sso-platform-ai` في المستودعات الثلاثة نُقلت إلى afaqalilm.com في 2026-12-09 (مُدام abb30fc، بيان 90b2484، مستقبل الطلاب 94d800d).
- إصلاحات أمنية داخل الفروع: إلغاء الدخول المحلي الوهمي في مستقبل الطلاب (أي بريد وكلمة مرور خاطئة كانت «تدخل»)، منع عرض كل مستخدمي المشروع في لوحة الإشراف، وإزالة نتائج OCR المختلقة في بيان ومستقبل الطلاب.
