import { sections } from "../../app/routing/routes";
import { agency } from "../../content/agency";
import { SectionHeading } from "../../components/ui/primitives";

// About with the nested Philosophy block (original copy; Philosophy is reached via About).
export function AboutSection() {
  const { about, philosophy } = agency;
  return (
    <section id={sections.about} className="about section-pad" data-theme="cobalt" aria-labelledby="about-title">
      <div className="shell split-layout">
        <div>
          <SectionHeading id="about-title" level={2} eyebrow="About Us">{about.heading}</SectionHeading>
          <div className="prose">
            {about.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
          </div>
        </div>
        <div className="philosophy" id={sections.philosophy}>
          <SectionHeading level={3} eyebrow="Philosophy">{philosophy.heading}</SectionHeading>
          <div className="prose">
            <p>{philosophy.vision}</p>
            <p>{philosophy.mission}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
