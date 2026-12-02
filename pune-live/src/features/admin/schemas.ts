import { z } from "zod";

export const reviewArtistSchema = z.object({
  artistId: z.uuid(),
  action: z.enum(["approve", "reject", "suspend"]),
  reason: z.string().max(500).optional(),
});

export type ReviewArtistInput = z.infer<typeof reviewArtistSchema>;
