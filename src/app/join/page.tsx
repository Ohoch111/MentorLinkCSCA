import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ru } from "@/lib/i18n/ru";
import { JoinForm } from "./join-form";

export default async function JoinPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: memberships } = await supabase
    .from("group_members")
    .select("group_id, member_role, groups(name)")
    .eq("user_id", user.id);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{ru.join.title}</h1>
          <Link
            href="/"
            className="text-sm text-slate-600 underline hover:text-slate-900"
          >
            {ru.buttons.back}
          </Link>
        </div>
        <p className="mt-1 text-sm text-slate-600">{ru.join.subtitle}</p>

        <JoinForm />

        <div className="mt-6 border-t border-slate-200 pt-4">
          <h2 className="text-sm font-semibold text-slate-800">
            {ru.join.currentGroups}
          </h2>
          {memberships && memberships.length > 0 ? (
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              {memberships.map((m) => {
                const group = m.groups as unknown as { name: string } | null;
                return (
                  <li key={m.group_id}>
                    {group?.name ?? m.group_id}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate-500">{ru.join.noGroups}</p>
          )}
        </div>
      </div>
    </main>
  );
}
