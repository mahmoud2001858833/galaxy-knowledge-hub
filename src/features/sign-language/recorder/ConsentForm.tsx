import React, { useState } from 'react';
import { ShieldCheck, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { CONSENT_VERSION, type AgeGroup, type HearingStatus, type Signer, type SignerInput } from './corpusApi';

const AGE: AgeGroup[] = ['18-29', '30-44', '45-59', '60+'];
const HEARING: { v: HearingStatus; label: string }[] = [
  { v: 'deaf', label: 'أصم' },
  { v: 'hard_of_hearing', label: 'ضعيف سمع' },
  { v: 'interpreter', label: 'مترجم لغة إشارة' },
  { v: 'learner', label: 'متعلّم للغة الإشارة' },
];

/** What the signer agrees to. Changing it means bumping CONSENT_VERSION. */
const TERMS = [
  'أشارك طوعاً بتسجيل إشارات من لغة الإشارة العربية الموحّدة لتدريب مترجم الإشارة في منصة ذروة.',
  'يُحفظ فقط مواقع نقاط اليدين والذراعين والوجه (أرقام)، ولا يُحفظ فيديو ولا صورة لوجهي.',
  'تُستخدم التسجيلات لتدريب نموذج التعرّف على الإشارة واختباره فقط، ولا تُباع ولا تُنشر.',
  'يراجع فريق المنصة التسجيلات قبل استخدامها.',
  'أستطيع حذف كل تسجيلاتي وسحب موافقتي في أي وقت من هذه الصفحة.',
  'عمري 18 سنة أو أكثر.',
];

interface Props {
  initial?: Signer | null;
  onSubmit: (input: SignerInput) => Promise<void>;
}

export const ConsentForm: React.FC<Props> = ({ initial, onSubmit }) => {
  const [name, setName] = useState(initial?.display_name ?? '');
  const [age, setAge] = useState<AgeGroup | ''>(initial?.age_group ?? '');
  const [hearing, setHearing] = useState<HearingStatus | ''>(initial?.hearing_status ?? '');
  const [hand, setHand] = useState<'right' | 'left'>(initial?.dominant_hand ?? 'right');
  const [region, setRegion] = useState(initial?.region ?? '');
  const [credit, setCredit] = useState(initial?.allow_credit ?? false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const ready = agreed && age && hearing && !busy;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    try {
      await onSubmit({
        display_name: name.trim() || null, age_group: age as AgeGroup, hearing_status: hearing as HearingStatus,
        dominant_hand: hand, region: region.trim() || null, allow_credit: credit,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6 max-w-2xl">
      <div className="flex items-start gap-3">
        <ShieldCheck className="h-7 w-7 text-primary shrink-0" aria-hidden />
        <div>
          <h2 className="text-xl font-bold">الموافقة على المشاركة</h2>
          <p className="text-sm text-muted-foreground mt-1">اقرأ الشروط، ثم املأ معلوماتك. نسخة الموافقة {CONSENT_VERSION}.</p>
        </div>
      </div>

      <ul className="space-y-2 text-sm leading-relaxed list-disc pr-5">
        {TERMS.map((t) => <li key={t}>{t}</li>)}
      </ul>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="signer-name">الاسم (اختياري)</Label>
          <Input id="signer-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="signer-region">المحافظة (اختياري)</Label>
          <Input id="signer-region" value={region} onChange={(e) => setRegion(e.target.value)} maxLength={40}
            placeholder="مثال: إربد" />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">الفئة العمرية</legend>
        <RadioGroup value={age} onValueChange={(v) => setAge(v as AgeGroup)} className="flex flex-wrap gap-4">
          {AGE.map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm cursor-pointer">
              <RadioGroupItem value={a} /> <span dir="ltr">{a}</span>
            </label>
          ))}
        </RadioGroup>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">علاقتك بلغة الإشارة</legend>
        <RadioGroup value={hearing} onValueChange={(v) => setHearing(v as HearingStatus)} className="flex flex-wrap gap-4">
          {HEARING.map((h) => (
            <label key={h.v} className="flex items-center gap-2 text-sm cursor-pointer">
              <RadioGroupItem value={h.v} /> {h.label}
            </label>
          ))}
        </RadioGroup>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">اليد المسيطرة في الإشارة</legend>
        <RadioGroup value={hand} onValueChange={(v) => setHand(v as 'right' | 'left')} className="flex gap-4">
          <label className="flex items-center gap-2 text-sm cursor-pointer"><RadioGroupItem value="right" /> اليمنى</label>
          <label className="flex items-center gap-2 text-sm cursor-pointer"><RadioGroupItem value="left" /> اليسرى</label>
        </RadioGroup>
      </fieldset>

      <div className="space-y-3 border-t border-border pt-4">
        <label className="flex items-start gap-2 text-sm cursor-pointer">
          <Checkbox checked={credit} onCheckedChange={(v) => setCredit(v === true)} className="mt-0.5" />
          أوافق على ذكر اسمي ضمن المساهمين في المترجم (اختياري).
        </label>
        <label className="flex items-start gap-2 text-sm font-semibold cursor-pointer">
          <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} className="mt-0.5" />
          قرأت الشروط أعلاه وأوافق عليها، وعمري 18 سنة أو أكثر.
        </label>
      </div>

      <Button type="submit" disabled={!ready} className="w-full sm:w-auto">
        {busy && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
        {initial ? 'تحديث معلوماتي' : 'أوافق وأبدأ التسجيل'}
      </Button>
    </form>
  );
};
