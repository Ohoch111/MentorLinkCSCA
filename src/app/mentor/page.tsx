import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ru } from "@/lib/i18n/ru";

export default async function MentorPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "student") redirect("/dashboard");
  const role = (profile?.role ?? "mentor") as keyof typeof ru.roles;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{ru.mentor.title}</h1>
          <p className="text-sm text-slate-600">
            {ru.mentor.signedInAs}: {profile?.email ?? user.email} ({ru.roles[role]})
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          {role === "owner" && (
            <Link href="/admin" className="text-slate-700 underline hover:text-slate-900">
              {ru.nav.adminPanel}
            </Link>
          )}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
            >
              {ru.nav.logout}
            </button>
          </form>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/mentor/questions"
          className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-400 hover:bg-slate-50"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {ru.mentor.questionsCardTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{ru.mentor.questionsCardDesc}</p>
        </Link>
        <Link
          href="/mentor/mocks"
          className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-400 hover:bg-slate-50"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {ru.mentor.mocksCardTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{ru.mentor.mocksCardDesc}</p>
        </Link>
      </div>
    </main>
  );
}
