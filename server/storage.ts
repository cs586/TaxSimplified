import {
  users,
  nexusRules,
  complianceStatus,
  invoices,
  alerts,
  registrations,
  type User,
  type UpsertUser,
  type NexusRule,
  type InsertNexusRule,
  type ComplianceStatus,
  type InsertComplianceStatus,
  type Invoice,
  type InsertInvoice,
  type Alert,
  type InsertAlert,
  type Registration,
  type InsertRegistration,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser & { id?: string }): Promise<User>;
  updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User>;
  
  // Nexus rules operations
  getNexusRules(): Promise<NexusRule[]>;
  createNexusRule(rule: InsertNexusRule): Promise<NexusRule>;
  
  // Compliance status operations
  getComplianceStatusByUser(userId: string): Promise<ComplianceStatus[]>;
  upsertComplianceStatus(status: InsertComplianceStatus): Promise<ComplianceStatus>;
  
  // Invoice operations
  getInvoicesByUser(userId: string): Promise<Invoice[]>;
  getInvoice(id: string): Promise<Invoice | undefined>;
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  updateInvoice(id: string, updates: Partial<InsertInvoice>): Promise<Invoice>;
  
  // Analytics
  getUserStats(userId: string): Promise<{
    totalRevenue: number;
    nexusStates: number;
    taxCollected: number;
    invoiceCount: number;
  }>;
  
  // Alert operations
  getAlertsByUser(userId: string): Promise<Alert[]>;
  createAlert(alert: InsertAlert): Promise<Alert>;
  markAlertRead(id: number, userId: string): Promise<Alert | undefined>;
  dismissAlert(id: number, userId: string): Promise<Alert | undefined>;
  getUnreadAlertCount(userId: string): Promise<number>;
  markAlertEmailSent(id: number): Promise<void>;
  
  // Registration workflow operations
  getRegistrationsByUser(userId: string): Promise<Registration[]>;
  getRegistration(id: number): Promise<Registration | undefined>;
  createRegistration(registration: InsertRegistration): Promise<Registration>;
  updateRegistration(id: number, userId: string, updates: Partial<InsertRegistration>): Promise<Registration | undefined>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser & { id?: string }): Promise<User> {
    const { id, ...restData } = userData;
    const dataToInsert = id ? { id, ...restData } : restData;
    
    const [user] = await db
      .insert(users)
      .values(dataToInsert as any)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...restData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        stripeCustomerId,
        stripeSubscriptionId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Nexus rules operations
  async getNexusRules(): Promise<NexusRule[]> {
    return await db.select().from(nexusRules);
  }

  async createNexusRule(rule: InsertNexusRule): Promise<NexusRule> {
    const [nexusRule] = await db.insert(nexusRules).values(rule).returning();
    return nexusRule;
  }

  // Compliance status operations
  async getComplianceStatusByUser(userId: string): Promise<ComplianceStatus[]> {
    return await db
      .select()
      .from(complianceStatus)
      .where(eq(complianceStatus.userId, userId));
  }

  async upsertComplianceStatus(status: InsertComplianceStatus): Promise<ComplianceStatus> {
    const [complianceStatusRecord] = await db
      .insert(complianceStatus)
      .values(status)
      .onConflictDoUpdate({
        target: [complianceStatus.userId, complianceStatus.state],
        set: {
          ...status,
          updatedAt: new Date(),
        },
      })
      .returning();
    return complianceStatusRecord;
  }

  // Invoice operations
  async getInvoicesByUser(userId: string): Promise<Invoice[]> {
    return await db
      .select()
      .from(invoices)
      .where(eq(invoices.userId, userId))
      .orderBy(sql`${invoices.createdAt} DESC`);
  }

  async getInvoice(id: string): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice;
  }

  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [newInvoice] = await db.insert(invoices).values(invoice).returning();
    return newInvoice;
  }

  async updateInvoice(id: string, updates: Partial<InsertInvoice>): Promise<Invoice> {
    const [updatedInvoice] = await db
      .update(invoices)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(invoices.id, id))
      .returning();
    return updatedInvoice;
  }

  // Analytics
  async getUserStats(userId: string): Promise<{
    totalRevenue: number;
    nexusStates: number;
    taxCollected: number;
    invoiceCount: number;
  }> {
    const userInvoices = await this.getInvoicesByUser(userId);
    const userCompliance = await this.getComplianceStatusByUser(userId);

    const totalRevenue = userInvoices.reduce((sum, invoice) => sum + parseFloat(invoice.subtotal), 0);
    const taxCollected = userInvoices.reduce((sum, invoice) => sum + parseFloat(invoice.tax), 0);
    const nexusStates = userCompliance.filter(status => status.hasNexus).length;
    const invoiceCount = userInvoices.length;

    return {
      totalRevenue,
      nexusStates,
      taxCollected,
      invoiceCount,
    };
  }

  // Alert operations
  async getAlertsByUser(userId: string): Promise<Alert[]> {
    return await db
      .select()
      .from(alerts)
      .where(eq(alerts.userId, userId))
      .orderBy(sql`${alerts.createdAt} DESC`);
  }

  async createAlert(alert: InsertAlert): Promise<Alert> {
    const [newAlert] = await db.insert(alerts).values(alert).returning();
    return newAlert;
  }

  async markAlertRead(id: number, userId: string): Promise<Alert | undefined> {
    const [updatedAlert] = await db
      .update(alerts)
      .set({ isRead: true })
      .where(and(eq(alerts.id, id), eq(alerts.userId, userId)))
      .returning();
    return updatedAlert;
  }

  async dismissAlert(id: number, userId: string): Promise<Alert | undefined> {
    const [dismissedAlert] = await db
      .update(alerts)
      .set({ isDismissed: true })
      .where(and(eq(alerts.id, id), eq(alerts.userId, userId)))
      .returning();
    return dismissedAlert;
  }

  async getUnreadAlertCount(userId: string): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(alerts)
      .where(
        and(
          eq(alerts.userId, userId),
          eq(alerts.isRead, false),
          eq(alerts.isDismissed, false)
        )
      );
    return result[0]?.count || 0;
  }

  async markAlertEmailSent(id: number): Promise<void> {
    await db
      .update(alerts)
      .set({ emailSent: true })
      .where(eq(alerts.id, id));
  }

  // Registration workflow operations
  async getRegistrationsByUser(userId: string): Promise<Registration[]> {
    return await db
      .select()
      .from(registrations)
      .where(eq(registrations.userId, userId))
      .orderBy(sql`${registrations.createdAt} DESC`);
  }

  async getRegistration(id: number): Promise<Registration | undefined> {
    const [registration] = await db
      .select()
      .from(registrations)
      .where(eq(registrations.id, id));
    return registration;
  }

  async createRegistration(registration: InsertRegistration): Promise<Registration> {
    const [newRegistration] = await db
      .insert(registrations)
      .values(registration)
      .returning();
    return newRegistration;
  }

  async updateRegistration(
    id: number, 
    userId: string, 
    updates: Partial<InsertRegistration>
  ): Promise<Registration | undefined> {
    const [updatedRegistration] = await db
      .update(registrations)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(eq(registrations.id, id), eq(registrations.userId, userId)))
      .returning();
    return updatedRegistration;
  }
}

export const storage = new DatabaseStorage();
