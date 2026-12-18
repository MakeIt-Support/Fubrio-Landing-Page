"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  CircleAlert,
  Linkedin,
  Loader2,
  Mail,
  MessageCircle,
  Send,
} from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase";

const PROJECT_TYPES = [
  "Website or web app",
  "Mobile app",
  "AI tool or automation",
  "Discord bot",
  "Game",
  "Hosting or migration",
  "Design or branding",
  "Something else",
];

const PARTNERSHIP_TYPES = [
  "Product partnership",
  "Distribution or reseller",
  "Creator or community collab",
  "Sponsorship or advertising",
  "Something else",
];

const BUDGETS = [
  "Under $500",
  "$500 to $2,000",
  "$2,000 to $5,000",
  "$5,000 to $15,000",
  "$15,000+",
  "Not sure yet",
];

type Role = "project" | "partnership";

interface FormState {
  name: string;
  email: string;
  company: string;
  website: string;
  type: string;
  budget: string;
  message: string;
  consent: boolean;
}

const EMPTY: FormState = {
  name: "",
  email: "",
  company: "",
  website: "",
  type: "",
  budget: "",
  message: "",
  consent: false,
};

type Errors = Partial<Record<keyof FormState, string>>;

function makeRef() {
  const time = Date.now().toString(36).toUpperCase().slice(-5);
  const random = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `FBR-${time}${random}`;
}

function validate(role: Role, form: FormState): Errors {
  const errors: Errors = {};
  if (form.name.trim().length < 2) errors.name = "Tell us your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "Enter a valid email address.";
  if (form.company.trim().length < 2) {
    errors.company =
      role === "project" ? "Add your company or project name." : "Add your company, platform or community name.";
  }
  if (!form.type) errors.type = role === "project" ? "Pick the kind of project." : "Pick the partnership type.";
  if (role === "project" && !form.budget) errors.budget = "Pick a budget range.";
  if (form.message.trim().length < 10) errors.message = "Give us at least a sentence about what you need.";
  if (form.message.trim().length > 4000) errors.message = "Keep the message under 4000 characters.";
  if (!form.consent) errors.consent = "Please allow us to store these details.";
  return errors;
}

