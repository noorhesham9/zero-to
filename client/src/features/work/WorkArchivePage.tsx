import { Link } from "react-router-dom";
import { paths, routeMeta } from "../../app/routing/routes";
import { projects, projectPosition } from "../../content/projects";
import { useDocumentMeta } from "../../components/accessibility/useDocumentMeta";
import { EditorialLink, SectionHeading } from "../../components/ui/primitives";

// "/work" — archive of the four original campaigns. Uses only the optimized 760² thumbnails.
export function WorkArchivePage() {
  useDocumentMeta(routeMeta.work);
  return (
    <section className="archive page-pad" data-theme="editorial" aria-labelledby="archive-title">
      <div className="shell">
        <SectionHeading id="archive-title" level={1} eyebrow={`${projects.length} campaigns`} className="page-heading">Work</SectionHeading>
        <ul className="archive-grid" role="list">
          {projects.map((project) => (
            <li key={project.id} className="archive-item">
              <article aria-labelledby={`archive-${project.slug}`}>
                <Link to={paths.project(project.slug)} className="archive-link" aria-describedby={`archive-${project.slug}-desc`}>
                  <img
                    src={project.artwork.thumbnail.src}
                    alt={project.artwork.alt}
                    width={project.artwork.thumbnail.width}
                    height={project.artwork.thumbnail.height}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="case-meta type-technical">{projectPosition(project)}</span>
                  <h2 id={`archive-${project.slug}`} className="type-subheading">{project.name}</h2>
                </Link>
                <p id={`archive-${project.slug}-desc`}>{project.description}</p>
              </article>
            </li>
          ))}
        </ul>
        <EditorialLink to={paths.home} glyph="←" className="back-link">Back to home</EditorialLink>
      </div>
    </section>
  );
}
