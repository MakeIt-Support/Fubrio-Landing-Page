"use client";

import { useEffect, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  Eye,
  EyeOff,
  History,
  Inbox,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Newspaper,
  NotebookPen,
  Package,
  Send,
  Users,
  Wrench,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { CrudPanel, InquiriesPanel, SubscribersPanel, type Row } from "./AdminApp";
import { EmailPanel } from "./EmailPanel";
import { NewsletterPanel } from "./NewsletterPanel";
import { AuditPanel } from "./AuditPanel";

type StaffSection = "notes" | "products" | "services" | "team" | "inquiries" | "subscribers" | "emails" | "newsletters" | "audit";
type Perms = Record<string, Record<string, boolean>>;

const NAV: { id: StaffSection; label: string; icon: typeof Inbox }[] = [
  { id: "emails", label: "Emails", icon: Mail },
  { id: "inquiries", label: "Orders and inquiries", icon: Inbox },
  { id: "notes", label: "Notes", icon: NotebookPen },
  { id: "products", label: "Products", icon: Package },
  { id: "services", label: "Services", icon: Wrench },
  { id: "team", label: "Team", icon: Users },
  { id: "subscribers", label: "Subscribers", icon: Send },
  { id: "newsletters", label: "Newsletter", icon: Newspaper },
  { id: "audit", label: "Audit log", icon: History },
];

function canSee(perms: Perms, id: StaffSection): boolean {
  if (id === "emails") return Boolean(perms.emails?.view || perms.emails?.send);
  if (id === "newsletters") return Boolean(perms.newsletters?.view || perms.newsletters?.send);
  return perms[id]?.view === true;
}

function createStaffClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "fubrio-staff-auth" },
  });
}

function StaffLogin({ supabase, onDone }: { supabase: SupabaseClient; onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [passkey, setPasskey] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !passkey) {
      setError("Enter your email and passkey.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: passkey,
    });
    setBusy(false);
    if (authError) {
      setError("Wrong email or passkey. Check the details from your admin.");
      return;
    }
    onDone();
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <a href="/" className="mb-6 inline-block">
          <Logo />
        </a>
        <form onSubmit={submit} noValidate className="panel panel-glow p-7 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white/[0.04] text-copper">
              <Lock className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h1 className="font-display text-[1.5rem] font-medium tracking-[-0.03em] text-bone">Staff sign in</h1>
              <p className="text-[12px] text-fog">Fubrio team dashboard</p>
            </div>
          </div>

          <div className="mt-6">
            <label htmlFor="staff-login-email" className="label">
              Email
            </label>
            <input
              id="staff-login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@fubrio.in"
              className="field"
            />
          </div>
          <div className="mt-4">
            <label htmlFor="staff-login-passkey" className="label">
              Passkey
            </label>
            <div className="relative">
              <input
                id="staff-login-passkey"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={passkey}
                onChange={(event) => setPasskey(event.target.value)}
                placeholder="Passkey from your admin"
                className="field pr-11"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? "Hide passkey" : "Show passkey"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-fog transition hover:text-bone"
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-copper/40 bg-copper/10 px-3.5 py-2.5 text-[12px] text-mist">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary mt-6 w-full py-3">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Sign in
          </button>
          <p className="mt-4 text-center text-[11.5px] text-fog">Only staff accounts added by the admin can sign in here.</p>
        </form>
        <p className="mt-4 text-center text-[12px] text-fog">
          <a href="/" className="underline-offset-4 hover:text-bone hover:underline">
            Back to fubrio.in
          </a>
        </p>
      </div>
    </div>
  );
}

