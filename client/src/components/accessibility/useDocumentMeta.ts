import { useEffect } from "react";
import type { RouteMeta } from "../../app/routing/routes";

// Lightweight per-route document metadata (title + description). No canonical, Open Graph or
// structured data: SEO is deferred to Phase 13.
export function useDocumentMeta({ title, description }: RouteMeta) {
  useEffect(() => {
    document.title = title;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "description";
      document.head.append(meta);
    }
    meta.content = description;
  }, [title, description]);
}
