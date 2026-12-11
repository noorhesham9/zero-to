import { Link, useRouteError } from "react-router-dom";
import { paths } from "../routing/routes";

// Last-resort error view for unexpected render errors in the route tree. Not used for unknown
// URLs, which render the not-found page inside the shell.
export function RouteError() {
  const error = useRouteError();
  console.error(error);
  return (
    <main id="main" className="page-pad" data-theme="origin">
      <div className="shell">
        <h1>Something went wrong</h1>
        <p><Link to={paths.home}>Go to the homepage</Link></p>
      </div>
    </main>
  );
}
