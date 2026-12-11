// First focusable element on every route. A plain anchor: the browser moves focus to <main>,
// which is focusable (tabIndex -1) for that purpose.
export function SkipLink({ target = "main" }: { target?: string }) {
  return (
    <a className="skip-link" href={`#${target}`}>
      Skip to main content
    </a>
  );
}
