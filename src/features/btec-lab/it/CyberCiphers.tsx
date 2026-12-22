import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabSlider } from '@/features/science-lab/LabKit';
import {
  AR_REF_FREQ,
  ARABIC_ALPHA,
  ARABIC_NORMALIZATION_NOTE,
  breakCaesar,
  caesar,
  CIPHER_CHALLENGES,
  EN_REF_FREQ,
  LATIN_ALPHA,
  letterFrequency,
  stringToHex,
  substitution,
  vigenere,
  xorCipher,
} from './cyber-tools';
import { CyberChallengesSection, CyberRsaSection } from './CyberCiphersRsa';

type CipherView = 'caesar' | 'vigenere' | 'rsa' | 'challenges';

const CaesarWheel: React.FC<{ script: 'ar' | 'en'; shift: number }> = ({ script, shift }) => {
  const letters = Array.from(script === 'ar' ? ARABIC_ALPHA : LATIN_ALPHA);
  const n = letters.length;
  const cx = 170;
  const cy = 170;
  const rOuter = 138;
  const rInner = 96;
  const normShift = ((shift % n) + n) % n;

  return (
    <svg
      viewBox="0 0 340 340"
      className="mx-auto block h-auto w-full max-w-[320px]"
      role="img"
      aria-label={`عجلة شيفرة قيصر للأبجدية ${script === 'ar' ? 'العربية' : 'الإنجليزية'} بإزاحة ${normShift}`}
    >
      <circle cx={cx} cy={cy} r={158} className="fill-card stroke-border" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={118} className="fill-primary/10 stroke-primary/40" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={72} className="fill-background stroke-border" strokeWidth={1.5} />

      {letters.map((ch, i) => {
        const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
        const ox = cx + Math.cos(angle) * rOuter;
        const oy = cy + Math.sin(angle) * rOuter;
        const ix = cx + Math.cos(angle) * rInner;
        const iy = cy + Math.sin(angle) * rInner;
        const cipherChar = letters[(i + normShift) % n];
        const isFirst = i === 0;
        return (
          <g key={ch}>
            <line
              x1={cx + Math.cos(angle) * 74}
              y1={cy + Math.sin(angle) * 74}
              x2={cx + Math.cos(angle) * 156}
              y2={cy + Math.sin(angle) * 156}
              className="stroke-border/40"
              strokeWidth={0.75}
            />
            <text
              x={ox}
              y={oy + 4}
              textAnchor="middle"
              className={isFirst ? 'fill-gold text-[13px] font-black' : 'fill-foreground text-[11px] font-bold'}
            >
              {ch}
            </text>
            <text
              x={ix}
              y={iy + 4}
              textAnchor="middle"
              className={isFirst ? 'fill-primary text-[13px] font-black' : 'fill-primary/85 text-[11px] font-bold'}
            >
              {cipherChar}
            </text>
          </g>
        );
      })}

      <text x={cx} y={cy - 8} textAnchor="middle" className="fill-muted-foreground text-[11px] font-bold">
        الإزاحة
      </text>
      <text x={cx} y={cy + 16} textAnchor="middle" className="fill-primary font-mono text-[22px] font-black">
        +{normShift}
      </text>
      <text x={cx} y={cy + 36} textAnchor="middle" className="fill-muted-foreground text-[10px]">
        {letters[0]} → {letters[normShift]}
      </text>
    </svg>
  );
};

