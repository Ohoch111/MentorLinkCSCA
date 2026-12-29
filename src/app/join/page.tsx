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
      <div className="ml-card rounded-xl p-5 sm:p-8">
        <div className="mb-5">
          <BrandLogo />
        </div>
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{ru.join.title}</h1>
          <Link
            href="/"
            className="ml-focus rounded-md text-sm font-medium text-[#1A3270] hover:underline"
          >
            {ru.buttons.back}
          </Link>
        </div>
        <p className="mt-1 text-sm text-[#52525B]">{ru.join.subtitle}</p>

        <JoinForm />

        <div className="mt-6 border-t border-[#E4E4E7] pt-4">
          <h2 className="text-sm font-semibold text-[#111827]">
            {ru.join.currentGroups}
          </h2>
          {memberships && memberships.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-sm text-[#52525B]">
              {memberships.map((m) => {
                const group = m.groups as unknown as { name: string } | null;
                return (
                  <li
                    key={m.group_id}
                    className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 font-medium text-[#111827]"
                  >
                    {group?.name ?? m.group_id}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-[#71717A]">{ru.join.noGroups}</p>
          )}
        </div>
      </div>
    </main>
  );
}
