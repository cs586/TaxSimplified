import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { TriangleAlert, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';

interface ComplianceStatus {
  id: number;
  state: string;
  hasNexus: boolean;
  isRegistered: boolean;
  currentRevenue: string;
  transactionCount: number;
}

export function ComplianceAlerts() {
  const { t } = useTranslation();
  const [dismissedAlerts, setDismissedAlerts] = useState<Set<string>>(new Set());

  const { data: complianceStatus } = useQuery<ComplianceStatus[]>({
    queryKey: ['/api/compliance/status'],
  });

  if (!complianceStatus) return null;

  const alerts = complianceStatus
    .filter(status => status.hasNexus && !status.isRegistered)
    .filter(status => !dismissedAlerts.has(status.state));

  if (alerts.length === 0) return null;

  const dismissAlert = (state: string) => {
    setDismissedAlerts(prev => new Set([...prev, state]));
  };

  return (
    <div className="mb-8 space-y-4">
      {alerts.map((alert) => (
        <Alert key={alert.state} variant="destructive" className="bg-destructive/10 border-destructive/20">
          <TriangleAlert className="h-4 w-4" />
          <AlertDescription className="flex items-start justify-between w-full">
            <div className="flex-1">
              <div className="font-semibold text-destructive mb-1">
                {t('compliance.alert.title')} {alert.state}
              </div>
              <p className="text-sm text-muted-foreground mb-3">
                {t('compliance.alert.description', { 
                  state: alert.state,
                  amount: parseFloat(alert.currentRevenue).toLocaleString('en-US', {
                    style: 'currency',
                    currency: 'USD',
                    maximumFractionDigits: 0,
                  })
                })}
              </p>
              <div className="flex items-center space-x-3">
                <Button 
                  size="sm" 
                  variant="destructive"
                  data-testid={`start-registration-${alert.state}`}
                >
                  {t('compliance.alert.start_registration')}
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="text-destructive hover:text-destructive/80"
                  data-testid={`learn-more-${alert.state}`}
                >
                  {t('compliance.alert.learn_more')}
                </Button>
              </div>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:text-foreground ml-4"
              onClick={() => dismissAlert(alert.state)}
              data-testid={`dismiss-alert-${alert.state}`}
            >
              <X className="h-4 w-4" />
            </Button>
          </AlertDescription>
        </Alert>
      ))}
    </div>
  );
}
