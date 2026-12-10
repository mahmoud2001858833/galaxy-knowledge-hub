import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { FlaskConical, GraduationCap, Home, Trophy, UserRound, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * شريط سفلي ثابت للموبايل (المرحلة 7): الرئيسية، التعلّم، المختبرات، التحديات، حسابي.
 * يظهر تحت عرض lg فقط. لما يكون ظاهر بيحط class على <html> فبيصير --bottom-nav = ارتفاعه،
 * والأزرار العائمة (المرشد، إمكانية الوصول، الإملاء) بترتفع فوقه بدل ما يغطيها.
 */
const ITEMS: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'الرئيسية', icon: Home, end: true },
  { to: '/learn', label: 'التعلّم', icon: GraduationCap },
  { to: '/labs', label: 'التجارب', icon: FlaskConical },
  { to: '/challenges', label: 'التحديات', icon: Trophy },
  { to: '/profile', label: 'حسابي', icon: UserRound },
];

export const MobileBottomNav: React.FC = () => {
  useEffect(() => {
    document.documentElement.classList.add('has-bottom-nav');
    return () => document.documentElement.classList.remove('has-bottom-nav');
  }, []);

  return (
    <>
      {/* يحجز مكان الشريط بآخر الصفحة عشان ما يغطي آخر المحتوى */}
      <div aria-hidden className="h-[var(--bottom-nav)] lg:hidden" />
      <nav
        aria-label="التنقل السريع"
        data-bottom-nav
        dir="rtl"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-card/80 lg:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {ITEMS.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                    isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors', isActive && 'bg-primary/10')}>
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
};

export default MobileBottomNav;
