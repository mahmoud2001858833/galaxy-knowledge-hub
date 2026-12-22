import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Globe, HelpCircle, Link2, Mail, MessageSquare, ShieldCheck, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LabChoice, LabPanel, LabReadouts } from '@/features/science-lab/LabKit';
import { useToolPractice } from '@/features/science-lab/toolPracticeContext';
import { CHANNEL_LABELS, MessageChannel, PHISH_MESSAGES, URL_DRILLS } from './cyber-phish';

const CyberPhishing: React.FC = () => {
  const practice = useToolPractice();
  const [section, setSection] = useState<'messages' | 'urls'>('messages');

  // Message trainer state
  const [channelFilter, setChannelFilter] = useState<'all' | MessageChannel>('all');
  const [msgIdx, setMsgIdx] = useState(0);
  const [markedParts, setMarkedParts] = useState<Record<string, string[]>>({});
  const [decisions, setDecisions] = useState<Record<string, { choice: 'phish' | 'legit'; correct: boolean }>>({});
  const [hinted, setHinted] = useState<Record<string, boolean>>({});

  // URL anatomy trainer state
  const [urlIdx, setUrlIdx] = useState(0);
  const [urlResults, setUrlResults] = useState<Record<string, { picked: string; correct: boolean }>>({});

  const filteredMessages = useMemo(
    () => (channelFilter === 'all' ? PHISH_MESSAGES : PHISH_MESSAGES.filter((m) => m.channel === channelFilter)),
    [channelFilter],
  );

  const safeMsgIdx = Math.min(msgIdx, Math.max(0, filteredMessages.length - 1));
  const msg = filteredMessages[safeMsgIdx] ?? PHISH_MESSAGES[0];
  const currentMarked = markedParts[msg.id] ?? [];
  const currentDecision = decisions[msg.id];

  const msgStats = useMemo(() => {
    const done = Object.values(decisions);
    const correct = done.filter((d) => d.correct).length;
    return { done: done.length, correct };
  }, [decisions]);

  const urlStats = useMemo(() => {
    const done = Object.values(urlResults);
    const correct = done.filter((d) => d.correct).length;
    return { done: done.length, correct };
  }, [urlResults]);

  const togglePart = (partId: string) => {
    if (currentDecision) return;
    setMarkedParts((prev) => {
      const list = prev[msg.id] ?? [];
      const next = list.includes(partId) ? list.filter((p) => p !== partId) : [...list, partId];
      return { ...prev, [msg.id]: next };
    });
  };

  const submitDecision = (choice: 'phish' | 'legit') => {
    if (currentDecision) return;
    const correct = (choice === 'phish') === msg.isPhish;
    setDecisions((prev) => ({ ...prev, [msg.id]: { choice, correct } }));
    practice.attempt(`cyber-phish-${msg.id}`, correct);
  };

  const showHint = () => {
    if (!hinted[msg.id] && !currentDecision) {
      setHinted((prev) => ({ ...prev, [msg.id]: true }));
      practice.skip(`cyber-phish-${msg.id}`);
    }
  };

  const drill = URL_DRILLS[urlIdx];
  const currentUrlRes = urlResults[drill.id];

  const pickUrlSegment = (segId: string, isRealDomain: boolean) => {
    if (currentUrlRes) return;
    setUrlResults((prev) => ({ ...prev, [drill.id]: { picked: segId, correct: isRealDomain } }));
    practice.attempt(`cyber-url-${drill.id}`, isRealDomain);
  };

  const ChannelIcon =
    msg.channel === 'email' ? Mail : msg.channel === 'sms' ? MessageSquare : msg.channel === 'login' ? Globe : MessageSquare;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LabChoice
          label="اختر نوع التدريب"
          value={section}
          onChange={setSection}
          options={[
            { id: 'messages', label: `كشف الرسائل (${msgStats.done}/${PHISH_MESSAGES.length})` },
            { id: 'urls', label: `تشريح الروابط (${urlStats.done}/${URL_DRILLS.length})` },
          ]}
        />
      </div>

      {section === 'messages' && (
        <div className="space-y-4">
          <LabReadouts
            items={[
              { label: 'رسائل تم فحصها', value: `${msgStats.done} / ${PHISH_MESSAGES.length}`, tone: 'primary' },
              { label: 'قرارات صحيحة', value: String(msgStats.correct), tone: 'success' },
              { label: 'نسبة الدقة', value: msgStats.done ? `${Math.round((msgStats.correct / msgStats.done) * 100)}%` : '—', tone: 'gold' },
              { label: 'القناة الحالية', value: CHANNEL_LABELS[msg.channel], tone: 'warning' },
            ]}
          />

          <LabPanel title="مدرّب كشف التصيّد (Phishing Trainer)">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <LabChoice
                  label="تصفية حسب القناة"
                  value={channelFilter}
                  onChange={(v) => { setChannelFilter(v); setMsgIdx(0); }}
                  options={[
                    { id: 'all', label: `الكل (${PHISH_MESSAGES.length})` },
                    { id: 'email', label: 'بريد إلكتروني' },
                    { id: 'sms', label: 'رسائل SMS' },
                    { id: 'login', label: 'صفحات دخول' },
                    { id: 'social', label: 'تواصل اجتماعي' },
                  ]}
                />
                <span className="text-xs font-bold text-muted-foreground">
                  رسالة {safeMsgIdx + 1} من {filteredMessages.length}
                </span>
              </div>

              <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                  <div className="flex items-center gap-2">
                    <ChannelIcon className="h-4 w-4 text-primary" aria-hidden />
                    <span className="text-sm font-black text-foreground">{msg.title}</span>
                  </div>
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-accent-foreground">
                    {CHANNEL_LABELS[msg.channel]}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground">
                  الخطوة 1: اضغط على الأجزاء التي تراها مشبوهة (إن وجدت) لتعليمها، ثم اختر حكمك في الخطوة 2.
                </p>

                <div className="space-y-2">
                  {msg.parts.map((part) => {
                    const marked = currentMarked.includes(part.id);
                    const revealed = Boolean(currentDecision);
                    return (
                      <div key={part.id} className="space-y-1">
                        <button
                          type="button"
                          aria-pressed={marked}
                          disabled={revealed}
                          onClick={() => togglePart(part.id)}
                          className={`w-full rounded-xl border p-3 text-right transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            revealed
                              ? part.suspicious
                                ? 'border-destructive/60 bg-destructive/10'
                                : 'border-success/40 bg-success/5'
                              : marked
                                ? 'border-warning bg-warning/15 shadow-sm'
                                : 'border-border bg-card hover:border-primary/50'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="font-black text-muted-foreground">{part.label}</span>
                            <div className="flex items-center gap-1.5">
                              {marked && (
                                <span className="rounded-full bg-warning/25 px-2 py-0.5 font-bold text-foreground">
                                  علّمتَه كمشبوه
                                </span>
                              )}
                              {revealed && (
                                <span className={`font-black ${part.suspicious ? 'text-destructive' : 'text-success'}`}>
                                  {part.suspicious ? 'مؤشر تصيّد ⚠' : 'عنصر سليم ✓'}
                                </span>
                              )}
                            </div>
                          </div>
                          <div
                            className={`mt-1.5 break-all text-sm font-bold text-foreground ${part.dir === 'ltr' ? 'font-mono text-xs' : ''}`}
                            dir={part.dir ?? 'rtl'}
                          >
                            {part.text}
                          </div>
                        </button>
                        {revealed && (
                          <p className="px-2 text-xs leading-relaxed text-muted-foreground">
                            • {part.clue}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {hinted[msg.id] && !currentDecision && (
                  <div className="rounded-xl border border-gold/40 bg-accent/50 p-3 text-xs text-accent-foreground">
                    <strong>تلميح:</strong> افحص نطاق المرسل والرابط جيدا، واسأل نفسك: هل يوجد استعجال غير طبيعي أو طلب بيانات سرية؟
                    في هذه الرسالة يوجد {msg.parts.filter((p) => p.suspicious).length} أجزاء مشبوهة.
                  </div>
                )}

                {!currentDecision ? (
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <Button type="button" variant="destructive" onClick={() => submitDecision('phish')} className="gap-1.5">
                      <AlertTriangle className="h-4 w-4" />
                      تصيّد احتيالي
                    </Button>
                    <Button type="button" onClick={() => submitDecision('legit')} className="gap-1.5">
                      <ShieldCheck className="h-4 w-4" />
                      رسالة سليمة
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={showHint} className="gap-1.5 ms-auto">
                      <HelpCircle className="h-4 w-4" />
                      تلميح
                    </Button>
                  </div>
                ) : (
                  <div
                    aria-live="polite"
                    className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                      currentDecision.correct
                        ? 'border-success/40 bg-success/10 text-success'
                        : 'border-destructive/40 bg-destructive/10 text-destructive'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-black text-sm">
                      {currentDecision.correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {currentDecision.correct ? 'قرار موفق!' : 'قرار غير دقيق — راجع المؤشرات أعلاه.'}
                    </div>
                    <p className="text-foreground">{msg.summary}</p>
                    {msg.isPhish && (
                      <p className="text-muted-foreground">
                        عدد المؤشرات التي علّمتها بدقة:{' '}
                        <strong>
                          {msg.parts.filter((p) => p.suspicious && currentMarked.includes(p.id)).length} من{' '}
                          {msg.parts.filter((p) => p.suspicious).length}
                        </strong>
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={safeMsgIdx === 0}
                    onClick={() => setMsgIdx((i) => Math.max(0, i - 1))}
                  >
                    الرسالة السابقة
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={safeMsgIdx >= filteredMessages.length - 1}
                    onClick={() => setMsgIdx((i) => Math.min(filteredMessages.length - 1, i + 1))}
                  >
                    الرسالة التالية
                  </Button>
                </div>
              </div>
            </div>
          </LabPanel>
        </div>
      )}

      {section === 'urls' && (
        <div className="space-y-4">
          <LabReadouts
            items={[
              { label: 'روابط محلولة', value: `${urlStats.done} / ${URL_DRILLS.length}`, tone: 'primary' },
              { label: 'إجابات صحيحة', value: String(urlStats.correct), tone: 'success' },
              { label: 'الدقة', value: urlStats.done ? `${Math.round((urlStats.correct / urlStats.done) * 100)}%` : '—', tone: 'gold' },
              { label: 'التمرين الحالي', value: `${urlIdx + 1} / ${URL_DRILLS.length}`, tone: 'warning' },
            ]}
          />

          <LabPanel title="مدرّب تشريح الروابط (URL Anatomy)">
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {URL_DRILLS.map((u, i) => {
                  const r = urlResults[u.id];
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setUrlIdx(i)}
                      className={`rounded-full border px-3 py-1 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        i === urlIdx
                          ? 'border-transparent bg-primary text-primary-foreground'
                          : r?.correct
                            ? 'border-success/50 bg-success/10 text-success'
                            : r
                              ? 'border-destructive/50 bg-destructive/10 text-destructive'
                              : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-border bg-background p-4 space-y-4">
                <div className="flex items-center gap-2 text-sm font-black text-foreground">
                  <Link2 className="h-4 w-4 text-primary" aria-hidden />
                  {drill.prompt}
                </div>

                <div
                  className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-card p-3 font-mono text-xs sm:text-sm"
                  dir="ltr"
                >
                  {drill.segments.map((seg) => {
                    const revealed = Boolean(currentUrlRes);
                    const picked = currentUrlRes?.picked === seg.id;
                    return (
                      <button
                        key={seg.id}
                        type="button"
                        disabled={revealed}
                        onClick={() => pickUrlSegment(seg.id, seg.isRealDomain)}
                        className={`rounded-lg border px-2 py-1.5 font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          revealed
                            ? seg.isRealDomain
                              ? 'border-success bg-success/20 text-success'
                              : picked
                                ? 'border-destructive bg-destructive/20 text-destructive'
                                : 'border-border bg-background text-muted-foreground'
                            : 'border-border bg-background text-foreground hover:border-primary hover:bg-primary/10'
                        }`}
                      >
                        {seg.text}
                      </button>
                    );
                  })}
                </div>

                {currentUrlRes && (
                  <div className="space-y-3" aria-live="polite">
                    <div
                      className={`rounded-xl border p-3 text-xs font-bold ${
                        currentUrlRes.correct
                          ? 'border-success/40 bg-success/10 text-success'
                          : 'border-destructive/40 bg-destructive/10 text-destructive'
                      }`}
                    >
                      {currentUrlRes.correct ? 'صحيح! حددت النطاق الحقيقي بدقة.' : 'ليس هذا هو النطاق الحقيقي. انظر التفصيل أدناه.'}
                    </div>
                    <p className="text-xs leading-relaxed text-foreground">{drill.explanation}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {drill.segments.map((seg) => (
                        <div key={seg.id} className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2 text-xs">
                          <span className="font-bold text-muted-foreground">{seg.roleLabel}</span>
                          <code className={`font-mono font-bold ${seg.isRealDomain ? 'text-success' : 'text-foreground'}`} dir="ltr">
                            {seg.text}
                          </code>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-between pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={urlIdx === 0}
                    onClick={() => setUrlIdx((i) => Math.max(0, i - 1))}
                  >
                    السابق
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={urlIdx === URL_DRILLS.length - 1}
                    onClick={() => setUrlIdx((i) => Math.min(URL_DRILLS.length - 1, i + 1))}
                  >
                    التالي
                  </Button>
                </div>
              </div>
            </div>
          </LabPanel>
        </div>
      )}
    </div>
  );
};

export default CyberPhishing;
