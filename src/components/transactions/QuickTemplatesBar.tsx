import { Zap, X } from 'lucide-react';
import { TxQuickTemplate } from '../../lib/planningStorage';

interface QuickTemplatesBarProps {
  templates: TxQuickTemplate[];
  formatCurrency: (val: number) => string;
  onApplyTemplate: (tpl: TxQuickTemplate) => void;
  onQuickLogTemplate: (tpl: TxQuickTemplate) => void;
  onDeleteTemplate: (id: string) => void;
}

export function QuickTemplatesBar({
  templates,
  formatCurrency,
  onApplyTemplate,
  onQuickLogTemplate,
  onDeleteTemplate,
}: QuickTemplatesBarProps) {
  if (templates.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border/70 bg-card/80 p-3.5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-amber-500" /> Modelos Rápidos (Clique p/ preencher ou ⚡ p/ lançar hoje)
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {templates.map(tpl => (
          <div
            key={tpl.id}
            className="inline-flex items-center rounded-xl border border-border/70 bg-muted/25 hover:bg-muted/50 transition-all overflow-hidden"
          >
            <button
              type="button"
              onClick={() => onApplyTemplate(tpl)}
              className="px-2.5 py-1.5 text-xs font-bold text-foreground flex items-center gap-1.5 cursor-pointer"
              title="Preencher formulário com este modelo"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  tpl.tab === 'despesa' ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
              />
              <span>{tpl.name}</span>
              {Number(tpl.amount) > 0 && (
                <span className="text-[10.5px] font-mono font-extrabold text-muted-foreground">
                  {formatCurrency(Number(tpl.amount))}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onQuickLogTemplate(tpl)}
              className="px-2 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border-l border-border/50 cursor-pointer"
              title="Lançar imediatamente na data de hoje (1 clique)"
            >
              <Zap className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteTemplate(tpl.id)}
              className="px-1.5 py-1.5 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 border-l border-border/50 cursor-pointer"
              title="Remover favorito"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
