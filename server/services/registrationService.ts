import { storage } from '../storage';
import { emailService } from './emailService';
import type { Registration, ComplianceStatus, User, InsertRegistration } from '@shared/schema';

interface RegistrationDocument {
  type: 'ss4' | 'certificate' | 'power_of_attorney' | 'tax_application' | 'other';
  name: string;
  url?: string;
  generatedAt?: Date;
  submittedAt?: Date;
}

interface StateRegistrationRequirements {
  state: string;
  requiredDocuments: string[];
  registrationUrl: string;
  processingTime: string; // e.g., "2-4 weeks"
  fee: number;
  notes?: string;
}

class RegistrationService {
  // State-specific registration requirements
  private stateRequirements: Record<string, StateRegistrationRequirements> = {
    CA: {
      state: 'CA',
      requiredDocuments: ['Certificate of Authority', 'Power of Attorney', 'Tax Registration Application'],
      registrationUrl: 'https://www.cdtfa.ca.gov/services/permits-licenses.htm',
      processingTime: '2-4 weeks',
      fee: 0,
      notes: 'California requires registration through CDTFA portal',
    },
    NY: {
      state: 'NY',
      requiredDocuments: ['Form DTF-17', 'Certificate of Authority', 'Power of Attorney'],
      registrationUrl: 'https://www.tax.ny.gov/online/',
      processingTime: '3-5 weeks',
      fee: 0,
      notes: 'New York requires Form DTF-17 for sales tax registration',
    },
    TX: {
      state: 'TX',
      requiredDocuments: ['Form AP-201', 'Texas Franchise Tax Account'],
      registrationUrl: 'https://comptroller.texas.gov/taxes/sales/',
      processingTime: '2-3 weeks',
      fee: 0,
      notes: 'Texas registration through Comptroller website',
    },
    FL: {
      state: 'FL',
      requiredDocuments: ['Form DR-1', 'Certificate of Registration'],
      registrationUrl: 'https://floridarevenue.com/taxes/businesses/',
      processingTime: '1-2 weeks',
      fee: 5,
      notes: 'Florida charges a $5 registration fee',
    },
  };

  async initiateRegistration(
    userId: string,
    state: string
  ): Promise<Registration> {
    // Check if registration already exists
    const existingRegistrations = await storage.getRegistrationsByUser(userId);
    const existing = existingRegistrations.find(r => r.state === state);
    
    if (existing) {
      throw new Error(`Registration already exists for ${state}`);
    }

    // Create new registration
    const registration = await storage.createRegistration({
      userId,
      state,
      status: 'in_progress',
      documentsSubmitted: [],
      notes: `Registration initiated on ${new Date().toLocaleDateString()}`,
    });

    // Update compliance status to reflect registration in progress
    await storage.upsertComplianceStatus({
      userId,
      state,
      hasNexus: true,
      isRegistered: false,
      currentRevenue: '0', // Keep existing revenue
      transactionCount: 0, // Keep existing count
    });

    // Send notification email
    const user = await storage.getUser(userId);
    if (user?.email) {
      await emailService.sendRegistrationInitiated({
        to: user.email,
        userName: `${user.firstName} ${user.lastName}`,
        state,
        requirements: this.stateRequirements[state],
      });
    }

    return registration;
  }

  async updateRegistrationStatus(
    id: number,
    userId: string,
    status: Registration['status'],
    updates?: Partial<InsertRegistration>
  ): Promise<Registration | undefined> {
    const registration = await storage.updateRegistration(id, userId, {
      status,
      ...updates,
    });

    if (!registration) {
      throw new Error('Registration not found');
    }

    // If approved, update compliance status
    if (status === 'approved' && registration) {
      await storage.upsertComplianceStatus({
        userId,
        state: registration.state,
        hasNexus: true,
        isRegistered: true,
        currentRevenue: '0', // Keep existing
        transactionCount: 0, // Keep existing
      });

      // Send confirmation email
      const user = await storage.getUser(userId);
      if (user?.email) {
        await emailService.sendRegistrationApproved({
          to: user.email,
          userName: `${user.firstName} ${user.lastName}`,
          state: registration.state,
          registrationNumber: registration.registrationNumber || '',
        });
      }
    }

    return registration;
  }

