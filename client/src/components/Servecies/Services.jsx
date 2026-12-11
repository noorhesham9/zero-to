// Titles and descriptions are the original committed copy (518bc68, Services.jsx), unchanged
// except for one removed leading space. Known inconsistencies (Creative, Media, Marketing) await
// owner confirmation; see docs/phases/phase-01/CONTENT-INVENTORY.md section 2.
const services = [
  ["Web Development", "We develop high-quality, responsive websites for businesses of all sizes."],
  ["Branding", "Similar to lightning in the sky that catches everyone's attention, our branding service will make your brand stand out in the market."],
  ["Social Media", "We're here to assist you in connecting with your target audience and utilizing our proven content strategy, planning, media buying services"],
  ["Creative", "We create seamless, user-friendly e-commerce platforms that cater to your business's needs and goals."],
  ["Media", "Our mobile app development services will help you create engaging, intuitive, and user-friendly mobile apps for your business."],
  ["Marketing", "Our analytics and reporting services will help you understand your business's performance and make data-driven decisions."],
];

export default function Services() {
  return (
    <section id="services" className="services section-pad" aria-labelledby="services-title">
      <div className="shell services-layout">
        <div><h2 id="services-title">Our Services</h2></div>
        <div className="service-list">{services.map(([title, description]) => (
          <details key={title} name="service">
            <summary>{title}<span aria-hidden="true" className="plus" /></summary>
            <p>{description}</p>
          </details>
        ))}</div>
      </div>
    </section>
  );
}
