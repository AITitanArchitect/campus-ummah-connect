import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { changeOwnPassword } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { LockKeyhole } from 'lucide-react';
import { toast } from 'sonner';

export default function ForcePasswordChangeModal() {
  const { user, refreshUser } = useAuth();
  const { t } = useLanguage();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const open = Boolean(user?.must_change_password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error(t('pwdMinErr'));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t('pwdMatchErr'));
      return;
    }

    setSubmitting(true);
    try {
      await changeOwnPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      await refreshUser();
      toast.success(t('pwdUpdatedToast'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to change password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open}>
      <DialogContent
        className="sm:max-w-md [&>button]:hidden"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display">
            <LockKeyhole className="w-5 h-5 text-primary" />
            {t('pwdModalTitle')}
          </DialogTitle>
          <DialogDescription>{t('pwdModalDesc')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new-password">{t('pwdNewLabel')}</Label>
            <Input
              id="new-password"
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t('pwdNewPlaceholder')}
              required
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">{t('pwdConfirmLabel')}</Label>
            <Input
              id="confirm-password"
              type="password"
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t('pwdConfirmPlaceholder')}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? t('pwdSavingBtn') : t('pwdSaveBtn')}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
