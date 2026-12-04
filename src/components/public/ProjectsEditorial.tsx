import React from 'react';
import { Category, Project } from '../../types/portfolio';
import { P5Layers } from '../../p5/P5Layers';
import { InteractiveStars } from '../common/InteractiveStars';
import { MultiLine, backgroundVars, useSiteContent } from './siteContent';
import { FolderCover } from './FolderCover';
import { DEFAULT_PROJECT_FOLDERS } from '../../services/defaultData';

interface ProjectsEditorialProps {
  projects: Project[];
  categories: Category[];
  onSelectProject: (slug: string) => void;
  onSelectCategory: (slug: string) => void;
}

const getCover = (project: Project) =>
  project.cover_image || (project as any).thumbnail || (project as any).image_url || '';

export const ProjectsEditorial: React.FC<ProjectsEditorialProps> = ({
  projects,
  categories,
  onSelectProject,
  onSelectCategory,
}) => {
  const { text, media } = useSiteContent();

  const folders = categories
    .filter((c) => c.is_active !== false && c.slug)
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));

  // Projetos publicados que não estão em nenhuma pasta ativa continuariam invisíveis;
  // mostramos esses (se houver) logo abaixo das pastas.
  const activeIds = new Set(folders.map((c) => c.id));
  const loose = projects.filter((p) => p?.slug && (!p.category_id || !activeIds.has(p.category_id)));

  return (
    <section className="ref-page ref-page--projects" aria-label="Projetos" style={backgroundVars(media.projectsBackground)}>
      <h1 className="ref-projects__title"><MultiLine text={text.projectsHeading} /></h1>

      <div className="ref-folders">
        {folders.length > 0
          ? folders.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className="ref-folder"
                onClick={() => onSelectCategory(cat.slug)}
                aria-label={`Abrir pasta ${cat.name}`}
              >
                <FolderCover name={cat.name} slug={cat.slug} coverImage={cat.cover_image} className="ref-folder__art" />
                <span className="ref-folder__label">{cat.name}</span>
                <span className="ref-folder__arrow" aria-hidden="true">→</span>
              </button>
            ))
          : DEFAULT_PROJECT_FOLDERS.map((cat) => (
              <div key={cat.slug} className="ref-folder" aria-hidden="true">
                <FolderCover name={cat.name} slug={cat.slug} className="ref-folder__art" />
                <span className="ref-folder__label">{cat.name}</span>
                <span className="ref-folder__arrow">→</span>
              </div>
            ))}
      </div>

      {folders.length === 0 && <p className="ref-projects__empty">{text.projectsEmpty}</p>}

      {loose.length > 0 && (
        <div className="ref-loose">
          <h2 className="ref-loose__title">Outros projetos</h2>
          <div className="ref-projects__grid">
            {loose.map((project) => {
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
                </button>
              );
            })}
          </div>
        </div>
      )}

      <P5Layers place="projetos" />
      <InteractiveStars place="projetos" />
      <span className="ref-star ref-star--projects-1" aria-hidden="true">✦</span>
      <span className="ref-star ref-star--projects-2" aria-hidden="true">✧</span>
    </section>
  );
};

export default ProjectsEditorial;
