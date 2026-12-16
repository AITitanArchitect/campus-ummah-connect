import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { changeOwnPassword } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LockKeyhole, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import logoImg from '@/assets/logo.png';

export default function ResetPassword() {
  const navigate = useNavigate();
  const { user, loading, isRecovery, clearRecovery, refreshUser } = useAuth();
  const { lang, setLang, t } = useLanguage();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{ newPassword?: string; confirmPassword?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const schema = z
    .object({
      newPassword: z.string().min(6, t('pwdMinErr')).max(100),
      confirmPassword: z.string().min(6, t('pwdMinErr')).max(100),
    })
    .refine((d) => d.newPassword === d.confirmPassword, {
      path: ['confirmPassword'],
      message: t('pwdMatchErr'),
    });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ newPassword, confirmPassword });
    if (!parsed.success) {
      const nextErrs: typeof errors = {};
      parsed.error.errors.forEach((err) => {
        const k = err.path[0] as keyof typeof errors;
        if (k) nextErrs[k] = err.message;
      });
      setErrors(nextErrs);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await changeOwnPassword(newPassword);
      clearRecovery();
      await refreshUser();
      toast.success(t('pwdUpdatedToast'));
      navigate('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse-soft text-primary">{t('loading')}</div>
      </div>
    );
  }

  const hasValidSession = Boolean(user || isRecovery);

  return (
    <div className="min-h-screen flex flex-col justify-between p-6 bg-background">
      <div dir="ltr" className="container max-w-md flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('authBackToSignIn')}</span>
        </button>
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

      <div className="w-full max-w-md mx-auto my-auto space-y-6">
        <div className="text-center space-y-2">
          <img
            src={logoImg}
            alt={t('brandName')}
            className="w-12 h-12 rounded-xl object-contain mx-auto shadow-soft"
          />
          <h1 className="text-2xl font-display font-bold">{t('brandName')}</h1>
        </div>

        <Card className="border border-border/60 shadow-medium">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-xl font-display flex items-center justify-center gap-2">
              <LockKeyhole className="w-5 h-5 text-primary" />
              {t('resetPageTitle')}
            </CardTitle>
            <CardDescription>{t('resetPageDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            {!hasValidSession ? (
              <div className="space-y-4 text-center">
                <p className="text-sm text-muted-foreground">{t('resetInvalidLink')}</p>
                <Button className="w-full" onClick={() => navigate('/')}>
                  {t('authBackToSignIn')}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reset-new-password">{t('pwdNewLabel')}</Label>
                  <Input
                    id="reset-new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('pwdNewPlaceholder')}
                    className={errors.newPassword ? 'border-destructive' : ''}
                    autoFocus
                  />
                  {errors.newPassword && (
                    <p className="text-xs text-destructive">{errors.newPassword}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reset-confirm-password">{t('pwdConfirmLabel')}</Label>
                  <Input
                    id="reset-confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t('pwdConfirmPlaceholder')}
                    className={errors.confirmPassword ? 'border-destructive' : ''}
                  />
                  {errors.confirmPassword && (
                    <p className="text-xs text-destructive">{errors.confirmPassword}</p>
                  )}
                </div>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? t('pwdSavingBtn') : t('pwdSaveBtn')}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      <div />
    </div>
  );
}
