import { Lightbulb, Briefcase, Trophy } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Menu, User, ChevronDown, LogOut, Settings, ArrowRight, Atom, Sparkles, HeartHandshake, Accessibility, BookOpen, Layers, Bot, Cpu, MessageSquare, ShieldCheck, FileText, Key, Terminal, BrainCircuit } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useTeamRoles } from '@/components/team/teamApi';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from '@/hooks/use-toast';
import { cn } from "@/lib/utils";
import { ThemeToggle } from '@/contexts/ThemeContext';
import { HOME_SECTIONS, findSectionByPath } from '@/config/platformSections';
import { IDEA_COMPETITION } from '@/config/ideaCompetition';
import { ConnectedPlatformsMenu, ConnectedPlatformsList } from '@/components/layout/ConnectedPlatformsMenu';
import { openGlobalSearch } from '@/components/layout/globalSearchEvents';
import { Search, Home, Info, LayoutGrid, Swords } from 'lucide-react';
import { openAccessibilityModal } from '@/components/accessibility/AccessibilityPanel';
import { useAccessibility } from '@/contexts/AccessibilityContext';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { useIsPlatformAdmin } from '@/hooks/useIsPlatformAdmin';

interface UserProfile {
  id?: string;
  username?: string;
  avatar_url?: string;
  [key: string]: unknown;
}

