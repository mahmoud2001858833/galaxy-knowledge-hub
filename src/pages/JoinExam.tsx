import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Loader2 } from 'lucide-react';
import { PageHeader, PageShell } from '@/components/layout/PageShell';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from '@/components/ui/input-otp';
import { resolveJoinCode } from '@/lib/examCreator/api';

// Separate, clearly bordered boxes (the default joined slots are nearly invisible on bg-card).
const SLOT = 'h-12 w-9 sm:h-14 sm:w-12 rounded-xl border-2 border-border bg-background text-xl sm:text-2xl font-bold first:rounded-xl last:rounded-xl first:border-l-2';

/** /join: a student types the 6-digit code their teacher shows and lands on the exam. */
const JoinExam: React.FC = () => {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const go = async (value = code) => {
    if (!/^\d{6}$/.test(value) || busy) return;
    setBusy(true); setErr('');
    try {
      const token = await resolveJoinCode(value);
      if (token) navigate(`/exam/${token}`);
      else setErr('لا يوجد امتحان مفتوح بهذا الرمز. تأكد من الأرقام أو اسأل معلمك.');
    } catch {
      setErr(navigator.onLine ? 'تعذّر التحقق من الرمز الآن. حاول بعد قليل.' : 'لا يوجد اتصال بالإنترنت. تحقق منه وحاول مجدداً.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell>
      <PageHeader icon={KeyRound} title="ادخل امتحاناً" description="اكتب الرمز المكوّن من 6 أرقام الذي يعرضه معلمك."
        crumbs={[{ label: 'الامتحانات والتقييم', to: '/exams' }, { label: 'ادخل امتحاناً' }]} />
      <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-sm space-y-5 text-center">
        <div dir="ltr" className="flex justify-center">
          <InputOTP maxLength={6} value={code} inputMode="numeric" pattern="^[0-9]*$" autoFocus aria-label="رمز الامتحان"
            onChange={(v) => { setCode(v); setErr(''); }} onComplete={(v: string) => void go(v)}>
            <InputOTPGroup className="gap-1.5 sm:gap-2">
              {[0, 1, 2].map((i) => <InputOTPSlot key={i} index={i} className={SLOT} />)}
            </InputOTPGroup>
            <InputOTPSeparator />
            <InputOTPGroup className="gap-1.5 sm:gap-2">
              {[3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} className={SLOT} />)}
            </InputOTPGroup>
          </InputOTP>
        </div>
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
        <Button size="lg" className="w-full" disabled={code.length !== 6 || busy} onClick={() => void go()}>
          {busy && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}ادخل
        </Button>
        <p className="text-xs text-muted-foreground">سجّل الدخول قبل البدء لتُحفظ نتيجتك في ملف نموّك.</p>
      </div>
    </PageShell>
  );
};

export default JoinExam;
