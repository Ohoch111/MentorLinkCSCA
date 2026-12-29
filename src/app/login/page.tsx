"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { createClient } from "@/lib/supabase/client";
import { ru } from "@/lib/i18n/ru";

function mapAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return ru.errors.invalidCredentials;
  if (m.includes("already registered") || m.includes("user already exists")) {
    return ru.errors.emailExists;
  }
  if (m.includes("password") && m.includes("6")) return ru.errors.weakPassword;
  return ru.errors.generic;
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleGoogleLogin() {
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (oauthError) {
      setError(mapAuthError(oauthError.message));
      setLoading(false);
    }
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    const supabase = createClient();
    if (mode === "login") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError(mapAuthError(signInError.message));
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } else {
      const { error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim() } },
      });
      if (signUpError) {
        setError(mapAuthError(signUpError.message));
        setLoading(false);
        return;
      }
      setNotice(ru.auth.registerSuccess);
      router.push("/");
      router.refresh();
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8 sm:py-12">
      <div className="ml-card rounded-xl p-5 sm:p-8">
        <div className="mb-6">
          <BrandLogo subtitle={ru.tagline} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{ru.auth.title}</h1>
        <p className="mt-1 text-sm text-[#52525B]">{ru.auth.subtitle}</p>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="ml-btn-secondary mt-6 flex min-h-11 w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium disabled:opacity-60"
        >
          {ru.buttons.loginWithGoogle}
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-[#71717A]">
          <div className="h-px flex-1 bg-[#E4E4E7]" />
          <span>{ru.auth.or}</span>
          <div className="h-px flex-1 bg-[#E4E4E7]" />
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">
                {ru.auth.fullNameLabel}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={ru.auth.fullNamePlaceholder}
                required
                className="ml-input w-full rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#A1A1AA]"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">
              {ru.auth.emailLabel}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={ru.auth.emailPlaceholder}
              required
              autoComplete="email"
              className="ml-input w-full rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#A1A1AA]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">
              {ru.auth.passwordLabel}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={ru.auth.passwordPlaceholder}
              required
              minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              className="ml-input w-full rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#A1A1AA]"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          {notice && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="ml-btn-primary min-h-11 w-full rounded-lg px-4 py-2.5 text-sm font-medium disabled:opacity-60"
          >
            {loading
              ? ru.auth.loading
              : mode === "login"
                ? ru.buttons.loginWithEmail
                : ru.buttons.registerWithEmail}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "register" : "login");
            setError(null);
            setNotice(null);
          }}
          className="ml-focus mt-4 w-full rounded-md py-1 text-center text-sm font-medium text-[#1A3270] hover:underline"
        >
          {mode === "login" ? ru.auth.switchToRegister : ru.auth.switchToLogin}
        </button>
      </div>
    </main>
  );
}
