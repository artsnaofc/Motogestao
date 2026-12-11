import React from 'react';
import { User, Mail, KeyRound, Eye, EyeOff, Save, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { UserSettings } from '../../types';

export interface ProfileAccountTabProps {
  settings: UserSettings;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  email: string;
  setEmail: (email: string) => void;
  newPassword: string;
  setNewPassword: (pwd: string) => void;
  showPassword: boolean;
  setShowPassword: (show: boolean) => void;
  savingAuth: boolean;
  handleUpdateAuth: (e: React.FormEvent) => Promise<void>;
}

export function ProfileAccountTab({
  settings,
  handleChange,
  email,
  setEmail,
  newPassword,
  setNewPassword,
  showPassword,
  setShowPassword,
  savingAuth,
  handleUpdateAuth,
}: ProfileAccountTabProps) {
  return (
    <Card className="border border-border/80 shadow-sm rounded-2xl overflow-hidden transition-all hover:border-indigo-500/20 bg-card">
      <CardHeader className="border-b border-border/50 p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/10">
            <User className="w-5 h-5" />
          </div>
          <div>
            <CardTitle className="text-base font-black tracking-tight text-foreground">
              Dados da Conta & Credenciais
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Gerencie suas credenciais de acesso e informações básicas de identificação.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-5 sm:p-6 space-y-6">
        <form onSubmit={handleUpdateAuth} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                Nome Completo
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-muted-foreground/80">
                  <User className="w-4 h-4" />
                </div>
                <Input
                  type="text"
                  name="full_name"
                  placeholder="Ex: Arthur Sena"
                  value={settings.full_name || ''}
                  onChange={handleChange}
                  className="h-11 pl-10 rounded-xl font-semibold border-border/80 bg-background focus-visible:ring-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                Email de Acesso
              </label>
              <div className="relative flex items-center">
                <div className="absolute left-3.5 text-muted-foreground/80">
                  <Mail className="w-4 h-4" />
                </div>
                <Input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="seuemail@exemplo.com"
                  required
                  className="h-11 pl-10 rounded-xl font-semibold border-border/80 bg-background focus-visible:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              Nova Senha de Acesso
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 text-muted-foreground/80">
                <KeyRound className="w-4 h-4" />
              </div>
              <Input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Preencha apenas se desejar redefinir sua senha"
                className="h-11 pl-10 pr-11 rounded-xl font-semibold border-border/80 bg-background focus-visible:ring-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Mantenha este campo em branco se não desejar alterar sua senha atual.
            </p>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              disabled={savingAuth}
              className="h-10 px-5 rounded-xl font-extrabold text-xs uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all cursor-pointer flex items-center gap-2"
            >
              {savingAuth ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {savingAuth ? 'Atualizando...' : 'Atualizar Credenciais'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
