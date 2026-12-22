"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ru } from "@/lib/i18n/ru";

export type JoinState = {
  error: string | null;
  success: string | null;
};

function mapInviteError(message: string): string {
  if (message.includes("INVITE_NOT_FOUND")) return ru.errors.inviteNotFound;
  if (message.includes("INVITE_REVOKED")) return ru.errors.inviteRevoked;
  if (message.includes("INVITE_EXPIRED")) return ru.errors.inviteExpired;
  if (message.includes("INVITE_MAX_USES")) return ru.errors.inviteMaxUses;
  if (message.includes("ALREADY_IN_GROUP")) return ru.errors.alreadyInGroup;
  if (message.includes("UNAUTHORIZED")) return ru.errors.unauthorized;
  return ru.errors.invalidInvite;
}

export async function joinGroupAction(
  _prevState: JoinState,
  formData: FormData
): Promise<JoinState> {
  const code = String(formData.get("code") ?? "").trim();
  if (!code) {
    return { error: ru.errors.emptyCode, success: null };
  }

  const supabase = await createClient();
  const { data: groupName, error } = await supabase.rpc("redeem_invite_code", {
    p_code: code,
  });

  if (error) {
    return { error: mapInviteError(error.message), success: null };
  }

  revalidatePath("/join");
  revalidatePath("/dashboard");
  return {
    error: null,
    success: `${ru.join.success}: ${groupName}`,
  };
}
