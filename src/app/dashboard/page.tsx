import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ru } from "@/lib/i18n/ru";

export default async function DashboardPage() {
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

  const role = (profile?.role ?? "student") as keyof typeof ru.roles;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{ru.dashboard.title}</h1>
          <p className="text-sm text-slate-600">
            {ru.dashboard.signedInAs}: {profile?.email ?? user.email} ({ru.roles[role]})
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/join" className="text-slate-700 underline hover:text-slate-900">
            {ru.nav.joinGroup}
          </Link>
          {role !== "student" && (
            <Link href="/mentor" className="text-slate-700 underline hover:text-slate-900">
              {ru.nav.mentorPanel}
            </Link>
          )}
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

      <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        {ru.dashboard.stubText}
      </p>
    </main>
  );
}
