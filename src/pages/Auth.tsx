import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SEO } from '@/components/SEO';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { FcGoogle } from 'react-icons/fc';
import { Mail, Lock, ArrowLeft, ShieldCheck, KeyRound, FlaskConical, Sprout } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

type AuthErr = { message?: string; error_description?: string };
const errText = (e: unknown, fallback: string) => {
  const x = e as AuthErr;
  return x?.error_description || x?.message || fallback;
};

const Auth = () => {
  const isGJUMode = sessionStorage.getItem('gju_mode') === 'true';
  // ?returnUrl= only ever leads back inside this site ("/x", never "//host" or "https://…")
  const returnUrl = new URLSearchParams(window.location.search).get('returnUrl');
  const safeReturn = returnUrl && /^\/(?![/\\])/.test(returnUrl) ? returnUrl : null;
  const redirectPath = safeReturn ?? (isGJUMode ? '/gju-competition' : '/');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate(redirectPath);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) navigate(redirectPath);
    });
    return () => subscription.unsubscribe();
  }, [navigate, redirectPath]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          const { data: createData, error: createError } = await supabase.functions.invoke('auto-create-user', {
            body: { email, password }
          });
          if (createError || createData?.error) {
            if (createData?.error === 'user_exists') {
              throw new Error('خطأ في بيانات تسجيل الدخول. يرجى التحقق من كلمة المرور.');
            } else if (createData?.error === 'Email not authorized') {
              throw new Error('هذا الإيميل غير مصرح له بالدخول.');
            }
            throw createError || new Error(createData?.error);
          }
          const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
          if (loginError) throw loginError;
          toast({ title: "تم إنشاء حسابك بنجاح", description: "مرحباً بك في المنصة" });
        } else {
          throw error;
        }
      }
      navigate(redirectPath);
    } catch (error) {
      setAuthError(errText(error, 'خطأ في تسجيل الدخول'));
      toast({ title: "خطأ في تسجيل الدخول", description: errText(error, 'يرجى التحقق من بيانات الدخول والمحاولة مرة أخرى'), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);
    if (password !== confirmPassword) {
      setAuthError('كلمات المرور غير متطابقة');
      setLoading(false);
      toast({ title: "كلمات المرور غير متطابقة", description: "يرجى التأكد من تطابق كلمات المرور", variant: "destructive" });
      return;
    }
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}${redirectPath}` }
      });
      if (error) throw error;
      toast({ title: "تم إنشاء الحساب بنجاح", description: "يرجى تسجيل الدخول للمتابعة" });
      setIsSignUp(false);
    } catch (error) {
      setAuthError(errText(error, 'خطأ في إنشاء الحساب'));
      toast({ title: "خطأ في إنشاء الحساب", description: errText(error, 'يرجى المحاولة مرة أخرى'), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}${redirectPath}` }
      });
      if (error) throw error;
    } catch (error) {
      setAuthError(errText(error, 'خطأ في تسجيل الدخول بواسطة جوجل'));
      toast({ title: "خطأ في تسجيل الدخول", description: errText(error, ''), variant: "destructive" });
      setLoading(false);
    }
  };

  const field =
    'h-12 rounded-xl border-border bg-background pr-10 text-right text-foreground placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:border-primary';
  const switchMode = (signUp: boolean) => {
    setIsSignUp(signUp);
    setAuthError(null);
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground" dir="rtl">
      <SEO
        title={isSignUp ? 'إنشاء حساب' : 'تسجيل الدخول'}
        description="سجّل الدخول إلى منصة آفاق العلم أو أنشئ حساباً جديداً: حساب واحد للمنصة ومنصاتها الشقيقة."
        noindex
      />
      <Navbar />

      <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_65%)]">
        <div className="afaq-mosaic h-full w-full" />
      </div>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <motion.div
          className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-border bg-card shadow-xl lg:grid-cols-[1fr_1.05fr]"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          {/* brand side */}
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-from to-brand-to p-10 text-white lg:flex">
            <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_75%)]">
              <div className="afaq-mosaic afaq-mosaic-light h-full w-full" />
            </div>
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/85">
                <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden />
                {isGJUMode ? 'GJU 3030 · مسابقة الابتكار التقني' : 'وزارة التربية والتعليم · مدرسة عنبه الثانوية الشاملة للبنين'}
              </span>
            </div>
            <div className="relative flex flex-col items-center text-center">
              <div className="mb-6 rounded-[2rem] bg-paper p-4 shadow-2xl">
                <img src="/brand/afaq/logo-flat.webp" width={180} height={224} alt="شعار آفاق العلم" className="h-48 w-auto" />
              </div>
              <p className="font-brand text-6xl leading-tight">{isGJUMode ? 'مستقبل التكنولوجيا' : 'آفاق العلم'}</p>
              <p className="mt-2 text-xs font-semibold tracking-[0.35em] text-white/70" dir="ltr">AFAQ AL-ILM</p>
            </div>
            <ul className="relative space-y-3 text-sm">
              {[
                { Icon: KeyRound, t: 'حساب واحد للمنصة ومنصاتها الشقيقة' },
                { Icon: FlaskConical, t: 'مختبرات وتحديات حسب صفك وكتابك' },
                { Icon: Sprout, t: 'ملف نموّ يتابع تقدّمك خطوة بخطوة' },
              ].map(({ Icon, t }) => (
                <li key={t} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="text-white/90">{t}</span>
                </li>
              ))}
            </ul>
          </aside>

          {/* form side */}
          <section className="p-6 sm:p-10">
            <div className="mb-6 flex flex-col items-center text-center lg:hidden">
              <img src="/brand/afaq/logo-nav@2x.webp" width={72} height={90} alt="" className="mb-3 h-[72px] w-auto rounded-2xl bg-paper p-1.5" />
              <p className="font-brand bg-gradient-to-l from-brand-from to-brand-to bg-clip-text text-4xl text-transparent">
                {isGJUMode ? 'مستقبل التكنولوجيا' : 'آفاق العلم'}
              </p>
            </div>

            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
              {isSignUp ? 'أنشئ حسابك' : 'أهلاً بعودتك'}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isSignUp ? 'حساب واحد يفتح لك المختبرات والأدوات الذكية والمنصات الشقيقة.' : 'سجّل الدخول وكمّل رحلتك العلمية من حيث وقفت.'}
            </p>

            {/* mode switch */}
            <div role="tablist" aria-label="نوع الدخول" className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
              {[
                { on: !isSignUp, label: 'تسجيل الدخول', go: () => switchMode(false) },
                { on: isSignUp, label: 'حساب جديد', go: () => switchMode(true) },
              ].map(({ on, label, go }) => (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={go}
                  className={`rounded-xl py-2.5 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    on ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {authError && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="mt-5 rounded-2xl border border-destructive/30 bg-destructive/10 p-3.5 text-right text-sm font-semibold text-destructive"
              >
                {authError}
              </motion.div>
            )}

            <form onSubmit={isSignUp ? handleSignUp : handleSignIn} className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-right text-sm font-bold">
                  البريد الإلكتروني
                </label>
                <div className="relative">
                  <Mail className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@domain.com" required dir="ltr" className={field} />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-right text-sm font-bold">
                  كلمة المرور
                </label>
                <div className="relative">
                  <Lock className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input id="password" type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required className={field} />
                </div>
              </div>

              {isSignUp && (
                <div>
                  <label htmlFor="confirm-password" className="mb-1.5 block text-right text-sm font-bold">
                    تأكيد كلمة المرور
                  </label>
                  <div className="relative">
                    <Lock className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                    <Input id="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" required className={field} />
                  </div>
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-xl bg-gradient-to-l from-brand-from to-brand-to text-sm font-bold text-white shadow-md transition hover:opacity-95"
              >
                {loading ? (
                  <span>جاري التحقق…</span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    {isSignUp ? 'إنشاء الحساب' : 'دخول'}
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                  </span>
                )}
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="flex items-center gap-2 bg-card px-3 font-semibold text-muted-foreground">
                  <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden />
                  أو
                  <span className="h-1.5 w-1.5 rotate-45 bg-gold" aria-hidden />
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border-border bg-background text-sm font-bold text-foreground hover:bg-muted"
            >
              <FcGoogle className="text-xl" aria-hidden />
              <span>المتابعة بحساب Google</span>
            </Button>

            <p className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
              اتصال مشفّر، وبياناتك ما بتنشارك مع أي جهة.
            </p>
          </section>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
};

export default Auth;
