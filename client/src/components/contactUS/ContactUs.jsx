import { useRef, useState } from "react";

const endpoint = import.meta.env.VITE_CONTACT_ENDPOINT || "https://zero-to.vercel.app/Api/v1/sendMessage";

export default function ContactUs() {
  const busy = useRef(false);
  const [status, setStatus] = useState("idle");
  const [feedback, setFeedback] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    busy.current = true;
    setStatus("sending");
    setFeedback("Sending your message…");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok || data.status !== "success") {
        throw new Error(data.message || "Your message could not be sent. Please try again.");
      }
      form.reset();
      setStatus("sent");
      setFeedback("Message sent. We’ll be in touch.");
    } catch (error) {
      setStatus("error");
      setFeedback(error instanceof TypeError || error instanceof SyntaxError
        ? "We couldn’t reach the server. Please try again."
        : error.message);
    } finally {
      busy.current = false;
    }
  }

  return (
    <section className="contact section-pad" id="contact" aria-labelledby="contact-title">
      <div className="shell contact-layout">
        <div><p className="eyebrow"><span className="signal" /> Contact</p>
          <h2 id="contact-title">Contact Form</h2>
        </div>
        <form onSubmit={submit}>
          <div className="form-row">
            <label>Name<input autoComplete="name" name="name" minLength="3" maxLength="50" required /></label>
            <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          </div>
          <label>Phone Number <small>(optional, Egyptian mobile)</small><input autoComplete="tel" type="tel" name="phoneNumber" pattern="(0|\+20)1[0125][0-9]{8}" title="Enter an Egyptian mobile number beginning with 01 or +201." /></label>
          <label>Your Message<textarea name="message" minLength="3" maxLength="500" rows="3" required /></label>
          <div className="form-submit"><button className="button primary" type="submit" disabled={status === "sending"}>{status === "sending" ? "Sending…" : "Send message"} <span aria-hidden="true">↗</span></button>
            <p role="status" className="form-status" data-status={status}>{feedback}</p>
          </div>
        </form>
      </div>
    </section>
  );
}