  async generateRegistrationDocuments(
    userId: string,
    state: string
  ): Promise<RegistrationDocument[]> {
    const requirements = this.stateRequirements[state];
    if (!requirements) {
      throw new Error(`No registration requirements found for ${state}`);
    }

    const user = await storage.getUser(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Generate documents based on state requirements
    const documents: RegistrationDocument[] = [];

    // SS-4 Federal EIN application (common for all states)
    documents.push({
      type: 'ss4',
      name: 'SS-4 Federal EIN Application',
      generatedAt: new Date(),
    });

    // State-specific documents
    requirements.requiredDocuments.forEach(docName => {
      documents.push({
        type: this.getDocumentType(docName),
        name: docName,
        generatedAt: new Date(),
      });
    });

    return documents;
  }

  async submitRegistrationDocuments(
    registrationId: number,
    userId: string,
    documents: RegistrationDocument[]
  ): Promise<Registration | undefined> {
    const submittedDocs = documents.map(doc => ({
      ...doc,
      submittedAt: new Date(),
    }));

    const registration = await storage.updateRegistration(
      registrationId,
      userId,
      {
        status: 'documents_submitted',
        documentsSubmitted: submittedDocs as any,
      }
    );

    // Send confirmation email
    if (registration) {
      const user = await storage.getUser(userId);
      if (user?.email) {
        await emailService.sendDocumentsSubmitted({
          to: user.email,
          userName: `${user.firstName} ${user.lastName}`,
          state: registration.state,
          documentCount: documents.length,
        });
      }
    }

    return registration;
  }

  getRegistrationRequirements(state: string): StateRegistrationRequirements | undefined {
    return this.stateRequirements[state];
  }

  getAllRegistrationRequirements(): StateRegistrationRequirements[] {
    return Object.values(this.stateRequirements);
  }

  async checkRegistrationDeadlines(userId: string): Promise<void> {
    const complianceStatuses = await storage.getComplianceStatusByUser(userId);
    const registrations = await storage.getRegistrationsByUser(userId);
    
    for (const status of complianceStatuses) {
      if (status.hasNexus && !status.isRegistered) {
        const registration = registrations.find(r => r.state === status.state);
        
        if (!registration || registration.status === 'not_started') {
          // Create alert for pending registration
          await storage.createAlert({
            userId,
            type: 'registration_reminder',
            state: status.state,
            title: `Registration Required in ${status.state}`,
            message: `You have triggered nexus in ${status.state} but have not started registration. Please initiate the registration process to avoid penalties.`,
            priority: 'high',
          });
        } else if (registration.status === 'in_progress') {
          // Check if it's been too long
          const daysSinceCreated = registration.createdAt ? Math.floor(
            (Date.now() - new Date(registration.createdAt).getTime()) / (1000 * 60 * 60 * 24)
          ) : 0;
          
          if (daysSinceCreated > 30) {
            await storage.createAlert({
              userId,
              type: 'registration_reminder',
              state: status.state,
              title: `Complete Registration in ${status.state}`,
              message: `Your registration in ${status.state} has been pending for ${daysSinceCreated} days. Please complete the process to avoid compliance issues.`,
              priority: 'critical',
            });
          }
        }
      }
    }
  }

  private getDocumentType(docName: string): RegistrationDocument['type'] {
    if (docName.toLowerCase().includes('ss4')) return 'ss4';
    if (docName.toLowerCase().includes('certificate')) return 'certificate';
    if (docName.toLowerCase().includes('power of attorney')) return 'power_of_attorney';
    if (docName.toLowerCase().includes('application')) return 'tax_application';
    return 'other';
  }
}

export const registrationService = new RegistrationService();
export type { RegistrationDocument, StateRegistrationRequirements };