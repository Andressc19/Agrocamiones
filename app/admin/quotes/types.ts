export type QuoteFormField = "customerName" | "customerDocument" | "customerEmail" | "customerPhone" | "currency" | "validUntil" | "notes" | "items";

export type QuoteFormState = {
  ok?: string;
  error?: string;
  field?: QuoteFormField;
};
