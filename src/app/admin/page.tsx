import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHero } from "@/components/PageHero";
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
  const activeInvitesCount = (invites ?? []).filter((i) => i.is_active).length;
  const myGroupNames = (members ?? [])
    .filter((m) => m.user_id === user.id)
    .map((m) => groupNameById.get(m.group_id))
    .filter((name): name is string => Boolean(name));

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <PageHero
        eyebrow={myGroupNames.length > 0 ? myGroupNames.join(", ") : "MentorLink"}
        title={ru.admin.title}
        subtitle={ru.admin.subtitle}
        badges={
          <>
            <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white/95 backdrop-blur-sm">
              Групп: {groups?.length ?? 0}
            </span>
            <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white/95 backdrop-blur-sm">
              Кодов: {activeInvitesCount}
            </span>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="inline-flex min-h-8 items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/90 transition hover:bg-white/20"
              >
                {ru.nav.logout}
              </button>
            </form>
          </>
        }
        action={
          <>
            <Link
              href="/mentor"
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#1B3573] shadow-sm transition hover:bg-[#EEF2FA]"
            >
              {ru.nav.mentorPanel}
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20"
            >
              {ru.nav.dashboard}
            </Link>
          </>
        }
      />

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-7 sm:px-6 sm:py-9">
        {/* Compact Overview Stats */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="ml-card rounded-2xl p-5">
            <p className="text-xs font-medium text-[#64748B]">Всего пользователей</p>
            <p className="mt-2 text-3xl font-bold text-[#0F172A] tabular-nums">
              {profiles?.length ?? 0}
            </p>
          </div>
          <div className="ml-card rounded-2xl p-5">
            <p className="text-xs font-medium text-[#64748B]">Учебных групп</p>
            <p className="mt-2 text-3xl font-bold text-[#1B3573] tabular-nums">
              {groups?.length ?? 0}
            </p>
          </div>
          <div className="ml-card rounded-2xl p-5">
            <p className="text-xs font-medium text-[#64748B]">Активных инвайт-кодов</p>
            <p className="mt-2 text-3xl font-bold text-[#D97706] tabular-nums">
              {activeInvitesCount}
            </p>
          </div>
        </section>

        {/* Groups & Invite Codes */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
            {ru.admin.groupsTitle}
          </h2>

          <form
            action={createGroup}
            className="ml-card flex flex-col gap-2.5 rounded-2xl p-4 sm:flex-row"
          >
            <input
              name="name"
              type="text"
              required
              placeholder={ru.admin.newGroupPlaceholder}
              className="ml-input flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
            />
            <button
              type="submit"
              className="ml-btn-primary min-h-10 rounded-xl px-5 py-2 text-sm font-semibold"
            >
              {ru.admin.createGroup}
            </button>
          </form>

          {groups && groups.length > 0 ? (
            <div className="space-y-3">
              {groups.map((group) => {
                const groupInvites = (invites ?? []).filter(
                  (i) => i.group_id === group.id
                );
                return (
                  <div key={group.id} className="ml-card overflow-hidden rounded-2xl">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <span className="h-2 w-2 rounded-full bg-[#1B3573]" />
                        <h3 className="text-[15px] font-bold text-[#0F172A]">
                          {group.name}
                        </h3>
                      </div>
                      <form action={createInviteCode}>
                        <input type="hidden" name="groupId" value={group.id} />
                        <button
                          type="submit"
                          className="ml-btn-secondary min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-[#1B3573]"
                        >
                          {ru.buttons.generateCode}
                        </button>
                      </form>
                    </div>

                    <div className="divide-y divide-[#EEF1F6] border-t border-[#EEF1F6]">
                      {groupInvites.length > 0 ? (
                        groupInvites.map((inv) => (
                          <div
                            key={inv.id}
                            className="flex flex-wrap items-center justify-between gap-2 bg-[#FAFBFD]/60 px-5 py-3 text-sm"
                          >
                            <div className="flex flex-wrap items-center gap-3">
                              <code className="rounded-lg border border-[#DCE4F4] bg-[#EEF2FA] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-[#1B3573]">
                                {inv.code}
                              </code>
                              <span
                                className={
                                  inv.is_active
                                    ? "rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                                    : "rounded-full border border-[#E5E9F2] bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]"
                                }
                              >
                                {inv.is_active
                                  ? ru.admin.activeBadge
                                  : ru.admin.revokedBadge}
                              </span>
                              <span className="text-xs text-[#64748B]">
                                {ru.admin.usedLabel}: {inv.used_count}
                              </span>
                            </div>
                            {inv.is_active && (
                              <form action={revokeInviteCode}>
                                <input
                                  type="hidden"
                                  name="inviteId"
                                  value={inv.id}
                                />
                                <button
                                  type="submit"
                                  className="ml-focus rounded text-xs font-semibold text-red-600 hover:underline"
                                >
                                  {ru.buttons.revoke}
                                </button>
                              </form>
                            )}
                          </div>
                        ))
                      ) : (
                        <p className="px-5 py-3 text-xs text-[#64748B]">
                          {ru.admin.noInvites}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="ml-card rounded-2xl p-6 text-center text-sm text-[#64748B]">
              {ru.admin.noGroups}
            </p>
          )}
        </section>

        {/* Users Table */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
            {ru.admin.usersTitle}
          </h2>

          {profiles && profiles.length > 0 ? (
            <div className="ml-card overflow-x-auto rounded-2xl">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-[#EEF1F6] bg-[#F8FAFC] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">{ru.admin.emailCol}</th>
                    <th className="px-5 py-3.5 font-semibold">{ru.admin.nameCol}</th>
                    <th className="px-5 py-3.5 font-semibold">{ru.admin.roleCol}</th>
                    <th className="px-5 py-3.5 font-semibold">{ru.admin.groupsCol}</th>
                    <th className="px-5 py-3.5 font-semibold">{ru.admin.assignGroupLabel}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F6]">
                  {profiles.map((p) => {
                    const userGroups = (members ?? [])
                      .filter((m) => m.user_id === p.id)
                      .map((m) => groupNameById.get(m.group_id) ?? m.group_id);

                    return (
                      <tr key={p.id} className="transition hover:bg-[#FAFBFD]">
                        <td className="px-5 py-3.5 font-semibold text-[#0F172A]">
                          {p.email}
                        </td>
                        <td className="px-5 py-3.5 text-[#64748B]">
                          {p.full_name || "—"}
                        </td>
                        <td className="px-5 py-3.5">
                          {p.role === "owner" ? (
                            <span className="rounded-full border border-[#DCE4F4] bg-[#EEF2FA] px-2.5 py-0.5 text-xs font-semibold text-[#1B3573]">
                              {ru.admin.ownerFixed}
                            </span>
                          ) : (
                            <form
                              action={updateUserRole}
                              className="flex items-center gap-2"
                            >
                              <input type="hidden" name="userId" value={p.id} />
                              <select
                                name="role"
                                defaultValue={p.role}
                                className="ml-input rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
                              >
                                <option value="student">{ru.roles.student}</option>
                                <option value="mentor">{ru.roles.mentor}</option>
                              </select>
                              <button
                                type="submit"
                                className="ml-btn-secondary rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                              >
                                {ru.buttons.save}
                              </button>
                            </form>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-[#64748B]">
                          {userGroups.length > 0 ? userGroups.join(", ") : "—"}
                        </td>
                        <td className="px-5 py-3.5">
                          {p.role === "owner" || !groups || groups.length === 0 ? (
                            <span className="text-xs text-[#94A3B8]">—</span>
                          ) : (
                            <form
                              action={assignUserToGroup}
                              className="flex items-center gap-2"
                            >
                              <input type="hidden" name="userId" value={p.id} />
                              <input
                                type="hidden"
                                name="memberRole"
                                value={p.role}
                              />
                              <select
                                name="groupId"
                                required
                                defaultValue=""
                                className="ml-input rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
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
                                className="ml-btn-secondary rounded-lg px-2.5 py-1.5 text-xs font-semibold"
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
            <p className="ml-card rounded-2xl p-6 text-center text-sm text-[#64748B]">
              {ru.admin.noUsers}
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
