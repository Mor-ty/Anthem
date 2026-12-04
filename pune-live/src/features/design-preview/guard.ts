import { notFound } from "next/navigation";
import { connection } from "next/server";

/**
 * Design preview routes render SAMPLE data so the visual system can be
 * reviewed without a database. They only exist when DESIGN_PREVIEW=1 (or in
 * `next dev`); everywhere else they 404.
 */
export async function assertDesignPreview() {
  await connection();
  if (process.env.DESIGN_PREVIEW !== "1" && process.env.NODE_ENV !== "development") notFound();
}
