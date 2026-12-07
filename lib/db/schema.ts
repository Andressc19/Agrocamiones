import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import {
  QUOTE_DECISION_SOURCES,
  QUOTE_STATUSES,
  type QuoteDecisionSource,
  type QuoteStatus,
} from "../quotes/status";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  phone: varchar("phone", { length: 40 }),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  role: text("role"),
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires"),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const currencies = pgTable("currencies", {
  code: varchar("code", { length: 3 }).primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  symbol: varchar("symbol", { length: 8 }).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const brands = pgTable("brands", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  normalizedName: varchar("normalized_name", { length: 120 }).notNull(),
  // Imagen o logo de la marca (opcional). Se guarda igual que las imágenes de productos.
  logoUrl: text("logo_url"),
  logoStorageKey: text("logo_storage_key"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [uniqueIndex("brands_normalized_name_unique").on(table.normalizedName)]);

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sku: varchar("sku", { length: 80 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    brandId: uuid("brand_id").references(() => brands.id, { onDelete: "set null" }),
    description: text("description"),
    internalPrice: numeric("internal_price", { precision: 14, scale: 2 }),
    priceCurrency: varchar("price_currency", { length: 3 }).references(() => currencies.code, { onUpdate: "cascade", onDelete: "restrict" }),
    isPublished: boolean("is_published").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("products_sku_unique").on(table.sku),
    index("products_name_idx").on(table.name),
    index("products_brand_id_idx").on(table.brandId),
    check(
      "products_internal_price_nonnegative",
      sql`${table.internalPrice} is null or ${table.internalPrice} >= 0`,
    ),
    check(
      "products_price_currency_pair",
      sql`(${table.internalPrice} is null) = (${table.priceCurrency} is null)`,
    ),
  ],
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    normalizedName: varchar("normalized_name", { length: 120 }).notNull(),
    // Clave de un ícono de lucide de lib/catalog/category-icons.ts (por ejemplo "truck"). Opcional.
    icon: varchar("icon", { length: 40 }),
    description: text("description"),
    isActive: boolean("is_active").default(true).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("categories_name_unique").on(table.name),
    uniqueIndex("categories_normalized_name_unique").on(table.normalizedName),
  ],
);

export const productCategories = pgTable(
  "product_categories",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.productId, table.categoryId] }),
    index("product_categories_category_id_idx").on(table.categoryId),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    storageKey: text("storage_key"),
    altText: text("alt_text"),
    sortOrder: integer("sort_order").default(0).notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("product_images_product_id_idx").on(table.productId)],
);

