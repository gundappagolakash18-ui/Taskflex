import { useEffect, useState } from "react";
import { GoogleAuthProvider, getAuth, signInWithPopup } from "firebase/auth";
import { getApp, getApps, initializeApp } from "firebase/app";
import { authApi } from "@/api/auth";

interface Props {
  text?: "signin_with" | "signup_with";
  onCredential: (idToken: string) => void;
}

export default function FirebaseGoogleSignInButton({ text = "signin_with", onCredential }: Props) {
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    authApi.firebaseConfig().then((config) => {
      if (cancelled || !config.enabled || !config.api_key || !config.auth_domain || !config.project_id || !config.app_id) return;
      const app = getApps().some((item) => item.name === "[DEFAULT]") ? getApp() : initializeApp({
        apiKey: config.api_key,
        authDomain: config.auth_domain,
        projectId: config.project_id,
        appId: config.app_id,
        messagingSenderId: config.messaging_sender_id ?? undefined,
      });
      if (!cancelled) setReady(Boolean(getAuth(app)));
    }).catch(() => {
      // Hide the optional Firebase sign-in if the server has not been configured.
    });
    return () => { cancelled = true; };
  }, []);

  async function signIn() {
    setBusy(true);
    setError(null);
    try {
      const auth = getAuth();
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      const idToken = await result.user.getIdToken(true);
      onCredential(idToken);
    } catch (reason) {
      const code = (reason as { code?: string })?.code;
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        setError("Google sign-in could not be completed. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;
  return (
    <div className="mt-5">
      <div className="mb-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">or</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={signIn}
        className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
      >
        <span aria-hidden="true" className="text-base font-bold text-blue-600">G</span>
        {busy ? "Connecting…" : text === "signup_with" ? "Sign up with Google" : "Sign in with Google"}
      </button>
      {error && <p className="mt-2 text-center text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}
