import { projects } from "./projects";
import { useEffect, useRef, useState } from "react";

export default function LatestProjects() {
  const section = useRef(null);
  const [nearWork, setNearWork] = useState(false);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      setNearWork(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setNearWork(true);
        observer.disconnect();
      }
    }, { rootMargin: "300px 0px" });
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);
  return (
    <section className="work section-pad" id="work" ref={section} aria-labelledby="work-title">
      <div className="shell">
        <div className="section-heading">
          <h2 id="work-title">Latest Projects</h2>
        </div>
        <div className="case-stack">
          {projects.map((project, index) => (
            <article key={project.id} id={project.id} className={`case case-${project.id}`} style={{ "--order": index }}>
              <div className="case-image"><img src={nearWork ? project.image : undefined} alt={project.alt} width="760" height="760" loading="lazy" decoding="async" /></div>
              <div className="case-copy">
                <div className="case-meta"><span>0{index + 1} / 04</span></div>
                <div><h3>{project.name}</h3><p>{project.description}</p></div>
                <a href="#contact" className="text-link">Contact us <span aria-hidden="true">↗</span></a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
