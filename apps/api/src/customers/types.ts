export type CustomerStatus = "active" | "archived";

// The shape the API sends to clients.
export type Customer = {
  id: string;
  name: string;
  // Normalised: digits with an optional leading "+", such as "01712345678".
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  status: CustomerStatus;
  createdAt: Date;
  updatedAt: Date;
};
