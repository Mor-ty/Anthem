import { z } from "zod";

export const ADMIN_REVIEW_ACTIONS = ["approve", "reject", "suspend"] as const;

export const adminReviewSchema = z
  .object({
    artist_id: z.string().uuid("Invalid artist id"),
    action: z.enum(ADMIN_REVIEW_ACTIONS),
    reason: z.string().trim().max(500).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (
      (data.action === "reject" || data.action === "suspend") &&
      !data.reason
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "A reason is required for reject and suspend",
      });
    }
  });

export type AdminReviewInput = z.infer<typeof adminReviewSchema>;
