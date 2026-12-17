import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "./shell/AppShell";
import { RouteError } from "./shell/RouteError";
import { paths } from "./routing/routes";
import { HomePage } from "../features/home/HomePage";
import { WorkArchivePage } from "../features/work/WorkArchivePage";
import { ProjectPage } from "../features/work/ProjectPage";
import { NotFoundPage } from "../features/not-found/NotFoundPage";

// Browser-history router (React Router 7 data router, needed for <ScrollRestoration />).
// All routes are children of the persistent AppShell layout route.
//
// Routes are bundled eagerly: together they add only a few kilobytes, so splitting them would
// add a network round trip to every first visit of /work or /work/:slug for no measurable gain.
// See PERFORMANCE-AND-BUNDLE-REPORT.md.

// Development-only design-system specimen. import.meta.env.DEV is statically false in production
// builds, so this route and its module are removed from the production bundle.
const developmentRoutes = import.meta.env.DEV
  ? [{
      path: "__design-system",
      lazy: async () => ({ Component: (await import("../features/specimen/DesignSystemSpecimen")).DesignSystemSpecimen }),
    }]
  : [];

// Render lab (Phase 02.3): development server and the dedicated diagnostics build
// (`vite build --mode diagnostics`) only. Both conditions are replaced with `false` in the normal
// production build, so the lab page, the diagnostic scenes and their fixtures are removed.
const renderLabRoutes = import.meta.env.DEV || import.meta.env.MODE === "diagnostics"
  ? [{
      path: "__render-lab/:scene?",
      lazy: async () => {
        const [lab, scenes] = await Promise.all([
          import("../features/render-lab/RenderLabPage"),
          import("../features/render-lab/renderLabScenes"),
        ]);
        return { Component: lab.RenderLabPage, handle: scenes.renderLabHandle };
      },
    }, {
      // Motion lab (Phase 02.4): same build restriction as the render lab.
      path: "__motion-lab/:lab?",
      lazy: async () => {
        const [lab, scenes] = await Promise.all([
          import("../features/motion-lab/MotionLabPage"),
          import("../features/motion-lab/motionLabScenes"),
        ]);
        return { Component: lab.MotionLabPage, handle: scenes.motionLabHandle };
      },
    }, {
      // Asset and quality lab (Phase 02.5): same build restriction.
      path: "__asset-lab/:lab?",
      lazy: async () => {
        const [lab, scenes] = await Promise.all([
          import("../features/asset-lab/AssetLabPage"),
          import("../features/asset-lab/assetLabScenes"),
        ]);
        return { Component: lab.AssetLabPage, handle: scenes.assetLabHandle };
      },
    }]
  : [];

export const router = createBrowserRouter([
  {
    path: paths.home,
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage />, handle: {scene: "origin"} },
      { path: "work", element: <WorkArchivePage /> },
      { path: "work/:slug", element: <ProjectPage /> },
      ...developmentRoutes,
      ...renderLabRoutes,
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