const Navbar = () => {
  const isGJUMode = sessionStorage.getItem('gju_mode') === 'true';

  const location = useLocation();
  const navigate = useNavigate();
  const { activeFeaturesCount } = useAccessibility();
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const { roles: teamRoles, userId: teamUserId } = useTeamRoles();
  // «ذكاء آفاق العلم» is admin-only: same server-side check (is_platform_admin) as the page and its edge function
  const { isAdmin: isPlatformAdmin } = useIsPlatformAdmin();
  // Terminal link for accounts the principal granted access to (own row is readable through RLS)
  const [hasTerminal, setHasTerminal] = useState(false);
  useEffect(() => {
    if (!teamUserId) return setHasTerminal(false);
    supabase
      .from('usage_quotas')
      .select('id')
      .eq('user_id', teamUserId)
      .eq('enabled', true)
      .eq('banned', false)
      .maybeSingle()
      .then(({ data }) => setHasTerminal(!!data));
  }, [teamUserId]);
  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('galaxy_admin_authenticated') === 'true' ||
           localStorage.getItem('galaxy_admin_authenticated') === 'true';
  });

  useEffect(() => {
    const fetchUser = async () => {
      const {
        data: { session }
      } = await supabase.auth.getSession();
      setUser(session?.user || null);
      if (session?.user) {
        const { data } = await supabase.from('profiles').select('id, username, avatar_url').eq('id', session.user.id).single();
        setProfile(data);

        // Check if user is super admin
        const { data: accessRows } = await supabase
          .from('admin_teacher_access')
          .select('access_level')
          .eq('user_id', session.user.id)
          .eq('access_level', 'super_admin')
          .limit(1);
        const emailFallback = session.user.email?.toLowerCase() === 'jowmahmoud6@gmail.com';
        const isStoredAdmin = sessionStorage.getItem('galaxy_admin_authenticated') === 'true' ||
                              localStorage.getItem('galaxy_admin_authenticated') === 'true';
        setIsSuperAdmin((accessRows && accessRows.length > 0) || emailFallback || isStoredAdmin);
      }
    };
    fetchUser();
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user || null);
      // Supabase queries are deferred so they never run inside the auth lock
      if (session?.user) setTimeout(() => {
        supabase.from('profiles').select('id, username, avatar_url').eq('id', session.user.id).single().then(({ data }) => {
          setProfile(data);
        });

        supabase.from('admin_teacher_access').select('access_level').eq('user_id', session.user.id).eq('access_level', 'super_admin').limit(1).then(({ data }) => {
          const emailFallback = session.user?.email?.toLowerCase() === 'jowmahmoud6@gmail.com';
          const isStoredAdmin = sessionStorage.getItem('galaxy_admin_authenticated') === 'true' ||
                                localStorage.getItem('galaxy_admin_authenticated') === 'true';
          setIsSuperAdmin((!!data && data.length > 0) || emailFallback || isStoredAdmin);
        });
      }, 0);
      else {
        setProfile(null);
        const isStoredAdmin = sessionStorage.getItem('galaxy_admin_authenticated') === 'true' ||
                              localStorage.getItem('galaxy_admin_authenticated') === 'true';
        setIsSuperAdmin(isStoredAdmin);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({
      title: "تم بنجاح",
      description: "تم تسجيل خروجك بنجاح"
    });
    if (isGJUMode) {
      navigate('/gju-competition');
    } else {
      navigate('/');
    }
  };

  if (isGJUMode) {
    if (location.pathname === '/gju-competition') {
      return null;
    }
    return (
      <nav className="sticky top-0 z-50 backdrop-blur-2xl bg-slate-950/80 border-b border-white/[0.08]">
        <div className="container mx-auto px-4 flex justify-between items-center h-14">
          <Link to="/gju-competition" className="flex items-center gap-2">
            <span className="text-lg font-bold bg-gradient-to-l from-violet-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">
              🌌 مستقبل التكنولوجيا
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/gju-competition">
              <Button variant="ghost" size="sm" className="text-white/60 hover:text-white hover:bg-white/10 text-sm gap-1">
                <ArrowRight className="w-4 h-4" />
                العودة للمسابقة
              </Button>
            </Link>
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 text-white/70 hover:text-white hover:bg-white/10">
                    <Avatar className="h-7 w-7">
                      <AvatarImage src={profile?.avatar_url || ''} />
                      <AvatarFallback className="bg-violet-600/50 text-white text-xs">
                        {user.email?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm hidden sm:inline">{profile?.username || user.email?.split('@')[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-slate-900 border-white/10 text-white">
                  <DropdownMenuItem onClick={handleLogout} className="text-red-400 cursor-pointer">
                    <LogOut className="ml-2 h-4 w-4" />
                    تسجيل الخروج
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link to="/auth">
                <Button variant="ghost" size="sm" className="text-white/70 hover:text-white hover:bg-white/10 text-sm">
                  تسجيل الدخول
                </Button>
              </Link>
            )}
          </div>
        </div>
      </nav>
    );
  }

  // Top bar: home, the 7 home sections (one menu), challenges, the idea competition and «من نحن».
  // Section list comes from HOME_SECTIONS in src/config/platformSections.ts.
  const navLinks: { label: string; path: string; icon: React.ElementType; badge?: string }[] = [
    { label: 'الرئيسية', path: '/', icon: Home },
    { label: 'التحديات', path: '/challenges', icon: Swords },
    { label: IDEA_COMPETITION.navLabel, path: IDEA_COMPETITION.path, icon: Trophy, badge: 'جديد' },
    { label: 'من نحن', path: '/about', icon: Info },
  ];
  const sectionActive = HOME_SECTIONS.some((s) => location.pathname === s.path || location.pathname.startsWith(`${s.path}/`));
  const isNavActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname === path || location.pathname.startsWith(`${path}/`) || findSectionByPath(location.pathname)?.path === path;
  // The idea competition is the one item meant to catch the eye: warm gradient + soft glow.
  const isCompetition = (path: string) => path === IDEA_COMPETITION.path;
  const competitionClass = 'bg-gradient-to-l from-warning to-[hsl(var(--chart-5))] text-white shadow-md shadow-warning/40 ring-2 ring-warning/30';

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-md bg-background/85 border-b border-border shadow-[0_1px_3px_hsl(var(--foreground)/0.04)] transition-all w-full max-w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex justify-between items-center h-16 sm:h-18">
        
        {/* Logo & Brand */}
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="relative h-11 w-10 overflow-hidden rounded-xl border border-border p-0.5 flex items-center justify-center bg-paper shadow-sm group-hover:scale-105 transition-transform duration-300">
              <img src="/brand/afaq/logo-nav.webp" srcSet="/brand/afaq/logo-nav.webp 2x, /brand/afaq/logo-nav@2x.webp 3x" width={36} height={45} decoding="async" alt="آفاق العلم" className="h-full w-full object-contain" />
            </div>
            <div className="hidden min-[400px]:flex flex-col">
              <span className="font-brand whitespace-nowrap text-lg sm:text-xl font-bold leading-tight bg-gradient-to-l from-brand-from to-brand-to bg-clip-text text-transparent">
                آفاق العلم
              </span>
              <span className="text-[10px] text-muted-foreground font-semibold hidden sm:inline -mt-0.5">
                منصة تعليمية أردنية
              </span>
            </div>
          </Link>

          {/* Team panel: shown next to the logo for every team member (speaker, supervisor, employee…) */}
          {teamRoles.length > 0 && (
            <Link
              to="/team"
              aria-label="لوحة الموظفين"
              className={cn(
 "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm transition-all",
                isNavActive('/team')
                  ? "bg-primary text-primary-foreground"
                  : "bg-primary/10 text-primary ring-1 ring-primary/30 hover:bg-primary hover:text-primary-foreground"
              )}
            >
              <Briefcase className="h-4 w-4" />
              <span className="hidden sm:inline">لوحة الموظفين</span>
            </Link>
          )}
        </div>
        
        {/* Desktop Nav Items */}
        <div className="hidden lg:flex items-center gap-1 rounded-full border border-border bg-card/70 p-1 shadow-sm">
          {navLinks.map((item, idx) => {
            const active = isNavActive(item.path);
            const Icon = item.icon;
            return (
              <span key={item.path} className="contents">
              <Link
                to={item.path}
                className={cn(
 "relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 flex items-center gap-1.5",
                  isCompetition(item.path)
                    ? cn(competitionClass, "whitespace-nowrap font-black hover:scale-105", active && "ring-4")
                    : active
                      ? "bg-primary text-primary-foreground shadow-sm font-bold"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                )}
              >
                {isCompetition(item.path) && (
                  <span className="pointer-events-none absolute inset-0 rounded-full bg-warning/40 motion-safe:animate-ping [animation-duration:2.5s]" />
                )}
                {Icon && <Icon className={cn("relative w-3.5 h-3.5", isCompetition(item.path) ? "opacity-100" : "opacity-80")} />}
                <span className="relative">{item.label}</span>
                {item.badge && (
                  <span className={cn("relative text-[9px] px-1.5 py-0.2 rounded-full font-bold", isCompetition(item.path) ? "bg-white/25 text-white" : "bg-primary/10 text-primary")}>
                    {item.badge}
                  </span>
                )}
              </Link>
              {idx === 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    className={cn(
 "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      sectionActive ? "bg-primary text-primary-foreground font-bold shadow-sm" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5 opacity-80" />
                    <span>الأقسام</span>
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" sideOffset={10} className="w-[36rem] rounded-3xl border-border bg-popover p-3 text-popover-foreground shadow-xl">
                    <div className="grid grid-cols-2 gap-1.5">
                      {HOME_SECTIONS.map((s) => (
                        <DropdownMenuItem key={s.id} asChild className="cursor-pointer rounded-2xl p-0 focus:bg-secondary">
                          <Link to={s.path} className="flex items-start gap-3 p-3">
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-from to-brand-to text-primary-foreground"><s.icon className="h-5 w-5" /></span>
                            <span className="min-w-0">
                              <span className="block text-sm font-black text-foreground">{s.title}</span>
                              <span className="mt-0.5 line-clamp-2 block text-[11px] leading-relaxed text-muted-foreground">{s.tagline}</span>
                            </span>
                          </Link>
                        </DropdownMenuItem>
                      ))}
                      <DropdownMenuItem asChild className="cursor-pointer rounded-2xl p-0 focus:bg-secondary">
                        <Link to="/#future-projects" className="flex items-start gap-3 border border-dashed border-border p-3 rounded-2xl">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Sparkles className="h-5 w-5" /></span>
                          <span className="min-w-0">
                            <span className="block text-sm font-black text-foreground">مشاريع مستقبلية</span>
                            <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">دامج ولغة الضاد</span>
                          </span>
                        </Link>
                      </DropdownMenuItem>
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              </span>
            );
          })}

          <ConnectedPlatformsMenu />

          <button
            type="button"
            onClick={openGlobalSearch}
            aria-label="بحث في المنصة (Ctrl+K)"
            title="بحث (Ctrl+K)"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Search className="h-4 w-4" aria-hidden />
          </button>

          {isSuperAdmin && (
            <Link
              to="/super-admin-control-hub"
              className={cn(
 "px-3.5 py-1.5 rounded-full text-xs font-bold transition-all text-warning bg-warning/15 hover:bg-warning/25 border border-warning/40 shadow-sm flex items-center gap-1.5",
                (isActive('/super-admin-control-hub') || isActive('/control-center') || isActive('/admin')) && "bg-warning/30 text-warning"
              )}
            >
              <Sparkles className="w-3.5 h-3.5 text-warning animate-pulse" />
              <span>لوحة الأدمن</span>
            </Link>
          )}

          {isPlatformAdmin && (
            <Link
              to="/omni-mind"
              title="ذكاء آفاق العلم"
              aria-label="ذكاء آفاق العلم"
              className={cn(
 "px-2.5 xl:px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border flex items-center gap-1.5 whitespace-nowrap",
                location.pathname.startsWith('/omni-mind')
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-primary/10 text-primary border-primary/30 hover:bg-primary/20"
              )}
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">ذكاء آفاق العلم</span>
            </Link>
          )}
        </div>

        {/* User Account / Theme Toggle / Accessibility / Auth buttons */}
        <div className="hidden sm:flex items-center gap-2">
          {/* Accessibility Trigger Button */}
          <button
            onClick={openAccessibilityModal}
            className={cn(
 "relative p-2 rounded-xl transition-all duration-200 border shadow-sm",
              activeFeaturesCount > 0
                ? "bg-primary/15 text-primary border-primary/40 animate-pulse"
                : "bg-secondary hover:bg-secondary text-muted-foreground border-border"
            )}
            title={activeFeaturesCount > 0 ? `إعدادات إمكانية الوصول (${activeFeaturesCount} نشطة)` : "إمكانية الوصول والشمولية (Accessibility)"}
            aria-label="إعدادات إمكانية الوصول"
          >
            <Accessibility className="w-4 h-4" />
            {activeFeaturesCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-background" />
            )}
          </button>

          <ThemeToggle />

          {user && <NotificationBell userId={user.id} />}

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 text-foreground hover:bg-secondary rounded-full px-3 py-1.5 border border-border">
                  <Avatar className="h-7 w-7 border border-border">
                    {profile?.avatar_url ? (
                      <AvatarImage src={profile.avatar_url} />
                    ) : (
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                        {profile?.username?.[0] || user.email?.[0]?.toUpperCase()}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <span className="text-xs font-semibold max-w-[100px] truncate text-foreground">
                    {profile?.username || user.email?.split('@')[0]}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              
              <DropdownMenuContent align="end" className="w-56 bg-popover border border-border text-foreground shadow-xl rounded-2xl p-2">
                <DropdownMenuLabel className="text-muted-foreground text-xs px-2 py-1.5 font-bold">الحساب المؤسسي</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-secondary" />
                
                <Link to="/profile">
                  <DropdownMenuItem className="flex items-center cursor-pointer text-muted-foreground hover:text-foreground hover:bg-secondary rounded-xl px-2 py-2 text-xs">
                    <User className="mr-2 h-4 w-4 text-muted-foreground" />
                    <span>الملف الشخصي</span>
                  </DropdownMenuItem>
                </Link>

                {(teamRoles.includes('principal') || hasTerminal) && (
                  <Link to="/terminal">
                    <DropdownMenuItem className="flex items-center cursor-pointer text-primary hover:bg-primary/10 rounded-xl px-2 py-2 text-xs font-bold">
                      <Terminal className="mr-2 h-4 w-4" />
                      <span>الطرفية</span>
                    </DropdownMenuItem>
                  </Link>
                )}

                {teamRoles.length > 0 && (
                  <Link to="/team">
                    <DropdownMenuItem className="flex items-center cursor-pointer text-primary hover:bg-primary/10 rounded-xl px-2 py-2 text-xs font-bold">
                      <Briefcase className="mr-2 h-4 w-4" />
                      <span>فريق العمل ومهامي</span>
                    </DropdownMenuItem>
                  </Link>
                )}

                <Link to="/security-report">
                  <DropdownMenuItem className="flex items-center cursor-pointer text-success hover:bg-success/100/10 rounded-xl px-2 py-2 text-xs font-semibold">
                    <ShieldCheck className="mr-2 h-4 w-4 text-success" />
                    <span>تقرير الأمان وقوة التحمل A+</span>
                  </DropdownMenuItem>
                </Link>

                <Link to="/api-keys">
                  <DropdownMenuItem className="flex items-center cursor-pointer text-primary hover:bg-primary/10 rounded-xl px-2 py-2 text-xs font-semibold">
                    <Terminal className="mr-2 h-4 w-4 text-primary" />
                    <span>واجهة المطورين ومفاتيح API</span>
                  </DropdownMenuItem>
                </Link>

                {isSuperAdmin && (
                  <Link to="/super-admin-control-hub">
                    <DropdownMenuItem className="flex items-center cursor-pointer text-warning hover:bg-warning/10 rounded-xl px-2 py-2 text-xs font-bold">
                      <Settings className="mr-2 h-4 w-4" />
                      <span>لوحة الأدمن</span>
                    </DropdownMenuItem>
                  </Link>
                )}
                
                <DropdownMenuSeparator className="bg-secondary" />
                <DropdownMenuItem className="flex items-center cursor-pointer text-destructive hover:bg-destructive/100/10 rounded-xl px-2 py-2 text-xs" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>تسجيل الخروج</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/auth">
                <Button size="sm" variant="outline" className="border-border text-muted-foreground font-semibold text-xs rounded-xl px-3.5 py-1.5 hover:bg-secondary">
                  تسجيل الدخول
                </Button>
              </Link>
              <Link to="/education-section">
                <Button 
                  size="sm" 
                  className="bg-gradient-to-l from-brand-from to-brand-to text-primary-foreground hover:opacity-90 font-bold text-xs rounded-xl px-4 py-2 shadow-sm gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  <span>المنظومة التعليمية</span>
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu drawer */}
        <div className="lg:hidden flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={openGlobalSearch}
            aria-label="بحث في المنصة (Ctrl+K)"
            title="بحث (Ctrl+K)"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Search className="h-4 w-4" aria-hidden />
          </button>
          {/* The competition stays visible in the phone top bar, not only inside the menu */}
          <Link
            to={IDEA_COMPETITION.path}
            className={cn(
 "relative flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 text-xs font-black transition",
              competitionClass,
              isNavActive(IDEA_COMPETITION.path) && "ring-4"
            )}
            aria-label={IDEA_COMPETITION.navLabel}
          >
            <span className="pointer-events-none absolute inset-0 rounded-full bg-warning/40 motion-safe:animate-ping [animation-duration:2.5s]" />
            <Trophy className="relative h-3.5 w-3.5" />
            {/* icon only on the narrowest phones so the menu button stays on screen */}
            <span className="relative hidden min-[400px]:inline">المسابقة</span>
          </Link>
          {/* Mobile Accessibility Button */}
          <button
            onClick={openAccessibilityModal}
            className={cn(
 "relative hidden sm:block p-1.5 rounded-lg border transition-all",
              activeFeaturesCount > 0
                ? "bg-primary/15 text-primary border-primary/40 shadow-sm"
                : "text-muted-foreground hover:bg-secondary border-border"
            )}
            title="إمكانية الوصول"
          >
            <Accessibility className="w-4 h-4" />
            {activeFeaturesCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-primary" />
            )}
          </button>

          {/* on phones the theme switch lives in the menu drawer, to keep this row on screen */}
          <ThemeToggle className="hidden sm:inline-flex" />

          {user && <NotificationBell userId={user.id} />}

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-foreground hover:bg-secondary rounded-xl">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[320px] bg-popover border-s border-border text-foreground p-6 overflow-y-auto">
              {user && (
                <div className="py-4 mb-4 border-b border-border flex items-center gap-3">
                  <Avatar className="h-10 w-10 border border-border">
                    {profile?.avatar_url ? (
                      <AvatarImage src={profile.avatar_url} />
                    ) : (
                      <AvatarFallback className="bg-primary font-bold">
                        {profile?.username?.[0] || user.email?.[0]}
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div className="overflow-hidden">
                    <p className="text-foreground font-bold text-sm truncate">{profile?.username || user.email?.split('@')[0]}</p>
                    <p className="text-muted-foreground text-xs truncate">{user.email}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2 sm:hidden">
                <span className="text-xs font-semibold text-muted-foreground">مظهر المنصة</span>
                <ThemeToggle />
              </div>

              <div className="flex flex-col space-y-6 mt-4">
                {/* Section 1: Main Platform Products */}
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block px-2 mb-2">
                    التنقل
                  </span>
                  {navLinks.map((item) => (
                    <Link 
                      key={item.path}
                      to={item.path} 
                      className={cn(
 "px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center justify-between",
                        isCompetition(item.path)
                          ? cn(competitionClass, "font-black")
                          : isNavActive(item.path)
                          ? "bg-primary text-primary-foreground font-bold shadow-sm"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <item.icon className="w-4 h-4 opacity-70" />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block px-2 mb-2">
                    أقسام المنصة
                  </span>
                  {HOME_SECTIONS.map((sec) => (
                    <Link key={sec.id} to={sec.path} className={cn("px-3 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2", isNavActive(sec.path) ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-secondary")}>
                      <sec.icon className="w-4 h-4 text-primary" />
                      <span>{sec.title}</span>
                    </Link>
                  ))}
                </div>

                <ConnectedPlatformsList />

                {/* Section 2: Secondary Tools & Docs */}
                <div className="space-y-1 pt-2 border-t border-border">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block px-2 mb-2">
                    الأدوات والمراجع
                  </span>
                  <Link to="/exam-creator" className="px-3 py-2 rounded-xl text-xs font-semibold text-primary hover:bg-primary/10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-3.5 h-3.5 text-primary" />
                      <span>إنشاء امتحان من ملفك (PDF ورابط إلكتروني)</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 font-bold">
                      جديد
                    </span>
                  </Link>
                  <Link to="/study-organization" className="px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5 opacity-60" />
                    <span>منظم ومخطط المذاكرة</span>
                  </Link>
                  <Link to="/platform-documentation" className="px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 opacity-60" />
                    <span>دليل المنصة والتوثيق التقني</span>
                  </Link>
                  <Link to="/security-report" className="px-3 py-2 rounded-xl text-xs font-semibold text-success hover:bg-success/10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-success" />
                      <span>تقرير الأمان وقوة التحمل</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-success/10 font-mono font-bold">
                      A+ 120k
                    </span>
                  </Link>
                  <Link to="/api-keys" className="px-3 py-2 rounded-xl text-xs font-semibold text-primary hover:bg-primary/10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Terminal className="w-3.5 h-3.5 text-primary" />
                      <span>واجهة المطورين ومفاتيح API</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 font-mono font-bold">
                      REST v1
                    </span>
                  </Link>
                  <button 
                    onClick={openAccessibilityModal} 
                    className="w-full text-right px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary flex items-center gap-2"
                  >
                    <Accessibility className="w-3.5 h-3.5 opacity-60" />
                    <span>إعدادات إمكانية الوصول</span>
                  </button>
                </div>
                
                {isPlatformAdmin && (
                  <div className="pt-2 border-t border-border">
                    <Link to="/omni-mind" className="px-3 py-2.5 rounded-xl text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 border border-primary/30 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BrainCircuit className="w-4 h-4" />
                        <span>ذكاء آفاق العلم</span>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/15 font-bold">AI</span>
                    </Link>
                  </div>
                )}

                {isSuperAdmin && (
                  <div className="pt-2 border-t border-border">
                    <Link to="/super-admin-control-hub" className="px-3 py-2.5 rounded-xl text-xs font-bold text-warning bg-warning/10 hover:bg-warning/20 border border-warning/30 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-warning" />
                        <span>لوحة الأدمن</span>
                      </div>
                      <Settings className="w-4 h-4" />
                    </Link>
                  </div>
                )}
                
                <div className="pt-4 border-t border-border">
                  {user ? (
                    <Button onClick={handleLogout} variant="outline" className="w-full border-destructive/30 text-destructive hover:bg-destructive/10 rounded-xl text-xs">
                      تسجيل الخروج
                    </Button>
                  ) : (
                    <div className="space-y-2">
                      <Link to="/auth" className="block w-full">
                        <Button variant="outline" className="w-full border-border text-foreground font-semibold text-xs rounded-xl">
                          تسجيل الدخول
                        </Button>
                      </Link>
                      <Link to="/education-section" className="block w-full">
                        <Button 
                          className="w-full bg-gradient-to-l from-brand-from to-brand-to text-primary-foreground hover:opacity-90 font-bold text-xs rounded-xl shadow-sm gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-primary" />
                          <span>المنظومة التعليمية</span>
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
