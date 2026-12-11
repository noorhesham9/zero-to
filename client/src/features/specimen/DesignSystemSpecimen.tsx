import { PillButton, PillLink } from "../../components/ui/Pill";
import { EditorialLink, IconButton, SectionHeading, StatusMessage } from "../../components/ui/primitives";
import "./specimen.css";

// Design-system specimen — DEVELOPMENT ONLY.
// Registered by the router only when import.meta.env.DEV is true, so it is removed from the
// production build (verified by the bundle analysis and an end-to-end test). Not a public route.

const PRIMITIVES = [
  ["Origin Black", "--zt-origin-black", "#08090D"],
  ["Editorial White", "--zt-editorial-white", "#F5F4F0"],
  ["Signature Cobalt", "--zt-signature-cobalt", "#3155FF"],
  ["Dimension Violet", "--zt-dimension-violet", "#A89AF5"],
  ["Creative Orange", "--zt-creative-orange", "#FF7548"],
  ["Energy Lime", "--zt-energy-lime", "#C9FF38"],
] as const;

const TYPE_ROLES = [
  ["Display", "type-display", "Zero To"],
  ["Hero", "type-hero", "Hero role"],
  ["Section", "type-section", "Section role"],
  ["Project", "type-project", "Project role"],
  ["Subheading", "type-subheading", "Subheading role"],
  ["Body large", "type-body-large", "Body large role for introductions."],
  ["Body", "type-body", "Body role for running text at a comfortable reading size."],
  ["Supporting", "type-supporting", "Supporting role for secondary information."],
  ["Interactive", "type-interactive", "Interactive role"],
  ["Caption", "type-caption", "Caption role"],
  ["Technical", "type-technical", "Technical role 01 / 04"],
] as const;

function Controls() {
  return (
    <div className="specimen-controls">
      <PillLink to="#">Primary</PillLink>
      <PillButton variant="secondary">Secondary</PillButton>
      <PillButton disabled>Disabled</PillButton>
      <EditorialLink to="#">Editorial link</EditorialLink>
      <IconButton label="Close" icon="×" />
      <StatusMessage tone="success">Success status</StatusMessage>
      <StatusMessage tone="error">Error status</StatusMessage>
      <label className="field">Field<input defaultValue="Value" /></label>
    </div>
  );
}

export function DesignSystemSpecimen() {
  return (
    <div className="specimen">
      <section className="page-pad" data-theme="origin">
        <div className="shell">
          <SectionHeading level={1} eyebrow="Development only">Design system specimen</SectionHeading>
          <ul className="specimen-swatches" role="list">
            {PRIMITIVES.map(([name, token, hex]) => (
              <li key={token}>
                <span className="specimen-swatch" style={{ background: `var(${token})` }} />
                <strong>{name}</strong>
                <code>{hex}</code>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {(["origin", "editorial", "cobalt"] as const).map((theme) => (
        <section key={theme} className="section-pad" data-theme={theme} data-specimen-theme={theme}>
          <div className="shell">
            <p className="eyebrow">Theme: {theme}</p>
            <p className="type-subheading">Primary text <span style={{ color: "var(--color-fg-secondary)" }}>secondary</span>{" "}
              <span style={{ color: "var(--color-fg-muted)" }}>muted</span>{" "}
              <span style={{ color: "var(--color-accent-text)" }}>accent</span></p>
            <Controls />
          </div>
        </section>
      ))}
      <section className="section-pad" data-theme="editorial">
        <div className="shell specimen-type">
          {TYPE_ROLES.map(([label, className, sample]) => (
            <div key={className}>
              <p className="eyebrow">{label} · .{className}</p>
              <p className={className}>{sample}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
