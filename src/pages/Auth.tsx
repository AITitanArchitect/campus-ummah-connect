import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { requestPasswordReset } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { BookOpen, Users, ShieldCheck, ArrowLeft, MailCheck } from 'lucide-react';
import { z } from 'zod';
import logoImg from '@/assets/logo.png';

const loginSchema = z.object({
  email: z.string().trim().min(2, { message: 'Please enter your email or username' }).max(255),
  password: z.string().min(1, { message: 'Please enter your password' }).max(100),
});

const resetSchema = z.object({
  identifier: z.string().trim().min(2, { message: 'Please enter your email or username' }).max(255),
});

export default function Auth() {
  const navigate = useNavigate();
  const { user, signIn, loading, isRecovery } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; identifier?: string }>({});

  useEffect(() => {
    if (isRecovery) {
      navigate('/reset-password', { replace: true });
      return;
    }
    if (user && !loading) {
      navigate('/dashboard');
    }
  }, [user, loading, isRecovery, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      loginSchema.parse({ email, password });
      setErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: typeof errors = {};
        error.errors.forEach((err) => {
          const path = err.path[0] as keyof typeof errors;
          newErrors[path] = err.message;
        });
        setErrors(newErrors);
      }
      return;
    }

    setIsSubmitting(true);
    const { error } = await signIn(email, password);

    if (error) {
      toast.error(error.message || 'Invalid credentials. Please try again.');
    } else {
      toast.success(t('authSuccessToast'));
      navigate('/dashboard');
    }
    setIsSubmitting(false);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = resetSchema.safeParse({ identifier: resetIdentifier });
    if (!parsed.success) {
      setErrors({ identifier: parsed.error.errors[0]?.message });
      return;
    }
    setErrors({});
    setIsSubmitting(true);
    try {
      await requestPasswordReset(resetIdentifier);
      setResetSent(true);
      toast.success(t('authResetSentToast'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not request password reset.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse-soft text-primary">{t('loading')}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 hero-gradient pattern-overlay relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 to-primary" />
        <div className="relative z-10 flex flex-col justify-center px-12 xl:px-20 text-primary-foreground">
          <div className="mb-12">
            <div className="flex items-center gap-4 mb-5">
              <img
                src={logoImg}
                alt={t('brandName')}
                className="w-14 h-14 rounded-2xl object-contain bg-white/10 p-1 shadow-lg ring-1 ring-white/20"
              />
              <div>
                <h1 className="text-3xl xl:text-4xl font-display font-bold leading-tight">
                  {t('brandName')}
                </h1>
                <p className="text-base xl:text-lg opacity-85 font-light">
                  {t('brandSubtitle')}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-primary-foreground/10 backdrop-blur-sm">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">{t('authFeature1Title')}</h3>
                <p className="opacity-80">{t('authFeature1Desc')}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-primary-foreground/10 backdrop-blur-sm">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">{t('authFeature2Title')}</h3>
                <p className="opacity-80">{t('authFeature2Desc')}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="p-3 rounded-xl bg-primary-foreground/10 backdrop-blur-sm">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-lg">{t('authFeature3Title')}</h3>
                <p className="opacity-80">{t('authFeature3Desc')}</p>
              </div>
            </div>
          </div>

          <div className="mt-14 p-6 rounded-2xl bg-primary-foreground/10 backdrop-blur-sm border border-primary-foreground/10">
            <p className="italic opacity-90 text-lg">{t('hadithQuote')}</p>
            <p className="mt-2 opacity-70 text-sm">{t('hadithAuthor')}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-between p-6 lg:p-12 bg-background">
        <div dir="ltr" className="flex justify-end">
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center rounded-xl border border-border/70 bg-muted/50 p-0.5 h-8"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 h-full rounded-[9px] text-xs font-semibold transition-all ${
                lang === 'en'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('ar')}
              className={`px-2.5 h-full rounded-[9px] text-xs font-arabic font-semibold transition-all ${
                lang === 'ar'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              عربي
            </button>
          </div>
        </div>

        <div className="w-full max-w-md mx-auto space-y-6 my-auto">
          <div className="lg:hidden mb-6 text-center">
            <div className="inline-flex items-center justify-center mb-3">
              <img
                src={logoImg}
                alt={t('brandName')}
                className="w-14 h-14 rounded-2xl object-contain shadow-soft"
              />
            </div>
            <h1 className="text-2xl font-display font-bold text-foreground">
              {t('brandName')}
            </h1>
            <p className="text-sm text-muted-foreground">{t('brandSubtitle')}</p>
          </div>

          <Card className="border border-border/60 shadow-medium animate-scale-in">
            {mode === 'login' ? (
              <>
                <CardHeader className="text-center pb-2">
                  <CardTitle className="text-2xl font-display">{t('authWelcomeBack')}</CardTitle>
                  <CardDescription>{t('authSignInDesc')}</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="login-email">{t('authEmailLabel')}</Label>
                      <Input
                        id="login-email"
                        type="text"
                        placeholder="your.email@university.edu"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className={errors.email ? 'border-destructive' : ''}
                      />
                      {errors.email && (
                        <p className="text-xs text-destructive">{errors.email}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="login-password">{t('authPasswordLabel')}</Label>
                        <button
                          type="button"
                          onClick={() => {
                            setResetIdentifier(email);
                            setResetSent(false);
                            setErrors({});
                            setMode('forgot');
                          }}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          {t('authForgotPwd')}
                        </button>
                      </div>
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className={errors.password ? 'border-destructive' : ''}
                      />
                      {errors.password && (
                        <p className="text-xs text-destructive">{errors.password}</p>
                      )}
                    </div>
                    <Button type="submit" className="w-full" disabled={isSubmitting}>
                      {isSubmitting ? t('authSigningIn') : t('signIn')}
                    </Button>
                  </form>

                  <div className="mt-6 rounded-lg border border-border/60 bg-muted/40 p-3.5 text-xs text-muted-foreground space-y-1">
                    <p className="font-semibold text-foreground">{t('authNeedAccount')}</p>
                    <p>{t('authNeedAccountDesc')}</p>
                  </div>
                </CardContent>
              </>
            ) : (
              <>
                <CardHeader className="pb-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrors({});
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2 w-fit"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                    <span>{t('authBackToSignIn')}</span>
                  </button>
                  <CardTitle className="text-2xl font-display">{t('authResetTitle')}</CardTitle>
                  <CardDescription>{t('authResetDesc')}</CardDescription>
                </CardHeader>
                <CardContent className="pt-4">
                  {resetSent ? (
                    <div className="space-y-4 text-center py-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                        <MailCheck className="w-6 h-6" />
                      </div>
                      <p className="text-sm text-muted-foreground">{t('authResetSentToast')}</p>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                          setMode('login');
                          setResetSent(false);
                        }}
                      >
                        {t('authBackToSignIn')}
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleForgotPassword} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="reset-identifier">{t('authEmailLabel')}</Label>
                        <Input
                          id="reset-identifier"
                          type="text"
                          placeholder="your.email@university.edu"
                          value={resetIdentifier}
                          onChange={(e) => setResetIdentifier(e.target.value)}
                          required
                          autoFocus
                          className={errors.identifier ? 'border-destructive' : ''}
                        />
                        {errors.identifier && (
                          <p className="text-xs text-destructive">{errors.identifier}</p>
                        )}
                      </div>
                      <Button type="submit" className="w-full" disabled={isSubmitting}>
                        {isSubmitting ? t('authResetSending') : t('authResetSendBtn')}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </>
            )}
          </Card>
        </div>

        <div />
      </div>
    </div>
  );
}
