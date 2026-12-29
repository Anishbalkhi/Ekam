import { CONTACT, ENQUIRE } from "@/content/site";
import styles from "./WhatsApp.module.css";

/*
  The WhatsApp button in the bottom corner (Day 5, 29 Dec 2026, after Arya Bhangy Builders),
  with a round call button above it on phones. On the home page it comes in once the opening
  is done; on the inner pages (always) it is there from the start. It opens a chat with
  Ekam's number and a first line ready to send. Until the number is known (CONTACT in
  content/site.ts) it takes the visitor to the enquiry form instead; the call button shows
  only once the phone number is there.
*/
const num = (s: string) => s.replace(/\D/g, "");

const Glyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.83 9.83 0 0 1 9.88 9.89c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.69 1.45c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41z" />
  </svg>
);

const Phone = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z" />
  </svg>
);

export default function WhatsApp({ always = false }: { always?: boolean }) {
  const chat = CONTACT.whatsapp ? `https://wa.me/${num(CONTACT.whatsapp)}?text=${encodeURIComponent(ENQUIRE.whatsappText)}` : always ? "/#contact" : "#contact";
  return (
    <div className={`${styles.dock} ${always ? styles.always : ""}`}>
      {CONTACT.phone && (
        <a className={`${styles.round} ${styles.call}`} href={`tel:+${num(CONTACT.phone)}`} aria-label={`Call Ekam on ${CONTACT.phone}`} data-cursor="Call">
          <Phone />
        </a>
      )}
      <a
        className={`${styles.round} ${styles.wa}`}
        href={chat}
        target={CONTACT.whatsapp ? "_blank" : undefined}
        rel={CONTACT.whatsapp ? "noopener" : undefined}
        aria-label={CONTACT.whatsapp ? "Chat with Ekam on WhatsApp" : "Enquire (WhatsApp number coming soon)"}
        data-cursor="WhatsApp"
      >
        <Glyph />
      </a>
    </div>
  );
}
