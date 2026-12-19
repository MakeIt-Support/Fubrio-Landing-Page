"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, MailX } from "lucide-react";

type State = "loading" | "ready" | "done" | "already" | "error";

export default function UnsubscribePage() {
  const [state, setState] = useState<State>("loading");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token") || "";
    if (!token) {
      setState("error");
      setMessage("This link is missing its token. Open the unsubscribe link from the email again.");
      return;
    }
    fetch(`/api/unsubscribe?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || "We could not find this subscription.");
        setEmail(body.email || "");
        setState(body.unsubscribed ? "already" : "ready");
      })
      .catch((err) => {
        setState("error");
        setMessage(err instanceof Error ? err.message : "We could not check this link.");
      });
  }, []);

  const confirm = async () => {
    const token = new URLSearchParams(window.location.search).get("token") || "";
    setBusy(true);
    try {
      const res = await fetch(`/api/unsubscribe?token=${encodeURIComponent(token)}`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Could not unsubscribe.");
      setState("done");
    } catch (err) {
      setState("error");
      setMessage(err instanceof Error ? err.message : "Could not unsubscribe.");
    }
    setBusy(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <a href="/" className="mb-6 block font-display text-[1.35rem] font-semibold tracking-[0.32em] text-bone">
          FUBRIO
        </a>
        <div className="panel panel-glow p-7 sm:p-8">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white/[0.04] text-copper">
            <MailX className="h-[18px] w-[18px]" />
          </span>
          <h1 className="mt-4 font-display text-[1.5rem] font-medium tracking-[-0.03em] text-bone">Unsubscribe</h1>

          {state === "loading" && (
            <p className="mt-3 flex items-center gap-2 text-[13px] text-fog">
              <Loader2 className="h-4 w-4 animate-spin" /> Checking your link...
            </p>
          )}

          {state === "ready" && (
            <>
              <p className="mt-3 text-[13.5px] leading-relaxed text-mist">
                Stop sending the Fubrio monthly letter to <span className="font-medium text-bone">{email}</span>?
              </p>
              <button type="button" onClick={confirm} disabled={busy} className="btn-primary mt-5 w-full py-3">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Unsubscribe me
              </button>
            </>
          )}

          {(state === "done" || state === "already") && (
            <p className="mt-3 flex items-start gap-2 text-[13.5px] leading-relaxed text-mist">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-copper" />
              {state === "done" ? "You are unsubscribed. " : "This address is already unsubscribed. "}
              {email ? `${email} will not get the monthly letter again.` : "You will not get the monthly letter again."}
            </p>
          )}

          {state === "error" && (
            <p role="alert" className="mt-3 rounded-xl border border-copper/40 bg-copper/10 px-3.5 py-2.5 text-[12.5px] text-mist">
              {message}
            </p>
          )}
        </div>
        <p className="mt-4 text-center text-[12px] text-fog">
          <a href="/" className="underline-offset-4 hover:text-bone hover:underline">
            Back to fubrio.in
          </a>
        </p>
      </div>
    </div>
  );
}
