import { agency } from "../../content/agency";

// Persistent site footer. Only the verified social profiles (no placeholder links).
export function SiteFooter() {
  return (
    <footer className="site-footer" data-theme="origin">
      <div className="shell footer-inner">
        <span>© {new Date().getFullYear()} {agency.name}</span>
        <nav aria-label="Social profiles">
          <ul className="footer-links" role="list">
            {agency.social.map((link) => (
              <li key={link.id}>
                <a href={link.href} target="_blank" rel="noreferrer">
                  {link.label} <span aria-hidden="true">↗</span>
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a href="#main">Back to top <span aria-hidden="true">↑</span></a>
      </div>
    </footer>
  );
}
