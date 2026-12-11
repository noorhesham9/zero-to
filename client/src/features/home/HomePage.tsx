import { routeMeta } from "../../app/routing/routes";
import { useDocumentMeta } from "../../components/accessibility/useDocumentMeta";
import { HeroSection } from "../hero/HeroSection";
import { WorkSection } from "../work/WorkSection";
import { AboutSection } from "../about/AboutSection";
import { ServicesSection } from "../services/ServicesSection";
import { ContactSection } from "../contact/ContactSection";

// "/" — the homepage sections in their original order: home, work, about (+ philosophy),
// services, contact. Everything is DOM-only and usable without WebGL.
export function HomePage() {
  useDocumentMeta(routeMeta.home);
  return (
    <>
      <HeroSection />
      <WorkSection />
      <AboutSection />
      <ServicesSection />
      <ContactSection />
    </>
  );
}
