import OurPhilosophy from "../OurPhilosophy/OurPhilosophy";

// Heading and body are the original committed copy (518bc68, AboutUs.jsx).
export default function AboutUs() {
  return (
    <section id="studio" className="studio section-pad" aria-labelledby="studio-title">
      <div className="shell studio-layout">
        <div><p className="eyebrow"><span className="dash" /> About Us</p>
          <h2 id="studio-title">Discover The Journey Behind Our Brand</h2>
          <div className="studio-lead">
            <p>We are a team of dedicated professionals committed to providing top-notch services to our clients. Our mission is to deliver innovative solutions that meet the unique needs of each client.</p>
            <p>Our team consists of experts in various fields, including technology, design, and marketing. We work collaboratively to ensure that every project is executed with precision and excellence.</p>
            <p>We believe in the power of creativity and innovation to drive success. Our approach is centered around understanding our clients&apos; goals and challenges, allowing us to develop tailored strategies that deliver results.</p>
          </div>
        </div>
        <OurPhilosophy />
      </div>
    </section>
  );
}
