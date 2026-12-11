import { sections } from "../../app/routing/routes";
import { services } from "../../content/services";
import { SectionHeading } from "../../components/ui/primitives";

// The six original services as native disclosures (accessible, no-hold reading path).
// No Hold to Transform here: that interaction belongs to Phase 07 and is temporary by contract.
export function ServicesSection() {
  return (
    <section id={sections.services} className="services section-pad" data-theme="editorial" aria-labelledby="services-title">
      <div className="shell split-layout">
        <SectionHeading id="services-title" level={2}>Our Services</SectionHeading>
        <div className="service-list">
          {services.map((service) => (
            <details key={service.id} name="service">
              <summary>{service.title}<span aria-hidden="true" className="plus" /></summary>
              <p>{service.description}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
