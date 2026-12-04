import React, { useEffect, useMemo, useState } from 'react';
import { Category, Project } from '../../types/portfolio';
import { portfolioStore } from '../../services/store';
import { slugify } from '../../lib/slug';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';
import { Toast, ToastMessage } from '../common/Toast';
import { FolderCover } from '../public/FolderCover';
import { ProjectList } from './ProjectList';
import {
  ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Plus, Trash2, Upload, ExternalLink, Eye, EyeOff, AlertCircle, Save, Folder, Sparkles,
} from 'lucide-react';

interface FolderManagerProps {
  categories: Category[];
  projects: Project[];
  onRefresh: () => void;
}

const UNCATEGORIZED = '__none__';
const input = 'w-full px-3.5 py-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] text-sm text-[var(--color-text-primary)]';
const iconBtn = 'p-2 rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-30 cursor-pointer';

/** GERENCIAR PROJETOS: pastas (capa, nome, descrição, ordem, ativa) e os projetos dentro de cada uma. */
export const FolderManager: React.FC<FolderManagerProps> = ({ categories, projects, onRefresh }) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const sorted = useMemo(
    () => [...categories].sort((a, b) => (a.display_order || 0) - (b.display_order || 0)),
    [categories],
  );
  const countIn = (id: string | null) => projects.filter((p) => (p.category_id || null) === id);
  const looseCount = countIn(null).length;
  const opened = openId && openId !== UNCATEGORIZED ? sorted.find((c) => c.id === openId) || null : null;

  const say = (type: ToastMessage['type'], title: string, message?: string) =>
    setToast({ id: Date.now().toString(), type, title, message });
  const fail = (title: string, err: unknown) => {
    console.error(title, err);
    say('error', title, err instanceof Error ? err.message : 'Tente novamente.');
  };

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sorted.length) return;
    const ids = sorted.map((c) => c.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try { await portfolioStore.reorderCategories(ids); onRefresh(); } catch (err) { fail('Erro ao reordenar', err); }
  };

  const toggleActive = async (cat: Category) => {
    try {
      await portfolioStore.saveCategory({ ...cat, is_active: cat.is_active === false });
      say('info', cat.is_active === false ? 'Pasta ativada' : 'Pasta desativada', cat.is_active === false ? 'Ela voltou a aparecer no site.' : 'Ela não aparece mais no site (nada foi apagado).');
      onRefresh();
    } catch (err) { fail('Erro ao alterar a pasta', err); }
  };

  const createDefaults = async () => {
    setBusy(true);
    try {
      const n = await portfolioStore.ensureDefaultFolders();
      say('success', n ? 'Pastas criadas' : 'Nada a criar', n ? `${n} pasta(s) adicionada(s). Agora personalize cada capa.` : 'As 4 pastas já existem.');
      onRefresh();
    } catch (err) { fail('Erro ao criar as pastas', err); } finally { setBusy(false); }
  };

  const createFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    try {
      const saved = await portfolioStore.saveCategory({
        name: newName.trim(), slug: slugify(newName), description: '', is_active: true,
        display_order: sorted.reduce((m, c) => Math.max(m, c.display_order || 0), 0) + 1,
      });
      setCreating(false); setNewName(''); onRefresh(); setOpenId(saved.id);
      say('success', 'Pasta criada');
    } catch (err) { fail('Erro ao criar a pasta', err); } finally { setBusy(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await portfolioStore.deleteCategory(deleteTarget.id);
      say('success', 'Pasta excluída', 'Os projetos continuam salvos, agora sem pasta.');
      setDeleteTarget(null); setOpenId(null); onRefresh();
    } catch (err) { fail('Erro ao excluir a pasta', err); } finally { setBusy(false); }
  };

  const deleteModal = (
    <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Excluir pasta?">
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3 rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 text-[var(--color-warning)] text-xs font-medium">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>
            {deleteTarget && countIn(deleteTarget.id).length > 0
              ? `A pasta "${deleteTarget.name}" tem ${countIn(deleteTarget.id).length} projeto(s). Eles NÃO serão excluídos, mas ficarão sem pasta e deixarão de aparecer dentro dela.`
              : `A pasta "${deleteTarget?.name}" está vazia.`}
          </span>
        </div>
        <p className="text-sm text-[var(--color-text-primary)]">Esta ação não pode ser desfeita. A capa enviada para esta pasta também será apagada.</p>
        <div className="pt-2 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancelar</Button>
          <Button variant="danger" onClick={confirmDelete} isLoading={busy}>Excluir pasta</Button>
        </div>
      </div>
    </Modal>
  );

  /* ---------------------------- Dentro de uma pasta ---------------------------- */
  if (openId === UNCATEGORIZED || opened) {
    return (
      <div className="space-y-8 max-w-5xl animate-fade-in">
        <Toast toast={toast} onClose={() => setToast(null)} />
        <button type="button" onClick={() => setOpenId(null)} className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer">
          <ArrowLeft className="w-4 h-4" /> Todas as pastas
        </button>

        {opened && (
          <FolderSettings
            key={opened.id}
            category={opened}
            others={sorted.filter((c) => c.id !== opened.id)}
            projectCount={countIn(opened.id).length}
            onSaved={() => { say('success', 'Pasta salva', 'As alterações já estão no site.'); onRefresh(); }}
            onError={fail}
            onDelete={() => setDeleteTarget(opened)}
          />
        )}

        <ProjectList
          projects={projects}
          categories={categories}
          onRefresh={onRefresh}
          scope={{ categoryId: opened ? opened.id : null, title: opened ? `Projetos em "${opened.name}"` : 'Projetos sem pasta' }}
        />
        {deleteModal}
      </div>
    );
  }

  /* ------------------------------- Lista de pastas ------------------------------ */
  return (
    <div className="space-y-6 max-w-5xl animate-fade-in">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--color-border)] pb-4">
        <div>
          <h2 className="text-xl font-bold text-[var(--color-text-primary)]">Gerenciar Projetos</h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Cada pasta é uma categoria da página PROJETOS. Abra uma pasta para trocar a capa e cuidar dos projetos dela.
          </p>
        </div>
        <Button onClick={() => setCreating(true)} icon={<Plus className="w-4 h-4" />}>Nova pasta</Button>
      </div>

      {sorted.length === 0 && (
        <div className="p-6 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] space-y-3">
          <p className="text-sm text-[var(--color-text-primary)]">
            Você ainda não tem pastas. Crie as 4 pastas do portfólio (Identidade Visual, Projetos Gráficos, Interfaces e Desenhos e Pinturas) com um clique:
          </p>
          <Button onClick={createDefaults} isLoading={busy} icon={<Sparkles className="w-4 h-4" />}>Criar as 4 pastas</Button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {sorted.map((cat, idx) => {
          const items = countIn(cat.id);
          const drafts = items.filter((p) => p.status !== 'publicado').length;
          const active = cat.is_active !== false;
          return (
            <div key={cat.id} className={`rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 space-y-3 ${active ? '' : 'opacity-60'}`}>
              <button type="button" onClick={() => setOpenId(cat.id)} className="block w-full cursor-pointer" aria-label={`Abrir pasta ${cat.name}`}>
                <div className="w-3/4 mx-auto"><FolderCover name={cat.name} slug={cat.slug} coverImage={cat.cover_image} /></div>
              </button>
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-[var(--color-text-primary)] truncate">{cat.name}</h3>
                <p className="text-[11px] font-mono text-[var(--color-text-secondary)] truncate">/projetos/{cat.slug}</p>
                <p className="text-[11px] text-[var(--color-text-secondary)]">
                  {items.length} projeto(s){drafts ? ` · ${drafts} rascunho(s)` : ''}{active ? '' : ' · desativada'}
                </p>
              </div>
              <div className="flex items-center justify-between gap-1">
                <div className="flex gap-1">
                  <button type="button" className={iconBtn} disabled={idx === 0} onClick={() => move(idx, -1)} title="Mover para antes" aria-label="Mover pasta para antes"><ArrowLeft className="w-3.5 h-3.5" /></button>
                  <button type="button" className={iconBtn} disabled={idx === sorted.length - 1} onClick={() => move(idx, 1)} title="Mover para depois" aria-label="Mover pasta para depois"><ArrowRight className="w-3.5 h-3.5" /></button>
                </div>
                <div className="flex gap-1">
                  <button type="button" className={iconBtn} onClick={() => toggleActive(cat)} title={active ? 'Desativar (esconder do site)' : 'Ativar'} aria-label={active ? 'Desativar pasta' : 'Ativar pasta'}>
                    {active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button type="button" className={`${iconBtn} !text-[var(--color-error)]`} onClick={() => setDeleteTarget(cat)} title="Excluir pasta" aria-label="Excluir pasta"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <Button size="sm" variant="secondary" className="w-full" onClick={() => setOpenId(cat.id)} icon={<Folder className="w-3.5 h-3.5" />}>Abrir pasta</Button>
            </div>
          );
        })}

        {looseCount > 0 && (
          <div className="rounded-[var(--radius-xl)] border border-dashed border-[var(--color-warning)] bg-[var(--color-surface)] p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">Sem pasta</h3>
              <p className="text-[11px] text-[var(--color-text-secondary)]">{looseCount} projeto(s) fora de qualquer pasta. Mova-os para uma pasta para aparecerem na categoria certa.</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setOpenId(UNCATEGORIZED)}>Ver projetos</Button>
          </div>
        )}
      </div>

      {sorted.length > 0 && sorted.length < 4 && (
        <button type="button" onClick={createDefaults} disabled={busy} className="text-xs font-semibold text-[var(--color-accent)] underline cursor-pointer">
          Criar as pastas padrão que faltam
        </button>
      )}

      <Modal isOpen={creating} onClose={() => setCreating(false)} title="Nova pasta">
        <form onSubmit={createFolder} className="space-y-4">
          <label htmlFor="new-folder-name" className="block text-xs font-semibold text-[var(--color-text-primary)]">Nome da pasta</label>
          <input id="new-folder-name" className={input} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Ex: Fotografia" autoFocus required />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setCreating(false)}>Cancelar</Button>
            <Button type="submit" isLoading={busy}>Criar pasta</Button>
          </div>
        </form>
      </Modal>
      {deleteModal}
    </div>
  );
};

