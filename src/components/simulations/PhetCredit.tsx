/** Credit bar for the PhET simulations we embed, as their CC BY licence asks. */
export default function PhetCredit({ className = '' }: { className?: string }) {
  return (
    <footer className={`shrink-0 w-full px-3 py-1.5 border-t border-border bg-card/90 text-[11px] leading-snug text-muted-foreground flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-center ${className}`}>
      <span>المحاكاة من إنتاج</span>
      <a href="https://phet.colorado.edu" target="_blank" rel="noopener noreferrer" className="font-semibold text-foreground underline underline-offset-2 hover:text-primary">
        PhET Interactive Simulations
      </a>
      <span>— جامعة كولورادو بولدر، بترخيص</span>
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-primary">CC BY 4.0</a>
      <span>. الأسئلة والمهمات والشروح من إعداد منصة آفاق العلم.</span>
    </footer>
  );
}
