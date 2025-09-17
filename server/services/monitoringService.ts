import { storage } from '../storage';
import { emailService } from './emailService';
import type { ComplianceStatus, NexusRule, User } from '@shared/schema';

interface NexusThresholdAlert {
  userId: string;
  state: string;
  type: 'nexus_triggered' | 'approaching_threshold';
  currentRevenue: number;
  threshold: number;
  percentageOfThreshold: number;
}

class MonitoringService {
  private alertThresholds = {
    warning: 75,    // Alert when revenue reaches 75% of threshold
    critical: 90,   // Critical alert at 90% of threshold
    nexus: 100,     // Nexus triggered at 100%
  };

  async checkNexusThresholds(userId?: string): Promise<NexusThresholdAlert[]> {
    const alerts: NexusThresholdAlert[] = [];
    
    // Get all nexus rules
    const nexusRules = await storage.getNexusRules();
    
    // Get compliance status for user(s)
    if (userId) {
      const complianceStatuses = await storage.getComplianceStatusByUser(userId);
      await this.evaluateThresholds(userId, complianceStatuses, nexusRules, alerts);
    } else {
      // Check all users (for scheduled monitoring)
      const allUsers = await this.getAllUsers();
      for (const user of allUsers) {
        const complianceStatuses = await storage.getComplianceStatusByUser(user.id);
        await this.evaluateThresholds(user.id, complianceStatuses, nexusRules, alerts);
      }
    }
    
    return alerts;
  }

  private async evaluateThresholds(
    userId: string,
    complianceStatuses: ComplianceStatus[],
    nexusRules: NexusRule[],
    alerts: NexusThresholdAlert[]
  ) {
    for (const status of complianceStatuses) {
      const rule = nexusRules.find(r => r.state === status.state);
      if (!rule) continue;
      
      const currentRevenue = parseFloat(status.currentRevenue);
      const economicThreshold = rule.economicThreshold;
      const transactionThreshold = rule.transactionThreshold || 0;
      
      // Check economic threshold
      const percentageOfThreshold = (currentRevenue / economicThreshold) * 100;
      
      // Check if nexus is triggered
      if (!status.hasNexus && (
        currentRevenue >= economicThreshold ||
        (transactionThreshold > 0 && (status.transactionCount || 0) >= transactionThreshold)
      )) {
        alerts.push({
          userId,
          state: status.state,
          type: 'nexus_triggered',
          currentRevenue,
          threshold: economicThreshold,
          percentageOfThreshold: 100,
        });
        
        // Update compliance status to reflect nexus
        await storage.upsertComplianceStatus({
          userId,
          state: status.state,
          hasNexus: true,
          isRegistered: status.isRegistered,
          currentRevenue: status.currentRevenue,
          transactionCount: status.transactionCount,
        });
      }
      // Check if approaching threshold
      else if (!status.hasNexus && percentageOfThreshold >= this.alertThresholds.warning) {
        alerts.push({
          userId,
          state: status.state,
          type: 'approaching_threshold',
          currentRevenue,
          threshold: economicThreshold,
          percentageOfThreshold,
        });
      }
    }
  }

  async processAlerts(alerts: NexusThresholdAlert[]): Promise<void> {
    for (const alert of alerts) {
      await this.createAndSendAlert(alert);
    }
  }

  private async createAndSendAlert(alert: NexusThresholdAlert): Promise<void> {
    const user = await storage.getUser(alert.userId);
    if (!user) return;
    
    // Check if similar alert was sent recently (within 24 hours)
    const existingAlerts = await storage.getAlertsByUser(alert.userId);
    const recentAlert = existingAlerts.find(a => 
      a.state === alert.state &&
      a.type === alert.type &&
      new Date(a.createdAt).getTime() > Date.now() - 24 * 60 * 60 * 1000
    );
    
    if (recentAlert) {
      console.log(`Skipping duplicate alert for user ${alert.userId} in ${alert.state}`);
      return;
    }
    
    // Create alert in database
    const title = alert.type === 'nexus_triggered'
      ? `Nexus Triggered in ${alert.state}`
      : `Approaching Nexus Threshold in ${alert.state}`;
    
    const message = alert.type === 'nexus_triggered'
      ? `Your sales in ${alert.state} have reached $${alert.currentRevenue.toLocaleString()}, triggering nexus. You must now register for tax collection.`
      : `Your sales in ${alert.state} have reached ${alert.percentageOfThreshold.toFixed(0)}% of the nexus threshold ($${alert.currentRevenue.toLocaleString()} of $${alert.threshold.toLocaleString()}).`;
    
    const priority = alert.type === 'nexus_triggered' ? 'critical' : 
                    alert.percentageOfThreshold >= this.alertThresholds.critical ? 'high' : 'medium';
    
    const savedAlert = await storage.createAlert({
      userId: alert.userId,
      type: alert.type,
      state: alert.state,
      title,
      message,
      priority,
      metadata: {
        currentRevenue: alert.currentRevenue,
        threshold: alert.threshold,
        percentageOfThreshold: alert.percentageOfThreshold,
      },
    });
    
    // Send email notification
    if (user.email) {
      const emailSent = await emailService.sendNexusAlert({
        to: user.email,
        userName: `${user.firstName} ${user.lastName}`,
        state: alert.state,
        currentRevenue: alert.currentRevenue,
        threshold: alert.threshold,
        percentageOfThreshold: alert.percentageOfThreshold,
        type: alert.type,
      });
      
      if (emailSent) {
        await storage.markAlertEmailSent(savedAlert.id);
      }
    }
  }

  async updateComplianceFromInvoice(
    userId: string,
    state: string,
    amount: number
  ): Promise<NexusThresholdAlert[]> {
    // Get current compliance status
    const currentStatuses = await storage.getComplianceStatusByUser(userId);
    let status = currentStatuses.find(s => s.state === state);
    
    const newRevenue = status 
      ? parseFloat(status.currentRevenue) + amount
      : amount;
    
    const newTransactionCount = status
      ? (status.transactionCount || 0) + 1
      : 1;
    
    // Update compliance status
    await storage.upsertComplianceStatus({
      userId,
      state,
      hasNexus: status?.hasNexus || false,
      isRegistered: status?.isRegistered || false,
      currentRevenue: newRevenue.toString(),
      transactionCount: newTransactionCount,
    });
    
    // Check for threshold alerts
    return await this.checkNexusThresholds(userId);
  }

  private async getAllUsers(): Promise<User[]> {
    // This would need to be implemented in storage
    // For now, returning empty array
    return [];
  }

  async schedulePeriodicMonitoring(): void {
    // This could be implemented with a cron job or scheduled task
    // For now, this is a placeholder
    setInterval(async () => {
      try {
        const alerts = await this.checkNexusThresholds();
        if (alerts.length > 0) {
          await this.processAlerts(alerts);
        }
      } catch (error) {
        console.error('Error in periodic monitoring:', error);
      }
    }, 60 * 60 * 1000); // Check every hour
  }
}

export const monitoringService = new MonitoringService();