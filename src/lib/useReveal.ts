import { useEffect, useRef, useState } from 'react';

/**
 * Reveal-on-scroll: `shown` turns true once the element enters the viewport and stays true.
 * Pair with the `.afaq-reveal` / `.afaq-thread-line` classes and `data-shown={shown}`.
 * One IntersectionObserver per element, disconnected after the first hit.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>(rootMargin = '0px 0px -12% 0px') {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin, shown]);

  return [ref, shown] as const;
}
