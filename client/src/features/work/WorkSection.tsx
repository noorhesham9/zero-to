import { useRef, type CSSProperties } from "react";
import { paths, sections } from "../../app/routing/routes";
import { projects, projectPosition } from "../../content/projects";
import { EditorialLink, SectionHeading } from "../../components/ui/primitives";
import { useNearViewport } from "../../lib/useNearViewport";

// Homepage work section: the four original campaigns as a stacked list (retained baseline
// layout, sticky stacking only without reduced motion). Images are assigned only when the
// section approaches the viewport. Each campaign links to its own project route.
export function WorkSection() {
  const section = useRef<HTMLElement>(null);
  const near = useNearViewport(section);
  return (
    <section className="work section-pad" id={sections.work} ref={section} data-theme="editorial" aria-labelledby="work-title">
      <div className="shell">
        <div className="section-head">
          <SectionHeading id="work-title" level={2}>Latest Projects</SectionHeading>
          <EditorialLink to={paths.work} glyph="→">All work</EditorialLink>
        </div>
        <div className="case-stack">
          {projects.map((project, index) => (
            <article key={project.id} id={project.slug} className={`case case--${project.slug}`} style={{ "--order": index } as CSSProperties}>
              <div className="case-image">
                <img
                  src={near ? project.artwork.thumbnail.src : undefined}
                  alt={project.artwork.alt}
                  width={project.artwork.thumbnail.width}
                  height={project.artwork.thumbnail.height}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="case-copy">
                <p className="case-meta type-technical">{projectPosition(project)}</p>
                <div>
                  <h3 className="type-project">{project.name}</h3>
                  <p>{project.description}</p>
                </div>
                <EditorialLink to={paths.project(project.slug)} aria-label={`View project: ${project.name}`}>View project</EditorialLink>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
