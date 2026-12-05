import React, { useEffect, useState } from 'react';
import { portfolioStore, LegacyRecoveryResult } from '../../services/store';
import { Project, Category } from '../../types/portfolio';
import { SupabaseStatusCard } from './SupabaseStatusCard';
import { SettingsEditor } from './SettingsEditor';
import { CategoryManager } from './CategoryManager';
import { FolderManager } from './FolderManager';
import { AppearanceEditor } from './AppearanceEditor';
import { HeaderEditor } from './HeaderEditor';
import { VisualEditor } from './VisualEditor';
import { GitHubManager } from './GitHubManager';
import { SiteContentEditor, ADMIN_BEFORE_LEAVE_EVENT } from './SiteContentEditor';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { P5Manager } from './P5Manager';
import { 
  FolderGit2, 
  Layers, 
  UserCheck, 
  Palette, 
  PanelTop,
  LogOut, 
  Eye, 
  FileCheck2, 
  FileClock,
  Sparkles,
  Github,
  FileText,
  Wand2
} from 'lucide-react';

interface AdminDashboardProps {
  onLogout: () => void;
  onPreviewPublic: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onLogout,
  onPreviewPublic,
}) => {
  const [activeTab, setActiveTabRaw] = useState<'overview' | 'content' | 'p5' | 'projects' | 'categories' | 'github' | 'settings' | 'appearance' | 'header' | 'visual'>('overview');
  // Troca de aba pergunta antes de descartar edições não salvas.
  const setActiveTab = (tab: typeof activeTab) => {
    if (tab === activeTab) return;
    if (!window.dispatchEvent(new Event(ADMIN_BEFORE_LEAVE_EVENT, { cancelable: true }))) return;
    setActiveTabRaw(tab);
  };
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [recovering, setRecovering] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  // Carrega projetos e categorias de forma independente. Uma falha na consulta
  // de projetos não deve impedir que as pastas sejam exibidas no painel.
  const refreshData = async () => {
    setLoading(true);
    const errors: string[] = [];

    const [projectsResult, categoriesResult] = await Promise.allSettled([
      portfolioStore.getProjects(true),
      portfolioStore.getCategories(),
    ]);

    if (projectsResult.status === 'fulfilled') {
      setProjects(projectsResult.value);
    } else {
      console.error('Erro ao carregar projetos do dashboard:', projectsResult.reason);
      errors.push(
        `Projetos: ${projectsResult.reason instanceof Error ? projectsResult.reason.message : 'não foi possível carregar.'}`,
      );
    }

    if (categoriesResult.status === 'fulfilled') {
      setCategories(categoriesResult.value);
    } else {
      console.error('Erro ao carregar pastas do dashboard:', categoriesResult.reason);
      errors.push(
        `Pastas: ${categoriesResult.reason instanceof Error ? categoriesResult.reason.message : 'não foi possível carregar.'}`,
      );
    }

    setLoadError(errors.length ? errors.join(' | ') : null);
    setLoading(false);
  };

  useEffect(() => {
    refreshData();
  }, []);

  const runLegacyRecovery = async () => {
    const snapshot = portfolioStore.getLegacyBrowserSnapshot();
    if (!snapshot.hasCustomData) {
      setRecoveryMessage('Não foram encontrados dados personalizados antigos neste navegador.');
      setRecoveryError(null);
      return;
    }

    const confirmed = window.confirm(
      `Encontramos dados locais para recuperar: ${snapshot.categories.length} categorias e ${snapshot.projects.length} projetos.\n\n` +
      'A recuperação criará apenas registros ausentes e não substituirá configurações, categorias ou projetos que já existam no Supabase. Deseja continuar?'
    );
    if (!confirmed) return;

    setRecovering(true);
    setRecoveryMessage(null);
    setRecoveryError(null);
    try {
      const result: LegacyRecoveryResult = await portfolioStore.migrateLegacyBrowserData();
      const message = [
        result.settingsRecovered ? 'configurações recuperadas' : 'configurações preservadas/sem alteração',
        `${result.categoriesRecovered} pastas adicionadas`,
        `${result.projectsRecovered} projetos adicionados`,
        `${result.blocksRecovered} blocos recuperados`,
      ].join(' • ');
      setRecoveryMessage(`Sincronização concluída: ${message}.`);
      await refreshData();
    } catch (error) {
      setRecoveryError(error instanceof Error ? error.message : 'Não foi possível concluir a recuperação.');
    } finally {
      setRecovering(false);
    }
  };

  const publishedCount = projects.filter((p) => p.status === 'publicado').length;
  const draftCount = projects.filter((p) => p.status === 'rascunho').length;

  const tabs = [
    { id: 'overview', label: 'Visão Geral', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'content', label: 'Conteúdo do Site', icon: <FileText className="w-4 h-4" /> },
    { id: 'p5', label: 'Interações p5.js', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'projects', label: 'Gerenciar Projetos', icon: <FolderGit2 className="w-4 h-4" /> },
    { id: 'github', label: 'Integração GitHub', icon: <Github className="w-4 h-4 text-[var(--color-accent)]" /> },
    { id: 'settings', label: 'Perfil & Sobre', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'visual', label: 'Editor Visual', icon: <Wand2 className="w-4 h-4" /> },
    { id: 'appearance', label: 'Aparência & Design System', icon: <Palette className="w-4 h-4" /> },
    { id: 'header', label: 'Personalizar Header', icon: <PanelTop className="w-4 h-4" /> },
  ];

  return (
    <div className="py-8 max-w-[var(--layout-max-width)] mx-auto px-[var(--layout-padding)] space-y-8 animate-fade-in">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--color-border)] pb-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--color-accent)] font-semibold">
            Painel de Controle
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--color-text-primary)] mt-1">
            Gestão do Portfólio Autoral
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onPreviewPublic}
            className="px-4 py-2.5 text-xs font-semibold rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] hover:border-[var(--color-primary)] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[var(--color-accent)]" />
            <span>Ver Portfólio Público</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-2.5 text-xs font-semibold rounded-[var(--radius-md)] bg-[var(--color-error)]/10 border border-[var(--color-error)]/30 text-[var(--color-error)] hover:bg-[var(--color-error)] hover:text-white transition-colors flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>
      </div>

      {/* Supabase Connection Status Widget */}
      <SupabaseStatusCard />

      {loadError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-error)]/40 bg-[var(--color-error)]/10 p-4 text-sm"
        >
          <div>
            <p className="font-bold text-[var(--color-error)]">Alguns dados não foram carregados</p>
            <p className="mt-1 text-[var(--color-text-primary)]">{loadError}</p>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              As consultas de pastas e projetos são independentes. Uma falha em uma delas não deve ocultar os dados da outra.
            </p>
          </div>
          <button
            type="button"
            onClick={refreshData}
            disabled={loading}
            className="shrink-0 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-xs font-semibold text-[var(--color-text-primary)] disabled:opacity-50"
          >
            {loading ? 'Carregando…' : 'Tentar novamente'}
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <nav className="flex items-center gap-2 border-b border-[var(--color-border)] overflow-x-auto pb-1" aria-label="Abas do painel administrativo">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-3 text-sm font-semibold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-[var(--color-primary)] text-[var(--color-text-primary)] bg-[var(--color-surface)] rounded-t-[var(--radius-md)]'
                  : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Tab Contents */}
      <ErrorBoundary key={activeTab} area="esta aba do painel" onReset={() => setActiveTabRaw('overview')} resetLabel="Voltar à visão geral">
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-fade-in">
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs space-y-2">
              <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
                <span className="text-xs font-semibold uppercase tracking-wider">Total de Projetos</span>
                <FolderGit2 className="w-5 h-5 text-[var(--color-accent)]" />
              </div>
              <p className="text-3xl font-black text-[var(--color-text-primary)]">{projects.length}</p>
            </div>

            <div className="p-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs space-y-2">
              <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
                <span className="text-xs font-semibold uppercase tracking-wider">Publicados</span>
                <FileCheck2 className="w-5 h-5 text-[var(--color-success)]" />
              </div>
              <p className="text-3xl font-black text-[var(--color-text-primary)]">{publishedCount}</p>
            </div>

            <div className="p-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs space-y-2">
              <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
                <span className="text-xs font-semibold uppercase tracking-wider">Rascunhos</span>
                <FileClock className="w-5 h-5 text-[var(--color-warning)]" />
              </div>
              <p className="text-3xl font-black text-[var(--color-text-primary)]">{draftCount}</p>
            </div>

            <div className="p-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs space-y-2">
              <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
                <span className="text-xs font-semibold uppercase tracking-wider">Categorias</span>
                <Layers className="w-5 h-5 text-[var(--color-primary)]" />
              </div>
              <p className="text-3xl font-black text-[var(--color-text-primary)]">{categories.length}</p>
            </div>
          </div>

          <section className="rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-3">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-[var(--color-primary)]/10 p-2 text-[var(--color-primary)]"><Layers className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold text-[var(--color-text-primary)]">Recuperar dados deste navegador</h2>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Envia ao Supabase as personalizações antigas que ainda estão salvas neste navegador. Registros que já existem no banco não serão substituídos.
                </p>
              </div>
            </div>
            <button type="button" onClick={runLegacyRecovery} disabled={recovering}
              className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white transition-opacity disabled:cursor-wait disabled:opacity-60">
              {recovering ? 'Recuperando dados…' : 'Recuperar e sincronizar com Supabase'}
            </button>
            {recoveryMessage && <p role="status" className="text-sm text-[var(--color-success)]">{recoveryMessage}</p>}
            {recoveryError && <p role="alert" className="text-sm text-[var(--color-error)]">Falha na recuperação: {recoveryError}</p>}
          </section>

          {/* Quick Action Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <button
              onClick={() => setActiveTab('projects')}
              className="p-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] transition-all text-left space-y-3 shadow-xs cursor-pointer group"
            >
              <FolderGit2 className="w-8 h-8 text-[var(--color-accent)] group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-[var(--color-text-primary)]">Gerenciar Projetos</h3>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                Abra uma pasta para cadastrar projetos, enviar imagens, reordenar e mover entre categorias.
              </p>
            </button>

            <button
              onClick={() => setActiveTab('github')}
              className="p-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-accent)] transition-all text-left space-y-3 shadow-xs cursor-pointer group"
            >
              <Github className="w-8 h-8 text-[var(--color-accent)] group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-[var(--color-text-primary)]">Sincronizador GitHub</h3>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                Busque repositórios do GitHub em tempo real e importe seus trabalhos open-source diretamente como projetos.
              </p>
            </button>

            <button
              onClick={() => setActiveTab('projects')}
              className="p-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] transition-all text-left space-y-3 shadow-xs cursor-pointer group"
            >
              <Layers className="w-8 h-8 text-[var(--color-primary)] group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-[var(--color-text-primary)]">Pastas e Capas</h3>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                Troque as capas das pastas da página Projetos, ative, desative e reordene as categorias.
              </p>
            </button>

            <button
              onClick={() => setActiveTab('appearance')}
              className="p-6 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] transition-all text-left space-y-3 shadow-xs cursor-pointer group"
            >
              <Palette className="w-8 h-8 text-[var(--color-success)] group-hover:scale-110 transition-transform" />
              <h3 className="text-lg font-bold text-[var(--color-text-primary)]">Aparência & Design Tokens</h3>
              <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                Personalize cores, tipografia, border-radius, grid, velocidade de movimento e tom de voz com auditoria de contraste WCAG.
              </p>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'content' && <SiteContentEditor />}

      {activeTab === 'p5' && <P5Manager />}

      {activeTab === 'projects' && (
        <FolderManager
          projects={projects}
          categories={categories}
          onRefresh={refreshData}
        />
      )}

      {activeTab === 'github' && (
        <GitHubManager
          categories={categories}
          onRefreshProjects={refreshData}
        />
      )}

      {activeTab === 'categories' && (
        <CategoryManager
          categories={categories}
          onRefresh={refreshData}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsEditor onSaved={refreshData} />
      )}

      {activeTab === 'visual' && <VisualEditor onOpenAppearance={() => setActiveTab('appearance')} />}

      {activeTab === 'appearance' && (
        <AppearanceEditor onSaved={refreshData} />
      )}

      {activeTab === 'header' && (
        <HeaderEditor onSaved={refreshData} />
      )}
      </ErrorBoundary>
    </div>
  );
};
