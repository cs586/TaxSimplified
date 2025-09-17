import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { taxService } from "./services/taxService";
import { stripeService } from "./services/stripeService";
import { monitoringService } from "./services/monitoringService";
import { registrationService } from "./services/registrationService";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";

// Validation schemas
const onboardingSchema = z.object({
  companyName: z.string().min(1),
  businessType: z.string(),
  businessAddress: z.string(),
  foundedYear: z.number().min(1900).max(new Date().getFullYear()),
  employeeCount: z.string(),
  historicalRevenue: z.array(z.object({
    state: z.string().length(2),
    revenue: z.number().min(0),
    transactions: z.number().min(0),
  })),
});

const taxCalculationSchema = z.object({
  customerAddress: z.object({
    state: z.string().length(2),
    zip: z.string(),
    city: z.string().optional(),
    street: z.string().optional(),
  }),
  lineItems: z.array(z.object({
    id: z.string(),
    description: z.string(),
    quantity: z.number().min(1),
    unitPrice: z.number().min(0),
    taxCode: z.string().optional(),
  })),
  businessAddress: z.object({
    state: z.string().length(2),
    zip: z.string(),
    city: z.string().optional(),
    street: z.string().optional(),
  }),
});

const invoiceCreateSchema = z.object({
  customerData: z.object({
    name: z.string().min(1),
    email: z.string().email(),
    address: z.object({
      street: z.string(),
      city: z.string(),
      state: z.string().length(2),
      zip: z.string(),
      country: z.string().default('US'),
    }),
  }),
  lineItems: z.array(z.object({
    id: z.string(),
    description: z.string(),
    quantity: z.number().min(1),
    unitPrice: z.number().min(0),
    discount: z.number().min(0).default(0),
  })),
  businessAddress: z.object({
    street: z.string(),
    city: z.string(),
    state: z.string().length(2),
    zip: z.string(),
  }),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Initialize default nexus rules if they don't exist
  await initializeNexusRules();

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Onboarding routes
  app.post('/api/onboarding/initial-assessment', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = onboardingSchema.parse(req.body);

      // Update user company information
      await storage.upsertUser({
        id: userId,
        email: req.user.claims.email,
        firstName: req.user.claims.first_name,
        lastName: req.user.claims.last_name,
        profileImageUrl: req.user.claims.profile_image_url,
        companyName: validatedData.companyName,
      });

      // Process historical revenue and determine nexus status
      const nexusRules = await storage.getNexusRules();
      const complianceUpdates = [];

      for (const revenue of validatedData.historicalRevenue) {
        const rule = nexusRules.find(r => r.state === revenue.state);
        if (rule) {
          const hasNexus = revenue.revenue >= rule.economicThreshold || 
                          revenue.transactions >= rule.transactionThreshold;

          complianceUpdates.push({
            userId,
            state: revenue.state,
            hasNexus,
            isRegistered: false,
            currentRevenue: revenue.revenue.toString(),
            transactionCount: revenue.transactions,
          });
        }
      }

      // Update compliance status for all provided states
      for (const update of complianceUpdates) {
        await storage.upsertComplianceStatus(update);
      }

      // Get updated compliance status
      const complianceStatus = await storage.getComplianceStatusByUser(userId);
      
      res.json({
        message: "Initial assessment completed",
        complianceStatus,
      });

    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      console.error("Onboarding error:", error);
      res.status(500).json({ message: "Failed to process onboarding" });
    }
  });

  // Compliance routes
  app.get('/api/compliance/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const complianceStatus = await storage.getComplianceStatusByUser(userId);
      res.json(complianceStatus);
    } catch (error) {
      console.error("Error fetching compliance status:", error);
      res.status(500).json({ message: "Failed to fetch compliance status" });
    }
  });

  // Tax calculation routes
  app.post('/api/invoices/calculate-tax', isAuthenticated, async (req: any, res) => {
    try {
      const validatedData = taxCalculationSchema.parse(req.body);
      
      const subtotal = validatedData.lineItems.reduce((sum, item) => 
        sum + (item.quantity * item.unitPrice), 0
      );

      const taxParams = {
        from_country: 'US',
        from_state: validatedData.businessAddress.state,
        from_zip: validatedData.businessAddress.zip,
        from_city: validatedData.businessAddress.city,
        from_street: validatedData.businessAddress.street,
        to_country: 'US',
        to_state: validatedData.customerAddress.state,
        to_zip: validatedData.customerAddress.zip,
        to_city: validatedData.customerAddress.city,
        to_street: validatedData.customerAddress.street,
        amount: subtotal,
        shipping: 0,
        line_items: validatedData.lineItems.map(item => ({
          id: item.id,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          product_tax_code: item.taxCode,
          discount: 0,
        })),
      };

      const taxResult = await taxService.calculateTax(taxParams);
      
      res.json({
        subtotal,
        tax: 'amount_to_collect' in taxResult ? taxResult.amount_to_collect : taxResult.tax.amount_to_collect,
        total: subtotal + ('amount_to_collect' in taxResult ? taxResult.amount_to_collect : taxResult.tax.amount_to_collect),
        taxRate: 'rate' in taxResult ? taxResult.rate : taxResult.tax.rate,
        hasNexus: 'has_nexus' in taxResult ? taxResult.has_nexus : taxResult.tax.has_nexus,
        breakdown: 'breakdown' in taxResult ? taxResult.breakdown : taxResult.tax.breakdown,
      });

    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      console.error("Tax calculation error:", error);
      res.status(500).json({ message: "Failed to calculate tax" });
    }
  });

  // Invoice routes
  app.post('/api/invoices/create', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user || user.subscriptionTier === 'free') {
        return res.status(403).json({ 
          message: "Invoice creation requires Pro subscription",
          requiresUpgrade: true 
        });
      }

      const validatedData = invoiceCreateSchema.parse(req.body);
      
      // Calculate tax first
      const subtotal = validatedData.lineItems.reduce((sum, item) => 
        sum + (item.quantity * item.unitPrice) - item.discount, 0
      );

      const taxParams = {
        from_country: 'US',
        from_state: validatedData.businessAddress.state,
        from_zip: validatedData.businessAddress.zip,
        from_city: validatedData.businessAddress.city,
        from_street: validatedData.businessAddress.street,
        to_country: 'US',
        to_state: validatedData.customerData.address.state,
        to_zip: validatedData.customerData.address.zip,
        to_city: validatedData.customerData.address.city,
        to_street: validatedData.customerData.address.street,
        amount: subtotal,
        shipping: 0,
        line_items: validatedData.lineItems.map(item => ({
          id: item.id,
          quantity: item.quantity,
          unit_price: item.unitPrice,
          discount: item.discount,
        })),
      };

      const taxResult = await taxService.calculateTax(taxParams);
      const taxAmount = 'amount_to_collect' in taxResult ? taxResult.amount_to_collect : taxResult.tax.amount_to_collect;
      
      // Generate invoice number
      const invoiceCount = await storage.getInvoicesByUser(userId);
      const invoiceNumber = `INV-${String(invoiceCount.length + 1).padStart(3, '0')}`;

      const invoice = await storage.createInvoice({
        userId,
        invoiceNumber,
        customerData: validatedData.customerData,
        lineItems: validatedData.lineItems,
        subtotal: subtotal.toString(),
        tax: taxAmount.toString(),
        total: (subtotal + taxAmount).toString(),
        status: 'draft',
      });

      // Update compliance tracking and check for nexus alerts
      const alerts = await monitoringService.updateComplianceFromInvoice(
        userId,
        validatedData.customerData.address.state,
        subtotal + taxAmount
      );
      
      if (alerts.length > 0) {
        await monitoringService.processAlerts(alerts);
      }

      res.json(invoice);

    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: fromZodError(error).toString() });
      }
      console.error("Invoice creation error:", error);
      res.status(500).json({ message: "Failed to create invoice" });
    }
  });

  app.get('/api/invoices', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const invoices = await storage.getInvoicesByUser(userId);
      res.json(invoices);
    } catch (error) {
      console.error("Error fetching invoices:", error);
      res.status(500).json({ message: "Failed to fetch invoices" });
    }
  });

  app.get('/api/invoices/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      const invoice = await storage.getInvoice(id);
      if (!invoice) {
        return res.status(404).json({ message: "Invoice not found" });
      }
      
      if (invoice.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(invoice);
    } catch (error) {
      console.error("Error fetching invoice:", error);
      res.status(500).json({ message: "Failed to fetch invoice" });
    }
  });

  // Dashboard stats
  app.get('/api/dashboard/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserStats(userId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Alert routes
  app.get('/api/alerts', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const alerts = await storage.getAlertsByUser(userId);
      res.json(alerts);
    } catch (error) {
      console.error("Error fetching alerts:", error);
      res.status(500).json({ message: "Failed to fetch alerts" });
    }
  });

  app.get('/api/alerts/unread-count', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const count = await storage.getUnreadAlertCount(userId);
      res.json({ count });
    } catch (error) {
      console.error("Error fetching unread alert count:", error);
      res.status(500).json({ message: "Failed to fetch unread alert count" });
    }
  });

  app.patch('/api/alerts/:id/read', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const alert = await storage.markAlertRead(parseInt(id), userId);
      
      if (!alert) {
        return res.status(404).json({ message: "Alert not found" });
      }
      
      res.json(alert);
    } catch (error) {
      console.error("Error marking alert as read:", error);
      res.status(500).json({ message: "Failed to mark alert as read" });
    }
  });

  app.patch('/api/alerts/:id/dismiss', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const alert = await storage.dismissAlert(parseInt(id), userId);
      
      if (!alert) {
        return res.status(404).json({ message: "Alert not found" });
      }
      
      res.json(alert);
    } catch (error) {
      console.error("Error dismissing alert:", error);
      res.status(500).json({ message: "Failed to dismiss alert" });
    }
  });

  // Trigger manual nexus check (for testing or manual updates)
  app.post('/api/monitoring/check-thresholds', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const alerts = await monitoringService.checkNexusThresholds(userId);
      
      if (alerts.length > 0) {
        await monitoringService.processAlerts(alerts);
      }
      
      res.json({ 
        message: "Threshold check completed",
        alertsGenerated: alerts.length 
      });
    } catch (error) {
      console.error("Error checking thresholds:", error);
      res.status(500).json({ message: "Failed to check thresholds" });
    }
  });

  // Registration workflow routes
  app.get('/api/registrations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const registrations = await storage.getRegistrationsByUser(userId);
      res.json(registrations);
    } catch (error) {
      console.error("Error fetching registrations:", error);
      res.status(500).json({ message: "Failed to fetch registrations" });
    }
  });

  app.get('/api/registrations/requirements', isAuthenticated, async (req: any, res) => {
    try {
      const { state } = req.query;
      
      if (state && typeof state === 'string') {
        const requirements = registrationService.getRegistrationRequirements(state);
        if (!requirements) {
          return res.status(404).json({ message: "Requirements not found for state" });
        }
        res.json(requirements);
      } else {
        const allRequirements = registrationService.getAllRegistrationRequirements();
        res.json(allRequirements);
      }
    } catch (error) {
      console.error("Error fetching registration requirements:", error);
      res.status(500).json({ message: "Failed to fetch registration requirements" });
    }
  });

  app.post('/api/registrations/initiate', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { state } = req.body;
      
      if (!state) {
        return res.status(400).json({ message: "State is required" });
      }
      
      const registration = await registrationService.initiateRegistration(userId, state);
      res.json(registration);
    } catch (error: any) {
      console.error("Error initiating registration:", error);
      if (error.message?.includes('already exists')) {
        res.status(409).json({ message: error.message });
      } else {
        res.status(500).json({ message: "Failed to initiate registration" });
      }
    }
  });

  app.patch('/api/registrations/:id/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const { status, ...updates } = req.body;
      
      if (!status) {
        return res.status(400).json({ message: "Status is required" });
      }
      
      const registration = await registrationService.updateRegistrationStatus(
        parseInt(id),
        userId,
        status,
        updates
      );
      
      if (!registration) {
        return res.status(404).json({ message: "Registration not found" });
      }
      
      res.json(registration);
    } catch (error) {
      console.error("Error updating registration status:", error);
      res.status(500).json({ message: "Failed to update registration status" });
    }
  });

  app.post('/api/registrations/:id/documents', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const { documents } = req.body;
      
      if (!documents || !Array.isArray(documents)) {
        return res.status(400).json({ message: "Documents array is required" });
      }
      
      const registration = await registrationService.submitRegistrationDocuments(
        parseInt(id),
        userId,
        documents
      );
      
      if (!registration) {
        return res.status(404).json({ message: "Registration not found" });
      }
      
      res.json(registration);
    } catch (error) {
      console.error("Error submitting documents:", error);
      res.status(500).json({ message: "Failed to submit documents" });
    }
  });

  // Stripe billing routes (only if Stripe is configured)
  if (stripeService.isConfigured()) {
    app.post('/api/billing/create-checkout-session', isAuthenticated, async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const user = await storage.getUser(userId);
        
        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }

        let customerId = user.stripeCustomerId;
        
        if (!customerId && user.email) {
          const customer = await stripeService.createCustomer(user.email, user.companyName || undefined);
          customerId = customer.id;
          await storage.updateUserStripeInfo(userId, customerId);
        }

        const session = await stripeService.createCheckoutSession({
          customerId: customerId || undefined,
          successUrl: `${req.protocol}://${req.get('host')}/dashboard?upgrade=success`,
          cancelUrl: `${req.protocol}://${req.get('host')}/dashboard?upgrade=cancelled`,
        });

        res.json({ url: session.url });

      } catch (error) {
        console.error("Stripe checkout error:", error);
        res.status(500).json({ message: "Failed to create checkout session" });
      }
    });

    app.post('/api/webhooks/stripe', async (req, res) => {
      try {
        const signature = req.headers['stripe-signature'] as string;
        const event = await stripeService.constructWebhookEvent(req.body, signature);

        switch (event.type) {
          case 'customer.subscription.created':
          case 'customer.subscription.updated':
            const subscription = event.data.object as any;
            const customerId = subscription.customer;
            
            // Find user by stripe customer ID and update subscription
            const users = await storage.getUser(''); // This would need a method to find by stripe customer ID
            // Implementation would require additional storage method
            break;

          case 'customer.subscription.deleted':
            // Handle subscription cancellation
            break;
        }

        res.json({ received: true });
      } catch (error) {
        console.error("Stripe webhook error:", error);
        res.status(400).json({ message: "Webhook error" });
      }
    });
  }

  const httpServer = createServer(app);
  return httpServer;
}

async function initializeNexusRules() {
  const existingRules = await storage.getNexusRules();
  
  if (existingRules.length === 0) {
    // Initialize with common state thresholds
    const defaultRules = [
      { state: 'CA', economicThreshold: 100000, transactionThreshold: 200 },
      { state: 'NY', economicThreshold: 100000, transactionThreshold: 100 },
      { state: 'TX', economicThreshold: 100000, transactionThreshold: 0 },
      { state: 'FL', economicThreshold: 100000, transactionThreshold: 0 },
      { state: 'WA', economicThreshold: 100000, transactionThreshold: 0 },
      { state: 'IL', economicThreshold: 100000, transactionThreshold: 200 },
      { state: 'OH', economicThreshold: 100000, transactionThreshold: 200 },
      { state: 'PA', economicThreshold: 100000, transactionThreshold: 0 },
      { state: 'MI', economicThreshold: 100000, transactionThreshold: 200 },
      { state: 'NV', economicThreshold: 100000, transactionThreshold: 200 },
    ];

    for (const rule of defaultRules) {
      await storage.createNexusRule(rule);
    }
  }
}
