"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth, GoogleDetails } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { useAuthConfig } from "@/lib/useAuthConfig";
import { afterSignIn } from "@/lib/authRedirect";
import { getLang, t } from "@/lib/i18n";

interface GoogleId {
  initialize: (options: { client_id: string; callback: (r: { credential: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const SCRIPT = "https://accounts.google.com/gsi/client";

function loadGoogle(): Promise<GoogleId> {
  return new Promise((resolve, reject) => {
    if (window.google) return resolve(window.google.accounts.id);
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT;
      script.async = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", () => (window.google ? resolve(window.google.accounts.id) : reject()));
    script.addEventListener("error", () => {
      script?.remove();
      reject();
    });
  });
}

const inputClass =
  "mt-1 w-full rounded-lg border border-obsidian-700 bg-obsidian-950 px-3.5 py-2.5 text-sm text-white focus:border-ember-500 focus:outline-none";

/** "Continue with Google". Shows nothing until the server has a Google client ID. */
export function GoogleSignIn() {
  const router = useRouter();
  const { googleLogin } = useAuth();
  const holder = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<"button" | "password" | "profile">("button");
  const [credential, setCredential] = useState("");
  const [email, setEmail] = useState("");
  const [form, setForm] = useState({ password: "", inGameName: "", freeFireUid: "", referralCode: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const config = useAuthConfig();
  const clientId = config?.googleClientId;

  const signIn = async (token: string, details: GoogleDetails = {}) => {
    setError("");
    setLoading(true);
    try {
      const result = await googleLogin(token, details);
      if ("needsProfile" in result) {
        setEmail(result.email);
        setStep("profile");
      } else {
        if (result.passwordCleared) {
          window.alert(
            t(
              config?.passwordReset
                ? "Google is connected. Your old password no longer works. To set a new one, use Forgot password."
                : "Google is connected. Your old password no longer works. Sign in with Google."
            )
          );
        }
        router.push(afterSignIn(result.role));
      }
    } catch (err) {
      if (err instanceof ApiError && err.code === "PASSWORD_REQUIRED") {
        setStep("password");
      } else {
        setError(err instanceof ApiError ? t(err.message) : t("Google sign-in failed, please try again"));
        // An expired Google token cannot be retried: start again
        if (err instanceof ApiError && err.message.startsWith("Google sign-in failed")) setStep("button");
      }
    } finally {
      setLoading(false);
    }
  };

  // Google keeps the first callback, so it goes through a ref
  const onCredential = useRef((_: string) => {});
  onCredential.current = (token: string) => {
    setCredential(token);
    signIn(token);
  };

  useEffect(() => {
    if (!clientId || step !== "button") return;
    let gone = false;
    const draw = () =>
      loadGoogle()
        .then((google) => {
          const box = holder.current;
          if (gone || !box) return;
          google.initialize({ client_id: clientId, callback: (r) => onCredential.current(r.credential) });
          box.replaceChildren();
          google.renderButton(box, {
            type: "standard",
            text: "continue_with",
            shape: "pill",
            size: "large",
            theme: document.documentElement.classList.contains("light") ? "outline" : "filled_black",
            width: Math.min(box.clientWidth || 320, 400),
            locale: getLang(),
          });
        })
        .catch(() => !gone && setError(t("Could not load Google sign-in")));
    draw();
    window.addEventListener("theme-change", draw);
    return () => {
      gone = true;
      window.removeEventListener("theme-change", draw);
    };
  }, [clientId, step]);

  if (!clientId) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    signIn(
      credential,
      step === "password"
        ? { password: form.password }
        : {
            inGameName: form.inGameName,
            freeFireUid: form.freeFireUid,
            referralCode: form.referralCode || undefined,
          }
    );
  };

  const field = (name: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-xs font-medium text-slate-300">
      {t(label)}
      <input
        {...props}
        value={form[name]}
        onChange={(e) => setForm({ ...form, [name]: e.target.value })}
        className={inputClass}
      />
    </label>
  );

  return (
    <div className="mt-6">
      {step === "button" ? (
        <>
          <div ref={holder} className="flex min-h-11 justify-center" />
          {loading && <Loader2 className="mx-auto mt-2 h-4 w-4 animate-spin text-slate-400" />}
        </>
      ) : (
        <form onSubmit={submit} className="space-y-3 rounded-xl border border-obsidian-700 p-4">
          {step === "password" ? (
            <>
              <p className="text-xs text-slate-300">
                {t("This email already has an account. Enter its password once to connect Google.")}
              </p>
              {field("password", "Password", { type: "password", required: true, autoComplete: "current-password" })}
            </>
          ) : (
            <>
              <p className="text-xs text-slate-300">
                {t("One last step: add your Free Fire details.")} <span className="break-all">({email})</span>
              </p>
              {field("inGameName", "Free Fire IGN", { required: true, minLength: 2, maxLength: 40 })}
              {field("freeFireUid", "Free Fire UID", { required: true, inputMode: "numeric", pattern: "[0-9]{6,15}", placeholder: t("6-15 digits") })}
              {field("referralCode", "Referral Code (Optional)", { maxLength: 30 })}
            </>
          )}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember-500 py-3 text-sm font-bold text-white hover:bg-ember-600 disabled:opacity-50"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("Continue")}
          </button>
          <button type="button" onClick={() => { setStep("button"); setError(""); }} className="w-full text-xs text-slate-400 hover:underline">
            {t("Back")}
          </button>
        </form>
      )}
      {error && (
        <div role="alert" className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </div>
      )}
      <div className="mt-5 flex items-center gap-3 text-[11px] text-slate-500">
        <span className="h-px flex-1 bg-obsidian-700" />
        {t("or")}
        <span className="h-px flex-1 bg-obsidian-700" />
      </div>
    </div>
  );
}
