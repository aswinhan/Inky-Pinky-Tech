import { z } from "zod";

export const contactFormSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(100),
    email: z.string().trim().email("Enter a valid email address.").max(256),
    subject: z
      .string()
      .trim()
      .min(3, "Subject must be at least 3 characters.")
      .max(160),
    message: z
      .string()
      .trim()
      .min(10, "Please share at least 10 characters of context.")
      .max(4000),
  })
  .strip();

export type ContactFormValues = z.infer<typeof contactFormSchema>;
