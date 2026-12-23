import React from 'react';
import {
  Fingerprint,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Smartphone,
  Check,
} from 'lucide-react';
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

const AUTO_LOCK_OPTIONS = [
  { minutes: 0, label: 'Sempre ao abrir' },
  { minutes: 1, label: '1 minuto' },
  { minutes: 5, label: '5 minutos' },
  { minutes: 15, label: '15 minutos' },
  { minutes: -1, label: 'Desativado' },
];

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
    <section className="rounded-2xl border border-border/80 bg-card overflow-hidden divide-y divide-border/60">
      <div className="px-5 py-4 sm:px-6">
        <h2 className="text-base font-semibold text-foreground">Segurança e biometria</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Use {bioLabel.name} para entrar rapidamente e proteger seus dados financeiros neste dispositivo.
        </p>
      </div>

      {/* Sensor availability & action */}
      <div className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`mt-0.5 h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                bioConfigured
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : bioSupported
                    ? 'bg-primary/10 text-primary'
                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
              }`}
            >
              {bioSupported ? (
                bioConfigured ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : (
                  <Fingerprint className="w-4 h-4" />
                )
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
            </div>

            <div className="min-w-0 space-y-0.5">
              <div className="text-sm font-semibold text-foreground">
                {bioLabel.name}
                <span className="ml-2 text-xs font-medium text-muted-foreground">
                  {bioConfigured
                    ? '· Ativo neste aparelho'
                    : bioSupported
                      ? '· Disponível'
                      : '· Indisponível neste navegador'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-lg">
                {bioSupported
                  ? 'A leitura acontece localmente no chip de segurança do seu dispositivo via WebAuthn, sem armazenar sua digital ou rosto nos servidores.'
                  : 'Este navegador não informou suporte ao sensor biométrico nativo do aparelho.'}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant={bioConfigured ? 'outline' : 'default'}
            onClick={handleToggleBiometrics}
            disabled={enrollingBio || (!bioSupported && !bioConfigured)}
            className={`h-9 px-4 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
              bioConfigured
                ? 'text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive'
                : ''
            }`}
          >
            {enrollingBio ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Processando...
              </>
            ) : bioConfigured ? (
              'Desativar neste aparelho'
            ) : (
              <>
                <Fingerprint className="w-3.5 h-3.5 mr-1.5" />
                Ativar {bioLabel.name}
              </>
            )}
          </Button>
        </div>

        {!bioConfigured && globalSettings?.biometrics_device_info?.device_name && (
          <div className="flex items-start gap-2.5 text-xs text-muted-foreground pt-3 border-t border-border/50">
            <Smartphone className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              Sua conta já possui biometria vinculada em{' '}
              <strong className="text-foreground">
                {globalSettings.biometrics_device_info.device_name}
              </strong>
              . Ative acima para configurar também este aparelho.
            </span>
          </div>
        )}
      </div>

      {/* Linked device details */}
      {bioConfigured && (
        <div className="px-5 py-4 sm:px-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-muted-foreground block">Dispositivo vinculado</span>
            <span className="font-semibold text-foreground mt-0.5 block truncate">
              {bioSettings.deviceName || 'Este aparelho'}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block">Ativado em</span>
            <span className="font-semibold text-foreground tabular-nums mt-0.5 block">
              {bioSettings.registeredAt
                ? new Date(bioSettings.registeredAt).toLocaleDateString('pt-BR')
                : 'Hoje'}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block">Último acesso</span>
            <span className="font-semibold text-foreground tabular-nums mt-0.5 block">
              {bioSettings.lastUsedAt
                ? new Date(bioSettings.lastUsedAt).toLocaleDateString('pt-BR')
                : 'Agora'}
            </span>
          </div>
        </div>
      )}

      {/* Auto-lock selection */}
      {bioConfigured && (
        <div className="p-5 sm:p-6 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Bloqueio automático</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Define quando pedir {bioLabel.name} novamente após deixar o aplicativo em segundo plano.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {AUTO_LOCK_OPTIONS.map((opt) => {
              const selected = bioSettings.autoLockMinutes === opt.minutes;
              return (
                <button
                  key={opt.minutes}
                  type="button"
                  onClick={() => handleUpdateAutoLock(opt.minutes)}
                  className={`h-9 px-3.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-muted-foreground border-border/80 hover:text-foreground hover:bg-muted/50'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5" />}
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sensor diagnostic */}
      {bioConfigured && (
        <div className="px-5 py-4 sm:px-6 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-xs text-muted-foreground">
            Confirme se o sensor está respondendo normalmente neste aparelho.
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleTestBiometrics}
            disabled={testingBio}
            className="h-9 px-3.5 rounded-xl text-xs font-medium cursor-pointer"
          >
            {testingBio ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Lendo sensor...
              </>
            ) : (
              <>
                <Fingerprint className="w-3.5 h-3.5 mr-1.5 text-primary" />
                Testar leitura
              </>
            )}
          </Button>
        </div>
      )}
    </section>
  );
}
