import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Data Deletion | The Cocoa Haven",
  description: "Instructions for requesting deletion of Cocoa Haven WhatsApp ordering data.",
};

export default function DataDeletion() {
  return (
    <main className="legal-page">
      <article className="legal-card compact">
        <header className="legal-header">
          <a className="legal-brand" href="/privacy" aria-label="Read The Cocoa Haven privacy policy">
            <span>CH</span>
            <strong>The Cocoa Haven</strong>
          </a>
          <p className="eyebrow">Your information</p>
          <h1>Data deletion instructions</h1>
          <p>You can ask The Cocoa Haven to delete information connected to your WhatsApp bakery orders.</p>
        </header>

        <section className="legal-content deletion-steps">
          <ol>
            <li>
              Open the same WhatsApp business conversation you used to contact The Cocoa Haven.
            </li>
            <li>
              Send the words <strong>DELETE MY DATA</strong> together with the name used for the order.
            </li>
            <li>
              The owner will verify the request using the WhatsApp number connected to the order and confirm
              when the request has been handled.
            </li>
          </ol>
          <p>
            Information that must be kept for legal, fraud-prevention or essential business-record purposes
            may be retained only for the required period.
          </p>
        </section>

        <footer className="legal-footer">
          <a href="/privacy">Read the full Privacy Policy</a>
        </footer>
      </article>
    </main>
  );
}
