import React, { useRef } from 'react';
import { formatIp, maskFromPrefix, toBinary } from './ip-math';

interface IpBitStripProps {
  ipNum: number;
  prefix: number;
  onPrefixChange: (next: number) => void;
  onIpChange: (nextIp: string) => void;
}

/** Interactive 32-bit binary strip: network vs host bits, draggable prefix divider, clickable bits, and binary AND steps. */
export const IpBitStrip: React.FC<IpBitStripProps> = ({ ipNum, prefix, onPrefixChange, onIpChange }) => {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const maskNum = maskFromPrefix(prefix);
  const netNum = (ipNum & maskNum) >>> 0;

  const updatePrefixFromClientX = (clientX: number) => {
    const el = stripRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    const next = Math.max(0, Math.min(32, Math.round(ratio * 32)));
    onPrefixChange(next);
  };

  const toggleBit = (bitIndex: number) => {
    const bitMask = (1 << (31 - bitIndex)) >>> 0;
    const next = (ipNum ^ bitMask) >>> 0;
    onIpChange(formatIp(next));
  };

  const ipOctets = toBinary(ipNum).split('.');
  const maskOctets = toBinary(maskNum).split('.');
  const netOctets = toBinary(netNum).split('.');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-black text-foreground">
          شريط البتّات الـ 32 — اسحب الفاصل أو انقر على أي بت لتعديله
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded bg-primary" aria-hidden />
            الشبكة (Network: {prefix} بت)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded border border-dashed border-foreground/50 bg-accent" aria-hidden />
            المضيف (Host: {32 - prefix} بت)
          </span>
        </div>
      </div>

      {/* 32-bit interactive bar, strictly LTR because MSB is on the left */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[560px] space-y-2" dir="ltr">
          <div
            ref={stripRef}
            className="relative select-none rounded-2xl border border-border bg-card p-2"
            style={{ touchAction: 'none' }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              updatePrefixFromClientX(e.clientX);
            }}
            onPointerUp={(e) => {
              if (draggingRef.current) {
                draggingRef.current = false;
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
          >
            <div className="grid grid-cols-4 gap-2">
              {ipOctets.map((octet, oi) => (
                <div key={oi} className="space-y-1">
                  <div className="flex items-center justify-between px-1 font-mono text-[10px] font-bold text-muted-foreground">
                    <span>Octet {oi + 1}</span>
                    <span>{(ipNum >>> ((3 - oi) * 8)) & 255}</span>
                  </div>
                  <div className="grid grid-cols-8 gap-0.5">
                    {octet.split('').map((bit, bi) => {
                      const idx = oi * 8 + bi;
                      const isNet = idx < prefix;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleBit(idx)}
                          aria-label={`البت رقم ${idx + 1}، قيمته ${bit}، جزء ${isNet ? 'الشبكة' : 'المضيف'}، انقر للتبديل`}
                          className={
                            isNet
                              ? 'flex h-8 items-center justify-center rounded-md bg-primary font-mono text-xs font-black text-primary-foreground transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                              : 'flex h-8 items-center justify-center rounded-md border border-dashed border-foreground/40 bg-accent font-mono text-xs font-black text-accent-foreground transition hover:bg-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                          }
                        >
                          {bit}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Draggable prefix boundary handle */}
            <div
              role="slider"
              tabIndex={0}
              aria-label="خط فاصل البادئة بين بتّات الشبكة وبتّات المضيف"
              aria-valuemin={0}
              aria-valuemax={32}
              aria-valuenow={prefix}
              aria-valuetext={`/${prefix}`}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  onPrefixChange(Math.min(32, prefix + 1));
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  onPrefixChange(Math.max(0, prefix - 1));
                }
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                draggingRef.current = true;
                stripRef.current?.setPointerCapture(e.pointerId);
                updatePrefixFromClientX(e.clientX);
              }}
              style={{ left: `${(prefix / 32) * 100}%` }}
              className="group absolute bottom-1 top-1 -ml-2 flex w-4 cursor-ew-resize flex-col items-center justify-between focus-visible:outline-none"
            >
              <span className="rounded bg-foreground px-1 py-0.5 font-mono text-[9px] font-black text-background shadow group-focus-visible:ring-2 group-focus-visible:ring-ring">
                /{prefix}
              </span>
              <span className="h-full w-1 rounded-full bg-gold shadow-sm" aria-hidden />
            </div>
          </div>

          {/* Step-by-step bitwise AND visualization */}
          <div className="rounded-2xl border border-border bg-muted/40 p-3">
            <div className="mb-2 text-right text-xs font-black text-foreground" dir="rtl">
              شرح عملية AND الثنائية خطوة بخطوة (1 AND 1 = 1، وغير ذلك = 0)
            </div>
            <div className="space-y-1.5 font-mono text-xs">
              <div className="grid grid-cols-[95px_repeat(4,minmax(0,1fr))] items-center gap-2">
                <span className="text-right font-sans text-[11px] font-bold text-muted-foreground" dir="rtl">العنوان IP</span>
                {ipOctets.map((o, i) => (
                  <div key={i} className="rounded-lg bg-card px-2 py-1 text-center font-bold text-foreground">
                    <span>{o}</span>
                    <span className="ms-1.5 text-[10px] text-muted-foreground">({(ipNum >>> ((3 - i) * 8)) & 255})</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-[95px_repeat(4,minmax(0,1fr))] items-center gap-2">
                <span className="text-right font-sans text-[11px] font-bold text-muted-foreground" dir="rtl">القناع Mask</span>
                {maskOctets.map((o, i) => (
                  <div key={i} className="rounded-lg bg-card px-2 py-1 text-center font-bold text-primary">
                    <span>{o}</span>
                    <span className="ms-1.5 text-[10px] text-muted-foreground">({(maskNum >>> ((3 - i) * 8)) & 255})</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-border pt-1.5 grid grid-cols-[95px_repeat(4,minmax(0,1fr))] items-center gap-2">
                <span className="text-right font-sans text-[11px] font-black text-success" dir="rtl">الشبكة AND</span>
                {netOctets.map((o, i) => (
                  <div key={i} className="rounded-lg border border-success/40 bg-success/10 px-2 py-1 text-center font-black text-success">
                    <span>{o}</span>
                    <span className="ms-1.5 text-[10px]">({(netNum >>> ((3 - i) * 8)) & 255})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
