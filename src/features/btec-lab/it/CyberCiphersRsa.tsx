import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Lock, Unlock, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabLaw, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import {
  checkCipherAnswer,
  CIPHER_CHALLENGES,
  rsaDecrypt,
  rsaEncrypt,
  rsaKeys,
  validateRsaPrimes,
} from './cyber-tools';
import { NumberInput } from '../shared/DraftInput';

const RSA_PRESETS = [
  { label: 'p=11, q=13', p: 11, q: 13 },
  { label: 'p=17, q=19', p: 17, q: 19 },
  { label: 'p=23, q=29', p: 23, q: 29 },
  { label: 'p=61, q=53', p: 61, q: 53 },
] as const;

export const CyberRsaSection: React.FC = () => {
  const [rsaP, setRsaP] = useState(11);
  const [rsaQ, setRsaQ] = useState(13);
  const [rsaMsg, setRsaMsg] = useState(9);

  const rsaError = useMemo(() => validateRsaPrimes(rsaP, rsaQ), [rsaP, rsaQ]);
  const rsaCalc = useMemo(() => {
    if (rsaError) return null;
    try {
      const keys = rsaKeys(rsaP, rsaQ);
      const maxM = Number(keys.n - 1n);
      const clampedM = Math.max(0, Math.min(maxM, Math.trunc(rsaMsg)));
      const c = rsaEncrypt(BigInt(clampedM), keys.e, keys.n);
      const decrypted = rsaDecrypt(c, keys.d, keys.n);
      return { keys, m: BigInt(clampedM), c, decrypted };
    } catch {
      return null;
    }
  }, [rsaError, rsaP, rsaQ, rsaMsg]);

  return (
    <div className="space-y-5">
      <LabPanel title="التشفير غير المتماثل (Public-Key Cryptography / RSA)">
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            في التشفير بالمفتاح العام يملك الجميع المفتاح العام <code dir="ltr">(e, n)</code> لتشفير الرسالة، لكن لا يستطيع فكها إلا صاحب المفتاح الخاص <code dir="ltr">(d, n)</code>. هنا نستخدم أعدادا أولية صغيرة للفهم (في الواقع تكون الأعداد أكبر من 600 خانة عشرية).
          </p>

          <div className="flex flex-wrap gap-1.5">
            {RSA_PRESETS.map((pr) => (
              <Button
                key={pr.label}
                type="button"
                size="sm"
                variant={rsaP === pr.p && rsaQ === pr.q ? 'default' : 'outline'}
                onClick={() => { setRsaP(pr.p); setRsaQ(pr.q); }}
                dir="ltr"
              >
                {pr.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="rsa-p" className="text-xs font-bold text-foreground">العدد الأولي الأول (p)</label>
              <NumberInput
                id="rsa-p"
                min={3}
                max={9999}
                value={rsaP}
                onNumber={(n) => setRsaP(Math.min(9999, Math.abs(Math.trunc(n))))}
                dir="ltr"
                className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="rsa-q" className="text-xs font-bold text-foreground">العدد الأولي الثاني (q)</label>
              <NumberInput
                id="rsa-q"
                min={3}
                max={9999}
                value={rsaQ}
                onNumber={(n) => setRsaQ(Math.min(9999, Math.abs(Math.trunc(n))))}
                dir="ltr"
                className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div>
              <label htmlFor="rsa-m" className="text-xs font-bold text-foreground">
                الرسالة الرقمية (m أقل من n)
              </label>
              <NumberInput
                id="rsa-m"
                min={0}
                max={rsaCalc ? Number(rsaCalc.keys.n - 1n) : 100}
                value={rsaMsg}
                onNumber={(n) => setRsaMsg(Math.min(9999, Math.abs(Math.trunc(n))))}
                dir="ltr"
                className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          {rsaError && (
            <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-bold text-destructive">
              {rsaError}
            </div>
          )}

          {rsaCalc && (
            <>
              <LabReadouts
                items={[
                  { label: 'المقياس n = p×q', value: rsaCalc.keys.n.toString(), tone: 'primary' },
                  { label: 'دالة أويلر φ(n)', value: rsaCalc.keys.phi.toString(), tone: 'gold' },
                  { label: 'المفتاح العام (e, n)', value: `(${rsaCalc.keys.e}, ${rsaCalc.keys.n})`, tone: 'success' },
                  { label: 'المفتاح الخاص (d, n)', value: `(${rsaCalc.keys.d}, ${rsaCalc.keys.n})`, tone: 'warning' },
                ]}
              />

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-border bg-background p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-black text-primary">
                    <Lock className="h-4 w-4" aria-hidden />
                    1. التشفير بالمفتاح العام
                  </div>
                  <code className="block font-mono text-xs text-foreground" dir="ltr">
                    c = m^e mod n = {rsaCalc.m.toString()}^{rsaCalc.keys.e.toString()} mod {rsaCalc.keys.n.toString()} = {rsaCalc.c.toString()}
                  </code>
                  <p className="text-xs text-muted-foreground">يرسل المرسل الرقم المشفر {rsaCalc.c.toString()} عبر الشبكة.</p>
                </div>

                <div className="rounded-2xl border border-border bg-background p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-black text-success">
                    <Unlock className="h-4 w-4" aria-hidden />
                    2. فك التشفير بالمفتاح الخاص
                  </div>
                  <code className="block font-mono text-xs text-foreground" dir="ltr">
                    m = c^d mod n = {rsaCalc.c.toString()}^{rsaCalc.keys.d.toString()} mod {rsaCalc.keys.n.toString()} = {rsaCalc.decrypted.toString()}
                  </code>
                  <p className="text-xs text-muted-foreground">
                    عاد الرقم الأصلي ({rsaCalc.decrypted.toString()}) بدقة لأن <code dir="ltr">e × d ≡ 1 (mod φ(n))</code>.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </LabPanel>

      <LabLaw
        title="معادلات RSA الأساسية"
        formulas={['n = p × q', 'φ(n) = (p − 1)(q − 1)', 'e × d ≡ 1 (mod φ(n))', 'c = m^e mod n', 'm = c^d mod n']}
        note="الأمان يعتمد على صعوبة تحليل العدد الضخم n إلى عامليه الأوليين p و q."
      />
    </div>
  );
};

interface ChallengesProps {
  results: Record<string, 'correct' | 'wrong'>;
  onResult: (id: string, status: 'correct' | 'wrong') => void;
}

export const CyberChallengesSection: React.FC<ChallengesProps> = ({ results, onResult }) => {
  const practice = useToolPractice();
  const [chIdx, setChIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [shownHints, setShownHints] = useState<Record<string, boolean>>({});

  const activeCh = CIPHER_CHALLENGES[chIdx];
  const solvedCount = CIPHER_CHALLENGES.filter((c) => results[c.id] === 'correct').length;

  const submitChallenge = () => {
    const ok = checkCipherAnswer(activeCh, answers[activeCh.id] ?? '');
    onResult(activeCh.id, ok ? 'correct' : 'wrong');
    practice.attempt(`cyber-cipher-${activeCh.id}`, ok);
  };

  const revealHint = () => {
    if (!shownHints[activeCh.id]) {
      setShownHints((h) => ({ ...h, [activeCh.id]: true }));
      practice.skip(`cyber-cipher-${activeCh.id}`);
    }
  };

  return (
    <LabPanel title={`تحديات فك التشفير (${solvedCount} من ${CIPHER_CHALLENGES.length} محلول)`}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {CIPHER_CHALLENGES.map((ch, idx) => {
            const st = results[ch.id];
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChIdx(idx)}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  idx === chIdx
                    ? 'border-transparent bg-primary text-primary-foreground'
                    : st === 'correct'
                      ? 'border-success/50 bg-success/10 text-success'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {idx + 1} {st === 'correct' ? '✓' : ''}
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
          <div className="text-sm font-black text-foreground">{activeCh.title}</div>
          <p className="text-xs text-muted-foreground">{activeCh.clue}</p>
          <div
            className="rounded-xl border border-primary/30 bg-card p-3 font-mono text-sm font-black text-primary break-words"
            dir={activeCh.dir}
          >
            {activeCh.ciphertext}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cipher-ch-answer" className="text-xs font-bold text-foreground">
              أدخل النص الأصلي بعد فك التشفير
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="cipher-ch-answer"
                type="text"
                value={answers[activeCh.id] ?? ''}
                onChange={(e) => setAnswers((a) => ({ ...a, [activeCh.id]: e.target.value }))}
                onKeyDown={(e) => { if (e.key === 'Enter') submitChallenge(); }}
                dir={activeCh.dir}
                placeholder={activeCh.dir === 'ltr' ? 'اكتب الإجابة هنا...' : 'اكتب الجملة المفكوكة هنا...'}
                className="flex-1 rounded-xl border border-input bg-card px-3 py-2 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button type="button" onClick={submitChallenge}>تحقق</Button>
              <Button type="button" variant="outline" onClick={revealHint} className="gap-1.5">
                <HelpCircle className="h-4 w-4" />
                تلميح
              </Button>
            </div>
          </div>

          {shownHints[activeCh.id] && (
            <div className="rounded-xl border border-gold/40 bg-accent/50 p-3 text-xs text-accent-foreground">
              <strong>تلميح:</strong> {activeCh.hint}
            </div>
          )}

          <div aria-live="polite">
            {results[activeCh.id] === 'correct' && (
              <div className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3 text-xs font-bold text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                إجابة صحيحة! النص الأصلي هو: <span dir={activeCh.dir}>{activeCh.answer}</span>
              </div>
            )}
            {results[activeCh.id] === 'wrong' && (
              <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-bold text-destructive">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden />
                الإجابة غير مطابقة بعد. راجع الإزاحة أو المفتاح وجرّب مجددا.
              </div>
            )}
          </div>

          <div className="flex justify-between pt-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={chIdx === 0}
              onClick={() => setChIdx((i) => Math.max(0, i - 1))}
            >
              السابق
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={chIdx === CIPHER_CHALLENGES.length - 1}
              onClick={() => setChIdx((i) => Math.min(CIPHER_CHALLENGES.length - 1, i + 1))}
            >
              التالي
            </Button>
          </div>
        </div>
      </div>
    </LabPanel>
  );
};
