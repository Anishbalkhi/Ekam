/*
  The enquiry form's checks, shared by the form (instant feedback) and the send route
  (src/app/api/enquiry/route.ts), so both say the same thing.
*/
export type Enquiry = {
  type: "enquiry" | "visit";
  name: string;
  phone: string;
  email: string;
  project: string;
  date: string;
  message: string;
  consent: boolean;
};

export type EnquiryErrors = Partial<Record<keyof Enquiry, string>>;

export function checkEnquiry(e: Enquiry): EnquiryErrors {
  const errors: EnquiryErrors = {};
  const digits = e.phone.replace(/\D/g, "");
  if (e.name.trim().length < 2) errors.name = "Please enter your name.";
  if (digits.length < 10 || digits.length > 13) errors.phone = "Please enter a 10-digit phone number.";
  if (e.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.email.trim())) errors.email = "Please check this email address.";
  if (!e.consent) errors.consent = "Please tick this box so the team can contact you.";
  return errors;
}
