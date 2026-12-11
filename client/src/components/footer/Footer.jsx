export default function Footer() {
  return (
    <footer className="footer">
      <div className="shell footer-inner">
        <span>© {new Date().getFullYear()} Zero To</span>
        <nav aria-label="Social profiles">
          <a href="https://web.facebook.com/ZER0.T0" target="_blank" rel="noreferrer">Facebook ↗</a>
          <a href="https://www.instagram.com/zeroto.marketing.agency" target="_blank" rel="noreferrer">Instagram ↗</a>
        </nav>
        <a href="#home">Back to top ↑</a>
      </div>
    </footer>
  );
}
