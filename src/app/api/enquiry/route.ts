import { PROJECTS } from "@/content/site";
import { checkEnquiry, type Enquiry } from "@/lib/enquiry";

/*
  Where the enquiry form sends to (Day 5, 29 Dec 2026). It checks the form again, drops what a
  bot fills in (the hidden "website" field), and emails the enquiry to Ekam through Resend's
  web API (no extra package). It needs three settings on Vercel:
    RESEND_API_KEY  the key from Resend
    ENQUIRY_TO      Ekam's inbox
    ENQUIRY_FROM    a sender on a domain verified in Resend, e.g. "Ekam website <enquiry@...>"
  Until they are set it answers "not-connected" and the form says enquiries can't be sent yet:
  it never pretends a message went out. The email service is still to be chosen with the user.
*/
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad-request" }, { status: 400 });
  }
  if (text(body.website, 200)) return Response.json({ ok: true }); // a bot filled the hidden field

  const e: Enquiry = {
    type: body.type === "visit" ? "visit" : "enquiry",
    name: text(body.name, 80),
    phone: text(body.phone, 20),
    email: text(body.email, 120),
    project: text(body.project, 60),
    date: text(body.date, 20),
    message: text(body.message, 2000),
    consent: body.consent === true,
  };
  const errors = checkEnquiry(e);
  if (Object.keys(errors).length) return Response.json({ ok: false, errors }, { status: 422 });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.ENQUIRY_TO;
  const from = process.env.ENQUIRY_FROM;
  if (!key || !to || !from) return Response.json({ ok: false, error: "not-connected" }, { status: 503 });

  const project = PROJECTS.find((p) => p.slug === e.project)?.name ?? "Not sure yet";
  const rows: [string, string][] = [
    ["Type", e.type === "visit" ? "Site visit" : "Project enquiry"],
    ["Name", e.name],
    ["Phone", e.phone],
    ["Email", e.email || "-"],
    ["Project", project],
    ...(e.type === "visit" ? ([["Preferred date", e.date || "-"]] as [string, string][]) : []),
    ["Message", e.message || "-"],
  ];
  const sent = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: e.email || undefined,
      subject: `${e.type === "visit" ? "Site visit" : "Enquiry"}: ${project} - ${e.name}`,
      text: rows.map(([k, v]) => `${k}: ${v}`).join("\n"),
      html: `<table>${rows.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`).join("")}</table>`,
    }),
  }).catch(() => null);
  if (!sent || !sent.ok) return Response.json({ ok: false, error: "send-failed" }, { status: 502 });
  return Response.json({ ok: true });
}
