"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CONTACT, ENQUIRE, PROJECTS } from "@/content/site";
import { checkEnquiry, type Enquiry, type EnquiryErrors } from "@/lib/enquiry";
import { useScrub } from "@/lib/useScrub";
import styles from "./Contact.module.css";

/*
  The enquiry section (Day 5, 29 Dec 2026), modelled on Realevate's contact page: a giant word
  running up the left edge as the page scrolls, "Let's talk." with the ways to reach Ekam, and
  a form with two tabs (a project enquiry, or a site visit with a preferred date) whose fields
  are single lines. A project page's "Enquire" link opens it with that project chosen
  (/?project=<slug>#contact). The form sends to /api/enquiry. Words in content/site.ts.
*/
type Status = { kind: "idle" | "sending" | "sent" | "error"; text?: string };

const digits = (s: string) => s.replace(/[^+\d]/g, "");

export default function Contact({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  /* the scroll value goes only on the big side word that moves with it, not on the whole section (31 Dec 2026:
     on the section it re-styled the whole form on every frame, a stutter on phones) */
  const side = useRef<HTMLDivElement>(null);
  useScrub(box, (p) => side.current?.style.setProperty("--p", p.toFixed(4)), "pass", false);

  const [form, setForm] = useState<Enquiry>({ type: "enquiry", name: "", phone: "", email: "", project: "", date: "", message: "", consent: false });
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [today, setToday] = useState("");

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("project");
    if (p && PROJECTS.some((x) => x.slug === p)) setForm((f) => ({ ...f, project: p }));
    setToday(new Date().toISOString().slice(0, 10));
  }, []);

  const set = <K extends keyof Enquiry>(k: K, v: Enquiry[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  async function send(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const found = checkEnquiry(form);
    setErrors(found);
    if (Object.keys(found).length) {
      const first = Object.keys(found)[0];
      ev.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setStatus({ kind: "sending" });
    const website = (ev.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
    try {
      const res = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, website }) });
      const out = await res.json().catch(() => ({}));
      if (res.ok && out.ok) {
        setStatus({ kind: "sent", text: "Thank you. Your enquiry has reached the Ekam team." });
        setForm((f) => ({ ...f, name: "", phone: "", email: "", date: "", message: "", consent: false }));
      } else if (out.errors) {
        setErrors(out.errors);
        setStatus({ kind: "idle" });
      } else if (out.error === "not-connected") {
        setStatus({ kind: "error", text: "Enquiries can't be sent from the website just yet. Please try again soon." });
      } else {
        setStatus({ kind: "error", text: "Something went wrong and your enquiry was not sent. Please try again." });
      }
    } catch {
      setStatus({ kind: "error", text: "Your enquiry was not sent: please check your connection and try again." });
    }
  }

  const reach = [
    CONTACT.address && { label: "Office", text: CONTACT.address },
    CONTACT.whatsapp && { label: "WhatsApp", text: "Send a message", href: `https://wa.me/${digits(CONTACT.whatsapp).replace("+", "")}?text=${encodeURIComponent(ENQUIRE.whatsappText)}` },
    CONTACT.phone && { label: "Phone", text: CONTACT.phone, href: `tel:${digits(CONTACT.phone)}` },
    CONTACT.email && { label: "Email", text: CONTACT.email, href: `mailto:${CONTACT.email}` },
  ].filter((r): r is { label: string; text: string; href?: string } => !!r);

  const field = (name: keyof Enquiry) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-err` : undefined,
  });
  const err = (name: keyof Enquiry) =>
    errors[name] ? (
      <span className={styles.err} id={`${id}-${name}-err`}>
        {errors[name]}
      </span>
    ) : null;

  return (
    <section ref={box} id={id} className={styles.contact} aria-labelledby={`${id}-title`}>
      <div ref={side} className={styles.word} aria-hidden="true">
        <span>
          {ENQUIRE.word} {ENQUIRE.word} {ENQUIRE.word}
        </span>
      </div>

      <div className={styles.talk} data-reveal>
        <p className={`${styles.tag} eyebrow`}>{ENQUIRE.tag}</p>
        <h2 id={`${id}-title`}>{ENQUIRE.title}</h2>
        <p className={styles.line}>{ENQUIRE.line}</p>
        {reach.length > 0 ? (
          <ul className={styles.reach}>
            {reach.map((r) => (
              <li key={r.label}>
                <span>{r.label}</span>
                {r.href ? (
                  <a href={r.href} target={r.href.startsWith("http") ? "_blank" : undefined} rel={r.href.startsWith("http") ? "noopener" : undefined}>
                    {r.text}
                  </a>
                ) : (
                  <p>{r.text}</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.soon}>Our office, phone and WhatsApp details will be added here soon.</p>
        )}
      </div>

      <form className={styles.form} onSubmit={send} noValidate>
        <div className={styles.tabs} role="radiogroup" aria-label="What would you like?">
          {ENQUIRE.tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              role="radio"
              aria-checked={form.type === t.key}
              className={styles.tab}
              onClick={() => set("type", t.key as Enquiry["type"])}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className={styles.grid}>
          <label className={styles.full}>
            <span>Full name*</span>
            <input {...field("name")} autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} />
            {err("name")}
          </label>
          <label>
            <span>Phone*</span>
            <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" placeholder="+91" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            {err("phone")}
          </label>
          <label>
            <span>Email</span>
            <input {...field("email")} type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
            {err("email")}
          </label>
          <label className={form.type === "visit" ? undefined : styles.full}>
            <span>Project</span>
            <select {...field("project")} value={form.project} onChange={(e) => set("project", e.target.value)}>
              <option value="">Not sure yet</option>
              {PROJECTS.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          {form.type === "visit" && (
            <label>
              <span>Preferred date</span>
              <input {...field("date")} type="date" min={today || undefined} value={form.date} onChange={(e) => set("date", e.target.value)} />
            </label>
          )}
          <label className={styles.full}>
            <span>Message</span>
            <textarea {...field("message")} rows={3} value={form.message} onChange={(e) => set("message", e.target.value)} />
          </label>
        </div>

        {/* left empty by people; bots fill it in */}
        <input className={styles.trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />

        <label className={styles.consent}>
          <input type="checkbox" {...field("consent")} checked={form.consent} onChange={(e) => set("consent", e.target.checked)} />
          <span>I agree to be contacted by Ekam Signature Developments about my enquiry by phone, WhatsApp or email.</span>
        </label>
        {err("consent")}

        <div className={styles.send}>
          <button type="submit" disabled={status.kind === "sending"}>
            {status.kind === "sending" ? "Sending…" : form.type === "visit" ? "Request a visit" : "Send enquiry"}
          </button>
          <p className={status.kind === "error" ? styles.bad : styles.good} role="status" aria-live="polite">
            {status.text}
          </p>
        </div>
      </form>
    </section>
  );
}
