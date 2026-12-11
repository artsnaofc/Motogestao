import React, { useState, useEffect } from 'react';
import { WifiOff, ChevronRight, Layers, RefreshCw } from 'lucide-react';
import { useOnlineStatus } from '../lib/useOnlineStatus';
import { syncQueueManager, SyncTask } from '../lib/syncQueue';
import { PendingSyncQueueModal } from './PendingSyncQueueModal';
import { useData } from '../contexts/DataContext';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { refreshData } = useData();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingQueue, setPendingQueue] = useState<SyncTask[]>([]);
  const [forcedOffline, setForcedOffline] = useState(() => {
    try {
      return typeof sessionStorage !== 'undefined' && sessionStorage.getItem('motogestao_force_offline') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const unsubscribe = syncQueueManager.subscribe((queue) => {
      setPendingQueue([...queue]);
    });

    const handleOfflineStateChange = () => {
      try {
        setForcedOffline(sessionStorage.getItem('motogestao_force_offline') === '1');
      } catch {
        setForcedOffline(false);
      }
    };

    window.addEventListener('motogestao-offline-state-changed', handleOfflineStateChange);
    return () => {
      unsubscribe();
      window.removeEventListener('motogestao-offline-state-changed', handleOfflineStateChange);
    };
  }, []);

  const handleReconnect = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      sessionStorage.removeItem('motogestao_force_offline');
      setForcedOffline(false);
      window.dispatchEvent(new CustomEvent('motogestao-offline-state-changed'));
    } catch {}
    if (navigator.onLine) {
      await syncQueueManager.flushQueue(15000);
      await refreshData(false, true);
    }
  };

  const pendingCount = pendingQueue.length;
  const isOfflineMode = !isOnline || forcedOffline;
  const isBadgeVisible = (isOfflineMode || pendingCount > 0) && !isModalOpen;

  if (!isOfflineMode && pendingCount === 0 && !isModalOpen) return null;

  return (
    <>
      {isBadgeVisible && (
        <div
          id="pwa-offline-badge"
          role="button"
          tabIndex={0}
          onClick={() => setIsModalOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsModalOpen(true);
            }
          }}
          className={`fixed bottom-[calc(3.75rem+env(safe-area-inset-bottom,0px)*0.45)] md:bottom-6 left-4 right-4 md:right-auto md:max-w-md z-30 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 shadow-xl backdrop-blur-md border animate-in fade-in slide-in-from-bottom-3 cursor-pointer group select-none transition-all active:scale-[0.98] touch-manipulation ${
            isOfflineMode
              ? 'bg-amber-600/95 hover:bg-amber-600 text-white border-amber-400/40 ring-1 ring-amber-300/30'
              : 'bg-indigo-600/95 hover:bg-indigo-600 text-white border-indigo-400/40 ring-1 ring-indigo-300/30'
          }`}
          title="Clique para ver a lista de movimentações pendentes da base de dados"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              {isOfflineMode ? (
                <WifiOff className="w-4 h-4 text-white" />
              ) : (
                <RefreshCw className="w-4 h-4 text-white animate-spin" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-xs font-black tracking-tight leading-tight">
                  {isOfflineMode ? 'Modo Off-line Ativo' : 'Sincronizando na Nuvem'}
                </p>
                {pendingCount > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/25 text-amber-100 border border-white/20">
                    <Layers className="w-2.5 h-2.5" />
                    {pendingCount} {pendingCount === 1 ? 'pendente' : 'pendentes'}
                  </span>
                ) : (
                  <span className="text-[10px] font-medium text-amber-100/90">
                    (Dados salvos no aparelho)
                  </span>
                )}
              </div>
              <p className="text-[11px] text-white/90 leading-tight mt-0.5 truncate">
                {pendingCount > 0
                  ? 'Salvo no aparelho — sincroniza quando houver internet.'
                  : 'Lançamentos feitos off-line ficam salvos mesmo fechando o app.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {forcedOffline && isOnline && (
              <button
                type="button"
                onClick={handleReconnect}
                className="px-2.5 py-1 rounded-xl bg-white text-amber-700 font-extrabold text-[11px] shadow-xs hover:bg-amber-50 cursor-pointer"
              >
                Reconectar
              </button>
            )}
            <div className="h-7 w-7 rounded-xl bg-white/15 flex items-center justify-center text-white/90 group-hover:bg-white/25 group-hover:translate-x-0.5 transition-all">
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        </div>
      )}

      {/* Modal with list of pending database movements */}
      <PendingSyncQueueModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
      />
    </>
  );
};
