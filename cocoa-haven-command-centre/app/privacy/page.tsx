import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | The Cocoa Haven",
  description: "How The Cocoa Haven handles information used for WhatsApp bakery orders.",
};

export default function PrivacyPolicy() {
  return (
    <main className="legal-page">
      <article className="legal-card">
        <header className="legal-header">
          <a className="legal-brand" href="/" aria-label="The Cocoa Haven command centre">
            <span>CH</span>
            <strong>The Cocoa Haven</strong>
          </a>
          <p className="eyebrow">Privacy &amp; trust</p>
          <h1>Privacy Policy</h1>
          <p>
            This policy explains how The Cocoa Haven handles personal information when customers use our
            WhatsApp ordering service.
          </p>
          <small>Effective 9 August 2026</small>
        </header>

        <section className="legal-content">
          <h2>Information we collect</h2>
          <p>
            When you contact or order from The Cocoa Haven through WhatsApp, we may receive your WhatsApp
            phone number, profile name, messages, chosen products and quantities, collection location, date
            and time, order notes, and order-status history.
          </p>

          <h2>How we use your information</h2>
          <p>We use this information only to:</p>
          <ul>
            <li>respond to messages and guide you through the bakery menu;</li>
            <li>prepare, manage and confirm collection orders;</li>
            <li>send order and collection updates;</li>
            <li>provide customer support and maintain essential business records; and</li>
            <li>protect the service from misuse and meet legal obligations.</li>
          </ul>

          <h2>WhatsApp and service providers</h2>
          <p>
            Messages are processed using the WhatsApp Business Platform provided by Meta. We may also use
            trusted hosting and technology providers that process information only to operate this ordering
            service. We do not sell personal information or use it for unrelated advertising.
          </p>

          <h2>Storage and security</h2>
          <p>
            Access to the command centre is restricted to authorised Cocoa Haven staff. Integration
            credentials are encrypted, and reasonable safeguards are used to protect order information. We
            retain information only for as long as it is reasonably needed for orders, support, records and
            legal obligations.
          </p>

          <h2>Your choices</h2>
          <p>
            You may ask to access, correct or delete your information, or withdraw from the WhatsApp ordering
            service. Some records may be retained where required by law or for legitimate business records.
          </p>

          <h2>Contact and deletion requests</h2>
          <p>
            Send your privacy or deletion request to The Cocoa Haven through the same WhatsApp business
            conversation used for your order. Include your phone number and the words <strong>privacy request</strong>
            or <strong>delete my data</strong> so the owner can assist you.
          </p>

          <h2>Changes to this policy</h2>
          <p>
            We may update this policy when the ordering service or legal requirements change. The effective
            date above will show the latest version.
          </p>
        </section>

        <footer className="legal-footer">
          <span>The Cocoa Haven · Collection-only bakery orders</span>
          <a href="/data-deletion">Data deletion instructions</a>
        </footer>
      </article>
    </main>
  );
}
