import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { insertCustomer } from "./factories.js";

const UNKNOWN_ID = "01900000-0000-7000-8000-000000000000";

describe("GET /api/customers", () => {
  it("returns an empty list when there are no customers", async () => {
    const res = await request(app).get("/api/customers").expect(200);

    expect(res.body).toEqual({ customers: [] });
  });

  it("returns customers sorted by name, archived ones included", async () => {
    await insertCustomer({ name: "Zara Ahmed" });
    await insertCustomer({ name: "Arif Hossain", status: "archived" });

    const res = await request(app).get("/api/customers").expect(200);

    expect(res.body.customers.map((c: { name: string }) => c.name)).toEqual(["Arif Hossain", "Zara Ahmed"]);
    expect(res.body.customers[0].status).toBe("archived");
  });
});

describe("GET /api/customers/:id", () => {
  it("returns the customer", async () => {
    const customer = await insertCustomer({ name: "Nusrat Jahan", phone: "01712345678" });

    const res = await request(app).get(`/api/customers/${customer.id}`).expect(200);

    expect(res.body.customer).toMatchObject({ id: customer.id, name: "Nusrat Jahan", phone: "01712345678" });
  });

  it("returns 404 for an id that doesn't exist", async () => {
    const res = await request(app).get(`/api/customers/${UNKNOWN_ID}`).expect(404);

    expect(res.body.error.code).toBe("CUSTOMER_NOT_FOUND");
  });

  it("returns 404, not 500, for an id that isn't a UUID", async () => {
    const res = await request(app).get("/api/customers/not-a-uuid").expect(404);

    expect(res.body.error.code).toBe("CUSTOMER_NOT_FOUND");
  });
});

describe("POST /api/customers", () => {
  const valid = { name: "Nusrat Jahan", phone: "01712345678" };

  it("creates a customer with defaults and returns 201 with a Location header", async () => {
    const res = await request(app).post("/api/customers").send(valid).expect(201);

    expect(res.body.customer).toMatchObject({
      name: "Nusrat Jahan",
      phone: "01712345678",
      email: null,
      address: null,
      notes: null,
      status: "active",
    });
    expect(res.headers.location).toBe(`/api/customers/${res.body.customer.id}`);
  });

  it("stores it, so it can be read back", async () => {
    const created = await request(app).post("/api/customers").send(valid).expect(201);

    const res = await request(app).get(`/api/customers/${created.body.customer.id}`).expect(200);
    expect(res.body.customer).toEqual(created.body.customer);
  });

  it.each([
    ["01712-345 678", "01712345678"],
    ["+880 1712 345678", "+8801712345678"],
    ["(01712) 345.678", "01712345678"],
  ])("normalises phone %j to %j", async (phone, stored) => {
    const res = await request(app).post("/api/customers").send({ ...valid, phone }).expect(201);

    expect(res.body.customer.phone).toBe(stored);
  });

  it.each([["abc"], ["12345"], ["0171234567890123"], ["++8801712345678"], ["017+12345678"], [""], [1712345678]])(
    "rejects phone %j",
    async (phone) => {
      const res = await request(app).post("/api/customers").send({ ...valid, phone }).expect(400);

      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expect(res.body.error.details).toContainEqual(expect.objectContaining({ path: "phone" }));
    },
  );

  it("trims text, lowercases email, and stores empty optional fields as null", async () => {
    const res = await request(app)
      .post("/api/customers")
      .send({ ...valid, name: "  Nusrat Jahan  ", email: "  Nusrat@Example.COM ", address: "", notes: "   " })
      .expect(201);

    expect(res.body.customer).toMatchObject({
      name: "Nusrat Jahan",
      email: "nusrat@example.com",
      address: null,
      notes: null,
    });
  });

  it("rejects an invalid email", async () => {
    const res = await request(app)
      .post("/api/customers")
      .send({ ...valid, email: "not-an-email" })
      .expect(400);

    expect(res.body.error.details).toContainEqual(expect.objectContaining({ path: "email" }));
  });

  it("reports every invalid field at once, not just the first", async () => {
    const res = await request(app).post("/api/customers").send({}).expect(400);

    const paths = res.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(["name", "phone"]));
  });

  it("rejects unknown fields, including status (new customers are always active)", async () => {
    const res = await request(app)
      .post("/api/customers")
      .send({ ...valid, status: "archived" })
      .expect(400);

    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 409 when the phone is taken, even written differently", async () => {
    await insertCustomer({ phone: "01712345678" });

    const res = await request(app)
      .post("/api/customers")
      .send({ ...valid, phone: "01712-345678" })
      .expect(409);

    expect(res.body.error.code).toBe("PHONE_TAKEN");
    expect(res.body.error.details).toEqual([expect.objectContaining({ path: "phone" })]);
  });

  it("returns 409 when the email is taken, ignoring case", async () => {
    await insertCustomer({ email: "nusrat@example.com" });

    const res = await request(app)
      .post("/api/customers")
      .send({ ...valid, email: "NUSRAT@example.com" })
      .expect(409);

    expect(res.body.error.code).toBe("EMAIL_TAKEN");
    expect(res.body.error.details).toEqual([expect.objectContaining({ path: "email" })]);
  });

  it("allows many customers without an email", async () => {
    await insertCustomer({ email: null });

    await request(app).post("/api/customers").send(valid).expect(201);
  });
});

