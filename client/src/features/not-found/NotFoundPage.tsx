import { paths, routeMeta } from "../../app/routing/routes";
import { useDocumentMeta } from "../../components/accessibility/useDocumentMeta";
import { EditorialLink, SectionHeading } from "../../components/ui/primitives";
import { PillLink } from "../../components/ui/Pill";

// Client-side not-found view for unknown paths and unknown project slugs. No silent redirect.
// This is rendered by the single-page app: it does NOT produce an HTTP 404 status. The hosting
// SPA rewrite (deployment phase) serves index.html for every route with status 200.
export function NotFoundPage() {
  useDocumentMeta(routeMeta.notFound);
  return (
    <section className="not-found page-pad" data-theme="origin" aria-labelledby="not-found-title">
      <div className="shell">
        <SectionHeading id="not-found-title" level={1} eyebrow="404" className="page-heading">Page not found</SectionHeading>
        <p className="lead">The page you asked for does not exist.</p>
        <div className="not-found-actions">
          <PillLink to={paths.home}>Go to the homepage</PillLink>
          <EditorialLink to={paths.work} glyph="→">See the work</EditorialLink>
        </div>
      </div>
    </section>
  );
}
