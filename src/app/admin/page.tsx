import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { createClient } from "@/lib/supabase/server";
import { ru } from "@/lib/i18n/ru";
import {
  assignUserToGroup,
  createGroup,
  createInviteCode,
  revokeInviteCode,
  updateUserRole,
} from "./actions";

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (me?.role !== "owner") redirect("/");

  const [{ data: groups }, { data: invites }, { data: profiles }, { data: members }] =
    await Promise.all([
      supabase.from("groups").select("id, name").order("created_at", { ascending: false }),
      supabase
        .from("group_invites")
        .select("id, group_id, code, is_active, used_count")
        .order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("id, email, full_name, role")
        .order("created_at", { ascending: false }),
      supabase.from("group_members").select("group_id, user_id, member_role"),
    ]);

  const groupNameById = new Map((groups ?? []).map((g) => [g.id, g.name]));

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E4E7] pb-5">
        <div className="space-y-2">
          <BrandLogo subtitle={ru.admin.title} />
          <p className="text-sm text-[#52525B]">{ru.admin.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/mentor" className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium">
            {ru.nav.mentorPanel}
          </Link>
          <Link href="/dashboard" className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium">
            {ru.nav.dashboard}
          </Link>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="ml-btn-secondary min-h-9 rounded-lg px-3 py-1.5 font-medium"
            >
              {ru.nav.logout}
            </button>
          </form>
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight text-[#111827]">{ru.admin.groupsTitle}</h2>

        <form action={createGroup} className="flex flex-col gap-2 sm:flex-row">
          <input
            name="name"
            type="text"
            required
            placeholder={ru.admin.newGroupPlaceholder}
            className="ml-input flex-1 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#A1A1AA]"
          />
          <button
            type="submit"
            className="ml-btn-primary min-h-10 rounded-lg px-4 py-2 text-sm font-medium"
          >
            {ru.admin.createGroup}
          </button>
        </form>

        {groups && groups.length > 0 ? (
          <div className="space-y-3">
            {groups.map((group) => {
              const groupInvites = (invites ?? []).filter((i) => i.group_id === group.id);
              return (
                <div
                  key={group.id}
                  className="ml-card rounded-xl p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-[#111827]">{group.name}</h3>
                    <form action={createInviteCode}>
                      <input type="hidden" name="groupId" value={group.id} />
                      <button
                        type="submit"
                        className="ml-btn-secondary min-h-9 rounded-lg px-3 py-1.5 text-xs font-medium"
                      >
                        {ru.buttons.generateCode}
                      </button>
                    </form>
                  </div>

                  <div className="mt-3 space-y-2">
                    {groupInvites.length > 0 ? (
                      groupInvites.map((inv) => (
                        <div
                          key={inv.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-sm"
                        >
                          <div className="flex flex-wrap items-center gap-3">
                            <code className="font-mono font-semibold text-[#1A3270]">{inv.code}</code>
                            <span
                              className={
                                inv.is_active
                                  ? "rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700"
                                  : "rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2 py-0.5 text-xs text-[#71717A]"
                              }
                            >
                              {inv.is_active ? ru.admin.activeBadge : ru.admin.revokedBadge}
                            </span>
                            <span className="text-xs text-[#71717A]">
                              {ru.admin.usedLabel}: {inv.used_count}
                            </span>
                          </div>
                          {inv.is_active && (
                            <form action={revokeInviteCode}>
                              <input type="hidden" name="inviteId" value={inv.id} />
                              <button
                                type="submit"
                                className="ml-focus rounded text-xs font-medium text-red-700 hover:underline"
                              >
                                {ru.buttons.revoke}
                              </button>
                            </form>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-[#71717A]">{ru.admin.noInvites}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-[#71717A]">{ru.admin.noGroups}</p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight text-[#111827]">{ru.admin.usersTitle}</h2>

        {profiles && profiles.length > 0 ? (
          <div className="ml-card overflow-x-auto rounded-xl">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs uppercase text-[#52525B]">
                <tr>
                  <th className="px-4 py-3 font-medium">{ru.admin.emailCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.admin.nameCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.admin.roleCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.admin.groupsCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.admin.assignGroupLabel}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {profiles.map((p) => {
                  const userGroups = (members ?? [])
                    .filter((m) => m.user_id === p.id)
                    .map((m) => groupNameById.get(m.group_id) ?? m.group_id);

                  return (
                    <tr key={p.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-4 py-3 font-medium text-[#111827]">{p.email}</td>
                      <td className="px-4 py-3 text-[#52525B]">{p.full_name || "—"}</td>
                      <td className="px-4 py-3">
                        {p.role === "owner" ? (
                          <span className="rounded-md bg-[#EEF2FA] px-2 py-0.5 text-xs font-medium text-[#1A3270]">
                            {ru.admin.ownerFixed}
                          </span>
                        ) : (
                          <form action={updateUserRole} className="flex items-center gap-2">
                            <input type="hidden" name="userId" value={p.id} />
                            <select
                              name="role"
                              defaultValue={p.role}
                              className="ml-input rounded-md border border-[#D4D4D8] bg-white px-2 py-1 text-xs text-[#111827]"
                            >
                              <option value="student">{ru.roles.student}</option>
                              <option value="mentor">{ru.roles.mentor}</option>
                            </select>
                            <button
                              type="submit"
                              className="ml-btn-secondary rounded-md px-2.5 py-1 text-xs font-medium"
                            >
                              {ru.buttons.save}
                            </button>
                          </form>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[#52525B]">
                        {userGroups.length > 0 ? userGroups.join(", ") : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {p.role === "owner" || !groups || groups.length === 0 ? (
                          <span className="text-xs text-[#A1A1AA]">—</span>
                        ) : (
                          <form action={assignUserToGroup} className="flex items-center gap-2">
                            <input type="hidden" name="userId" value={p.id} />
                            <input type="hidden" name="memberRole" value={p.role} />
                            <select
                              name="groupId"
                              required
                              defaultValue=""
                              className="ml-input rounded-md border border-[#D4D4D8] bg-white px-2 py-1 text-xs text-[#111827]"
                            >
                              <option value="" disabled>
                                {ru.admin.selectGroup}
                              </option>
                              {groups.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="submit"
                              className="ml-btn-secondary rounded-md px-2.5 py-1 text-xs font-medium"
                            >
                              {ru.buttons.assign}
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[#71717A]">{ru.admin.noUsers}</p>
        )}
      </section>
    </main>
  );
}
