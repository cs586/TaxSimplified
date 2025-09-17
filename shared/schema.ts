import { sql } from 'drizzle-orm';
import {
  boolean,
  decimal,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Subscription tier enum
export const subscriptionTierEnum = pgEnum('subscription_tier', ['free', 'pro', 'white-glove']);

// Users table (required for Replit Auth + extended for tax platform)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  companyName: varchar("company_name"),
  subscriptionTier: subscriptionTierEnum("subscription_tier").default('free'),
  stripeCustomerId: varchar("stripe_customer_id").unique(),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Nexus rules table
export const nexusRules = pgTable("nexus_rules", {
  id: serial("id").primaryKey(),
  state: varchar("state", { length: 2 }).notNull(),
  economicThreshold: integer("economic_threshold").notNull(),
  transactionThreshold: integer("transaction_threshold").notNull(),
});

// Compliance status table
export const complianceStatus = pgTable("compliance_status", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  state: varchar("state", { length: 2 }).notNull(),
  hasNexus: boolean("has_nexus").default(false),
  isRegistered: boolean("is_registered").default(false),
  currentRevenue: decimal("current_revenue", { precision: 12, scale: 2 }).default('0'),
  transactionCount: integer("transaction_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Invoices table
export const invoices = pgTable("invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  invoiceNumber: varchar("invoice_number").notNull().unique(),
  customerData: jsonb("customer_data").notNull(),
  lineItems: jsonb("line_items").notNull(),
  subtotal: decimal("subtotal", { precision: 12, scale: 2 }).notNull(),
  tax: decimal("tax", { precision: 12, scale: 2 }).notNull(),
  total: decimal("total", { precision: 12, scale: 2 }).notNull(),
  status: varchar("status").default('draft'), // draft, sent, paid, cancelled
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Alert notification types enum
export const alertTypeEnum = pgEnum('alert_type', [
  'nexus_triggered', 
  'approaching_threshold', 
  'registration_reminder',
  'tax_filing_deadline',
  'compliance_update'
]);

// Alerts table for tracking notifications
export const alerts = pgTable("alerts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: alertTypeEnum("alert_type").notNull(),
  state: varchar("state", { length: 2 }),
  title: varchar("title").notNull(),
  message: varchar("message").notNull(),
  priority: varchar("priority").default('medium'), // low, medium, high, critical
  isRead: boolean("is_read").default(false),
  isDismissed: boolean("is_dismissed").default(false),
  emailSent: boolean("email_sent").default(false),
  metadata: jsonb("metadata"), // Additional data like thresholds, amounts, etc.
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  complianceStatuses: many(complianceStatus),
  invoices: many(invoices),
  alerts: many(alerts),
}));

export const complianceStatusRelations = relations(complianceStatus, ({ one }) => ({
  user: one(users, {
    fields: [complianceStatus.userId],
    references: [users.id],
  }),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  user: one(users, {
    fields: [invoices.userId],
    references: [users.id],
  }),
}));

export const alertsRelations = relations(alerts, ({ one }) => ({
  user: one(users, {
    fields: [alerts.userId],
    references: [users.id],
  }),
}));

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertNexusRuleSchema = createInsertSchema(nexusRules).omit({
  id: true,
});

export const insertComplianceStatusSchema = createInsertSchema(complianceStatus).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertNexusRule = z.infer<typeof insertNexusRuleSchema>;
export type NexusRule = typeof nexusRules.$inferSelect;
export type InsertComplianceStatus = z.infer<typeof insertComplianceStatusSchema>;
export type ComplianceStatus = typeof complianceStatus.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoices.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type Alert = typeof alerts.$inferSelect;
