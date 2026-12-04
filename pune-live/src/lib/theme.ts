import { cookies } from "next/headers";

import { THEME_COOKIE, type Theme } from "@/lib/theme-shared";

export type { Theme };

/** The user's explicit light/dark choice, or null to use the workspace default. */
export async function readTheme(): Promise<Theme | null> {
  const v = (await cookies()).get(THEME_COOKIE)?.value;
  return v === "light" || v === "dark" ? v : null;
}
