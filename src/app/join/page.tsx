import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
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
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8 sm:py-12">
      <div className="ml-card rounded-2xl p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-2">
          <BrandLogo subtitle="Подготовка к CSCA" />
          <span className="inline-flex items-center rounded-full border border-[#DCE4F4] bg-[#EEF2FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B3573]">
            CSCA 2026
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">{ru.join.title}</h1>
          <Link
            href="/dashboard"
            className="ml-focus rounded-md text-sm font-semibold text-[#1B3573] hover:underline"
          >
            {ru.buttons.back}
          </Link>
        </div>
        <p className="mt-1.5 text-sm text-[#64748B]">{ru.join.subtitle}</p>

        <JoinForm />

        <div className="mt-6 border-t border-[#EEF1F6] pt-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {ru.join.currentGroups}
          </h2>
          {memberships && memberships.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-sm text-[#475569]">
              {memberships.map((m) => {
                const group = m.groups as unknown as { name: string } | null;
                return (
                  <li
                    key={m.group_id}
                    className="rounded-xl border border-[#E5E9F2] bg-[#F8FAFC] px-3.5 py-2.5 font-medium text-[#0F172A]"
                  >
                    {group?.name ?? m.group_id}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-[#94A3B8]">{ru.join.noGroups}</p>
          )}
        </div>
      </div>
    </main>
  );
}
