import { format } from 'date-fns';
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { calculateNextOccurrence, parseLocalDate } from '../../lib/recurrenceUtils';
import { getTodayLocalDateStr } from '../../lib/utils';
import type { CreditCardConfig } from '../../lib/planningStorage';
import type { PaymentStatus, RecurrenceFrequency, Reserve } from '../../types';

interface PaymentAndRecurrenceSectionProps {
  activeTab: 'pizzaria' | 'frete' | 'despesa' | 'avulso' | 'reserva';
  rtType: 'aporte' | 'utilizacao';
  date: string;
  amount: string;
  deductFromReserve: boolean;
  selectedDeductReserve: Reserve | null;
  selectedCardObj: CreditCardConfig | null;
  paymentStatus: PaymentStatus;
  onChangePaymentStatus: (status: PaymentStatus) => void;
  paymentDate: string;
  onChangePaymentDate: (val: string) => void;
  dueDate: string;
  onChangeDueDate: (val: string) => void;
  useCustomSecondaryDate: boolean;
  onChangeUseCustomSecondaryDate: (val: boolean) => void;
  isRecurring: boolean;
  onChangeIsRecurring: (val: boolean) => void;
  recurrenceMode: 'auto' | 'fixed';
  onChangeRecurrenceMode: (mode: 'auto' | 'fixed') => void;
  recurrenceFrequency: RecurrenceFrequency;
  onChangeRecurrenceFrequency: (freq: RecurrenceFrequency) => void;
  recurrenceInstallments: string;
  onChangeRecurrenceInstallments: (val: string) => void;
}

