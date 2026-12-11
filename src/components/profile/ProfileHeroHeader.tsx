import React from 'react';
import { User, Check, Sparkles, Mail, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UserSettings } from '../../types';

export interface ProfileHeroHeaderProps {
  settings: UserSettings;
  email: string;
  userInitials: string;
  totalCategoriesCount: number;
  reservesCount: number;
  activeConsumption: number;
  handleSignOut: () => Promise<void>;
}

export function ProfileHeroHeader({
  settings,
  email,
  userInitials,
  totalCategoriesCount,
  reservesCount,
  activeConsumption,
  handleSignOut,
}: ProfileHeroHeaderProps) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-tr from-slate-900 via-slate-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl border border-slate-800/80">
      <div className="absolute top-0 right-0 -mt-16 -mr-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 -mb-16 w-64 h-32 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5 min-w-0">
          <div className="relative shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-emerald-400 p-[2px] shadow-lg">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-white font-mono font-black text-xl sm:text-2xl tracking-wider">
                {userInitials || <User className="w-8 h-8 text-indigo-300" />}
              </div>
            </div>
            <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1 rounded-full border-2 border-slate-950 shadow-md flex items-center justify-center">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </span>
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white truncate">
                {settings.full_name || 'Motorista'}
              </h1>
              <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full shrink-0 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-300" /> Pro Gestão
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 font-medium truncate flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              {email || 'Não informado'}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              <span className="text-[10px] font-bold bg-slate-800/80 text-slate-200 border border-slate-700/60 px-2.5 py-1 rounded-lg">
                {totalCategoriesCount} Categorias
              </span>
              <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                {reservesCount} Reservas
              </span>
              <span className="text-[10px] font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2.5 py-1 rounded-lg">
                Consumo: {activeConsumption} km/L
              </span>
            </div>
          </div>
        </div>

        <div className="flex md:flex-col items-center md:items-end justify-between md:justify-center border-t md:border-t-0 border-slate-800/80 pt-4 md:pt-0 gap-3 shrink-0">
          <Button
            variant="destructive"
            onClick={handleSignOut}
            className="h-10 px-4 rounded-xl font-extrabold text-xs uppercase tracking-wider bg-rose-500/10 hover:bg-rose-600/30 text-rose-300 border border-rose-500/20 transition-all cursor-pointer flex items-center gap-2 shadow-sm"
          >
            <LogOut className="w-4 h-4" />
            Sair da Conta
          </Button>
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
            MotoGestão • v1.2.0
          </span>
        </div>
      </div>
    </div>
  );
}
