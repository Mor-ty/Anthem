"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const idsSchema = z.array(z.string().uuid()).max(200).optional();

/**
 * Mark notifications as read. RLS limits updates to the caller's own rows and
 * a trigger allows only read_at to change, so ids from the client are safe.
 * With no ids, marks all of the caller's unread notifications.
 */
export async function markNotificationsRead(ids?: unknown): Promise<Result> {
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };

  let q = supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("recipient_id", user.id)
    .is("read_at", null);
  if (parsed.data && parsed.data.length > 0) q = q.in("id", parsed.data);

  const { error } = await q;
  if (error) return { ok: false, error: "Could not update notifications" };

  revalidatePath("/artist/dashboard", "layout");
  revalidatePath("/venue/dashboard", "layout");
  return { ok: true };
}
