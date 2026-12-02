// Persistence for customers: the only module that knows how they are stored.

import { asc, eq, type SQL } from "drizzle-orm";
import { db } from "../db/client.js";
import { customers } from "../db/schema.js";
import type { CreateCustomerInput, UpdateCustomerInput } from "./customer.schemas.js";
import type { Customer } from "./types.js";

// Columns listed explicitly, so a future internal column doesn't leak into
// the API just by being added to the table.
const customerColumns = {
  id: customers.id,
  name: customers.name,
  phone: customers.phone,
  email: customers.email,
  address: customers.address,
  notes: customers.notes,
  status: customers.status,
  createdAt: customers.createdAt,
  updatedAt: customers.updatedAt,
};

function selectCustomers(where?: SQL): Promise<Customer[]> {
  return db.select(customerColumns).from(customers).where(where).orderBy(asc(customers.name));
}

export function listCustomers(): Promise<Customer[]> {
  return selectCustomers();
}

export async function findCustomerById(id: string): Promise<Customer | undefined> {
  const [customer] = await selectCustomers(eq(customers.id, id));
  return customer;
}

export async function insertCustomer(input: CreateCustomerInput): Promise<Customer> {
  const [row] = await db.insert(customers).values(input).returning(customerColumns);
  return row!;
}

export async function updateCustomerById(
  id: string,
  changes: UpdateCustomerInput,
): Promise<Customer | undefined> {
  const [row] = await db
    .update(customers)
    .set(changes)
    .where(eq(customers.id, id))
    .returning(customerColumns);
  return row;
}
