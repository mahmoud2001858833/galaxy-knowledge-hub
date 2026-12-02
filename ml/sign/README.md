# ml/sign: نماذج التعرّف على لغة الإشارة

كود التدريب لخطة [`docs/SIGN_TRANSLATOR_PLAN.md`](../../docs/SIGN_TRANSLATOR_PLAN.md).
ما بينرفع للمنصة. الناتج الوحيد اللي بيطلع منه هو ملفات TF.js في `public/models/sign/`.

## التجهيز
```bash
cd ml/sign
python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
```

## الهيكل
| المسار | المحتوى |
|---|---|
| `sign_ml/datasets.py` | سجل البيانات مع قرار الرخصة لكل وحدة |
| `data/<key>/` | البيانات الخام والنقاط المستخرجة (مش بـ git) |
| `runs/` | نتائج التدريب والتقييم (مش بـ git) |
| `exports/` | موديلات TF.js قبل نسخها لـ `public/models/sign/` |

## قواعد
- أي موديل بيتنشر بالمنصة لازم يتدرّب بس على بيانات `allowed_in_product=True`.
- التطبيع لازم يكون مطابق تماماً لكود المتصفح في
  `src/features/sign-language/landmarks/`، وفي اختبار تطابق (يوم 2).
- التقييم دايماً بتقسيم **حسب الشخص**، مش عشوائي.
- PopSign رخصتها CC BY 4.0، فلازم نذكر المصدر بصفحة المترجم.
