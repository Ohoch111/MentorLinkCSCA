"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AstanaScene } from "@/components/AstanaScene";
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

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.4H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.2 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.2a12 12 0 0 0 0 10.8l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.9 11.9 0 0 0 12 0 12 12 0 0 0 1.2 6.6l4 3.1c1-2.9 3.6-4.9 6.8-4.9z"
      />
    </svg>
  );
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
    <main className="grid min-h-screen w-full grid-cols-1 bg-[#FAFAFA] lg:grid-cols-12">
      {/* Left: Login Form */}
      <section className="flex flex-col justify-between border-[#E5E9F2] bg-[#FAFAFA] p-6 sm:p-10 lg:col-span-5 lg:border-r">
        <div className="flex items-center justify-between gap-3">
          <BrandLogo subtitle="Подготовка к CSCA" />
          <span className="inline-flex shrink-0 items-center rounded-full border border-[#CBD6EC] bg-[#EEF2FA] px-2.5 py-0.5 text-[11px] font-medium text-[#1B3573]">
            CSCA 2026
          </span>
        </div>

        <div className="mx-auto my-8 w-full max-w-sm">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            {ru.auth.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B]">{ru.auth.subtitle}</p>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="ml-btn-secondary mt-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-lg px-4 text-sm font-medium disabled:opacity-60"
          >
            <GoogleIcon />
            <span>{ru.buttons.loginWithGoogle}</span>
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-[#64748B]">
            <div className="h-px flex-1 bg-[#E5E9F2]" />
            <span>{ru.auth.or}</span>
            <div className="h-px flex-1 bg-[#E5E9F2]" />
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {mode === "register" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#0F172A]">
                  {ru.auth.fullNameLabel}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={ru.auth.fullNamePlaceholder}
                  required
                  className="ml-input h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#0F172A]">
                {ru.auth.emailLabel}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={ru.auth.emailPlaceholder}
                required
                autoComplete="email"
                className="ml-input h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#0F172A]">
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
                className="ml-input h-10 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </p>
            )}
            {notice && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="ml-btn-primary h-11 w-full rounded-lg text-sm font-medium disabled:opacity-60"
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
            className="ml-focus mt-4 w-full rounded-md py-1 text-center text-xs font-medium text-[#1B3573] hover:underline"
          >
            {mode === "login" ? ru.auth.switchToRegister : ru.auth.switchToLogin}
          </button>
        </div>

        <footer className="flex items-center justify-between text-[11px] text-[#64748B]">
          <span>Математика · Физика</span>
          <span>Астана, Казахстан</span>
        </footer>
      </section>

      {/* Right: Exact Astana animated scene */}
      <section className="relative min-h-[400px] overflow-hidden bg-[#0B193E] lg:col-span-7 lg:min-h-screen">
        <AstanaScene />
      </section>
    </main>
  );
}
