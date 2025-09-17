interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

interface NexusAlertEmailData {
  to: string;
  userName: string;
  state: string;
  currentRevenue: number;
  threshold: number;
  percentageOfThreshold: number;
  type: 'nexus_triggered' | 'approaching_threshold';
}

class EmailService {
  private isConfigured: boolean = false;
  private sendEmail: ((options: EmailOptions) => Promise<boolean>) | null = null;

  constructor() {
    // Check if email service is configured (placeholder for now)
    // In production, this would integrate with SendGrid, AWS SES, or similar
    this.isConfigured = false;
    
    // Mock email sending for development
    if (process.env.NODE_ENV === 'development') {
      this.sendEmail = async (options: EmailOptions) => {
        console.log('📧 Mock Email Sent:', {
          to: options.to,
          subject: options.subject,
          preview: options.text?.substring(0, 100),
        });
        return true;
      };
    }
  }

  async sendNexusAlert(data: NexusAlertEmailData): Promise<boolean> {
    if (!this.sendEmail) {
      console.log('Email service not configured, skipping email notification');
      return false;
    }

    const subject = data.type === 'nexus_triggered'
      ? `🚨 Critical: Sales Tax Nexus Triggered in ${data.state}`
      : `⚠️ Alert: Approaching Nexus Threshold in ${data.state}`;

    const urgencyMessage = data.type === 'nexus_triggered'
      ? 'Immediate action required!'
      : data.percentageOfThreshold >= 90
      ? 'Action needed soon.'
      : 'Monitor closely.';

    const actionRequired = data.type === 'nexus_triggered'
      ? `You must register for sales tax collection in ${data.state} immediately.`
      : `Consider preparing for registration as you approach the threshold.`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #f8f9fa; padding: 20px; border-radius: 8px 8px 0 0; }
          .alert-banner { 
            background-color: ${data.type === 'nexus_triggered' ? '#dc2626' : '#f59e0b'}; 
            color: white; 
            padding: 15px; 
            text-align: center; 
            font-weight: bold;
          }
          .content { padding: 30px 20px; background: white; }
          .metric { 
            display: flex; 
            justify-content: space-between; 
            padding: 10px 0; 
            border-bottom: 1px solid #e5e7eb;
          }
          .metric-label { color: #6b7280; }
          .metric-value { font-weight: bold; color: #111827; }
          .progress-bar { 
            width: 100%; 
            height: 30px; 
            background-color: #e5e7eb; 
            border-radius: 15px; 
            overflow: hidden;
            margin: 20px 0;
          }
          .progress-fill {
            height: 100%;
            background: linear-gradient(90deg, #22c55e, #f59e0b, #dc2626);
            width: ${Math.min(data.percentageOfThreshold, 100)}%;
            display: flex;
            align-items: center;
            justify-content: flex-end;
            padding-right: 10px;
            color: white;
            font-weight: bold;
          }
          .cta-button {
            display: inline-block;
            background-color: #2563eb;
            color: white;
            padding: 12px 24px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: bold;
            margin: 20px 0;
          }
          .footer { 
            padding: 20px; 
            background-color: #f8f9fa; 
            text-align: center;
            font-size: 14px;
            color: #6b7280;
            border-radius: 0 0 8px 8px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="alert-banner">
            ${urgencyMessage}
          </div>
          
          <div class="header">
            <h1 style="margin: 0; color: #111827;">Nexus Threshold Alert</h1>
            <p style="margin: 10px 0 0; color: #6b7280;">State: ${data.state}</p>
          </div>
          
          <div class="content">
            <p>Hello ${data.userName},</p>
            
            <p><strong>${actionRequired}</strong></p>
            
            <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #991b1b;">Current Status</h3>
              
              <div class="metric">
                <span class="metric-label">Current Revenue in ${data.state}:</span>
                <span class="metric-value">$${data.currentRevenue.toLocaleString()}</span>
              </div>
              
              <div class="metric">
                <span class="metric-label">Nexus Threshold:</span>
                <span class="metric-value">$${data.threshold.toLocaleString()}</span>
              </div>
              
              <div class="metric">
                <span class="metric-label">Percentage of Threshold:</span>
                <span class="metric-value">${data.percentageOfThreshold.toFixed(1)}%</span>
              </div>
            </div>
            
            <div>
              <p style="color: #6b7280; margin: 10px 0;">Progress to Nexus Threshold:</p>
              <div class="progress-bar">
                <div class="progress-fill">
                  ${data.percentageOfThreshold.toFixed(0)}%
                </div>
              </div>
            </div>
            
            <h3>What This Means:</h3>
            <ul>
              ${data.type === 'nexus_triggered' ? `
                <li>You have established economic nexus in ${data.state}</li>
                <li>You are now required to register for a sales tax permit</li>
                <li>You must begin collecting and remitting sales tax on transactions in this state</li>
                <li>Failure to comply may result in penalties and back taxes</li>
              ` : `
                <li>You are approaching the nexus threshold for ${data.state}</li>
                <li>Once you exceed the threshold, registration will be mandatory</li>
                <li>Consider preparing registration documents now to avoid delays</li>
                <li>Review your pricing strategy to account for future tax collection</li>
              `}
            </ul>
            
            <h3>Next Steps:</h3>
            <ol>
              <li>Log in to your dashboard to review complete details</li>
              <li>Access state-specific registration requirements</li>
              <li>Download necessary forms and documentation</li>
              <li>Set up tax collection in your billing system</li>
            </ol>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.REPLIT_DOMAINS ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` : 'http://localhost:5000'}/dashboard" class="cta-button">
                View Dashboard
              </a>
            </div>
            
            <p style="color: #6b7280; font-size: 14px;">
              This is an automated alert from your tax compliance monitoring system. 
              Please do not reply to this email. For support, please contact us through the dashboard.
            </p>
          </div>
          
          <div class="footer">
            <p>Tax Compliance Platform | Automated Monitoring System</p>
            <p>© ${new Date().getFullYear()} All rights reserved</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
${urgencyMessage}

Nexus Threshold Alert for ${data.state}

Hello ${data.userName},

${actionRequired}

Current Status:
- Current Revenue: $${data.currentRevenue.toLocaleString()}
- Nexus Threshold: $${data.threshold.toLocaleString()}
- Percentage: ${data.percentageOfThreshold.toFixed(1)}%

${data.type === 'nexus_triggered' 
  ? 'You have triggered nexus and must register immediately.'
  : 'You are approaching the threshold and should prepare for registration.'}

Please log in to your dashboard for complete details and next steps.

This is an automated alert. Do not reply to this email.
    `.trim();

    try {
      return await this.sendEmail({
        to: data.to,
        subject,
        html,
        text,
      });
    } catch (error) {
      console.error('Failed to send nexus alert email:', error);
      return false;
    }
  }

  async sendRegistrationInitiated(data: {
    to: string;
    userName: string;
    state: string;
    requirements?: any;
  }): Promise<boolean> {
    if (!this.sendEmail) return false;

    const subject = `Registration Process Started for ${data.state}`;
    const html = `
      <html>
      <body>
        <h2>Registration Initiated</h2>
        <p>Hello ${data.userName},</p>
        <p>Your tax registration process for ${data.state} has been initiated.</p>
        ${data.requirements ? `
          <h3>Requirements:</h3>
          <ul>
            ${data.requirements.requiredDocuments.map((doc: string) => `<li>${doc}</li>`).join('')}
          </ul>
          <p>Processing Time: ${data.requirements.processingTime}</p>
          <p>Registration Fee: $${data.requirements.fee}</p>
        ` : ''}
      </body>
      </html>
    `;

    try {
      return await this.sendEmail({ to: data.to, subject, html });
    } catch (error) {
      console.error('Failed to send registration initiated email:', error);
      return false;
    }
  }

  async sendRegistrationApproved(data: {
    to: string;
    userName: string;
    state: string;
    registrationNumber: string;
  }): Promise<boolean> {
    if (!this.sendEmail) return false;

    const subject = `✅ Tax Registration Approved for ${data.state}`;
    const html = `
      <html>
      <body>
        <h2>Registration Approved!</h2>
        <p>Hello ${data.userName},</p>
        <p>Great news! Your tax registration for ${data.state} has been approved.</p>
        <p><strong>Registration Number:</strong> ${data.registrationNumber}</p>
        <p>You can now begin collecting and remitting sales tax in ${data.state}.</p>
      </body>
      </html>
    `;

    try {
      return await this.sendEmail({ to: data.to, subject, html });
    } catch (error) {
      console.error('Failed to send registration approved email:', error);
      return false;
    }
  }

  async sendDocumentsSubmitted(data: {
    to: string;
    userName: string;
    state: string;
    documentCount: number;
  }): Promise<boolean> {
    if (!this.sendEmail) return false;

    const subject = `Documents Submitted for ${data.state} Registration`;
    const html = `
      <html>
      <body>
        <h2>Documents Successfully Submitted</h2>
        <p>Hello ${data.userName},</p>
        <p>We've received your ${data.documentCount} documents for ${data.state} tax registration.</p>
        <p>Your application is now under review. We'll notify you once it's processed.</p>
      </body>
      </html>
    `;

    try {
      return await this.sendEmail({ to: data.to, subject, html });
    } catch (error) {
      console.error('Failed to send documents submitted email:', error);
      return false;
    }
  }

  async sendRegistrationReminder(data: {
    to: string;
    userName: string;
    states: string[];
  }): Promise<boolean> {
    if (!this.sendEmail) return false;

    const subject = `Action Required: Complete Tax Registration in ${data.states.length} State(s)`;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #fef3c7; padding: 20px; border-radius: 8px; border: 1px solid #fbbf24; }
          .content { padding: 20px; }
          .state-list { 
            background-color: #f9fafb; 
            padding: 15px; 
            border-radius: 6px; 
            margin: 20px 0;
          }
          .state-item {
            padding: 10px 0;
            border-bottom: 1px solid #e5e7eb;
          }
          .state-item:last-child { border-bottom: none; }
          .cta-button {
            display: inline-block;
            background-color: #2563eb;
            color: white;
            padding: 12px 24px;
            text-decoration: none;
            border-radius: 6px;
            font-weight: bold;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h2 style="margin: 0; color: #92400e;">⚠️ Registration Reminder</h2>
          </div>
          
          <div class="content">
            <p>Hello ${data.userName},</p>
            
            <p>This is a reminder that you have triggered nexus in the following states but have not yet completed registration:</p>
            
            <div class="state-list">
              ${data.states.map(state => `
                <div class="state-item">
                  <strong>${state}</strong> - Registration pending
                </div>
              `).join('')}
            </div>
            
            <p>Delaying registration can result in:</p>
            <ul>
              <li>Penalties and interest on uncollected taxes</li>
              <li>Liability for back taxes</li>
              <li>Potential audit exposure</li>
            </ul>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.REPLIT_DOMAINS ? `https://${process.env.REPLIT_DOMAINS.split(',')[0]}` : 'http://localhost:5000'}/compliance" class="cta-button">
                Start Registration Process
              </a>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    try {
      return await this.sendEmail({
        to: data.to,
        subject,
        html,
      });
    } catch (error) {
      console.error('Failed to send registration reminder:', error);
      return false;
    }
  }
}

export const emailService = new EmailService();