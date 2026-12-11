import { supabase } from './supabase';
import { cacheManager } from './cacheManager';
import { toast } from './toast';
import { getSyncEffectiveUserId } from './authUtils';

export interface SyncTask {
  id: string;
  table: string;
  action: 'insert' | 'update' | 'delete';
  targetId: string;
  payload?: any;
  createdAt: number;
  attempts: number;
}

class SyncQueueManager {
  private baseQueueKey = 'sync_queue';
  private processing = false;
  private listeners: ((queue: SyncTask[]) => void)[] = [];
  private hadMultipleOfflineTasks = false;
  private retryBackoffTimeout: any = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const tryResumeSync = () => {
        if (navigator.onLine && sessionStorage.getItem('motogestao_force_offline') !== '1') {
          if (this.getQueue().length > 1) {
            this.hadMultipleOfflineTasks = true;
          }
          if (this.retryBackoffTimeout) {
            clearTimeout(this.retryBackoffTimeout);
            this.retryBackoffTimeout = null;
          }
          this.processQueue();
        }
      };

      window.addEventListener('online', () => {
        console.log('[SyncQueue] Dispositivo voltou a ficar online. Retomando processamento...');
        tryResumeSync();
      });

      window.addEventListener('focus', tryResumeSync);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          tryResumeSync();
        }
      });

      // Ensure IndexedDB L2 cache is hydrated before reading/processing saved offline tasks on reopen
      cacheManager.init().then(() => {
        const hydratedQueue = this.getQueue();
        this.notifyListeners(hydratedQueue);
        if (hydratedQueue.length > 0 && navigator.onLine && sessionStorage.getItem('motogestao_force_offline') !== '1') {
          this.processQueue();
        }
      }).catch(() => {});

      // Safe heartbeat poll every 30 seconds
      setInterval(() => {
        if (
          navigator.onLine &&
          sessionStorage.getItem('motogestao_force_offline') !== '1' &&
          this.getPendingCount() > 0 &&
          !this.processing
        ) {
          this.processQueue();
        }
      }, 30000);
    }
  }

  private getQueueKey(): string {
    const uid = getSyncEffectiveUserId();
    return uid ? `${this.baseQueueKey}_${uid}` : this.baseQueueKey;
  }

  public getQueue(): SyncTask[] {
    const uid = getSyncEffectiveUserId();
    const scopedKey = this.getQueueKey();
    const scoped = cacheManager.get<SyncTask[]>(scopedKey) || [];

    // Migrate any legacy unscoped queue items that belong to this user (once)
    if (uid) {
      const legacy = cacheManager.get<SyncTask[]>(this.baseQueueKey);
      if (legacy && Array.isArray(legacy) && legacy.length > 0) {
        const forUser = legacy.filter(t => !t.payload?.user_id || t.payload.user_id === uid);
        const forOthers = legacy.filter(t => t.payload?.user_id && t.payload.user_id !== uid);
        if (forOthers.length > 0) {
          cacheManager.set(this.baseQueueKey, forOthers, undefined, 'sync');
        } else {
          cacheManager.remove(this.baseQueueKey);
        }
        if (forUser.length > 0) {
          const existingIds = new Set(scoped.map(t => `${t.table}:${t.action}:${t.targetId}`));
          const merged = [...scoped];
          for (const task of forUser) {
            const sig = `${task.table}:${task.action}:${task.targetId}`;
            if (!existingIds.has(sig)) {
              merged.push(task);
            }
          }
          cacheManager.set(scopedKey, merged, undefined, 'sync');
          return merged;
        }
      }
    }

    return scoped;
  }

  public getPendingCount(): number {
    return this.getQueue().length;
  }

  private saveQueue(queue: SyncTask[]) {
    cacheManager.set(this.getQueueKey(), queue, undefined, 'sync');
    this.notifyListeners(queue);
  }

  public subscribe(listener: (queue: SyncTask[]) => void) {
    this.listeners.push(listener);
    listener(this.getQueue());
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners(queue: SyncTask[]) {
    this.listeners.forEach(l => {
      try {
        l(queue);
      } catch (e) {
        console.warn('[SyncQueue] Erro ao notificar listener:', e);
      }
    });
  }

  /**
   * Add a database mutation to the background queue
   */
  public enqueue(table: string, action: 'insert' | 'update' | 'delete', targetId: string, payload?: any) {
    const queue = this.getQueue();

    // 0. De-duplicate redundant inserts for the exact same record
    if (action === 'insert') {
      const existingInsertIdx = queue.findIndex(t => t.table === table && t.targetId === targetId && t.action === 'insert');
      if (existingInsertIdx !== -1) {
        queue[existingInsertIdx].payload = { ...(queue[existingInsertIdx].payload || {}), ...(payload || {}) };
        this.saveQueue(queue);
        if (navigator.onLine) {
          this.processQueue();
        }
        return;
      }
    }

    // 1. De-duplicate consecutive updates on the same record
    if (action === 'update') {
      const existingIdx = queue.findIndex(t => t.table === table && t.targetId === targetId && t.action === 'update');
      if (existingIdx !== -1) {
        queue[existingIdx].payload = { ...queue[existingIdx].payload, ...payload };
        this.saveQueue(queue);
        if (navigator.onLine) {
          this.processQueue();
        }
        return;
      }
    }

    // 2. Optimization: If we delete a record that was inserted but not yet synced, discard both!
    if (action === 'delete') {
      const insertIdx = queue.findIndex(t => t.table === table && t.targetId === targetId && t.action === 'insert');
      if (insertIdx !== -1) {
        const filtered = queue.filter((_, idx) => idx !== insertIdx);
        this.saveQueue(filtered);
        console.log(`[SyncQueue] Otimização: Descartados insert e delete locais concorrentes para ${table}:${targetId}`);
        return;
      }
    }

    const newTask: SyncTask = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
      table,
      action,
      targetId,
      payload,
      createdAt: Date.now(),
      attempts: 0
    };

    queue.push(newTask);
    this.saveQueue(queue);
    
    // Trigger background processing if online
    if (navigator.onLine) {
      this.processQueue();
    }
  }

  /**
   * Process persistent queue items sequentially
   */
  public async processQueue() {
    if (this.processing || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
    const queue = this.getQueue();
    if (queue.length === 0) return;

    this.processing = true;
    const task = queue[0];
    let shouldScheduleImmediateNext = false;

    try {
      let error: any = null;

      if (task.action === 'insert') {
        const payloadToInsert = {
          id: task.targetId,
          ...(task.payload || {})
        };

        const { error: insertErr } = await supabase
          .from(task.table)
          .upsert(payloadToInsert, { onConflict: 'id' });
        error = insertErr;

        // Auto fallback 1: If column does not exist in schema
        if (error && (error.code === '42703' || error.code === 'PGRST204' || error.message?.includes('column') || error.message?.includes('Could not find the'))) {
          console.warn(`[SyncQueue] Tentando payload simplificado para ${task.table}:${task.targetId}`, error);
          const dynamicSanitized = { ...payloadToInsert };
          let dynamicFixed = false;
          for (let i = 0; i < 4; i++) {
            const match = error?.message?.match(/Could not find the ['"]?([a-zA-Z0-9_]+)['"]? column/i) ||
                          error?.message?.match(/column ['"]?([a-zA-Z0-9_]+)['"]? does not exist/i) ||
                          error?.message?.match(/column ['"]?([a-zA-Z0-9_]+)['"]? of relation/i);
            if (match && match[1] && dynamicSanitized[match[1]] !== undefined) {
              delete dynamicSanitized[match[1]];
              const { error: dynRetryErr } = await supabase.from(task.table).upsert(dynamicSanitized, { onConflict: 'id' });
              if (!dynRetryErr) {
                error = null;
                dynamicFixed = true;
                break;
              }
              error = dynRetryErr;
            } else {
              break;
            }
          }

          if (!dynamicFixed && error) {
            if (task.table === 'reserves') {
              const optionalReserveKeys = [
                'rule_history', 'regra_inicio_validade', 'regra_inicio_hora', 'require_category_on_use',
                'default_use_category', 'regra_base', 'target_date',
                'boost_ativo', 'boost_tipo', 'boost_valor', 'reset_suggestion_on_withdraw',
                'weekly_goal_mode', 'weekly_goal_amount', 'weekly_goal_include_manual'
              ];
              const safeReserveInsert: Record<string, any> = {};
              for (const k of Object.keys(payloadToInsert || {})) {
                if (!optionalReserveKeys.includes(k)) {
                  safeReserveInsert[k] = payloadToInsert[k];
                }
              }
              const { error: resFallbackErr } = await supabase.from('reserves').upsert(safeReserveInsert, { onConflict: 'id' });
              if (!resFallbackErr) {
                error = null;
              }
            } else if (task.table !== 'vehicles') {
              const coreKeys = [
                'id', 'user_id', 'reserve_id', 'type', 'amount', 'date', 'description', 
                'category', 'operation', 'ticker', 'price', 'quantity', 'costs', 'cnpj', 
                'transaction_id', 'linked_investment_id', 'asset_type', 'unit_amount', 
                'status', 'data_com', 'data_ex', 'created_at', 'saldo_inicial', 'color', 
                'payment_status', 'payment_date', 'due_date',
                'ignore_in_charts', 'card_id', 'card_name', 'card_installments', 'card_installment_index',
                'is_recurring', 'recurrence_frequency', 'recurrence_installments', 'recurrence_group_id',
                'installment_number', 'installment_total',
                'name', 'brand', 'closing_day', 'due_day', 'limit_amount',
                'tab', 'deliveries', 'out_of_neighborhood', 'operational_expenses',
                'monthly_limit', 'platform_category', 'period_start', 'period_end',
                'expected_amount', 'actual_paid_amount', 'difference', 'reconciled_at', 'notes'
              ];
              const simplified: Record<string, any> = {};
              for (const k of coreKeys) {
                if (payloadToInsert[k] !== undefined) simplified[k] = payloadToInsert[k];
              }
              const { error: fallbackErr } = await supabase.from(task.table).upsert(simplified, { onConflict: 'id' });
              if (!fallbackErr) {
                error = null;
              }
            }
          }
        }

        // Auto fallback 2: Foreign key violation (23503) e.g., circular FK
        if (error && error.code === '23503') {
          console.warn(`[SyncQueue] Foreign Key violation (23503) em ${task.table}:${task.targetId}. Tentando inserir sem chaves de vínculo externo...`);
          const fkKeysToOmit = ['linked_investment_id', 'transaction_id', 'reserve_id'];
          const sanitizedPayload: Record<string, any> = { ...payloadToInsert };
          let omitted = false;

          for (const key of fkKeysToOmit) {
            if (sanitizedPayload[key] !== undefined && sanitizedPayload[key] !== null) {
              delete sanitizedPayload[key];
              omitted = true;
            }
          }

          if (omitted) {
            const { error: fkRetryErr } = await supabase.from(task.table).upsert(sanitizedPayload, { onConflict: 'id' });
            if (!fkRetryErr) {
              error = null;
              const updatePayload: Record<string, any> = {};
              for (const key of fkKeysToOmit) {
                if (payloadToInsert[key] !== undefined && payloadToInsert[key] !== null) {
                  updatePayload[key] = payloadToInsert[key];
                }
              }
              if (Object.keys(updatePayload).length > 0) {
                this.enqueue(task.table, 'update', task.targetId, updatePayload);
              }
            }
          }
        }

        // Auto fallback 3: Duplicate primary key (23505) -> record already exists in Supabase; reconcile via update cleanly
        if (error && error.code === '23505') {
          const { id: _pk, ...updateFields } = payloadToInsert;
          if (Object.keys(updateFields).length > 0) {
            const { error: reconcileErr } = await supabase
              .from(task.table)
              .update(updateFields)
              .eq('id', task.targetId);
            if (!reconcileErr) {
              error = null;
            } else if (reconcileErr.code === '42703' || reconcileErr.code === 'PGRST204') {
              // Retry reconciliation stripping optional client keys
              const { source: _s, batch_id: _b, ...safeFields } = updateFields;
              const { error: safeReconcileErr } = await supabase
                .from(task.table)
                .update(safeFields)
                .eq('id', task.targetId);
              if (!safeReconcileErr) {
                error = null;
              } else {
                // Record is already persisted in Supabase; treat PK conflict as reconciled
                error = null;
              }
            } else {
              // PK already exists in DB; don't spam error logs
              error = null;
            }
          } else {
            error = null;
          }
        }
      } else if (task.action === 'update') {
        const { error: updateErr } = await supabase
          .from(task.table)
          .update(task.payload)
          .eq('id', task.targetId);
        error = updateErr;

        // Auto fallback 1: If column does not exist in schema on update (42703 / PGRST204)
        if (error && (error.code === '42703' || error.code === 'PGRST204' || error.message?.includes('column') || error.message?.includes('Could not find the'))) {
          console.warn(`[SyncQueue] Coluna inexistente no update de ${task.table}:${task.targetId}. Tentando payload limpo...`, error);
          const sanitizedUpdate = { ...task.payload };

          for (let i = 0; i < 4; i++) {
            const match = error?.message?.match(/Could not find the ['"]?([a-zA-Z0-9_]+)['"]? column/i) ||
                          error?.message?.match(/column ['"]?([a-zA-Z0-9_]+)['"]? does not exist/i) ||
                          error?.message?.match(/column ['"]?([a-zA-Z0-9_]+)['"]? of relation/i);
            if (match && match[1] && sanitizedUpdate[match[1]] !== undefined) {
              delete sanitizedUpdate[match[1]];
              if (Object.keys(sanitizedUpdate).length === 0) {
                error = null;
                break;
              }
              const { error: singleRetryErr } = await supabase
                .from(task.table)
                .update(sanitizedUpdate)
                .eq('id', task.targetId);
              if (!singleRetryErr) {
                error = null;
                break;
              } else {
                error = singleRetryErr;
              }
            } else {
              break;
            }
          }

          // If still failing and table is reserves, strip newer non-core columns
          if (error && task.table === 'reserves') {
            const optionalReserveKeys = [
              'rule_history', 'regra_inicio_validade', 'regra_inicio_hora', 'require_category_on_use',
              'default_use_category', 'regra_base', 'target_date',
              'boost_ativo', 'boost_tipo', 'boost_valor', 'reset_suggestion_on_withdraw',
              'weekly_goal_mode', 'weekly_goal_amount', 'weekly_goal_include_manual'
            ];
            const safeReserveUpdate: Record<string, any> = {};
            for (const k of Object.keys(task.payload || {})) {
              if (!optionalReserveKeys.includes(k)) {
                safeReserveUpdate[k] = task.payload[k];
              }
            }
            if (Object.keys(safeReserveUpdate).length > 0) {
              const { error: coreRetryErr } = await supabase
                .from(task.table)
                .update(safeReserveUpdate)
                .eq('id', task.targetId);
              if (!coreRetryErr) {
                error = null;
              }
            }
          }

          // If still failing and table is transactions, strip newer optional columns
          if (error && task.table === 'transactions') {
            const optionalTransactionKeys = ['ignore_in_charts', 'time'];
            const safeTxUpdate: Record<string, any> = {};
            for (const k of Object.keys(task.payload || {})) {
              if (!optionalTransactionKeys.includes(k)) {
                safeTxUpdate[k] = task.payload[k];
              }
            }
            if (Object.keys(safeTxUpdate).length > 0) {
              const { error: coreTxRetryErr } = await supabase
                .from(task.table)
                .update(safeTxUpdate)
                .eq('id', task.targetId);
              if (!coreTxRetryErr) {
                error = null;
              }
            } else {
              error = null;
            }
          }

          // If still failing and table is reserve_transactions, strip newer optional columns
          if (error && task.table === 'reserve_transactions') {
            const optionalRtKeys = ['ignore_in_charts', 'time'];
            const safeRtUpdate: Record<string, any> = {};
            for (const k of Object.keys(task.payload || {})) {
              if (!optionalRtKeys.includes(k)) {
                safeRtUpdate[k] = task.payload[k];
              }
            }
            if (Object.keys(safeRtUpdate).length > 0) {
              const { error: coreRtRetryErr } = await supabase
                .from(task.table)
                .update(safeRtUpdate)
                .eq('id', task.targetId);
              if (!coreRtRetryErr) {
                error = null;
              }
            } else {
              error = null;
            }
          }
        }

        if (error && error.code === '23503') {
          console.warn(`[SyncQueue] FK violation (23503) no update de ${task.table}:${task.targetId}.`);
          const fkKeysToOmit = ['linked_investment_id', 'transaction_id', 'reserve_id'];
          const sanitizedUpdate = { ...task.payload };
          let omitted = false;
          for (const key of fkKeysToOmit) {
            if (sanitizedUpdate[key] !== undefined) {
              delete sanitizedUpdate[key];
              omitted = true;
            }
          }
          if (omitted && Object.keys(sanitizedUpdate).length > 0) {
            const { error: retryUpdateErr } = await supabase
              .from(task.table)
              .update(sanitizedUpdate)
              .eq('id', task.targetId);
            if (!retryUpdateErr) {
              error = null;
            }
          }
        }
      } else if (task.action === 'delete') {
        let { error: deleteErr } = await supabase
          .from(task.table)
          .delete()
          .eq('id', task.targetId);
        
        if (deleteErr && deleteErr.code === '23503') {
          console.warn(`[SyncQueue] FK violation (23503) ao excluir de ${task.table}:${task.targetId}. Desvinculando registros dependentes...`);
          try {
            if (task.table === 'investment_transactions') {
              await supabase.from('reserve_transactions').update({ linked_investment_id: null }).eq('linked_investment_id', task.targetId);
            } else if (task.table === 'reserve_transactions') {
              await supabase.from('investment_transactions').update({ transaction_id: null }).eq('transaction_id', task.targetId);
              await supabase.from('dividends').delete().eq('transaction_id', task.targetId);
            } else if (task.table === 'dividends') {
              await supabase.from('reserve_transactions').delete().eq('transaction_id', task.targetId);
            } else if (task.table === 'transactions') {
              await supabase.from('reserve_transactions').update({ transaction_id: null }).eq('transaction_id', task.targetId);
            }
            const retryRes = await supabase.from(task.table).delete().eq('id', task.targetId);
            deleteErr = retryRes.error;
          } catch (e) {
            console.warn('[SyncQueue] Falha ao desvincular dependências antes da exclusão:', e);
          }
        }
        error = deleteErr;
      }

      if (error) {
        const isRlsError = error.code === '42501' || error.message?.includes('row-level security');
        if (isRlsError) {
          console.error(`[SyncQueue] [RLS VIOLATION] A tabela '${task.table}' bloqueou a operação '${task.action}' via Row Level Security (RLS):`, error);
        } else {
          console.error(`[SyncQueue] Falha na sincronização do item ${task.id}:`, error);
        }
        
        // Critical database validation failures or duplicate keys
        const isFatalDatabaseError = error.code && ['23505', '42P01', '22P02', 'P0001'].includes(error.code);
        
        if (isFatalDatabaseError || task.attempts >= 5) {
          console.warn(`[SyncQueue] Descartando item por limite de tentativas ou restrição irremediável:`, task);
          const remaining = this.getQueue().filter(t => t.id !== task.id);
          this.saveQueue(remaining);
          if (remaining.length > 0) {
            shouldScheduleImmediateNext = true;
          }
        } else {
          // Rotate task to back with incremented attempt
          const currentQueue = this.getQueue();
          if (currentQueue[0]?.id === task.id) {
            const [failedTask, ...rest] = currentQueue;
            this.saveQueue([...rest, { ...failedTask, attempts: failedTask.attempts + 1 }]);
          }
          this.processing = false;
          // Strict Exponential backoff without concurrent 100ms throttle override
          const delay = Math.min(1000 * Math.pow(2, Math.min(task.attempts, 5)), 30000);
          this.retryBackoffTimeout = setTimeout(() => {
            this.retryBackoffTimeout = null;
            this.processQueue();
          }, delay);
          return;
        }
      } else {
        // Succeeded syncing mutation!
        const remaining = this.getQueue().filter(t => t.id !== task.id);
        this.saveQueue(remaining);
        if (remaining.length > 0) {
          shouldScheduleImmediateNext = true;
        }

        if (remaining.length === 0 && this.hadMultipleOfflineTasks) {
          this.hadMultipleOfflineTasks = false;
          toast.success('Todas as alterações offline foram sincronizadas com a nuvem!', { id: 'sync-queue-finish' });
        }
      }
    } catch (err) {
      console.error('[SyncQueue] Erro inesperado ao processar tarefa da fila:', err);
    } finally {
      this.processing = false;
      if (shouldScheduleImmediateNext && !this.retryBackoffTimeout) {
        setTimeout(() => this.processQueue(), 25);
      }
    }
  }

  public hasPendingTaskFor(table: string, targetId: string): boolean {
    const queue = this.getQueue();
    return queue.some(t => t.table === table && t.targetId === targetId);
  }

  public getPendingPayload(table: string, targetId: string): any | undefined {
    const queue = this.getQueue();
    const task = queue.find(t => t.table === table && t.targetId === targetId);
    return task?.payload;
  }

  public async flushQueue(timeoutMs = 15000): Promise<void> {
    if (!navigator.onLine || this.getPendingCount() === 0) return;
    const start = Date.now();
    this.processQueue();
    while (this.getPendingCount() > 0 && Date.now() - start < timeoutMs && navigator.onLine) {
      await new Promise(r => setTimeout(r, 75));
    }
  }

  public clearQueue() {
    this.saveQueue([]);
  }
}

export const syncQueueManager = new SyncQueueManager();
