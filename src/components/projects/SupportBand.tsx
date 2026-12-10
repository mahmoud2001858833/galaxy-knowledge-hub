import React from 'react';
import { HeartHandshake, MessageCircle, Phone } from 'lucide-react';

/** «ادعم المشروع»: the closing band of each future-project intro page. */
export const SUPPORT_PHONE = '0776608977';
const INTL = '962776608977';

export const SupportBand: React.FC<{ project: string }> = ({ project }) => (
  <section className="afaq-on-color relative overflow-hidden rounded-[2.5rem] px-6 py-12 text-center text-white sm:px-12 sm:py-16"
    style={{ background: 'linear-gradient(120deg, hsl(var(--brand-to)), hsl(var(--brand-from)))' }}>
    <span aria-hidden className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(circle_at_center,black,transparent_75%)]">
      <span className="afaq-mosaic afaq-mosaic-light block h-full w-full" />
    </span>
    <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-5">
      <span className="grid h-16 w-16 place-items-center rounded-3xl bg-white/20 ring-1 ring-white/30"><HeartHandshake className="h-8 w-8" /></span>
      <h2 className="text-3xl font-black leading-tight sm:text-4xl">بدك تدعم {project}؟</h2>
      <p className="text-base leading-relaxed text-white/90 sm:text-lg">
        إذا حابب تدعم المشروع بتمويل أو خبرة أو شراكة أو حتى بفكرة، تواصل معنا على
      </p>
      <a href={`tel:+${INTL}`} className="font-brand text-4xl font-black tracking-wider sm:text-5xl" dir="ltr">{SUPPORT_PHONE}</a>
      <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <a href={`tel:+${INTL}`} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-7 py-3.5 font-bold text-foreground shadow-lg transition hover:bg-white/90">
          <Phone className="h-4 w-4" /> اتصل الآن
        </a>
        <a href={`https://wa.me/${INTL}?text=${encodeURIComponent(`مرحبا، حابب أدعم مشروع ${project}`)}`} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/40 px-7 py-3.5 font-bold transition hover:bg-white/10">
          <MessageCircle className="h-4 w-4" /> راسلنا واتساب
        </a>
      </div>
    </div>
  </section>
);
