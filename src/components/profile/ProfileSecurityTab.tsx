import React from 'react';
import {
  Fingerprint,
  ShieldCheck,
  AlertCircle,
  Loader2,
  X,
  Smartphone,
  Lock,
  CheckCircle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BiometricSettings } from '../../lib/biometrics';
import { UserSettings } from '../../types';

export interface ProfileSecurityTabProps {
  bioLabel: { name: string; type: string };
  bioSupported: boolean;
  bioConfigured: boolean;
  bioSettings: BiometricSettings;
  enrollingBio: boolean;
  testingBio: boolean;
  globalSettings: UserSettings | null;
  handleToggleBiometrics: () => Promise<void>;
  handleUpdateAutoLock: (minutes: number) => Promise<void>;
  handleTestBiometrics: () => Promise<void>;
}

export function ProfileSecurityTab({
  bioLabel,
  bioSupported,
  bioConfigured,
  bioSettings,
  enrollingBio,
  testingBio,
  globalSettings,
  handleToggleBiometrics,
  handleUpdateAutoLock,
  handleTestBiometrics,
}: ProfileSecurityTabProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Card className="border border-border/80 shadow-sm rounded-3xl overflow-hidden bg-card">
        <CardHeader className="border-b border-border/50 p-5 sm:p-6 bg-muted/20">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shadow-sm">
                <Fingerprint className="w-6 h-6" />
              </div>
              <div>
                <CardTitle className="text-base font-black tracking-tight text-foreground">
                  Segurança & Autenticação Biométrica
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground pt-0.5">
                  Configure o acesso por <strong>{bioLabel.name}</strong> para entrar no sistema com 1 toque e proteger seus dados financeiros.
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 sm:p-6 space-y-6">
          {/* 1. Device Hardware Diagnostic Banner */}
          <div
            className={`p-4 rounded-2xl border flex items-start gap-3.5 ${
              bioSupported
                ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-950 dark:text-emerald-200'
                : 'bg-amber-500/5 border-amber-500/20 text-amber-950 dark:text-amber-200'
            }`}
          >
            <div
              className={`p-2 rounded-xl mt-0.5 shrink-0 ${
                bioSupported
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
              }`}
            >
              {bioSupported ? <ShieldCheck className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            </div>
            <div className="space-y-1 text-xs">
              <div className="font-black flex items-center gap-2">
                <span>Status do Sensor no Navegador:</span>
                <span
                  className={`px-2 py-0.5 rounded-md font-bold text-[10.5px] ${
                    bioSupported
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {bioSupported ? `Sensor ${bioLabel.name} Reconhecido` : 'Sensor Não Detectado'}
                </span>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                {bioSupported
                  ? `Seu navegador e sistema operacional suportam autenticação biométrica via WebAuthn Platform Authenticator (${bioLabel.name}). Suas credenciais são protegidas pelo chip de segurança física do seu dispositivo (Secure Enclave / TPM / KeyStore).`
                  : 'Seu navegador atual ou sistema operacional não informou suporte à API de autenticação biométrica nativa de plataforma.'}
              </p>
            </div>
          </div>

          {/* 2. Main Biometric Enrollment Switch */}
          <div className="p-5 rounded-2xl bg-muted/30 border border-border/70 space-y-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="space-y-1 max-w-md">
                <h4 className="text-sm font-black text-foreground flex items-center gap-2">
                  <Fingerprint className="w-4 h-4 text-indigo-500" />
                  <span>Login com {bioLabel.name}</span>
                </h4>
                <p className="text-xs text-muted-foreground">
                  Permite autenticação instantânea na tela de login sem digitar email e senha a cada sessão.
                </p>
              </div>

              <Button
                type="button"
                onClick={handleToggleBiometrics}
                disabled={enrollingBio || (!bioSupported && !bioConfigured)}
                className={`h-11 px-6 rounded-2xl font-extrabold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm flex items-center gap-2 ${
                  bioConfigured
                    ? 'bg-rose-500/10 hover:bg-rose-600/20 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/25'
                }`}
              >
                {enrollingBio ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processando...</span>
                  </>
                ) : bioConfigured ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>Desativar neste Aparelho</span>
                  </>
                ) : (
                  <>
                    <Fingerprint className="w-4 h-4" />
                    <span>Ativar {bioLabel.name}</span>
                  </>
                )}
              </Button>
            </div>

            {bioConfigured && (
              <div className="pt-3 border-t border-border/60 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-background border border-border/60">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Dispositivo</span>
                  <strong className="text-foreground font-bold">{bioSettings.deviceName || 'Este Aparelho'}</strong>
                </div>
                <div className="p-3 rounded-xl bg-background border border-border/60">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Vinculado em</span>
                  <strong className="text-foreground font-bold">
                    {bioSettings.registeredAt
                      ? new Date(bioSettings.registeredAt).toLocaleDateString('pt-BR')
                      : 'Hoje'}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-background border border-border/60">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Último Acesso</span>
                  <strong className="text-foreground font-bold">
                    {bioSettings.lastUsedAt
                      ? new Date(bioSettings.lastUsedAt).toLocaleDateString('pt-BR')
                      : 'Agora'}
                  </strong>
                </div>
              </div>
            )}

            {!bioConfigured && globalSettings?.biometrics_device_info?.device_name && (
              <div className="pt-3 border-t border-border/60 flex items-center gap-2.5 text-xs text-muted-foreground bg-muted/20 p-3 rounded-xl">
                <Smartphone className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>
                  Sua conta possui biometria cadastrada no{' '}
                  <strong>{globalSettings.biometrics_device_info.device_name}</strong>. Para habilitar também neste
                  aparelho de forma independente, clique em <strong>Ativar {bioLabel.name}</strong> acima.
                </span>
              </div>
            )}
          </div>

          {/* 3. App Lock & Privacy Screen Settings */}
          {bioConfigured && (
            <div className="space-y-3">
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Bloqueio Automático do App (Privacidade Financeira)</span>
                </h4>
                <p className="text-xs text-muted-foreground">
                  Exige leitura de {bioLabel.name} quando o aplicativo ficar em segundo plano ou inativo.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { minutes: 0, label: 'Sempre ao abrir', desc: 'Ao abrir o app e ao alternar' },
                  { minutes: 1, label: '1 minuto', desc: 'Após 1 min em 2º plano' },
                  { minutes: 5, label: '5 minutos', desc: 'Após 5 min em 2º plano' },
                  { minutes: 15, label: '15 minutos', desc: 'Após 15 min em 2º plano' },
                  { minutes: -1, label: 'Desativado', desc: 'Apenas no login da conta' },
                ].map(item => {
                  const isSelected = bioSettings.autoLockMinutes === item.minutes;
                  return (
                    <button
                      key={item.minutes}
                      type="button"
                      onClick={() => handleUpdateAutoLock(item.minutes)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                        isSelected
                          ? 'bg-indigo-500/10 border-indigo-500 text-indigo-600 dark:text-indigo-400 font-extrabold shadow-xs'
                          : 'bg-card border-border/70 text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">{item.label}</span>
                        {isSelected && <CheckCircle className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
                      </div>
                      <span className="text-[10px] text-muted-foreground font-medium">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Sensor Diagnostic Test Action */}
          {bioConfigured && (
            <div className="pt-2 flex items-center justify-between flex-wrap gap-3 border-t border-border/60">
              <div className="text-xs text-muted-foreground">
                Deseja testar se o sensor está respondendo corretamente?
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={handleTestBiometrics}
                disabled={testingBio}
                className="h-10 px-4 rounded-xl font-bold text-xs gap-2 border-border/80 hover:bg-muted cursor-pointer"
              >
                {testingBio ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Lendo sensor...</span>
                  </>
                ) : (
                  <>
                    <Fingerprint className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Testar Leitura de {bioLabel.name}</span>
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