/* ================== Configurações de UMA pasta (nome, descrição, capa) ================== */

interface FolderSettingsProps {
  category: Category;
  others: Category[];
  projectCount: number;
  onSaved: () => void;
  onError: (title: string, err: unknown) => void;
  onDelete: () => void;
}

const FolderSettings: React.FC<FolderSettingsProps> = ({ category, others, onSaved, onError, onDelete }) => {
  const [name, setName] = useState(category.name);
  const [slug, setSlug] = useState(category.slug);
  const [description, setDescription] = useState(category.description || '');
  const [active, setActive] = useState(category.is_active !== false);
  const [coverUrl, setCoverUrl] = useState(category.cover_image || '');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);

  // prévia local do arquivo escolhido (ainda não enviado)
  useEffect(() => {
    if (!pendingFile) { setPreviewUrl(''); return; }
    const url = URL.createObjectURL(pendingFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingFile]);

  const shownCover = pendingFile ? previewUrl : coverUrl;
  const slugClash = others.some((c) => c.slug === (slugify(slug) || slugify(name)));
  const dirty =
    name !== category.name || slug !== category.slug || description !== (category.description || '') ||
    active !== (category.is_active !== false) || coverUrl !== (category.cover_image || '') || !!pendingFile;

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { onError('Arquivo inválido', new Error('Escolha uma imagem (PNG, JPG, WebP ou SVG).')); return; }
    setPendingFile(file);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || slugClash) return;
    setSaving(true);
    try {
      let finalCover = coverUrl;
      if (pendingFile) finalCover = await portfolioStore.uploadFile(pendingFile, 'categories');
      await portfolioStore.saveCategory({
        ...category,
        name: name.trim(),
        slug: slugify(slug) || slugify(name),
        description,
        is_active: active,
        cover_image: finalCover,
      });
      // a capa antiga só é apagada do Storage depois que a nova foi salva com sucesso
      if ((category.cover_image || '') && category.cover_image !== finalCover) {
        await portfolioStore.removeFileByUrl(category.cover_image);
      }
      setPendingFile(null);
      setCoverUrl(finalCover);
      onSaved();
    } catch (err) {
      onError('Erro ao salvar a pasta', err);
    } finally {
      setSaving(false);
    }
  };

  const publicHref = `${window.location.origin}${window.location.pathname}#/projetos/${encodeURIComponent(category.slug)}`;

  return (
    <form onSubmit={save} className="p-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] space-y-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
        <h2 className="text-lg font-bold text-[var(--color-text-primary)]">Pasta: {category.name}</h2>
        <a href={publicHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-accent)] hover:underline">
          <ExternalLink className="w-3.5 h-3.5" /> Ver página pública
        </a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6">
        {/* Capa + prévia */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[var(--color-text-primary)]">Capa (prévia)</p>
          <div className="w-[170px] mx-auto md:mx-0 p-3 rounded-[var(--radius-lg)] bg-[#ec83aa]">
            <FolderCover name={name || category.name} slug={category.slug} coverImage={shownCover} />
          </div>
          <div className="flex flex-col gap-2">
            <label className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-primary)] hover:border-[var(--color-primary)] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{shownCover ? 'Substituir capa' : 'Enviar capa própria'}</span>
              <input type="file" accept="image/*" onChange={pick} className="hidden" />
            </label>
            {(shownCover || pendingFile) && (
              <button type="button" onClick={() => { setPendingFile(null); setCoverUrl(''); }} className="text-xs font-semibold text-[var(--color-error)] hover:underline cursor-pointer">
                Voltar à capa padrão
              </button>
            )}
          </div>
          <p className="text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
            A imagem enviada substitui a capa inteira (inclusive o título). Ideal: PNG vertical, proporção 2:3, com fundo transparente. Sem imagem, o site usa a capa padrão de papel rasgado com o nome da pasta.
          </p>
        </div>

        {/* Campos */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="f-name" className="block text-xs font-semibold text-[var(--color-text-primary)]">Nome da pasta *</label>
            <input id="f-name" className={input} value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="f-slug" className="block text-xs font-semibold text-[var(--color-text-primary)]">Endereço da página</label>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-[var(--color-text-secondary)] whitespace-nowrap">#/projetos/</span>
              <input id="f-slug" className={input} value={slug} onChange={(e) => setSlug(e.target.value)} />
            </div>
            {slugClash && <p className="text-[11px] text-[var(--color-error)] font-medium">Já existe outra pasta com este endereço.</p>}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="f-desc" className="block text-xs font-semibold text-[var(--color-text-primary)]">Descrição (opcional)</label>
            <textarea id="f-desc" rows={3} className={input} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Aparece abaixo do título na página da pasta." />
          </div>
          <label className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] cursor-pointer">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="w-4 h-4 cursor-pointer" />
            Pasta ativa (visível no site)
          </label>
        </div>
      </div>

      <div className="flex flex-wrap justify-between gap-3 pt-4 border-t border-[var(--color-border)]">
        <Button variant="danger" onClick={onDelete} icon={<Trash2 className="w-4 h-4" />}>Excluir pasta</Button>
        <Button type="submit" isLoading={saving} disabled={!dirty || slugClash || !name.trim()} icon={<Save className="w-4 h-4" />}>
          Salvar pasta
        </Button>
      </div>
    </form>
  );
};

export default FolderManager;
