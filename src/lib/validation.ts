import { z } from "zod";

// Turns "" into undefined, because web forms send empty strings for skipped fields
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || undefined);

export const leadSchema = z.object({
  externalId: optionalText(100),
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email")),
  phone: optionalText(30),
  company: optionalText(100),
  source: optionalText(50),
  message: z.string().trim().min(1, "Message is required").max(4000),
});

export type LeadInput = z.infer<typeof leadSchema>;

export const updateLeadSchema = z
  .object({
    draftReply: z.string().trim().min(1, "The reply can't be empty").max(5000),
    status: z.enum(["ready", "replied"]),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

/** Reads an id from the URL. Returns null for anything that isn't a positive integer. */
export function parseId(value: string): number | null {
  const id = Number(value);
  return /^\d+$/.test(value) && id > 0 && id <= 2147483647 ? id : null;
}