const CyberCiphers: React.FC = () => {
  const [view, setView] = useState<CipherView>('caesar');

  const [script, setScript] = useState<'ar' | 'en'>('ar');
  const [shift, setShift] = useState(3);
  const [caesarMode, setCaesarMode] = useState<'enc' | 'dec'>('enc');
  const [caesarText, setCaesarText] = useState('الامن السيبراني يبدا بالوعي');

  const [symKind, setSymKind] = useState<'vigenere' | 'sub' | 'xor'>('vigenere');
  const [vigMode, setVigMode] = useState<'enc' | 'dec'>('enc');
  const [symText, setSymText] = useState('SECURE LAB');
  const [vigKey, setVigKey] = useState('KEY');
  const [subAlphabet, setSubAlphabet] = useState('ZYXWVUTSRQPONMLKJIHGFEDCBA');
  const [xorKey, setXorKey] = useState('K7');
  const [vigHighlight, setVigHighlight] = useState<{ row: number; col: number }>({ row: 10, col: 18 });

  const [results, setResults] = useState<Record<string, 'correct' | 'wrong'>>({});

  const maxShift = script === 'ar' ? 27 : 25;
  const effectiveShift = caesarMode === 'enc' ? shift : -shift;
  const caesarOut = useMemo(() => caesar(caesarText, effectiveShift), [caesarText, effectiveShift]);
  const freqs = useMemo(() => letterFrequency(caesarText).slice(0, 12), [caesarText]);
  const broken = useMemo(() => breakCaesar(caesarText), [caesarText]);

  const symOutput = useMemo(() => {
    if (symKind === 'vigenere') return vigenere(symText, vigKey, vigMode === 'dec');
    if (symKind === 'sub') return substitution(symText, subAlphabet, vigMode === 'dec');
    return xorCipher(symText, xorKey);
  }, [symKind, symText, vigKey, vigMode, subAlphabet, xorKey]);

  const solvedCount = CIPHER_CHALLENGES.filter((c) => results[c.id] === 'correct').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LabChoice
          label="اختر قسم التشفير"
          value={view}
          onChange={setView}
          options={[
            { id: 'caesar', label: 'قيصر وتحليل التكرار' },
            { id: 'vigenere', label: 'فيجنير والاستبدال وXOR' },
            { id: 'rsa', label: 'التشفير بالمفتاح العام RSA' },
            { id: 'challenges', label: `تحديات فك التشفير (${solvedCount}/${CIPHER_CHALLENGES.length})` },
          ]}
        />
      </div>

      {view === 'caesar' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <LabPanel title="عجلة قيصر التفاعلية (Caesar Wheel)">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <LabChoice
                  label="لغة العجلة"
                  value={script}
                  onChange={(v) => {
                    setScript(v);
                    setShift((s) => Math.min(s, v === 'ar' ? 27 : 25));
                    setCaesarText(v === 'ar' ? 'الامن السيبراني يبدا بالوعي' : 'SECURITY STARTS WITH AWARENESS');
                  }}
                  options={[
                    { id: 'ar', label: 'عربي (28 حرفا)' },
                    { id: 'en', label: 'إنجليزي (26 حرفا)' },
                  ]}
                />
                <LabChoice
                  label="اتجاه العملية"
                  value={caesarMode}
                  onChange={setCaesarMode}
                  options={[
                    { id: 'enc', label: 'تشفير (+)' },
                    { id: 'dec', label: 'فك التشفير (−)' },
                  ]}
                />
              </div>

              <CaesarWheel script={script} shift={caesarMode === 'enc' ? shift : (script === 'ar' ? 28 : 26) - shift} />

              <LabSlider label="مقدار الإزاحة" value={shift} min={0} max={maxShift} step={1} onChange={setShift} />

              <p className="rounded-xl border border-border bg-background p-2.5 text-[11px] leading-relaxed text-muted-foreground">
                {ARABIC_NORMALIZATION_NOTE}
              </p>
            </div>
          </LabPanel>

          <div className="space-y-4">
            <LabPanel title="التشفير وفك التشفير المباشر">
              <div className="space-y-3">
                <div>
                  <label htmlFor="caesar-input" className="text-xs font-bold text-foreground">النص المدخل</label>
                  <textarea
                    id="caesar-input"
                    rows={3}
                    value={caesarText}
                    onChange={(e) => setCaesarText(e.target.value)}
                    dir="auto"
                    className="mt-1 w-full rounded-xl border border-input bg-background p-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">الناتج</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCaesarText(caesarOut);
                        setCaesarMode((m) => (m === 'enc' ? 'dec' : 'enc'));
                      }}
                    >
                      انقل الناتج إلى المدخل واعكس
                    </Button>
                  </div>
                  <div
                    className="min-h-[68px] rounded-xl border border-primary/30 bg-primary/5 p-3 font-mono text-sm font-bold text-foreground"
                    dir="auto"
                  >
                    {caesarOut || '—'}
                  </div>
                </div>
              </div>
            </LabPanel>

            <LabPanel title="تحليل التكرار وكسر قيصر (Frequency Analysis)">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    في العربية يتصدر حرف <strong className="text-foreground">ا</strong> ثم <strong className="text-foreground">ل</strong>، وفي الإنجليزية يتصدر <strong className="text-foreground" dir="ltr">E</strong> ثم <strong className="text-foreground" dir="ltr">T</strong>.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => { setCaesarMode('dec'); setShift(broken.shift); }}
                    className="gap-1.5"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    طبّق أفضل إزاحة (+{broken.shift})
                  </Button>
                </div>

                {freqs.length === 0 ? (
                  <p className="text-xs text-muted-foreground">أدخل حروفا لعرض رسم التكرار.</p>
                ) : (
                  <div className="space-y-1.5" role="img" aria-label="رسم بياني لتكرار الحروف في النص المدخل">
                    {freqs.map((f) => {
                      const refVal = f.script === 'ar' ? AR_REF_FREQ[f.letter] ?? 0 : EN_REF_FREQ[f.letter] ?? 0;
                      return (
                        <div key={f.letter} className="grid grid-cols-[2rem_minmax(0,1fr)_5.5rem] items-center gap-2 text-xs">
                          <span className="text-center font-mono font-black text-foreground">{f.letter}</span>
                          <div className="h-3 overflow-hidden rounded-full bg-muted">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, f.pct * 3.5)}%` }} />
                          </div>
                          <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
                            {f.pct}% (مرجع {refVal}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {caesarText.trim().length > 0 && (
                  <div className="rounded-xl border border-border bg-background p-3 text-xs space-y-1">
                    <div className="font-bold text-foreground">
                      أفضل تخمين لكسر النص كشيفرة قيصر (إزاحة +{broken.shift}):
                    </div>
                    <div className="font-mono text-primary" dir="auto">{broken.plaintext}</div>
                  </div>
                )}
              </div>
            </LabPanel>
          </div>
        </div>
      )}

      {view === 'vigenere' && (
        <div className="space-y-5">
          <LabPanel title="فيجنير (Vigenère) والاستبدال وXOR">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <LabChoice
                  label="نوع الشيفرة"
                  value={symKind}
                  onChange={setSymKind}
                  options={[
                    { id: 'vigenere', label: 'فيجنير (Vigenère)' },
                    { id: 'sub', label: 'الاستبدال (Substitution)' },
                    { id: 'xor', label: 'بوابة XOR' },
                  ]}
                />
                {symKind !== 'xor' && (
                  <LabChoice
                    label="الوضع"
                    value={vigMode}
                    onChange={setVigMode}
                    options={[
                      { id: 'enc', label: 'تشفير' },
                      { id: 'dec', label: 'فك التشفير' },
                    ]}
                  />
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="sym-input" className="text-xs font-bold text-foreground">النص المدخل</label>
                  <textarea
                    id="sym-input"
                    rows={3}
                    value={symText}
                    onChange={(e) => setSymText(e.target.value)}
                    dir="auto"
                    className="w-full rounded-xl border border-input bg-background p-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                <div className="space-y-2">
                  {symKind === 'vigenere' && (
                    <>
                      <label htmlFor="vig-key" className="text-xs font-bold text-foreground">كلمة المفتاح (عربي أو إنجليزي)</label>
                      <input
                        id="vig-key"
                        type="text"
                        value={vigKey}
                        onChange={(e) => setVigKey(e.target.value)}
                        dir="auto"
                        className="w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <p className="text-xs text-muted-foreground">
                        يتغير مقدار الإزاحة لكل حرف حسب الحرف المقابل في المفتاح، مما يكسر تحليل التكرار البسيط.
                      </p>
                    </>
                  )}
                  {symKind === 'sub' && (
                    <>
                      <label htmlFor="sub-alpha" className="text-xs font-bold text-foreground">أبجدية الاستبدال (26 إنجليزيا أو 28 عربيا)</label>
                      <input
                        id="sub-alpha"
                        type="text"
                        value={subAlphabet}
                        onChange={(e) => setSubAlphabet(e.target.value)}
                        dir="ltr"
                        className="w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <Button type="button" size="sm" variant="outline" onClick={() => setSubAlphabet('ZYXWVUTSRQPONMLKJIHGFEDCBA')}>
                          Atbash إنجليزي
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => setSubAlphabet(Array.from(ARABIC_ALPHA).reverse().join(''))}>
                          Atbash عربي
                        </Button>
                      </div>
                    </>
                  )}
                  {symKind === 'xor' && (
                    <>
                      <label htmlFor="xor-key" className="text-xs font-bold text-foreground">مفتاح XOR</label>
                      <input
                        id="xor-key"
                        type="text"
                        value={xorKey}
                        onChange={(e) => setXorKey(e.target.value)}
                        dir="ltr"
                        className="w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <p className="text-xs text-muted-foreground">
                        خاصية XOR المميزة: تطبيق نفس المفتاح مرتين يعيد النص الأصلي <code dir="ltr">(M ⊕ K) ⊕ K = M</code>.
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-primary/30 bg-primary/5 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-foreground">
                  <span>{symKind === 'xor' ? 'الناتج بالنظام الست عشري (Hex)' : 'النص الناتج'}</span>
                  {symKind === 'xor' && (
                    <span className="text-success">
                      التحقق من العكس: {xorCipher(symOutput, xorKey) === symText ? 'متطابق ✓' : 'غير متطابق'}
                    </span>
                  )}
                </div>
                <div className="break-all font-mono text-sm font-black text-foreground" dir={symKind === 'xor' ? 'ltr' : 'auto'}>
                  {symKind === 'xor' ? stringToHex(symOutput) : symOutput || '—'}
                </div>
              </div>
            </div>
          </LabPanel>

          {symKind === 'vigenere' && (
            <LabPanel title="جدول فيجنير التفاعلي (Vigenère Square)">
              <p className="mb-2 text-xs text-muted-foreground">
                اضغط على أي خلية لترى التقاء صف المفتاح مع عمود الحرف الأصلي:{' '}
                <strong className="font-mono text-primary" dir="ltr">
                  Plain {LATIN_ALPHA[vigHighlight.col]} + Key {LATIN_ALPHA[vigHighlight.row]} →{' '}
                  {LATIN_ALPHA[(vigHighlight.col + vigHighlight.row) % 26]}
                </strong>
              </p>
              <div className="overflow-x-auto">
                <table className="border-collapse font-mono text-[10px]" dir="ltr" aria-label="جدول فيجنير للأحرف الإنجليزية">
                  <thead>
                    <tr>
                      <th className="border border-border bg-muted px-1.5 py-1 text-muted-foreground">K\P</th>
                      {Array.from(LATIN_ALPHA).map((ch, c) => (
                        <th key={ch} className={`border border-border px-1.5 py-1 ${c === vigHighlight.col ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                          {ch}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from(LATIN_ALPHA).slice(0, 14).map((rowCh, r) => (
                      <tr key={rowCh}>
                        <th className={`border border-border px-1.5 py-0.5 ${r === vigHighlight.row ? 'bg-gold text-gold-foreground' : 'bg-muted text-foreground'}`}>
                          {rowCh}
                        </th>
                        {Array.from(LATIN_ALPHA).map((_, c) => {
                          const letter = LATIN_ALPHA[(r + c) % 26];
                          const isHit = r === vigHighlight.row && c === vigHighlight.col;
                          const isLine = r === vigHighlight.row || c === vigHighlight.col;
                          return (
                            <td key={`${r}-${c}`} className="border border-border/60 p-0">
                              <button
                                type="button"
                                onClick={() => setVigHighlight({ row: r, col: c })}
                                className={`block h-5 w-5 text-center focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring ${
                                  isHit
                                    ? 'bg-primary font-black text-primary-foreground'
                                    : isLine
                                      ? 'bg-primary/15 text-foreground'
                                      : 'bg-card text-muted-foreground hover:bg-muted'
                                }`}
                              >
                                {letter}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </LabPanel>
          )}
        </div>
      )}

      {view === 'rsa' && <CyberRsaSection />}
      {view === 'challenges' && (
        <CyberChallengesSection
          results={results}
          onResult={(id, st) => setResults((r) => ({ ...r, [id]: st }))}
        />
      )}
    </div>
  );
};

export default CyberCiphers;
