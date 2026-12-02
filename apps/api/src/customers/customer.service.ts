// Business rules for customers. As with products, uniqueness is left to the
// database's unique indexes; this layer turns their errors into API errors.

import { AppError } from "../errors/AppError.js";
import { getPgError, PG_UNIQUE_VIOLATION } from "../db/errors.js";
import * as repo from "./customer.repository.js";
import type { CreateCustomerInput, UpdateCustomerInput } from "./customer.schemas.js";
import type { Customer } from "./types.js";

function translateWriteError(error: unknown): never {
  const pgError = getPgError(error);

  if (pgError?.code === PG_UNIQUE_VIOLATION && pgError.constraint === "customers_phone_unique") {
    throw new AppError("PHONE_TAKEN", "Another customer already uses this phone number", 409, [
      { path: "phone", message: "Phone number must be unique" },
    ]);
  }

  if (pgError?.code === PG_UNIQUE_VIOLATION && pgError.constraint === "customers_email_lower_unique") {
    throw new AppError("EMAIL_TAKEN", "Another customer already uses this email", 409, [
      { path: "email", message: "Email must be unique (case-insensitive)" },
    ]);
  }

  throw error; // Unexpected: let the error handler log it and return 500.
}

export function customerNotFound(): AppError {
  return new AppError("CUSTOMER_NOT_FOUND", "Customer not found", 404);
}

export async function getCustomer(id: string): Promise<Customer> {
  const customer = await repo.findCustomerById(id);
  if (!customer) throw customerNotFound();
  return customer;
}

export async function createCustomer(input: CreateCustomerInput): Promise<Customer> {
  try {
    return await repo.insertCustomer(input);
  } catch (error) {
    translateWriteError(error);
  }
}

export async function updateCustomer(id: string, changes: UpdateCustomerInput): Promise<Customer> {
  let customer: Customer | undefined;
  try {
    customer = await repo.updateCustomerById(id, changes);
  } catch (error) {
    translateWriteError(error);
  }
  if (!customer) throw customerNotFound();
  return customer;
}
