// HTTP layer only: parse and validate, call the service, choose the status.

import { Router } from "express";
import { parseInput } from "../validation/parse.js";
import { listCustomers } from "./customer.repository.js";
import { createCustomerSchema, customerIdParamsSchema, updateCustomerSchema } from "./customer.schemas.js";
import * as customerService from "./customer.service.js";

export const customerRouter = Router();

// A malformed id can never match a customer: 404, not a uuid-cast 500.
function parseCustomerId(params: unknown): string {
  const result = customerIdParamsSchema.safeParse(params);
  if (!result.success) throw customerService.customerNotFound();
  return result.data.id;
}

customerRouter.get("/", async (_req, res) => {
  res.json({ customers: await listCustomers() });
});

customerRouter.get("/:id", async (req, res) => {
  const customer = await customerService.getCustomer(parseCustomerId(req.params));
  res.json({ customer });
});

customerRouter.post("/", async (req, res) => {
  const input = parseInput(createCustomerSchema, req.body);
  const customer = await customerService.createCustomer(input);
  res.status(201).location(`/api/customers/${customer.id}`).json({ customer });
});

customerRouter.patch("/:id", async (req, res) => {
  const id = parseCustomerId(req.params);
  const changes = parseInput(updateCustomerSchema, req.body);
  const customer = await customerService.updateCustomer(id, changes);
  res.json({ customer });
});
