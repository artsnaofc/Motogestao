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
import { X, Settings } from 'lucide-react';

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
  transactions: any[];
}

export function ProfileModals({
  deleteCategoryConfirm,
  setDeleteCategoryConfirm,
  performDeleteCategory,
  editCategoryData,
  setEditCategoryData,
  performEditCategory,
  transactions,
}: ProfileModalsProps) {
  return (
    <>
      <Dialog
        open={!!deleteCategoryConfirm}
        onOpenChange={(val) => !val && setDeleteCategoryConfirm(null)}
      >
        <DialogContent className="rounded-3xl max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2 text-rose-600">
              <X className="w-5 h-5" /> Excluir Categoria?
            </DialogTitle>
            <DialogDescription className="text-xs space-y-3 pt-2">
              {deleteCategoryConfirm && (
                <>
                  <p>
                    Você está prestes a excluir a categoria <strong>{deleteCategoryConfirm.name}</strong>.
                  </p>
                  {transactions.filter((t) => t.category === deleteCategoryConfirm.name).length > 0 ? (
                    <p className="text-rose-500 font-bold bg-rose-500/10 p-3 rounded-2xl border border-rose-500/20">
                      Atenção: Existem{' '}
                      {transactions.filter((t) => t.category === deleteCategoryConfirm.name).length}{' '}
                      lançamentos usando esta categoria! Eles serão automaticamente reatribuídos para 'Outros'.
                    </p>
                  ) : (
                    <p className="text-muted-foreground">Nenhum lançamento será afetado por esta exclusão.</p>
                  )}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-3">
            <Button
              variant="outline"
              className="rounded-xl text-xs font-bold cursor-pointer"
              onClick={() => setDeleteCategoryConfirm(null)}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              className="rounded-xl text-xs font-bold cursor-pointer"
              onClick={performDeleteCategory}
            >
              Confirmar Exclusão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!editCategoryData}
        onOpenChange={(val) => !val && setEditCategoryData(null)}
      >
        <DialogContent className="rounded-3xl max-w-md p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Settings className="w-5 h-5 text-indigo-500" /> Renomear Categoria
            </DialogTitle>
            <DialogDescription className="text-xs space-y-3 pt-2">
              {editCategoryData && (
                <>
                  <p>
                    Insira o novo nome para a categoria <strong>{editCategoryData.oldName}</strong>.
                  </p>
                  <Input
                    autoFocus
                    value={editCategoryData.newName}
                    onChange={(e) =>
                      setEditCategoryData({ ...editCategoryData, newName: e.target.value })
                    }
                    placeholder="Novo nome"
                    className="h-11 rounded-xl font-bold text-sm"
                    onKeyDown={(e) => e.key === 'Enter' && performEditCategory()}
                  />
                  {transactions.filter((t) => t.category === editCategoryData.oldName).length > 0 &&
                    editCategoryData.newName.trim() !== editCategoryData.oldName && (
                      <p className="text-indigo-600 dark:text-indigo-400 font-bold text-xs bg-indigo-500/10 p-3 rounded-2xl border border-indigo-500/20">
                        {
                          transactions.filter((t) => t.category === editCategoryData.oldName)
                            .length
                        }{' '}
                        lançamentos atuais serão atualizados para o novo nome.
                      </p>
                    )}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-3">
            <Button
              variant="outline"
              className="rounded-xl text-xs font-bold cursor-pointer"
              onClick={() => setEditCategoryData(null)}
            >
              Cancelar
            </Button>
            <Button
              className="rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              onClick={performEditCategory}
            >
              Salvar Nome
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