export function Contact() {
  const [role, setRole] = useState<Role>("project");
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState<{ ref: string; role: Role } | null>(null);
  const [banner, setBanner] = useState("");

  useEffect(() => {
    const onRole = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail === "project" || detail === "partnership") {
        setRole(detail);
        setForm((current) => ({ ...current, type: "", budget: "" }));
        setErrors({});
      }
    };
    window.addEventListener("fubrio:role", onRole);
    return () => window.removeEventListener("fubrio:role", onRole);
  }, []);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    if (banner) setBanner("");
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate(role, form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const firstKey = Object.keys(found)[0];
      document.getElementById(`field-${firstKey}`)?.focus();
      return;
    }

    setSubmitting(true);
    setBanner("");
    const ref = makeRef();
    const supabase = getBrowserSupabase();

    if (!supabase) {
      setSubmitting(false);
      setBanner("The form is not connected right now. Email hello@fubrio.in and we will reply directly.");
      return;
    }

    const payload = {
      ref,
      role,
      name: form.name.trim().slice(0, 120),
      email: form.email.trim().slice(0, 200),
      handle: form.company.trim().slice(0, 200),
      company: null,
      website: form.website.trim().slice(0, 240) || null,
      audience_scale: form.type,
      budget: role === "project" ? form.budget : null,
      message: form.message.trim().slice(0, 4000),
      consent: true,
    };

    const { error } = await supabase.from("inquiries").insert(payload);
    setSubmitting(false);

    if (error) {
      setBanner("Something went wrong while sending. Try again, or email hello@fubrio.in directly.");
      return;
    }

    setSent({ ref, role });
    setForm(EMPTY);
    setErrors({});
  };

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-5">
        <p className="max-w-md text-[15px] leading-relaxed text-fog">
          No forms that vanish into a queue. One of us reads every message here and replies from a real inbox,
          usually the same day.
        </p>

        <div className="mt-8 border-t border-line">
          <p className="eyebrow pt-5">Direct channels</p>
          <ul className="mt-3 divide-y divide-line">
            <li>
              <a
                href="https://discord.gg/UmcWh4VdGK"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-4 py-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-white/[0.03] text-copper">
                  <MessageCircle className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-[9.5px] uppercase tracking-[0.16em] text-fog">Discord</span>
                  <span className="mt-0.5 block truncate text-[14px] text-bone">Fubrio community</span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-fog transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-copper" />
              </a>
            </li>
            <li>
              <a
                href="mailto:hello@fubrio.in?subject=Fubrio%20project%20inquiry"
                className="group flex items-center gap-4 py-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-white/[0.03] text-copper">
                  <Mail className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-[9.5px] uppercase tracking-[0.16em] text-fog">Email</span>
                  <span className="mt-0.5 block truncate text-[14px] text-bone">hello@fubrio.in</span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-fog transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-copper" />
              </a>
            </li>
            <li>
              <a
                href="https://www.linkedin.com/in/nithin-k-b8082a424"
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-4 py-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-white/[0.03] text-copper">
                  <Linkedin className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-[9.5px] uppercase tracking-[0.16em] text-fog">LinkedIn</span>
                  <span className="mt-0.5 block truncate text-[14px] text-bone">K Nithin, Founder</span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-fog transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-copper" />
              </a>
            </li>
          </ul>
        </div>

        <div className="mt-8 rounded-2xl border border-line bg-white/[0.02] p-5">
          <p className="flex items-center gap-2 text-[12.5px] font-medium text-mist">
            <BadgeCheck className="h-4 w-4 text-copper" />
            What happens after you send
          </p>
          <ol className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-fog">
            <li>1. We read the brief and reply from hello@fubrio.in, usually within one business day.</li>
            <li>2. If it fits, we book a short call to cover the problem, users and constraints.</li>
            <li>3. For projects, you get a written scope and a fixed price before any code starts.</li>
          </ol>
        </div>
      </div>

      <div className="lg:col-span-7">
        {sent ? (
          <div className="panel panel-glow flex min-h-[520px] flex-col items-center justify-center p-8 text-center sm:p-12">
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-copper/40 bg-copper/15 text-copper">
              <Check className="h-7 w-7" />
            </span>
            <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-copper">Inquiry received</p>
            <h3 className="mt-3 font-display text-[2.1rem] font-medium leading-[1.05] tracking-[-0.04em] text-bone">
              You are on the desk.
            </h3>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-fog">
              Thanks for reaching out about a {sent.role === "project" ? "project" : "partnership"}. Keep this
              reference for your records and add hello@fubrio.in to your contacts so our reply lands in your inbox.
            </p>
            <div className="mt-6 rounded-2xl border border-line bg-white/[0.03] px-6 py-4">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-fog">Reference</p>
              <p className="mt-1 font-mono text-[18px] tracking-[0.08em] text-bone">{sent.ref}</p>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSent(null);
                  setRole(sent.role);
                }}
                className="btn-primary"
              >
                Send another inquiry
              </button>
              <a href="mailto:hello@fubrio.in" className="btn-ghost">
                Email us directly
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="panel panel-glow p-6 sm:p-8">
            <fieldset>
              <legend className="label">I want to</legend>
              <div className="grid grid-cols-2 gap-1 rounded-full border border-line bg-ink/60 p-1">
                {(
                  [
                    { value: "project", label: "Start a project" },
                    { value: "partnership", label: "Partner with Fubrio" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={role === item.value}
                    onClick={() => {
                      setRole(item.value);
                      setForm((current) => ({ ...current, type: "", budget: "" }));
                      setErrors({});
                    }}
                    className={`rounded-full px-4 py-2.5 text-[13px] font-semibold transition ${
                      role === item.value ? "bg-bone text-ink" : "text-fog hover:text-bone"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="field-name" className="label">
                  Your name
                </label>
                <input
                  id="field-name"
                  type="text"
                  autoComplete="name"
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  placeholder="Full name"
                  className={`field ${errors.name ? "field-error" : ""}`}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "error-name" : undefined}
                  maxLength={120}
                />
                {errors.name && (
                  <p id="error-name" className="mt-1.5 text-[11.5px] text-copper">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="field-email" className="label">
                  Email address
                </label>
                <input
                  id="field-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  placeholder="you@company.com"
                  className={`field ${errors.email ? "field-error" : ""}`}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "error-email" : undefined}
                  maxLength={200}
                />
                {errors.email && (
                  <p id="error-email" className="mt-1.5 text-[11.5px] text-copper">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="field-company" className="label">
                  {role === "project" ? "Company or project name" : "Company, platform or community"}
                </label>
                <input
                  id="field-company"
                  type="text"
                  autoComplete="organization"
                  value={form.company}
                  onChange={(event) => update("company", event.target.value)}
                  placeholder={role === "project" ? "Brand or project name" : "Where you work or host"}
                  className={`field ${errors.company ? "field-error" : ""}`}
                  aria-invalid={Boolean(errors.company)}
                  aria-describedby={errors.company ? "error-company" : undefined}
                  maxLength={200}
                />
                {errors.company && (
                  <p id="error-company" className="mt-1.5 text-[11.5px] text-copper">
                    {errors.company}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="field-type" className="label">
                  {role === "project" ? "What do you need built" : "Partnership type"}
                </label>
                <select
                  id="field-type"
                  value={form.type}
                  onChange={(event) => update("type", event.target.value)}
                  className={`field appearance-none ${errors.type ? "field-error" : ""} ${
                    form.type ? "" : "text-fog/60"
                  }`}
                  aria-invalid={Boolean(errors.type)}
                  aria-describedby={errors.type ? "error-type" : undefined}
                >
                  <option value="" disabled>
                    {role === "project" ? "Select project type" : "Select partnership type"}
                  </option>
                  {(role === "project" ? PROJECT_TYPES : PARTNERSHIP_TYPES).map((item) => (
                    <option key={item} value={item} className="bg-coal text-bone">
                      {item}
                    </option>
                  ))}
                </select>
                {errors.type && (
                  <p id="error-type" className="mt-1.5 text-[11.5px] text-copper">
                    {errors.type}
                  </p>
                )}
              </div>

              {role === "project" ? (
                <>
                  <div>
                    <label htmlFor="field-budget" className="label">
                      Budget range
                    </label>
                    <select
                      id="field-budget"
                      value={form.budget}
                      onChange={(event) => update("budget", event.target.value)}
                      className={`field appearance-none ${errors.budget ? "field-error" : ""} ${
                        form.budget ? "" : "text-fog/60"
                      }`}
                      aria-invalid={Boolean(errors.budget)}
                      aria-describedby={errors.budget ? "error-budget" : undefined}
                    >
                      <option value="" disabled>
                        Select budget range
                      </option>
                      {BUDGETS.map((item) => (
                        <option key={item} value={item} className="bg-coal text-bone">
                          {item}
                        </option>
                      ))}
                    </select>
                    {errors.budget && (
                      <p id="error-budget" className="mt-1.5 text-[11.5px] text-copper">
                        {errors.budget}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="field-website" className="label">
                      Current website <span className="font-normal text-fog/70">(optional)</span>
                    </label>
                    <input
                      id="field-website"
                      type="url"
                      value={form.website}
                      onChange={(event) => update("website", event.target.value)}
                      placeholder="https://"
                      className="field"
                      maxLength={240}
                    />
                  </div>
                </>
              ) : (
                <div className="sm:col-span-2">
                  <label htmlFor="field-website" className="label">
                    Website <span className="font-normal text-fog/70">(optional)</span>
                  </label>
                  <input
                    id="field-website"
                    type="url"
                    value={form.website}
                    onChange={(event) => update("website", event.target.value)}
                    placeholder="https://"
                    className="field"
                    maxLength={240}
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor="field-message" className="label">
                    {role === "project"
                      ? "What should we build? Goals, must haves and timing"
                      : "How would you like to work with Fubrio?"}
                  </label>
                  <span className="font-mono text-[9.5px] text-fog/60">{form.message.length}/4000</span>
                </div>
                <textarea
                  id="field-message"
                  rows={5}
                  value={form.message}
                  onChange={(event) => update("message", event.target.value)}
                  placeholder={
                    role === "project"
                      ? "Describe the product, who uses it and when you need it live."
                      : "Tell us about your company, audience or product and the partnership you have in mind."
                  }
                  className={`field resize-y ${errors.message ? "field-error" : ""}`}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "error-message" : undefined}
                  maxLength={4000}
                />
                {errors.message && (
                  <p id="error-message" className="mt-1.5 text-[11.5px] text-copper">
                    {errors.message}
                  </p>
                )}
              </div>
            </div>

            <label className="mt-5 flex cursor-pointer items-start gap-3 text-[12.5px] leading-relaxed text-fog">
              <input
                id="field-consent"
                type="checkbox"
                checked={form.consent}
                onChange={(event) => update("consent", event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer appearance-none rounded border border-line bg-white/[0.03] transition checked:border-copper checked:bg-copper"
                aria-invalid={Boolean(errors.consent)}
                aria-describedby={errors.consent ? "error-consent" : undefined}
              />
              <span>
                I agree that Fubrio may store these details to reply to this inquiry. Nothing is shared with third
                parties.
              </span>
            </label>
            {errors.consent && (
              <p id="error-consent" className="mt-1.5 text-[11.5px] text-copper">
                {errors.consent}
              </p>
            )}

            {banner && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-3 rounded-xl border border-copper/40 bg-copper/10 px-4 py-3.5 text-[12.5px] leading-relaxed text-mist"
              >
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-copper" />
                <span>
                  {banner}{" "}
                  <a href="mailto:hello@fubrio.in" className="underline underline-offset-2 hover:text-bone">
                    hello@fubrio.in
                  </a>
                </span>
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse items-stretch gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11.5px] text-fog">We reply from hello@fubrio.in, usually within one business day.</p>
              <button type="submit" disabled={submitting} className="btn-copper shrink-0">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending
                  </>
                ) : (
                  <>
                    Send inquiry
                    <Send className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
