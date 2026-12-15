import { z } from "zod";

// A related-content section's setting as submitted by /admin. `max` caps how
// many items can be hand-picked, matching how many the section shows.
export function linkSettingSchema(max?: number) {
  let picks = z
    .array(z.string().min(1))
    .refine((list) => new Set(list).size === list.length, "Each item can only be picked once");
  if (max !== undefined) picks = picks.refine((list) => list.length <= max, `Pick at most ${max}`);
  return z.object({ auto: z.boolean(), picks }).optional();
}
