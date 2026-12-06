export type ProductFormField =
  | "sku"
  | "name"
  | "brand"
  | "description"
  | "images"
  | "price"
  | "currency"
  | "categories"
  | "references"
  | "attributes";

export type CreateProductState = {
  error?: string;
  field?: ProductFormField;
};
