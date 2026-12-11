import { useRef, useState, type FormEvent } from "react";
import { sections } from "../../app/routing/routes";
import { PillButton } from "../../components/ui/Pill";
import { SectionHeading, StatusMessage, type StatusTone } from "../../components/ui/primitives";

// Contact form: behaviour preserved exactly from the retained baseline.
// - Existing four fields only (service selection and budget are Phase 09).
// - Double-submit guard while a request is pending.
// - The form is reset ONLY after a confirmed { status: "success" } response.
// - Input is kept on any error; the status region reports the outcome.
// The endpoint is the existing production URL unless VITE_CONTACT_ENDPOINT overrides it.
// Tests intercept it in the browser; there is no mock logic in this module.
const endpoint = import.meta.env.VITE_CONTACT_ENDPOINT || "https://zero-to.vercel.app/Api/v1/sendMessage";

const MESSAGES = {
  sending: "Sending your message…",
  sent: "Message sent. We’ll be in touch.",
  unreachable: "We couldn’t reach the server. Please try again.",
  failed: "Your message could not be sent. Please try again.",
} as const;

export function ContactSection() {
  const busy = useRef(false);
  const [tone, setTone] = useState<StatusTone>("idle");
  const [feedback, setFeedback] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    busy.current = true;
    setTone("pending");
    setFeedback(MESSAGES.sending);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok || data.status !== "success") {
        throw new Error(data.message || MESSAGES.failed);
      }
      form.reset();
      setTone("success");
      setFeedback(MESSAGES.sent);
    } catch (error) {
      setTone("error");
      setFeedback(error instanceof TypeError || error instanceof SyntaxError
        ? MESSAGES.unreachable
        : error instanceof Error ? error.message : MESSAGES.failed);
    } finally {
      busy.current = false;
    }
  }

  return (
    <section className="contact section-pad" id={sections.contact} data-theme="origin" aria-labelledby="contact-title">
      <div className="shell split-layout">
        <SectionHeading id="contact-title" level={2} eyebrow="Contact">Contact Form</SectionHeading>
        <form className="form" onSubmit={submit}>
          <div className="form-row">
            <label className="field">Name<input autoComplete="name" name="name" minLength={3} maxLength={50} required /></label>
            <label className="field">Email<input name="email" type="email" autoComplete="email" required /></label>
          </div>
          <label className="field">Phone Number <small>(optional, Egyptian mobile)</small>
            <input autoComplete="tel" type="tel" name="phoneNumber" pattern="(0|\+20)1[0125][0-9]{8}" title="Enter an Egyptian mobile number beginning with 01 or +201." />
          </label>
          <label className="field">Your Message<textarea name="message" minLength={3} maxLength={500} rows={3} required /></label>
          <div className="form-submit">
            <PillButton type="submit" disabled={tone === "pending"}>{tone === "pending" ? "Sending…" : "Send message"}</PillButton>
            <StatusMessage tone={tone}>{feedback}</StatusMessage>
          </div>
        </form>
      </div>
    </section>
  );
}