export function PaymentAndRecurrenceSection({
  activeTab,
  rtType,
  date,
  amount,
  deductFromReserve,
  selectedDeductReserve,
  selectedCardObj,
  paymentStatus,
  onChangePaymentStatus,
  paymentDate,
  onChangePaymentDate,
  dueDate,
  onChangeDueDate,
  useCustomSecondaryDate,
  onChangeUseCustomSecondaryDate,
  isRecurring,
  onChangeIsRecurring,
  recurrenceMode,
  onChangeRecurrenceMode,
  recurrenceFrequency,
  onChangeRecurrenceFrequency,
  recurrenceInstallments,
  onChangeRecurrenceInstallments,
}: PaymentAndRecurrenceSectionProps) {
  const showPaymentStatus = activeTab === 'despesa' || (activeTab === 'reserva' && rtType === 'utilizacao');
  const showRecurrence =
    (activeTab === 'despesa' && !selectedCardObj) || (activeTab === 'reserva' && rtType === 'utilizacao');

  return (
    <>
      {showPaymentStatus && (
        <div className="space-y-3 pt-2">
          <hr className="border-border/60" />
          <div className="p-4 bg-muted/20 border border-border/80 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90 flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-primary" /> Status do Pagamento
              </label>
              <span className="text-[10px] text-muted-foreground">
                {activeTab === 'reserva' || (activeTab === 'despesa' && deductFromReserve && selectedDeductReserve)
                  ? paymentStatus === 'paid'
                    ? 'Abatido da reserva'
                    : 'Pendente na reserva'
                  : paymentStatus === 'paid'
                    ? 'Liquidado no caixa'
                    : 'Pendente de quitação'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangePaymentStatus('paid')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  paymentStatus === 'paid'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'bg-card border-border text-muted-foreground hover:bg-muted/40'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {activeTab === 'reserva' ? 'Já Efetuado' : 'Já Pago'}
              </button>
              <button
                type="button"
                onClick={() => onChangePaymentStatus('pending')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  paymentStatus === 'pending'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'bg-card border-border text-muted-foreground hover:bg-muted/40'
                }`}
              >
                <Clock className="w-4 h-4" />
                {activeTab === 'reserva' ? 'Agendado (Pendente)' : 'Pendente (A Pagar)'}
              </button>
            </div>

            {selectedCardObj && paymentStatus === 'pending' ? (
              <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/25 text-[10.5px] text-purple-600 dark:text-purple-300 font-semibold leading-relaxed">
                Vencimento calculado automaticamente pela fatura do cartão <strong>{selectedCardObj.name}</strong>{' '}
                (fecha dia {selectedCardObj.closingDay}, vence dia {selectedCardObj.dueDay}).
              </div>
            ) : !useCustomSecondaryDate ? (
              <div className="space-y-1.5 animate-fade-in">
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs ${
                    paymentStatus === 'pending'
                      ? 'bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300'
                      : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-semibold">
                      {paymentStatus === 'paid' ? 'Pago na data:' : 'Vencimento em:'}{' '}
                      <strong className="font-black">
                        {date ? format(parseLocalDate(date), 'dd/MM/yyyy') : 'Hoje'}
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const fallback = date || getTodayLocalDateStr();
                      if (paymentStatus === 'paid') onChangePaymentDate(fallback);
                      else onChangeDueDate(fallback);
                      onChangeUseCustomSecondaryDate(true);
                    }}
                    className="text-[11px] font-extrabold underline underline-offset-2 hover:opacity-80 cursor-pointer shrink-0"
                  >
                    {paymentStatus === 'paid' ? 'Outra data?' : 'Vencimento diferente?'}
                  </button>
                </div>
                {paymentStatus === 'pending' && (
                  <p className="text-[10px] text-amber-600/90 dark:text-amber-400/90 leading-relaxed px-0.5">
                    Esta despesa ficará visível na seção <strong>&quot;A Pagar / Pendentes&quot;</strong> do Extrato
                    até você liquidá-la.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-1.5 animate-fade-in">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <label
                    className={`text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 ${
                      paymentStatus === 'pending'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-muted-foreground/90'
                    }`}
                  >
                    {paymentStatus === 'pending' ? (
                      <>
                        <AlertCircle className="w-3 h-3" /> Data de Vencimento
                      </>
                    ) : (
                      'Data do Pagamento'
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeUseCustomSecondaryDate(false);
                      onChangePaymentDate(date);
                      onChangeDueDate(date);
                    }}
                    className="text-[10.5px] font-extrabold text-primary hover:underline cursor-pointer"
                  >
                    Unificar com data principal ({date ? format(parseLocalDate(date), 'dd/MM/yyyy') : 'hoje'})
                  </button>
                </div>
                <Input
                  type="date"
                  value={paymentStatus === 'paid' ? paymentDate || date : dueDate || date}
                  onChange={(e) => {
                    if (paymentStatus === 'paid') onChangePaymentDate(e.target.value);
                    else onChangeDueDate(e.target.value);
                  }}
                  className={`h-10 rounded-xl bg-card text-xs font-semibold ${
                    paymentStatus === 'pending' ? 'border-amber-500/30 focus:ring-amber-500' : 'border-border'
                  }`}
                  required={paymentStatus === 'pending'}
                />
                {paymentStatus === 'pending' && (
                  <p className="text-[10px] text-amber-600/90 dark:text-amber-400/90 leading-relaxed">
                    Esta despesa ficará visível na seção <strong>&quot;A Pagar / Pendentes&quot;</strong> do Extrato
                    até você liquidá-la.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {showRecurrence && (
        <div className="space-y-3 pt-1">
          <div className="p-4 bg-primary/[0.03] border border-primary/20 rounded-xl space-y-4">
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => onChangeIsRecurring(!isRecurring)}
            >
              <div className="flex items-center gap-2">
                <div
                  className={`p-1.5 rounded-lg transition-colors ${
                    isRecurring ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <RefreshCw className={`w-4 h-4 ${isRecurring ? 'animate-spin-slow' : ''}`} />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-foreground">
                    {activeTab === 'reserva'
                      ? 'Agendar Recorrência de Reserva'
                      : 'Repetir Lançamento / Recorrência'}
                  </h4>
                  <p className="text-[10px] text-muted-foreground">
                    {activeTab === 'reserva'
                      ? 'Programe aportes ou utilizações periódicas automáticas'
                      : 'Gera parcelas mensais, semanais ou anuais com vencimentos automáticos'}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => onChangeIsRecurring(e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            {isRecurring && (
              <div className="space-y-4 pt-2 border-t border-primary/10 animate-fade-in">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-muted/50 border border-border/50">
                  <button
                    type="button"
                    onClick={() => onChangeRecurrenceMode('auto')}
                    className={`py-2 px-2 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                      recurrenceMode === 'auto'
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    🔄 Conta Recorrente (Auto)
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeRecurrenceMode('fixed')}
                    className={`py-2 px-2 rounded-lg text-[11px] font-black transition-colors cursor-pointer ${
                      recurrenceMode === 'fixed'
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    📑 Parcelado Fixo (Nx)
                  </button>
                </div>

                <div className={`grid grid-cols-1 ${recurrenceMode === 'fixed' ? 'sm:grid-cols-2' : ''} gap-3`}>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                      Frequência
                    </label>
                    <Select
                      value={recurrenceFrequency}
                      onValueChange={(val: RecurrenceFrequency) => onChangeRecurrenceFrequency(val)}
                    >
                      <SelectTrigger className="h-10 rounded-xl border-border bg-card text-xs font-semibold">
                        <SelectValue placeholder="Selecione a frequência">
                          {(val) => {
                            switch (val) {
                              case 'daily': return 'Diário';
                              case 'weekly': return 'Semanal';
                              case 'biweekly': return 'Quinzenal (14 dias)';
                              case 'monthly': return 'Mensal';
                              case 'bimonthly': return 'Bimestral (2 meses)';
                              case 'quarterly': return 'Trimestral (3 meses)';
                              case 'semiannual': return 'Semestral (6 meses)';
                              case 'yearly': return 'Anual';
                              default: return val || 'Selecione a frequência';
                            }
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="daily">Diário</SelectItem>
                        <SelectItem value="weekly">Semanal</SelectItem>
                        <SelectItem value="biweekly">Quinzenal (14 dias)</SelectItem>
                        <SelectItem value="monthly">Mensal</SelectItem>
                        <SelectItem value="bimonthly">Bimestral (2 meses)</SelectItem>
                        <SelectItem value="quarterly">Trimestral (3 meses)</SelectItem>
                        <SelectItem value="semiannual">Semestral (6 meses)</SelectItem>
                        <SelectItem value="yearly">Anual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {recurrenceMode === 'fixed' && (
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/90">
                        Qtd. Parcelas / Repetições
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeRecurrenceInstallments(
                              String(Math.max(2, (Number(recurrenceInstallments) || 12) - 1))
                            )
                          }
                          className="h-10 w-10 shrink-0 rounded-xl bg-card border border-border flex items-center justify-center font-black text-sm hover:bg-muted cursor-pointer"
                        >
                          -
                        </button>
                        <Input
                          type="number"
                          min="2"
                          max="60"
                          value={recurrenceInstallments}
                          onChange={(e) => onChangeRecurrenceInstallments(e.target.value)}
                          className="h-10 rounded-xl font-black text-center border-border bg-card text-xs"
                          placeholder="12"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChangeRecurrenceInstallments(
                              String(Math.min(60, (Number(recurrenceInstallments) || 12) + 1))
                            )
                          }
                          className="h-10 w-10 shrink-0 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-black text-sm hover:bg-primary/90 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {recurrenceMode === 'auto' ? (
                  <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl space-y-1 text-xs">
                    <p className="font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5 text-[11px]">
                      <CalendarRange className="w-3.5 h-3.5" />
                      Renovação automática sob pagamento
                    </p>
                    <p className="text-[10.5px] text-muted-foreground leading-relaxed">
                      Gera a conta para{' '}
                      <strong className="text-foreground">
                        {date
                          ? format(
                              parseLocalDate(useCustomSecondaryDate && dueDate ? dueDate : date),
                              'dd/MM/yyyy'
                            )
                          : 'hoje'}
                      </strong>{' '}
                      ({paymentStatus === 'paid' ? 'já quitada' : 'pendente'}).{' '}
                      {paymentStatus === 'paid'
                        ? 'Como já está paga, o sistema já deixará a próxima pendente agendada para '
                        : 'Assim que ela for paga, o sistema gerará automaticamente a próxima para '}
                      <strong className="text-foreground">
                        {format(
                          parseLocalDate(
                            calculateNextOccurrence(
                              (useCustomSecondaryDate && dueDate ? dueDate : date) || getTodayLocalDateStr(),
                              recurrenceFrequency,
                              1
                            )
                          ),
                          'dd/MM/yyyy'
                        )}
                      </strong>
                      .
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9px] font-bold text-muted-foreground mr-1">Atalhos:</span>
                      {['2', '3', '6', '12', '24', '36'].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => onChangeRecurrenceInstallments(preset)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer border ${
                            recurrenceInstallments === preset
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-card border-border text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          {preset}x
                        </button>
                      ))}
                    </div>

                    {Number(recurrenceInstallments) >= 2 && (
                      <div className="p-3 bg-card border border-border/80 rounded-xl space-y-2 text-xs">
                        <div className="flex justify-between items-center font-bold text-foreground">
                          <span className="flex items-center gap-1 text-[11px]">
                            <CalendarRange className="w-3.5 h-3.5 text-primary" />
                            Plano Gerado: {recurrenceInstallments}x de R${' '}
                            {Number(amount) ? Number(amount).toFixed(2) : '0,00'}
                          </span>
                          <span className="text-primary font-mono text-[11px]">
                            Total: R$ {((Number(amount) || 0) * (Number(recurrenceInstallments) || 0)).toFixed(2)}
                          </span>
                        </div>

                        <div className="text-[10px] text-muted-foreground space-y-1 pt-1 border-t border-border/60">
                          <p className="font-semibold text-foreground/80">Primeiras datas geradas:</p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                            <span className="bg-muted/40 p-1.5 rounded text-[10px]">
                              1ª: <strong>{date ? format(parseLocalDate(date), 'dd/MM/yyyy') : 'Hoje'}</strong> (
                              {paymentStatus === 'paid' ? 'Pago' : 'Pendente'})
                            </span>
                            <span className="bg-muted/40 p-1.5 rounded text-[10px]">
                              2ª:{' '}
                              <strong>
                                {format(
                                  parseLocalDate(
                                    calculateNextOccurrence(
                                      date || getTodayLocalDateStr(),
                                      recurrenceFrequency,
                                      1
                                    )
                                  ),
                                  'dd/MM/yyyy'
                                )}
                              </strong>{' '}
                              (Pendente)
                            </span>
                            <span className="bg-muted/40 p-1.5 rounded text-[10px]">
                              3ª:{' '}
                              <strong>
                                {format(
                                  parseLocalDate(
                                    calculateNextOccurrence(
                                      date || getTodayLocalDateStr(),
                                      recurrenceFrequency,
                                      2
                                    )
                                  ),
                                  'dd/MM/yyyy'
                                )}
                              </strong>{' '}
                              (Pendente)
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
