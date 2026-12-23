import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, LogOut, Pencil, Trash2 } from 'lucide-react';

interface ProfileModalsProps {
  deleteCategoryConfirm: {
    type: 'income' | 'personal' | 'operational';
    name: string;
  } | null;
  setDeleteCategoryConfirm: (val: any) => void;
  performDeleteCategory: () => Promise<void>;
  editCategoryData: {
    type: 'income' | 'personal' | 'operational';
    oldName: string;
    newName: string;
  } | null;
  setEditCategoryData: (val: any) => void;
  performEditCategory: () => Promise<void>;
  savingCategoryAction: boolean;
  transactions: any[];
  showSignOutConfirm: boolean;
  setShowSignOutConfirm: (val: boolean) => void;
  handleSignOut: () => Promise<void>;
  signingOut: boolean;
}

export function ProfileModals({
  deleteCategoryConfirm,
  setDeleteCategoryConfirm,
  performDeleteCategory,
  editCategoryData,
  setEditCategoryData,
  performEditCategory,
  savingCategoryAction,
  transactions,
  showSignOutConfirm,
  setShowSignOutConfirm,
  handleSignOut,
  signingOut,
}: ProfileModalsProps) {
  const deleteAffectedCount = deleteCategoryConfirm
    ? transactions.filter((t) => t.category === deleteCategoryConfirm.name).length
    : 0;

  const editAffectedCount = editCategoryData
    ? transactions.filter((t) => t.category === editCategoryData.oldName).length
    : 0;

  return (
    <>
      {/* Delete category modal */}
      <Dialog
        open={!!deleteCategoryConfirm}
        onOpenChange={(val) => {
          if (!val && !savingCategoryAction) setDeleteCategoryConfirm(null);
        }}
      >
        <DialogContent className="rounded-2xl sm:max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2 text-destructive">
              <Trash2 className="w-4 h-4" />
              Excluir categoria
            </DialogTitle>
            <DialogDescription className="text-xs pt-1">
              {deleteCategoryConfirm
                ? `Tem certeza que deseja excluir "${deleteCategoryConfirm.name}"?`
                : 'Confirme a exclusão da categoria.'}
            </DialogDescription>
          </DialogHeader>

          {deleteCategoryConfirm && (
            <div className="text-xs">
              {deleteAffectedCount > 0 ? (
                <div className="rounded-xl border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 text-destructive font-medium">
                  Existem <span className="tabular-nums font-bold">{deleteAffectedCount}</span>{' '}
                  lançamento(s) nesta categoria. Eles serão movidos automaticamente para{' '}
                  <strong>Outros</strong>.
                </div>
              ) : (
                <p className="text-muted-foreground">
                  Nenhum lançamento será afetado por esta exclusão.
                </p>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={savingCategoryAction}
              className="h-9 px-4 rounded-xl text-xs font-medium cursor-pointer"
              onClick={() => setDeleteCategoryConfirm(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={savingCategoryAction}
              className="h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              onClick={performDeleteCategory}
            >
              {savingCategoryAction ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Excluindo...
                </>
              ) : (
                'Confirmar exclusão'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit category modal */}
      <Dialog
        open={!!editCategoryData}
        onOpenChange={(val) => {
          if (!val && !savingCategoryAction) setEditCategoryData(null);
        }}
      >
        <DialogContent className="rounded-2xl sm:max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2 text-foreground">
              <Pencil className="w-4 h-4 text-primary" />
              Renomear categoria
            </DialogTitle>
            <DialogDescription className="text-xs pt-1">
              {editCategoryData
                ? `Informe o novo nome para "${editCategoryData.oldName}".`
                : 'Informe o novo nome da categoria.'}
            </DialogDescription>
          </DialogHeader>

          {editCategoryData && (
            <div className="space-y-3">
              <Input
                autoFocus
                value={editCategoryData.newName}
                onChange={(e) =>
                  setEditCategoryData({ ...editCategoryData, newName: e.target.value })
                }
                placeholder="Novo nome da categoria"
                disabled={savingCategoryAction}
                className="h-10 rounded-xl bg-background border-border/80 text-sm"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    performEditCategory();
                  }
                }}
              />

              {editAffectedCount > 0 &&
                editCategoryData.newName.trim() !== editCategoryData.oldName && (
                  <p className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground tabular-nums">
                      {editAffectedCount}
                    </span>{' '}
                    lançamento(s) atual(is) serão atualizados para o novo nome.
                  </p>
                )}
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={savingCategoryAction}
              className="h-9 px-4 rounded-xl text-xs font-medium cursor-pointer"
              onClick={() => setEditCategoryData(null)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={savingCategoryAction || !editCategoryData?.newName.trim()}
              className="h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              onClick={performEditCategory}
            >
              {savingCategoryAction ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Salvando...
                </>
              ) : (
                'Salvar nome'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sign out confirmation modal */}
      <Dialog
        open={showSignOutConfirm}
        onOpenChange={(val) => {
          if (!val && !signingOut) setShowSignOutConfirm(false);
        }}
      >
        <DialogContent className="rounded-2xl sm:max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2 text-foreground">
              <LogOut className="w-4 h-4 text-destructive" />
              Sair da conta
            </DialogTitle>
            <DialogDescription className="text-xs pt-1">
              Sua sessão será encerrada neste dispositivo. Seus dados sincronizados continuam seguros na sua conta.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={signingOut}
              className="h-9 px-4 rounded-xl text-xs font-medium cursor-pointer"
              onClick={() => setShowSignOutConfirm(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={signingOut}
              className="h-9 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              onClick={handleSignOut}
            >
              {signingOut ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Saindo...
                </>
              ) : (
                'Sair agora'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
