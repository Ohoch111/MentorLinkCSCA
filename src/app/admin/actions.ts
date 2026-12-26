"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function requireOwner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("UNAUTHORIZED");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "owner") throw new Error("FORBIDDEN");
  return { supabase, user };
}

export async function createGroup(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  const { supabase, user } = await requireOwner();
  await supabase.from("groups").insert({ name, created_by: user.id });
  revalidatePath("/admin");
}

export async function createInviteCode(formData: FormData) {
  const groupId = String(formData.get("groupId") ?? "");
  if (!groupId) return;

  const { supabase, user } = await requireOwner();
  const code = randomBytes(4).toString("hex").toUpperCase();
  await supabase.from("group_invites").insert({
    group_id: groupId,
    code,
    created_by: user.id,
    is_active: true,
  });
  revalidatePath("/admin");
}

export async function revokeInviteCode(formData: FormData) {
  const inviteId = String(formData.get("inviteId") ?? "");
  if (!inviteId) return;

  const { supabase } = await requireOwner();
  await supabase
    .from("group_invites")
    .update({ is_active: false })
    .eq("id", inviteId);
  revalidatePath("/admin");
}

export async function updateUserRole(formData: FormData) {
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!userId || (role !== "student" && role !== "mentor")) return;

  const { supabase } = await requireOwner();
  const { error: roleErr } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId);
  if (!roleErr) {
    await supabase
      .from("group_members")
      .update({ member_role: role })
      .eq("user_id", userId);
  }
  revalidatePath("/admin");
}

export async function assignUserToGroup(formData: FormData) {
  const userId = String(formData.get("userId") ?? "");
  const groupId = String(formData.get("groupId") ?? "");
  const memberRole = String(formData.get("memberRole") ?? "student");
  if (!userId || !groupId) return;
  if (memberRole !== "student" && memberRole !== "mentor") return;

  const { supabase } = await requireOwner();
  await supabase
    .from("group_members")
    .upsert(
      { group_id: groupId, user_id: userId, member_role: memberRole },
      { onConflict: "group_id,user_id" }
    );
  revalidatePath("/admin");
}
