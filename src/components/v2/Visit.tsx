"use client";

import { useEffect, useState, type FormEvent } from "react";
import { BOOK } from "@/content/home";
import { CONTACT, ENQUIRE, PROJECTS } from "@/content/site";
import { checkEnquiry, type Enquiry, type EnquiryErrors } from "@/lib/enquiry";
import ui from "./ui.module.css";
import s from "./Visit.module.css";

/*
  Book a visit (new design, 2 Jan 2027): on cream. The heading and the ways to reach Ekam on the left, the form on a
  pearl panel on the right. Same form as before (sections/Contact.tsx): the same checks (lib/enquiry), /api/enquiry,
  the spam trap and consent; a site visit is chosen first, with a preferred date. A project page's link can open it
  with that project chosen (/?project=<slug>#contact).
*/
type Status = { kind: "idle" | "sending" | "sent" | "error"; text?: string };

const digits = (v: string) => v.replace(/[^+\d]/g, "");

export default function Visit({ id }: { id: string }) {
  const [form, setForm] = useState<Enquiry>({ type: "visit", name: "", phone: "", email: "", project: "", date: "", message: "", consent: false });
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [today, setToday] = useState("");

  /* read the chosen project from the address and today's date once the page is in the browser */
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const p = new URLSearchParams(window.location.search).get("project");
      if (p && PROJECTS.some((x) => x.slug === p)) setForm((f) => ({ ...f, project: p }));
      setToday(new Date().toISOString().slice(0, 10));
    });
    return () => cancelAnimationFrame(frame);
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
        setStatus({ kind: "sent", text: "Thank you. Your request has reached the Ekam team." });
        setForm((f) => ({ ...f, name: "", phone: "", email: "", date: "", message: "", consent: false }));
      } else if (out.errors) {
        setErrors(out.errors);
        setStatus({ kind: "idle" });
      } else if (out.error === "not-connected") {
        setStatus({ kind: "error", text: "Requests can't be sent from the website just yet. Please try again soon." });
      } else {
        setStatus({ kind: "error", text: "Something went wrong and your request was not sent. Please try again." });
      }
    } catch {
      setStatus({ kind: "error", text: "Your request was not sent: please check your connection and try again." });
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
      <span className={s.err} id={`${id}-${name}-err`}>
        {errors[name]}
      </span>
    ) : null;

  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <div className={`${ui.wrap} ${s.grid}`}>
        <div className={s.intro} data-reveal>
          <div className={ui.label}>{BOOK.label}</div>
          <h2 id={`${id}-title`} className={`${ui.h2} ${s.title}`}>
            {BOOK.title} <span className={ui.accent}>{BOOK.gold}</span>
          </h2>
          <p className={ui.lead}>{BOOK.line}</p>
          {reach.length > 0 ? (
            <ul className={s.reach}>
              {reach.map((r) => (
                <li key={r.label}>
                  <span>{r.label}</span>
                  {r.href ? (
                    <a href={r.href} className={ui.link} target={r.href.startsWith("http") ? "_blank" : undefined} rel={r.href.startsWith("http") ? "noopener" : undefined}>
                      {r.text}
                    </a>
                  ) : (
                    <p>{r.text}</p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.soon}>Our office, phone and WhatsApp details will be added here soon.</p>
          )}
        </div>

        <form className={s.form} onSubmit={send} noValidate data-reveal>
          <div className={s.tabs} role="radiogroup" aria-label="What would you like?">
            {BOOK.tabs.map((t) => (
              <button key={t.key} type="button" role="radio" aria-checked={form.type === t.key} className={s.tab} onClick={() => set("type", t.key)}>
                {t.label}
              </button>
            ))}
          </div>

          <div className={s.fields}>
            <label className={s.full}>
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
            <label className={form.type === "visit" ? undefined : s.full}>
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
            <label className={s.full}>
              <span>Message</span>
              <textarea {...field("message")} rows={3} value={form.message} onChange={(e) => set("message", e.target.value)} />
            </label>
          </div>

          {/* left empty by people; bots fill it in */}
          <input className={s.trap} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />

          <label className={s.consent}>
            <input type="checkbox" {...field("consent")} checked={form.consent} onChange={(e) => set("consent", e.target.checked)} />
            <span>I agree to be contacted by Ekam Signature Developments about my enquiry by phone, WhatsApp or email.</span>
          </label>
          {err("consent")}

          <div className={s.send}>
            <button type="submit" className={ui.button} disabled={status.kind === "sending"}>
              {status.kind === "sending" ? "Sending…" : form.type === "visit" ? "Request a visit" : "Send enquiry"}
            </button>
            <p className={status.kind === "error" ? s.bad : s.good} role="status" aria-live="polite">
              {status.text}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