export function StaffApp() {
  const [supabase] = useState<SupabaseClient | null>(() => createStaffClient());
  const [checking, setChecking] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [staff, setStaff] = useState<Row | null>(null);
  const [staffError, setStaffError] = useState("");
  const [section, setSection] = useState<StaffSection>("emails");

  const loadStaff = async (client: SupabaseClient, uid: string) => {
    setStaffError("");
    const { data, error } = await client.from("staff").select("*").eq("user_id", uid).maybeSingle();
    if (error || !data) {
      setStaff(null);
      setStaffError("No staff access is set for this account yet. Ask the admin to give you access.");
      return;
    }
    const row = data as Row;
    setStaff(row);
    if (row.active === false) {
      setStaffError("This staff account is disabled. Ask the admin to turn it back on.");
      return;
    }
    const perms = (row.permissions || {}) as Perms;
    const first = NAV.find((item) => canSee(perms, item.id));
    if (first) setSection(first.id);
  };

  useEffect(() => {
    if (!supabase) {
      setChecking(false);
      return;
    }
    supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      setSignedIn(Boolean(user));
      setEmail(user?.email?.toLowerCase() ?? "");
      setUserId(user?.id ?? "");
      if (user) await loadStaff(supabase, user.id);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
      setEmail(session?.user.email?.toLowerCase() ?? "");
      setUserId(session?.user.id ?? "");
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (supabase && signedIn && userId && !staff && !staffError) {
      void loadStaff(supabase, userId);
    }
  }, [supabase, signedIn, userId, staff, staffError]);

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSignedIn(false);
    setStaff(null);
    setStaffError("");
  };

  if (!supabase || checking) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-[13px] text-fog">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading staff dashboard...
      </div>
    );
  }

  if (!signedIn) {
    return (
      <StaffLogin
        supabase={supabase}
        onDone={() => {
          setSignedIn(true);
        }}
      />
    );
  }

  const perms = ((staff?.permissions || {}) as Perms) || {};
  const active = Boolean(staff) && staff?.active !== false;
  const allowed = active ? NAV.filter((item) => canSee(perms, item.id)) : [];
  const current = allowed.some((item) => item.id === section) ? section : allowed[0]?.id;
  const changed = () => {};

  return (
    <div className="min-h-screen lg:flex">
      <aside className="border-b border-line bg-coal/60 lg:min-h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-5 lg:block">
          <a href="/" aria-label="Fubrio home">
            <Logo />
          </a>
          <p className="mt-2 hidden font-mono text-[9.5px] uppercase tracking-[0.18em] text-fog lg:block">Staff dashboard</p>
        </div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-3 lg:mt-4 lg:flex-col lg:overflow-visible lg:px-3">
          {allowed.map((item) => {
            const Icon = item.icon;
            const isActive = current === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { setSection(item.id); window.history.replaceState(null, "", `#${item.id}`); }}
                className={`flex shrink-0 items-center gap-2.5 rounded-full px-4 py-2 text-[13px] font-medium transition lg:w-full lg:rounded-xl ${
                  isActive ? "bg-bone text-ink" : "text-fog hover:bg-white/[0.05] hover:text-bone"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="hidden px-4 pb-6 lg:block">
          <div className="mt-4 rounded-2xl border border-line bg-white/[0.02] p-4">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-fog">Signed in</p>
            <p className="mt-1 truncate text-[12px] text-mist">{staff?.name ? `${staff.name} / ` : ""}{email}</p>
            <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-copper">Staff access</p>
            <button type="button" onClick={signOut} className="btn-ghost mt-3 w-full px-3 py-2 text-[12px]">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-4xl">
          {!active ? (
            <div className="rounded-2xl border border-copper/40 bg-copper/10 p-6">
              <h1 className="font-display text-[1.5rem] font-medium tracking-[-0.02em] text-bone">No access right now</h1>
              <p className="mt-2 text-[13px] text-mist">
                {staffError || "This account cannot open the staff dashboard. Ask the admin to check your access."}
              </p>
              <button type="button" onClick={signOut} className="btn-ghost mt-4 px-4 py-2 text-[12px]">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </div>
          ) : !current ? (
            <div className="rounded-2xl border border-line bg-coal/60 p-6">
              <h1 className="font-display text-[1.5rem] font-medium tracking-[-0.02em] text-bone">No sections yet</h1>
              <p className="mt-2 text-[13px] text-mist">
                Your account works, but the admin has not given you any section. Ask them to tick the parts you need.
              </p>
              <button type="button" onClick={signOut} className="btn-ghost mt-4 px-4 py-2 text-[12px]">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </div>
          ) : (
            <>
              {current === "emails" && (
                <EmailPanel
                  supabase={supabase}
                  canSend={perms.emails?.send === true}
                  canDelete={perms.emails?.delete === true}
                />
              )}
              {(current === "notes" || current === "products" || current === "services" || current === "team") && (
                <CrudPanel
                  key={`${current}-${userId}`}
                  section={current}
                  supabase={supabase}
                  onChanged={changed}
                  can={(action) => perms[current]?.[action] === true}
                />
              )}
              {current === "inquiries" && (
                <InquiriesPanel
                  key={`inquiries-${userId}`}
                  supabase={supabase}
                  onChanged={changed}
                  can={(action) => perms.inquiries?.[action] === true}
                  canReply={perms.emails?.send === true}
                />
              )}
              {current === "subscribers" && (
                <SubscribersPanel
                  key={`subscribers-${userId}`}
                  supabase={supabase}
                  onChanged={changed}
                  can={(action) => perms.subscribers?.[action] === true}
                />
              )}
              {current === "newsletters" && (
                <NewsletterPanel
                  key={`newsletters-${userId}`}
                  supabase={supabase}
                  can={(action) => perms.newsletters?.[action] === true}
                />
              )}
              {current === "audit" && <AuditPanel key={`audit-${userId}`} supabase={supabase} />}
            </>
          )}

          <div className="mt-10 flex items-center justify-between border-t border-line pt-5 lg:hidden">
            <p className="truncate text-[12px] text-fog">{email}</p>
            <button type="button" onClick={signOut} className="btn-ghost px-4 py-2 text-[12px]">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
