import React from 'react';
import { motion } from 'motion/react';
import { Calendar, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { getTodayLocalDateStr } from '../../lib/utils';

export interface HistoryPeriodNavigatorProps {
  activePeriodRangeInfo: {
    label: string;
    rangeSubLabel: string;
    stepUnit?: string;
    start?: Date | null;
  };
  globalPeriod: string;
  setGlobalPeriod: (p: string) => void;
  filterStatus: string;
  setFilterStatus: (s: string) => void;
  setShowFuture: (v: boolean) => void;
  setSortBy: (s: string) => void;
  futureCount: number;
  handleStepPeriod: (dir: -1 | 1) => void;
  availableMonthsTimeline: Array<{
    key: string;
    year: number;
    month: number;
    count: number;
    isFuture: boolean;
    isCurrent: boolean;
  }>;
  handleSelectMonthFromTimeline: (year: number, month: number) => void;
  customDateRange: { start: string; end: string } | null;
  setCustomDateRange: (range: { start: string; end: string } | null) => void;
}

export function HistoryPeriodNavigator({
  activePeriodRangeInfo,
  globalPeriod,
  setGlobalPeriod,
  filterStatus,
  setFilterStatus,
  setShowFuture,
  setSortBy,
  futureCount,
  handleStepPeriod,
  availableMonthsTimeline,
  handleSelectMonthFromTimeline,
  customDateRange,
  setCustomDateRange,
}: HistoryPeriodNavigatorProps) {
  return (
    <div className="p-3.5 sm:p-4 rounded-2xl border border-border/80 bg-card shadow-xs space-y-3">
      {/* Top Row: Stepper + Reset */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border/40">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-black text-foreground tracking-tight">
                {activePeriodRangeInfo.label}
              </span>
              {(filterStatus === 'scheduled' ||
                filterStatus === 'scheduled_30' ||
                filterStatus === 'scheduled_90' ||
                globalPeriod === 'future') && (
                <span className="text-[9.5px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                  Visão Futura Automática
                </span>
              )}
            </div>
            <p className="text-[10.5px] text-muted-foreground font-semibold">
              {activePeriodRangeInfo.rangeSubLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleStepPeriod(-1)}
            className="h-8 px-2.5 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted text-xs font-bold text-foreground flex items-center gap-1 transition-all cursor-pointer"
            title="Período / Mês Anterior"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden xs:inline">Anterior</span>
          </button>

          {(globalPeriod !== 'month' || filterStatus !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setFilterStatus('all');
                setGlobalPeriod('month');
              }}
              className="h-8 px-2.5 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary/20 text-[11px] font-extrabold text-primary flex items-center gap-1 transition-all cursor-pointer"
              title="Voltar para o Mês Atual"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Mês Atual</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleStepPeriod(1)}
            className="h-8 px-2.5 rounded-xl border border-border/70 bg-muted/20 hover:bg-muted text-xs font-bold text-foreground flex items-center gap-1 transition-all cursor-pointer"
            title="Próximo Período / Mês Seguinte (Futuro)"
          >
            <span className="hidden xs:inline">Próximo</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Row 2: Preset Period Buttons */}
      <div className="flex overflow-x-auto scrollbar-none gap-1.5 p-1 bg-muted/20 border border-border/30 rounded-2xl w-full max-w-full">
        {[
          { id: 'all', label: 'Tudo' },
          { id: 'today', label: 'Hoje' },
          { id: 'last7Days', label: '7 dias' },
          { id: 'last30Days', label: '30 dias' },
          { id: 'lastMonth', label: 'Mês Passado' },
          { id: 'month', label: 'Mês Atual' },
          { id: 'nextMonth', label: 'Próx. Mês' },
          { id: 'next30Days', label: 'Próx. 30d' },
          {
            id: 'future',
            label: `Futuro 📅${futureCount > 0 ? ` (${futureCount})` : ''}`,
            isFuturePreset: true,
          },
          { id: 'thisYear', label: 'Este Ano' },
          { id: 'custom', label: 'Personalizado' },
        ].map((period) => {
          const isFutureActive =
            period.id === 'future' &&
            (globalPeriod === 'future' || filterStatus === 'scheduled');
          const isSelected =
            isFutureActive || (filterStatus === 'all' && globalPeriod === period.id);

          return (
            <button
              key={period.id}
              type="button"
              onClick={() => {
                if (period.id === 'future') {
                  setShowFuture(true);
                  setGlobalPeriod('future');
                  setFilterStatus('scheduled');
                  setSortBy('date-asc');
                } else {
                  if (period.id === 'nextMonth' || period.id === 'next30Days') {
                    setShowFuture(true);
                  }
                  if (
                    filterStatus === 'scheduled' ||
                    filterStatus === 'scheduled_30' ||
                    filterStatus === 'scheduled_90'
                  ) {
                    setFilterStatus('all');
                  }
                  setGlobalPeriod(period.id);
                }
              }}
              className="relative px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap focus:outline-none shrink-0 text-center cursor-pointer"
              style={{ WebkitTapHighlightColor: 'transparent' }}
            >
              {isSelected && (
                <motion.span
                  layoutId="history-active-period"
                  className={`absolute inset-0 border shadow-xs rounded-xl ${
                    (period as any).isFuturePreset
                      ? 'bg-amber-500/15 border-amber-500/40'
                      : 'bg-background border-border/45'
                  }`}
                  transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                />
              )}
              <span
                className={`relative z-10 transition-colors duration-200 ${
                  isSelected
                    ? (period as any).isFuturePreset
                      ? 'text-amber-600 dark:text-amber-400 font-black'
                      : 'text-foreground font-extrabold'
                    : (period as any).isFuturePreset && futureCount > 0
                      ? 'text-amber-600 dark:text-amber-400 font-bold hover:text-amber-500'
                      : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {period.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Row 3: Quick Month Scrubber */}
      {availableMonthsTimeline.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pt-1">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground shrink-0 mr-1">
            Meses:
          </span>
          {availableMonthsTimeline.map((item) => {
            const monthShortNames = [
              'Jan',
              'Fev',
              'Mar',
              'Abr',
              'Mai',
              'Jun',
              'Jul',
              'Ago',
              'Set',
              'Out',
              'Nov',
              'Dez',
            ];
            const mLabel = `${monthShortNames[item.month - 1]}/${String(item.year).slice(2)}`;
            const isSelectedMonth =
              filterStatus === 'all' &&
              activePeriodRangeInfo.stepUnit === 'month' &&
              activePeriodRangeInfo.start?.getFullYear() === item.year &&
              (activePeriodRangeInfo.start?.getMonth() ?? -1) + 1 === item.month;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectMonthFromTimeline(item.year, item.month)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 flex items-center gap-1.5 border transition-all cursor-pointer ${
                  isSelectedMonth
                    ? 'bg-primary text-primary-foreground border-primary shadow-2xs font-black'
                    : item.isFuture
                      ? 'bg-amber-500/5 hover:bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25'
                      : item.isCurrent
                        ? 'bg-primary/5 hover:bg-primary/15 text-primary border-primary/25'
                        : 'bg-muted/30 hover:bg-muted text-muted-foreground hover:text-foreground border-border/50'
                }`}
              >
                <span>{mLabel}</span>
                {item.count > 0 && (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-full font-extrabold ${
                      isSelectedMonth
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : item.isFuture
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Custom Date Inputs */}
      {globalPeriod === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 animate-in fade-in slide-in-from-top-2 pt-2 border-t border-border/40">
          <span className="text-muted-foreground text-xs font-bold">Intervalo de Datas:</span>
          <input
            type="date"
            className="bg-background border border-border/60 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary outline-none"
            value={customDateRange?.start || ''}
            onChange={(e) =>
              setCustomDateRange({
                start: e.target.value,
                end: customDateRange?.end || getTodayLocalDateStr(),
              })
            }
          />
          <span className="text-muted-foreground text-xs font-bold">até</span>
          <input
            type="date"
            className="bg-background border border-border/60 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary outline-none"
            value={customDateRange?.end || ''}
            onChange={(e) =>
              setCustomDateRange({
                start: customDateRange?.start || getTodayLocalDateStr(),
                end: e.target.value,
              })
            }
          />
        </div>
      )}
    </div>
  );
}