export const productIdentifiers = pgTable(
  "product_identifiers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    identifierType: varchar("identifier_type", { length: 80 }).notNull(),
    value: varchar("value", { length: 160 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("product_identifiers_product_id_idx").on(table.productId),
    index("product_identifiers_value_idx").on(table.value),
  ],
);

export const productAttributes = pgTable(
  "product_attributes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(),
    value: text("value").notNull(),
    unit: varchar("unit", { length: 40 }),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (table) => [index("product_attributes_product_id_idx").on(table.productId)],
);

export const productChangeLog = pgTable(
  "product_change_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    changedByUserId: text("changed_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    changedByName: text("changed_by_name"),
    action: varchar("action", { length: 40 }).notNull(),
    changes: jsonb("changes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("product_change_log_product_created_idx").on(
      table.productId,
      table.createdAt,
    ),
  ],
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  productChanges: many(productChangeLog),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const productRelations = relations(products, ({ many, one }) => ({
  brand: one(brands, { fields: [products.brandId], references: [brands.id] }),
  categories: many(productCategories),
  images: many(productImages),
  identifiers: many(productIdentifiers),
  attributes: many(productAttributes),
  changes: many(productChangeLog),
}));

export const brandRelations = relations(brands, ({ many }) => ({ products: many(products) }));

export const categoryRelations = relations(categories, ({ many }) => ({
  products: many(productCategories),
}));

export const productCategoryRelations = relations(
  productCategories,
  ({ one }) => ({
    product: one(products, {
      fields: [productCategories.productId],
      references: [products.id],
    }),
    category: one(categories, {
      fields: [productCategories.categoryId],
      references: [categories.id],
    }),
  }),
);

export const productImageRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const productIdentifierRelations = relations(
  productIdentifiers,
  ({ one }) => ({
    product: one(products, {
      fields: [productIdentifiers.productId],
      references: [products.id],
    }),
  }),
);

export const productAttributeRelations = relations(
  productAttributes,
  ({ one }) => ({
    product: one(products, {
      fields: [productAttributes.productId],
      references: [products.id],
    }),
  }),
);

export const productChangeLogRelations = relations(
  productChangeLog,
  ({ one }) => ({
    product: one(products, {
      fields: [productChangeLog.productId],
      references: [products.id],
    }),
    changedBy: one(user, {
      fields: [productChangeLog.changedByUserId],
      references: [user.id],
    }),
  }),
);

// ─── Cotizaciones ────────────────────────────────────────────

const quoteStatusList = sql.raw(QUOTE_STATUSES.map((status) => `'${status}'`).join(", "));
const quoteDecisionSourceList = sql.raw(QUOTE_DECISION_SOURCES.map((source) => `'${source}'`).join(", "));

export const quotes = pgTable(
  "quotes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // Consecutivo legible (se muestra como COT-0001). Lo asigna PostgreSQL, nunca el código.
    number: integer("number").generatedAlwaysAsIdentity().notNull(),
    // Código secreto del link que se envía al cliente. Largo y aleatorio para que no se pueda adivinar.
    publicToken: varchar("public_token", { length: 64 }).notNull(),
    status: varchar("status", { length: 20 }).$type<QuoteStatus>().default("pending").notNull(),
    customerName: varchar("customer_name", { length: 200 }).notNull(),
    customerDocument: varchar("customer_document", { length: 40 }),
    customerEmail: varchar("customer_email", { length: 200 }),
    customerPhone: varchar("customer_phone", { length: 40 }),
    currency: varchar("currency", { length: 3 })
      .notNull()
      .references(() => currencies.code, { onUpdate: "cascade", onDelete: "restrict" }),
    // Suma de las líneas. Se recalcula en el servidor cada vez que se guardan los ítems.
    total: numeric("total", { precision: 14, scale: 2 }).default("0").notNull(),
    notes: text("notes"),
    // Después de esta fecha el cliente ya no ve precios ni puede aceptar.
    validUntil: timestamp("valid_until", { withTimezone: true }).notNull(),
    rejectionReason: text("rejection_reason"),
    decisionSource: varchar("decision_source", { length: 20 }).$type<QuoteDecisionSource>(),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    // Solo se llena cuando decide alguien del equipo; si acepta el cliente queda vacío.
    decidedByUserId: text("decided_by_user_id").references(() => user.id, { onDelete: "set null" }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("quotes_number_unique").on(table.number),
    uniqueIndex("quotes_public_token_unique").on(table.publicToken),
    index("quotes_status_created_idx").on(table.status, table.createdAt),
    check("quotes_status_valid", sql`${table.status} in (${quoteStatusList})`),
    check("quotes_decision_source_valid", sql`${table.decisionSource} is null or ${table.decisionSource} in (${quoteDecisionSourceList})`),
    check("quotes_total_nonnegative", sql`${table.total} >= 0`),
    // Aceptada o rechazada ⇔ tiene fecha y origen de la decisión.
    check("quotes_decision_pair", sql`(${table.status} = 'pending') = (${table.decidedAt} is null)`),
    check("quotes_decision_source_pair", sql`(${table.decidedAt} is null) = (${table.decisionSource} is null)`),
    // El cliente solo puede aceptar desde su link; rechazar lo hace el equipo.
    check("quotes_customer_only_accepts", sql`${table.decisionSource} is distinct from 'customer' or ${table.status} = 'accepted'`),
    // Solo una cotización rechazada puede tener motivo de rechazo.
    check("quotes_rejection_reason_only_rejected", sql`${table.rejectionReason} is null or ${table.status} = 'rejected'`),
  ],
);

export const quoteItems = pgTable(
  "quote_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    // Si el producto se borra, la línea se conserva gracias a la copia de abajo.
    productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
    // Copia ("snapshot") del producto al momento de cotizar: si luego cambia, la cotización no.
    productSku: varchar("product_sku", { length: 80 }).notNull(),
    productName: varchar("product_name", { length: 200 }).notNull(),
    quantity: integer("quantity").notNull(),
    unitPrice: numeric("unit_price", { precision: 14, scale: 2 }).notNull(),
    lineTotal: numeric("line_total", { precision: 14, scale: 2 }).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (table) => [
    index("quote_items_quote_id_idx").on(table.quoteId),
    check("quote_items_quantity_positive", sql`${table.quantity} > 0`),
    check("quote_items_unit_price_nonnegative", sql`${table.unitPrice} >= 0`),
    check("quote_items_line_total_matches", sql`${table.lineTotal} = ${table.quantity} * ${table.unitPrice}`),
  ],
);

export const quoteRelations = relations(quotes, ({ many, one }) => ({
  items: many(quoteItems),
  currencyRef: one(currencies, { fields: [quotes.currency], references: [currencies.code] }),
}));

export const quoteItemRelations = relations(quoteItems, ({ one }) => ({
  quote: one(quotes, { fields: [quoteItems.quoteId], references: [quotes.id] }),
  product: one(products, { fields: [quoteItems.productId], references: [products.id] }),
}));

/** Solicitud del visitante: conserva el contenido antes de continuar por WhatsApp. */
export const quoteRequests = pgTable("quote_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  number: integer("number").generatedAlwaysAsIdentity().notNull(),
  submissionId: uuid("submission_id").notNull().unique(),
  customerName: varchar("customer_name", { length: 200 }).notNull(),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  customerPhone: varchar("customer_phone", { length: 40 }).notNull(),
  destination: varchar("destination", { length: 20 }).notNull(),
  needsIdentification: boolean("needs_identification").notNull(),
  machineBrand: varchar("machine_brand", { length: 200 }),
  machineModel: varchar("machine_model", { length: 200 }),
  reference: varchar("reference", { length: 200 }),
  description: text("description"),
  items: jsonb("items").$type<{ productId: string; name: string; sku: string; quantity: number }[]>().notNull(),
  photos: jsonb("photos").$type<{ url: string; storageKey: string }[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("quote_requests_phone_created_idx").on(table.customerPhone, table.createdAt)]);
/** Roles del equipo interno; el administrador principal conserva su rol fijo. */
export const administrativeRoles = pgTable("administrative_roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  permissions: jsonb("permissions").$type<string[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("administrative_roles_name_unique").on(sql`lower(trim(${table.name}))`)]);

/** Alta previa a la activación: nunca conserva el token de invitación en claro. */
export const administrativeMembers = pgTable("administrative_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 200 }).notNull(),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  phone: varchar("phone", { length: 40 }),
  email: varchar("email", { length: 200 }).notNull().unique(),
  roleId: uuid("role_id").notNull().references(() => administrativeRoles.id, { onDelete: "restrict" }),
  userId: text("user_id").unique().references(() => user.id, { onDelete: "restrict" }),
  status: varchar("status", { length: 16 }).$type<"pending" | "active" | "blocked">().notNull().default("pending"),
  invitationHash: text("invitation_hash").unique(),
  invitationExpiresAt: timestamp("invitation_expires_at", { withTimezone: true }),
  lastSentAt: timestamp("last_sent_at", { withTimezone: true }),
  createdBy: text("created_by").notNull().references(() => user.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  activatedAt: timestamp("activated_at", { withTimezone: true }),
});
