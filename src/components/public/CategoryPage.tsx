import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Category, Project } from '../../types/portfolio';
import { P5Layers } from '../../p5/P5Layers';
import { InteractiveStars } from '../common/InteractiveStars';
import { backgroundVars, useSiteContent } from './siteContent';

interface CategoryPageProps {
  slug: string;
  categories: Category[];
  projects: Project[];
  onSelectProject: (slug: string) => void;
  onBack: () => void;
}

const getCover = (project: Project) =>
  project.cover_image || (project as any).thumbnail || (project as any).image_url || '';

/** Página de uma pasta: nome, descrição e a galeria dos projetos daquela categoria. */
export const CategoryPage: React.FC<CategoryPageProps> = ({ slug, categories, projects, onSelectProject, onBack }) => {
  const { media } = useSiteContent();
  const category = categories.find((c) => c.slug === slug && c.is_active !== false);

  const items = category
    ? projects
        .filter((p) => p?.slug && p.category_id === category.id)
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
    : [];

  return (
    <section className="ref-page ref-page--projects ref-page--category" aria-label={category?.name || 'Pasta'} style={backgroundVars(media.projectsBackground)}>
      <button type="button" className="ref-crumb" onClick={onBack}>
        <ArrowLeft size={14} aria-hidden="true" /> Voltar para projetos
      </button>

      {!category ? (
        <>
          <h1 className="ref-projects__title">Pasta não encontrada</h1>
          <p className="ref-projects__empty">Esta pasta não existe ou não está disponível no momento.</p>
        </>
      ) : (
        <>
          <h1 className="ref-projects__title">{category.name}</h1>
          {category.description && <p className="ref-category__desc">{category.description}</p>}

          {items.length > 0 ? (
            <div className="ref-projects__grid">
              {items.map((project) => {
                const image = getCover(project);
                return (
                  <button
                    key={project.id || project.slug}
                    type="button"
                    className="ref-project-card"
                    onClick={() => onSelectProject(project.slug)}
                    aria-label={`Abrir projeto ${project.title}`}
                  >
                    <span className="ref-project-card__image">
                      {image ? <img src={image} alt="" loading="lazy" decoding="async" /> : null}
                    </span>
                    <span className="ref-project-card__label">{project.title?.trim() || 'Projeto sem título'}</span>
                    {project.year ? <span className="ref-project-card__meta">{project.year}</span> : null}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="ref-projects__empty">Ainda não há projetos publicados nesta pasta.</p>
          )}
        </>
      )}

      <P5Layers place="projetos" />
      <InteractiveStars place="projetos" />
      <span className="ref-star ref-star--projects-1" aria-hidden="true">✦</span>
      <span className="ref-star ref-star--projects-2" aria-hidden="true">✧</span>
    </section>
  );
};

export default CategoryPage;
