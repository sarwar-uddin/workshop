import { z } from "zod";

const name = z.string().trim().min(1, "Name is required").max(200);

// People write the same number many ways: "01712-345 678", "(01712) 345.678".
// Strip the separators, then require 6–15 digits with an optional leading "+"
// (15 is the E.164 maximum). The stored form is what the unique index
// compares, so the same number can't be registered twice in two spellings.
const phone = z
  .string()
  .transform((value) => value.replace(/[\s().-]/g, ""))
  .pipe(z.string().regex(/^\+?\d{6,15}$/, "Phone must be 6–15 digits, optionally starting with +"));

// Optional text: "" (or only spaces) means "not set", stored as NULL.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable();

// Lowercased before storing, so "A@x.com" and "a@x.com" are one customer.
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .refine((value) => value === "" || z.email().safeParse(value).success, "Email must be a valid address")
  .transform((value) => (value === "" ? null : value))
  .nullable();

// New customers are always active, so status isn't accepted on create.
export const createCustomerSchema = z.strictObject({
  name,
  phone,
  email: email.optional(),
  address: optionalText(500).optional(),
  notes: optionalText(2000).optional(),
});

export const updateCustomerSchema = z
  .strictObject({
    name,
    phone,
    email,
    address: optionalText(500),
    notes: optionalText(2000),
    status: z.enum(["active", "archived"]),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update");

export const customerIdParamsSchema = z.object({ id: z.uuid() });

export type CreateCustomerInput = z.output<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.output<typeof updateCustomerSchema>;