describe("PATCH /api/customers/:id", () => {
  it("changes only the fields sent and bumps updatedAt", async () => {
    const customer = await insertCustomer({
      name: "Old name",
      phone: "01711111111",
      updatedAt: new Date("2020-01-01T00:00:00Z"),
    });

    const res = await request(app)
      .patch(`/api/customers/${customer.id}`)
      .send({ name: "New name", address: "House 12, Road 5, Dhanmondi" })
      .expect(200);

    expect(res.body.customer).toMatchObject({
      name: "New name",
      phone: "01711111111",
      address: "House 12, Road 5, Dhanmondi",
    });
    expect(new Date(res.body.customer.updatedAt).getTime()).toBeGreaterThan(
      new Date("2020-01-01T00:00:00Z").getTime(),
    );
  });

  it("normalises a new phone the same way as create", async () => {
    const customer = await insertCustomer();

    const res = await request(app)
      .patch(`/api/customers/${customer.id}`)
      .send({ phone: "01812-000 111" })
      .expect(200);

    expect(res.body.customer.phone).toBe("01812000111");
  });

  it("archives and restores a customer", async () => {
    const customer = await insertCustomer();

    const archived = await request(app)
      .patch(`/api/customers/${customer.id}`)
      .send({ status: "archived" })
      .expect(200);
    expect(archived.body.customer.status).toBe("archived");

    const res = await request(app).patch(`/api/customers/${customer.id}`).send({ status: "active" }).expect(200);
    expect(res.body.customer.status).toBe("active");
  });

  it("clears the email with null or an empty string", async () => {
    const a = await insertCustomer({ email: "a@example.com" });
    const b = await insertCustomer({ email: "b@example.com" });

    const resA = await request(app).patch(`/api/customers/${a.id}`).send({ email: null }).expect(200);
    const resB = await request(app).patch(`/api/customers/${b.id}`).send({ email: "" }).expect(200);

    expect(resA.body.customer.email).toBeNull();
    expect(resB.body.customer.email).toBeNull();
  });

  it("rejects an empty body", async () => {
    const customer = await insertCustomer();

    const res = await request(app).patch(`/api/customers/${customer.id}`).send({}).expect(400);

    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a null phone or name: they are required", async () => {
    const customer = await insertCustomer();

    const res = await request(app)
      .patch(`/api/customers/${customer.id}`)
      .send({ phone: null, name: null })
      .expect(400);

    const paths = res.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(["name", "phone"]));
  });

  it("returns 409 when changing the phone to one another customer uses", async () => {
    await insertCustomer({ phone: "01799999999" });
    const customer = await insertCustomer();

    const res = await request(app)
      .patch(`/api/customers/${customer.id}`)
      .send({ phone: "01799-999999" })
      .expect(409);

    expect(res.body.error.code).toBe("PHONE_TAKEN");
  });

  it("returns 409 when changing the email to one another customer uses", async () => {
    await insertCustomer({ email: "taken@example.com" });
    const customer = await insertCustomer();

    const res = await request(app)
      .patch(`/api/customers/${customer.id}`)
      .send({ email: "Taken@Example.com" })
      .expect(409);

    expect(res.body.error.code).toBe("EMAIL_TAKEN");
  });

  it("returns 404 for an id that doesn't exist", async () => {
    const res = await request(app).patch(`/api/customers/${UNKNOWN_ID}`).send({ name: "X" }).expect(404);

    expect(res.body.error.code).toBe("CUSTOMER_NOT_FOUND");
  });

  it("returns 404, not 500, for an id that isn't a UUID", async () => {
    const res = await request(app).patch("/api/customers/not-a-uuid").send({ name: "X" }).expect(404);

    expect(res.body.error.code).toBe("CUSTOMER_NOT_FOUND");
  });
});
