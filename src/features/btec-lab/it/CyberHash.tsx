import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileCheck2, Fingerprint, RefreshCw, ShieldAlert, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabLaw, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { hammingBits, hexBitDiff } from './cyber-tools';

async function sha256Buffer(data: ArrayBuffer | Uint8Array): Promise<string> {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes).buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Text(text: string): Promise<string> {
  return sha256Buffer(new TextEncoder().encode(text));
}

function randomSaltHex(bytes = 8): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const CyberHash: React.FC = () => {
  // Avalanche inputs
  const [textA, setTextA] = useState('مرحبا بطلبة BTEC في الأردن');
  const [textB, setTextB] = useState('مرحبا بطلبة BTEC في الأردن.');
  const [hashA, setHashA] = useState('');
  const [hashB, setHashB] = useState('');

  // Salt demo
  const [saltSecret, setSaltSecret] = useState('demo-pass-2026');
  const [salt1, setSalt1] = useState(() => randomSaltHex(8));
  const [salt2, setSalt2] = useState(() => randomSaltHex(8));
  const [unsaltedHash, setUnsaltedHash] = useState('');
  const [saltedHash1, setSaltedHash1] = useState('');
  const [saltedHash2, setSaltedHash2] = useState('');

  // Local file integrity check
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number; hash: string } | null>(null);
  const [fileBusy, setFileBusy] = useState(false);
  const [expectedHash, setExpectedHash] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([sha256Text(textA), sha256Text(textB)]).then(([a, b]) => {
      if (!alive) return;
      setHashA(a);
      setHashB(b);
    });
    return () => { alive = false; };
  }, [textA, textB]);

  useEffect(() => {
    let alive = true;
    Promise.all([
      sha256Text(saltSecret),
      sha256Text(`${salt1}:${saltSecret}`),
      sha256Text(`${salt2}:${saltSecret}`),
    ]).then(([u, s1, s2]) => {
      if (!alive) return;
      setUnsaltedHash(u);
      setSaltedHash1(s1);
      setSaltedHash2(s2);
    });
    return () => { alive = false; };
  }, [saltSecret, salt1, salt2]);

  const diffBits = useMemo(() => (hashA && hashB ? hammingBits(hashA, hashB) : 0), [hashA, hashB]);
  const bitGrid = useMemo(() => (hashA && hashB ? hexBitDiff(hashA, hashB) : { bitsA: [], bitsB: [], diff: [] }), [hashA, hashB]);
  const diffPct = hashA && hashB ? Math.round((diffBits / 256) * 1000) / 10 : 0;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileBusy(true);
    try {
      const buf = await file.arrayBuffer();
      const digest = await sha256Buffer(buf);
      setFileInfo({ name: file.name, size: file.size, hash: digest });
    } finally {
      setFileBusy(false);
    }
  };

  const normalizedExpected = expectedHash.trim().toLowerCase().replace(/\s+/g, '');
  const integrityStatus: 'idle' | 'match' | 'mismatch' =
    !fileInfo || !normalizedExpected
      ? 'idle'
      : fileInfo.hash === normalizedExpected
        ? 'match'
        : 'mismatch';

  return (
    <div className="space-y-5">
      {/* Avalanche effect */}
      <LabPanel title="البصمة الرقمية SHA-256 وتأثير الانهيار (Avalanche Effect)">
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            دالة التجزئة (Hash Function) تحوّل أي نص أو ملف إلى بصمة ثابتة بطول 256 بت (64 خانة ست عشرية) باتجاه واحد لا يمكن عكسه. لاحظ كيف يؤدي تغيير حرف واحد أو نقطة واحدة إلى قلب نحو 50% من البتات!
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="hash-a" className="text-xs font-bold text-foreground">النص الأول (A)</label>
              <textarea
                id="hash-a"
                rows={2}
                value={textA}
                onChange={(e) => setTextA(e.target.value)}
                dir="auto"
                className="w-full rounded-xl border border-input bg-background p-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="rounded-xl border border-border bg-background p-2.5 font-mono text-[11px] break-all text-primary" dir="ltr">
                {hashA || '...'}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="hash-b" className="text-xs font-bold text-foreground">النص الثاني (B)</label>
              <textarea
                id="hash-b"
                rows={2}
                value={textB}
                onChange={(e) => setTextB(e.target.value)}
                dir="auto"
                className="w-full rounded-xl border border-input bg-background p-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <div className="rounded-xl border border-border bg-background p-2.5 font-mono text-[11px] break-all text-gold" dir="ltr">
                {hashB || '...'}
              </div>
            </div>
          </div>

          <LabReadouts
            items={[
              { label: 'طول البصمة', value: '256', unit: 'بت', tone: 'primary' },
              { label: 'البتات المختلفة', value: `${diffBits} / 256`, tone: diffBits === 0 ? 'success' : 'destructive' },
              { label: 'نسبة التغيير', value: `${diffPct}%`, tone: 'warning' },
              { label: 'تطابق النصين', value: diffBits === 0 ? 'متطابقان' : 'مختلفان', tone: diffBits === 0 ? 'success' : 'gold' },
            ]}
          />

          {/* 256-bit visual matrix */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-foreground">مقارنة البصمتين بتّا بتّا (256 بت)</span>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-3 w-3 rounded-sm bg-destructive" aria-hidden />
                  بت متغير ({diffBits})
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-3 w-3 rounded-sm bg-muted border border-border" aria-hidden />
                  بت متطابق ({256 - diffBits})
                </span>
              </div>
            </div>
            <div
              role="img"
              aria-label={`مصفوفة من 256 بت توضح اختلاف ${diffBits} بت بين البصمتين بنسبة ${diffPct} بالمئة`}
              className="grid grid-cols-16 gap-1 rounded-2xl border border-border bg-background p-3 sm:grid-cols-32"
              dir="ltr"
              style={{ gridTemplateColumns: 'repeat(32, minmax(0, 1fr))' }}
            >
              {bitGrid.diff.map((d, idx) => (
                <span
                  key={idx}
                  title={`Bit ${idx + 1}: A=${bitGrid.bitsA[idx]}, B=${bitGrid.bitsB[idx]}`}
                  className={`h-2.5 w-full rounded-[2px] ${d ? 'bg-destructive' : 'bg-muted border border-border/50'}`}
                />
              ))}
            </div>
          </div>
        </div>
      </LabPanel>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Salt demonstration */}
        <LabPanel title="لماذا نضيف الملح الرقمي (Salt)؟">
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              لو اختار مستخدمان كلمة المرور التجريبية نفسها، سينتج عن التجزئة العادية بصمتان متطابقتان تماما، فيكشف المهاجم تشابهما عبر جداول قوس قزح (Rainbow Tables). إضافة ملح عشوائي فريد لكل حساب تجعل كل بصمة مختلفة كليا.
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[160px]">
                <label htmlFor="salt-secret" className="text-xs font-bold text-foreground">كلمة تجريبية مشتركة لحسابين</label>
                <input
                  id="salt-secret"
                  type="text"
                  value={saltSecret}
                  onChange={(e) => setSaltSecret(e.target.value)}
                  dir="ltr"
                  className="mt-1 w-full rounded-xl border border-input bg-background px-3 py-1.5 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => { setSalt1(randomSaltHex(8)); setSalt2(randomSaltHex(8)); }}
                className="gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                توليد ملح جديد
              </Button>
            </div>

            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-3 space-y-1">
              <div className="text-xs font-black text-destructive">بدون ملح (متطابقتان تماما!)</div>
              <div className="font-mono text-[11px] break-all text-foreground" dir="ltr">سارة: {unsaltedHash}</div>
              <div className="font-mono text-[11px] break-all text-foreground" dir="ltr">عمر : {unsaltedHash}</div>
            </div>

            <div className="rounded-2xl border border-success/30 bg-success/5 p-3 space-y-2">
              <div className="text-xs font-black text-success">مع ملح فريد لكل حساب (مختلفتان تماما)</div>
              <div className="space-y-0.5">
                <div className="text-[11px] text-muted-foreground" dir="ltr">سارة (salt = {salt1})</div>
                <div className="font-mono text-[11px] break-all text-foreground" dir="ltr">{saltedHash1}</div>
              </div>
              <div className="space-y-0.5">
                <div className="text-[11px] text-muted-foreground" dir="ltr">عمر (salt = {salt2})</div>
                <div className="font-mono text-[11px] break-all text-foreground" dir="ltr">{saltedHash2}</div>
              </div>
            </div>
          </div>
        </LabPanel>

        {/* File integrity checker */}
        <LabPanel title="التحقق من سلامة ملف محلي (File Integrity)">
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              اختر أي ملف من جهازك لحساب بصمته <code dir="ltr">SHA-256</code> محليا داخل المتصفح دون رفعه أبدا، ثم قارنها بالبصمة المنشورة للتحقق من عدم تعديله أو تلفه.
            </p>

            <label
              htmlFor="hash-file-input"
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-background p-5 text-center transition hover:border-primary focus-within:ring-2 focus-within:ring-ring"
            >
              <Upload className="h-6 w-6 text-primary" aria-hidden />
              <span className="text-xs font-bold text-foreground">
                {fileBusy ? 'جار حساب البصمة...' : 'اختر ملفا من جهازك لفحص بصمته'}
              </span>
              <span className="text-[11px] text-muted-foreground">يعمل محليا تماما ولا يغادر الملف جهازك</span>
              <input id="hash-file-input" type="file" onChange={handleFileChange} className="sr-only" />
            </label>

            {fileInfo && (
              <div className="rounded-2xl border border-border bg-background p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-foreground">
                    <Fingerprint className="h-4 w-4 text-primary" aria-hidden />
                    {fileInfo.name}
                  </span>
                  <span className="font-mono text-muted-foreground" dir="ltr">
                    {(fileInfo.size / 1024).toFixed(1)} KB
                  </span>
                </div>
                <div className="font-mono text-[11px] break-all text-primary" dir="ltr">{fileInfo.hash}</div>
                <div className="flex flex-wrap gap-1.5">
                  <Button type="button" size="sm" variant="outline" onClick={() => setExpectedHash(fileInfo.hash)}>
                    انسخها كمرجع سليم
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const flipped = (fileInfo.hash[0] === 'a' ? 'b' : 'a') + fileInfo.hash.slice(1);
                      setExpectedHash(flipped);
                    }}
                  >
                    حاكِ تعديلا في البصمة
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="expected-hash" className="text-xs font-bold text-foreground">
                البصمة المتوقعة للمقارنة (SHA-256)
              </label>
              <input
                id="expected-hash"
                type="text"
                value={expectedHash}
                onChange={(e) => setExpectedHash(e.target.value)}
                dir="ltr"
                placeholder="ألصق بصمة مكونة من 64 خانة ست عشرية..."
                className="w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div aria-live="polite">
              {integrityStatus === 'match' && (
                <div className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3 text-xs font-bold text-success">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                  البصمتان متطابقتان تماما: سلامة الملف (Integrity) مؤكدة.
                </div>
              )}
              {integrityStatus === 'mismatch' && (
                <div className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs font-bold text-destructive">
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
                  تنبيه: البصمة غير متطابقة! الملف تعرض لتعديل أو تلف أو لم يكتمل تنزيله.
                </div>
              )}
              {integrityStatus === 'idle' && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <FileCheck2 className="h-4 w-4 shrink-0" aria-hidden />
                  اختر ملفا ثم أدخل البصمة المرجعية للتحقق الفوري.
                </div>
              )}
            </div>
          </div>
        </LabPanel>
      </div>

      <LabLaw
        title="خصائص التجزئة التشفيرية الآمنة (Cryptographic Hash)"
        formulas={['SHA-256(M) → 256 bits', 'تغيير 1 bit في M ≈ تغيير 50% من بتات الناتج']}
        note="البصمة لا تُستخدم للتشفير القابل للعكس، بل للتحقق من سلامة الملفات وتخزين كلمات المرور بأمان (مع ملح وخوارزميات بطيئة مثل Argon2 أو bcrypt)."
      />
    </div>
  );
};

export default CyberHash;
