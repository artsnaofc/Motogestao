import React from 'react';
import { Eye, EyeOff, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UserSettings } from '../../types';

interface ProfileAccountTabProps {
  settings: UserSettings;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  email: string;
  originalEmail: string;
  initialFullName: string;
  setEmail: (val: string) => void;
  newPassword: string;
  setNewPassword: (val: string) => void;
  showPassword: boolean;
  setShowPassword: (val: boolean) => void;
  savingAuth: boolean;
  handleUpdateAuth: (e: React.FormEvent) => Promise<void>;
}

export function ProfileAccountTab({
  settings,
  handleChange,
  email,
  originalEmail,
  initialFullName,
  setEmail,
  newPassword,
  setNewPassword,
  showPassword,
  setShowPassword,
  savingAuth,
  handleUpdateAuth,
}: ProfileAccountTabProps) {
  const emailChanged = email.trim().length > 0 && email.trim() !== originalEmail;
  const nameChanged = (settings.full_name || '').trim() !== initialFullName.trim();
  const passwordChanged = newPassword.length > 0;
  const passwordTooShort = passwordChanged && newPassword.length < 6;
  const hasChanges = emailChanged || nameChanged || passwordChanged;

  return (
    <section className="rounded-2xl border border-border/80 bg-card overflow-hidden">
      <div className="px-5 py-4 sm:px-6 border-b border-border/60">
        <h2 className="text-base font-semibold text-foreground">Conta e acesso</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Atualize seu nome de exibição, e-mail de login ou defina uma nova senha.
        </p>
      </div>

      <form onSubmit={handleUpdateAuth} className="p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="profile-full-name" className="text-xs font-medium text-foreground block">
              Nome completo
            </label>
            <Input
              id="profile-full-name"
              type="text"
              name="full_name"
              placeholder="Ex: João Silva"
              value={settings.full_name || ''}
              onChange={handleChange}
              className="h-10 rounded-xl bg-background border-border/80"
            />
            <p className="text-[11px] text-muted-foreground">
              Exibido na saudação inicial e nos relatórios do aplicativo.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-email" className="text-xs font-medium text-foreground block">
              E-mail de acesso
            </label>
            <Input
              id="profile-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="h-10 rounded-xl bg-background border-border/80"
            />
            <p className="text-[11px] text-muted-foreground">
              {emailChanged
                ? 'Um link de confirmação será enviado para o novo endereço.'
                : 'Usado para entrar na sua conta e recuperar sua senha.'}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-border/60 space-y-1.5 max-w-md">
          <label htmlFor="profile-password" className="text-xs font-medium text-foreground block">
            Nova senha
          </label>
          <div className="relative flex items-center">
            <Input
              id="profile-password"
              type={showPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Deixe em branco para manter a senha atual"
              autoComplete="new-password"
              className="h-10 pr-10 rounded-xl bg-background border-border/80"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute right-2 h-8 w-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p
            className={`text-[11px] ${
              passwordTooShort ? 'text-destructive font-medium' : 'text-muted-foreground'
            }`}
          >
            {passwordTooShort
              ? 'A senha precisa ter pelo menos 6 caracteres.'
              : 'Mínimo de 6 caracteres. Preencha apenas se quiser alterar.'}
          </p>
        </div>

        <div className="pt-4 border-t border-border/60 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs text-muted-foreground">
            {hasChanges
              ? 'Pronto para atualizar seus dados de conta.'
              : 'Nenhuma alteração pendente nesta seção.'}
          </span>

          <Button
            type="submit"
            disabled={savingAuth || !hasChanges || passwordTooShort}
            className="h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
          >
            {savingAuth ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Atualizando...
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5 mr-1.5" />
                Atualizar conta
              </>
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}
