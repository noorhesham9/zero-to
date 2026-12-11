import { useParams } from "react-router-dom";
import { paths, routeMeta, sectionHref, sections } from "../../app/routing/routes";
import { findProjectBySlug, nextProject, projectPosition } from "../../content/projects";
import type { Project } from "../../content/contracts";
import { useDocumentMeta } from "../../components/accessibility/useDocumentMeta";
import { EditorialLink, SectionHeading } from "../../components/ui/primitives";
import { PillLink } from "../../components/ui/Pill";
import { NotFoundPage } from "../not-found/NotFoundPage";

// "/work/:slug" — project detail. Only retained original content: name, campaign/client where
// the original copy states them, description and artwork. No case-study data is invented, and
// there is no Hold to Decode here (Phase 06). An unknown slug renders the not-found page in
// place (no redirect).
export function ProjectPage() {
  const { slug } = useParams();
  const project = findProjectBySlug(slug);
  return project ? <ProjectDetail project={project} /> : <NotFoundPage />;
}

function ProjectDetail({ project }: { project: Project }) {
  useDocumentMeta(routeMeta.project(project));
  const next = nextProject(project);
  const { thumbnail, original, alt } = project.artwork;
  return (
    <article className="project page-pad" data-theme="editorial" aria-labelledby="project-title">
      <div className="shell">
        <EditorialLink to={paths.work} glyph="←" className="back-link">Back to work</EditorialLink>
        <div className="project-layout">
          <div className="project-art">
            {/* The 760² thumbnail is used by default; the original JPEG only when the rendered
                size or pixel density needs it (srcset). */}
            <img
              src={thumbnail.src}
              srcSet={`${thumbnail.src} ${thumbnail.width}w, ${original.src} ${original.width}w`}
              sizes="(min-width: 1024px) 50vw, 100vw"
              alt={alt}
              width={thumbnail.width}
              height={thumbnail.height}
              decoding="async"
            />
          </div>
          <div className="project-copy">
            <SectionHeading id="project-title" level={1} eyebrow={`Project ${projectPosition(project)}`} className="page-heading">
              {project.name}
            </SectionHeading>
            {(project.campaign || project.client) && (
              <dl className="project-facts">
                {project.campaign && <><dt>Campaign</dt><dd>{project.campaign}</dd></>}
                {project.client && <><dt>Client</dt><dd>{project.client}</dd></>}
              </dl>
            )}
            <p className="project-description">{project.description}</p>
            <PillLink to={sectionHref(sections.contact)}>Contact us</PillLink>
          </div>
        </div>
        <nav className="project-pager" aria-label="Project navigation">
          <EditorialLink to={paths.project(next.slug)} glyph="→">
            Next project: {next.name}
          </EditorialLink>
        </nav>
      </div>
    </article>
  );
}
