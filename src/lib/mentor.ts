import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/supabase/middleware";

export type {
  SubjectType,
  DifficultyType,
  OptionKey,
  QuestionRow,
  QuestionAnswerRow,
  MockRow,
} from "@/lib/mentor-types";

export async function requireMentor() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("UNAUTHORIZED");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, email")
    .eq("id", user.id)
    .single();

  const role = profile?.role as UserRole | undefined;
  if (role !== "mentor" && role !== "owner") {
    throw new Error("FORBIDDEN");
  }

  return { supabase, user, role, email: profile?.email ?? user.email ?? "" };
}
