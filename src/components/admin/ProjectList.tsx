import React, { useState } from 'react';
import { Project, Category } from '../../types/portfolio';
import { portfolioStore } from '../../services/store';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { Modal } from '../common/Modal';
import { Toast, ToastMessage } from '../common/Toast';
import { ProjectEditor } from './ProjectEditor';
import { Plus, Edit2, Trash2, ArrowUp, ArrowDown, FolderGit2, Star, Eye } from 'lucide-react';

interface ProjectListProps {
  projects: Project[];
  categories: Category[];
  onRefresh: () => void;
  /** Quando informado, a lista mostra só os projetos desta pasta (null = projetos sem pasta). */
  scope?: { categoryId: string | null; title?: string };
}

export const ProjectList: React.FC<ProjectListProps> = ({
  projects,
  categories,
  onRefresh,
  scope,
}) => {
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const filteredProjects = (scope
    ? projects.filter((p) => (p.category_id || null) === scope.categoryId)
    : filterCategory
      ? projects.filter((p) => p.category_id === filterCategory)
      : projects
  )
    .slice()
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await portfolioStore.deleteProject(deleteTargetId);
      setToast({
        id: Date.now().toString(),
        type: 'success',
        title: 'Projeto Excluído',
        message: 'O projeto e seus blocos foram excluídos permanentemente.',
      });
      setDeleteTargetId(null);
      onRefresh();
    } catch (err) {
      console.error('Erro ao excluir projeto:', err);
      setDeleteTargetId(null);
      setToast({ id: Date.now().toString(), type: 'error', title: 'Erro ao excluir', message: err instanceof Error ? err.message : 'Não foi possível excluir o projeto.' });
    }
  };

  const handleToggleStatus = async (proj: Project) => {
    const newStatus = proj.status === 'publicado' ? 'rascunho' : 'publicado';
    await portfolioStore.saveProject({ id: proj.id, status: newStatus });
    setToast({
      id: Date.now().toString(),
      type: 'info',
      title: 'Status Alterado',
      message: `Projeto "${proj.title}" alterado para ${newStatus.toUpperCase()}.`,
    });
    onRefresh();
  };

  const handleToggleFeatured = async (proj: Project) => {
    await portfolioStore.saveProject({ id: proj.id, featured: !proj.featured });
    onRefresh();
  };

  const handleMoveOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= filteredProjects.length) return;
    const ids = filteredProjects.map((p) => p.id);
    [ids[index], ids[targetIdx]] = [ids[targetIdx], ids[index]];
    try {
      await portfolioStore.reorderProjects(ids);
      onRefresh();
    } catch (err) {
      console.error('Erro ao reordenar projetos:', err);
      setToast({ id: Date.now().toString(), type: 'error', title: 'Erro ao reordenar', message: err instanceof Error ? err.message : 'Tente novamente.' });
    }
  };

  const handleMoveToCategory = async (proj: Project, categoryId: string) => {
    const target = categoryId || null;
    if ((proj.category_id || null) === target) return;
    try {
      // vai para o fim da pasta de destino
      const lastOrder = projects
        .filter((p) => (p.category_id || null) === target)
        .reduce((max, p) => Math.max(max, p.display_order || 0), 0);
      await portfolioStore.saveProject({ id: proj.id, category_id: target, display_order: lastOrder + 1 });
      const name = categories.find((c) => c.id === target)?.name || 'Sem pasta';
      setToast({ id: Date.now().toString(), type: 'success', title: 'Projeto movido', message: `"${proj.title}" agora está em ${name}.` });
      onRefresh();
    } catch (err) {
      console.error('Erro ao mover projeto:', err);
      setToast({ id: Date.now().toString(), type: 'error', title: 'Erro ao mover', message: err instanceof Error ? err.message : 'Tente novamente.' });
    }
  };

  if (isCreatingNew || editingProject) {
    return (
      <ProjectEditor
        project={editingProject}
        categories={categories}
        defaultCategoryId={scope ? scope.categoryId : undefined}
        defaultOrder={projects.filter((p) => (p.category_id || null) === (scope ? scope.categoryId : null)).reduce((m, p) => Math.max(m, p.display_order || 0), 0) + 1}
        onBack={() => {
          setIsCreatingNew(false);
          setEditingProject(null);
        }}
        onSaved={() => {
          setIsCreatingNew(false);
          setEditingProject(null);
          onRefresh();
        }}
      />
    );
  }

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-text-primary)]">
            {scope?.title || 'Acervo de Projetos'}
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Cadastre, edite rascunhos, defina destaques e reordene os trabalhos do seu portfólio.
          </p>
        </div>

        <Button
          onClick={() => setIsCreatingNew(true)}
          variant="primary"
          icon={<Plus className="w-4 h-4" />}
        >
          Novo Projeto
        </Button>
      </div>

      {/* Filter Bar */}
      {!scope && (
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setFilterCategory(null)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-[var(--radius-full)] border cursor-pointer ${
            filterCategory === null
              ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
              : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
          }`}
        >
          Todos ({projects.length})
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setFilterCategory(c.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-[var(--radius-full)] border cursor-pointer ${
              filterCategory === c.id
                ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)]'
            }`}
          >
            {c.name} ({projects.filter((p) => p.category_id === c.id).length})
          </button>
        ))}
      </div>
      )}

      {/* Projects List */}
      <div className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs overflow-hidden">
        {filteredProjects.length > 0 ? (
          <div className="divide-y divide-[var(--color-border)]">
            {filteredProjects
              .map((proj, idx) => (
                <div
                  key={proj.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--color-bg)]/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    {/* Cover thumbnail */}
                    {proj.cover_image ? (
                      <img
                        src={proj.cover_image}
                        alt=""
                        className="w-16 h-12 object-cover rounded-[var(--radius-md)] border border-[var(--color-border)] shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-12 rounded-[var(--radius-md)] bg-[var(--color-border)]/40 flex items-center justify-center shrink-0 text-[var(--color-text-secondary)]">
                        <FolderGit2 className="w-5 h-5" />
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[var(--color-text-primary)]">
                          {proj.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(proj)}
                          className="cursor-pointer"
                        >
                          {proj.status === 'publicado' ? (
                            <Badge variant="success" size="sm">
                              Publicado
                            </Badge>
                          ) : (
                            <Badge variant="warning" size="sm">
                              Rascunho
                            </Badge>
                          )}
                        </button>
                        {proj.featured && (
                          <Badge variant="accent" size="sm">
                            Destaque
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[var(--color-text-secondary)]">
                        <span>{proj.category?.name || 'Sem Categoria'}</span>
                        <span>•</span>
                        <span className="font-mono">{proj.year}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {/* Toggle Featured */}
                    <button
                      type="button"
                      onClick={() => handleToggleFeatured(proj)}
                      className={`p-2 rounded-[var(--radius-md)] border cursor-pointer ${
                        proj.featured
                          ? 'bg-[var(--color-accent)]/10 text-[var(--color-accent)] border-[var(--color-accent)]/30'
                          : 'text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-black/5'
                      }`}
                      title={proj.featured ? 'Remover Destaque' : 'Marcar como Destaque'}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>

                    {/* Order Controls */}
                    <div className="flex items-center border border-[var(--color-border)] rounded-[var(--radius-md)] bg-[var(--color-surface)]">
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-30 cursor-pointer"
                        title="Mover Projeto para Cima"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveOrder(idx, 'down')}
                        disabled={idx === filteredProjects.length - 1}
                        className="p-1.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-30 cursor-pointer border-l border-[var(--color-border)]"
                        title="Mover Projeto para Baixo"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>

                    <select
                      aria-label={`Mover "${proj.title}" para outra pasta`}
                      value={proj.category_id || ''}
                      onChange={(e) => handleMoveToCategory(proj, e.target.value)}
                      className="max-w-[150px] px-2 py-1.5 text-xs rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-primary)] cursor-pointer"
                      title="Mover para outra pasta"
                    >
                      <option value="">Sem pasta</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setEditingProject(proj)}
                      className="p-2 text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] rounded-[var(--radius-md)] hover:bg-black/5 cursor-pointer"
                      title="Editar Projeto e Blocos"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(proj.id)}
                      className="p-2 text-[var(--color-error)] hover:bg-[var(--color-error)]/10 rounded-[var(--radius-md)] cursor-pointer"
                      title="Excluir Projeto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-[var(--color-text-secondary)]">
            Nenhum projeto aqui ainda. Clique em "Novo Projeto" para começar.
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTargetId}
        onClose={() => setDeleteTargetId(null)}
        title="Confirmar Exclusão de Projeto"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-text-primary)]">
            Esta ação excluirá permanentemente o projeto e todos os seus blocos de conteúdo (textos, imagens, vídeos e áudios).
          </p>

          <div className="pt-4 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteTargetId(null)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Confirmar Exclusão
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
