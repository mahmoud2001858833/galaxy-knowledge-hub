import React from 'react';
import { motion } from 'framer-motion';
import { Award, Crown, Flame, Medal, School, Sparkles, Star, Swords, Target, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BadgeId, ChallengeKind } from './api';

export const KIND: Record<ChallengeKind, { label: string; icon: LucideIcon; hint: string }> = {
  weekly: { label: 'تحدّي الأسبوع', icon: Target, hint: 'عشرة أسئلة مؤقتة، يتجدد كل سبت' },
  school_league: { label: 'دوري المدارس', icon: School, hint: 'ترتيب المدارس بمتوسط أفضل خمسة طلاب' },
  class_duel: { label: 'مبارزة الشعب', icon: Swords, hint: 'من معلمك: الشعب تتنافس بمتوسط أفضل طلابها' },
  special: { label: 'تحدٍّ خاص', icon: Flame, hint: 'من إدارة المنصة، مفتوح لكل الطلاب' },
};

export const BADGES: Record<BadgeId, { label: string; text: string; icon: LucideIcon }> = {
  first_challenge: { label: 'البداية', text: 'أنهيت أول تحدٍّ', icon: Sparkles },
  perfect: { label: 'العلامة الكاملة', text: 'كل الإجابات صحيحة في تحدٍّ', icon: Star },
  five_challenges: { label: 'المثابر', text: 'خمسة تحديات منجزة', icon: Award },
  podium: { label: 'منصة التتويج', text: 'من الثلاثة الأوائل عند انتهاء تحدٍّ', icon: Medal },
  champion: { label: 'البطل', text: 'المركز الأول عند انتهاء تحدٍّ', icon: Crown },
};

/** Arabic count + noun with the right agreement: ar(3, NOUN.q) → «3 أسئلة», ar(15, NOUN.q) → «15 سؤالاً». */
export const NOUN = {
  q: ['سؤال', 'سؤالان', 'أسئلة', 'سؤالاً'],
  min: ['دقيقة', 'دقيقتان', 'دقائق', 'دقيقة'],
  day: ['يوم', 'يومان', 'أيام', 'يوماً'],
  ch: ['تحدٍّ', 'تحدّيان', 'تحديات', 'تحدّياً'],
} as const;
export function ar(n: number, [one, two, few, many]: readonly string[]) {
  if (n === 1) return `${one} واحد`.replace('دقيقة واحد', 'دقيقة واحدة');
  if (n === 2) return two;
  const r = n % 100;
  return `${n} ${r >= 3 && r <= 10 ? few : many}`;
}

export function fmtClock(s: number) {
  const m = Math.floor(Math.max(0, s) / 60);
  const r = Math.max(0, s) % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

/** «يومان و5 ساعات» style remaining time until iso. */
export function timeLeft(iso: string, now = Date.now()) {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return 'انتهى';
  const h = Math.floor(ms / 3_600_000);
  if (h >= 48) return ar(Math.floor(h / 24), NOUN.day);
  if (h >= 24) return `يوم و${h - 24} س`;
  if (h >= 1) return `${h} س`;
  return `${Math.max(1, Math.round(ms / 60_000))} د`;
}

/** Share of the challenge window already gone, 0–1. */
export function elapsed(start: string, end: string, now = Date.now()) {
  const a = new Date(start).getTime();
  const b = new Date(end).getTime();
  return b > a ? Math.min(1, Math.max(0, (now - a) / (b - a))) : 1;
}

export function ProgressRing({ value, size = 56, stroke = 6, className, children, label }: {
  value: number; size?: number; stroke?: number; className?: string; children?: React.ReactNode; label?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, value));
  return (
    <div className={cn('relative grid shrink-0 place-items-center', className)} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" className="stroke-current"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - v) }} transition={{ duration: 0.9, ease: 'easeOut' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/** Confetti in the theme's own colors. */
export async function celebrate(big = false) {
  if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const { default: confetti } = await import('canvas-confetti');
  const css = getComputedStyle(document.documentElement);
  const colors = ['--primary', '--brand-from', '--success', '--warning'].map((v) => hslToHex(css.getPropertyValue(v))).filter(Boolean) as string[];
  const base = { colors, disableForReducedMotion: true, zIndex: 60 };
  confetti({ ...base, particleCount: big ? 160 : 90, spread: 75, origin: { y: 0.65 } });
  if (big) {
    setTimeout(() => confetti({ ...base, particleCount: 80, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } }), 250);
    setTimeout(() => confetti({ ...base, particleCount: 80, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } }), 400);
  }
}

function hslToHex(v: string): string | null {
  const m = v.trim().match(/^([\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/);
  if (!m) return null;
  const h = Number(m[1]); const s = Number(m[2]) / 100; const l = Number(m[3]) / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return `#${[f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}
