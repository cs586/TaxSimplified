import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { Layout } from '@/components/Layout';
import { ComplianceAlerts } from '@/components/ComplianceAlerts';
import { StatsCards } from '@/components/StatsCards';
import { NexusMap } from '@/components/NexusMap';
import { InvoicesTable } from '@/components/InvoicesTable';
import { OnboardingModal } from '@/components/OnboardingModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Shield, FileText, ArrowRight, Bot } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTier } from '@/contexts/TierContext';

export default function Dashboard() {
  const { isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  const { canAccessFeature } = useTier();
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: t('auth.unauthorized'),
        description: t('auth.redirecting'),
        variant: 'destructive',
      });
      setTimeout(() => {
        window.location.href = '/api/login';
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast, t]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  const handleCreateInvoice = () => {
    if (!canAccessFeature('invoice-creation')) {
      toast({
        title: t('upgrade.required'),
        description: t('upgrade.invoice_feature'),
        variant: 'destructive',
      });
      return;
    }
    // Navigate to invoice creation
    window.location.href = '/invoices/create';
  };

  const handleProFeature = () => {
    toast({
      title: t('upgrade.required'),
      description: t('upgrade.pro_feature'),
      variant: 'destructive',
    });
    setTimeout(() => {
      window.location.href = '/subscribe';
    }, 1000);
  };

  const quickActions = [
    {
      title: t('dashboard.quick_actions.create_invoice'),
      description: t('dashboard.quick_actions.create_invoice_desc'),
      icon: Plus,
      onClick: handleCreateInvoice,
      color: 'primary',
      available: canAccessFeature('invoice-creation'),
    },
    {
      title: t('dashboard.quick_actions.check_compliance'),
      description: t('dashboard.quick_actions.check_compliance_desc'),
      icon: Shield,
      onClick: () => window.location.href = '/compliance',
      color: 'chart-3',
      available: true,
    },
    {
      title: t('dashboard.quick_actions.auto_registration'),
      description: t('dashboard.quick_actions.auto_registration_desc'),
      icon: Bot,
      onClick: handleProFeature,
      color: 'muted',
      available: canAccessFeature('auto-registration'),
      isPro: true,
    },
  ];

  return (
    <Layout>
      {/* Dashboard Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-serif font-semibold">
            {t('dashboard.title')}
          </h1>
          <div className="flex items-center space-x-3">
            <Button 
              onClick={handleCreateInvoice}
              data-testid="new-invoice-button"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t('dashboard.new_invoice')}
            </Button>
          </div>
        </div>
        <p className="text-muted-foreground">
          {t('dashboard.description')}
        </p>
      </div>

      {/* Compliance Alerts */}
      <ComplianceAlerts />

      {/* Stats Cards */}
      <StatsCards />

      {/* Main Dashboard Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Nexus Status Map */}
        <NexusMap />

        {/* Quick Actions & Recent Activity */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>{t('dashboard.quick_actions.title')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {quickActions.map((action) => {
                const Icon = action.icon;
                const isDisabled = !action.available;
                
                return (
                  <button
                    key={action.title}
                    onClick={action.onClick}
                    className={`w-full flex items-center justify-between p-3 rounded-lg transition-colors text-left ${
                      isDisabled 
                        ? 'bg-muted/20 opacity-50 cursor-not-allowed' 
                        : action.color === 'primary'
                        ? 'bg-primary/5 hover:bg-primary/10 border border-primary/20'
                        : 'hover:bg-muted/50 border border-border'
                    }`}
                    disabled={isDisabled}
                    data-testid={`quick-action-${action.title.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        action.color === 'primary' 
                          ? 'bg-primary/20' 
                          : action.color === 'muted'
                          ? 'bg-muted/50'
                          : `bg-${action.color}/20`
                      }`}>
                        <Icon className={`text-sm ${
                          action.color === 'primary' 
                            ? 'text-primary' 
                            : action.color === 'muted'
                            ? 'text-muted-foreground'
                            : `text-${action.color}`
                        }`} />
                      </div>
                      <div>
                        <div className="font-medium">{action.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {action.description}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {action.isPro && (
                        <span className="tier-badge pro text-xs">PRO</span>
                      )}
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Recent Activity Placeholder */}
          <Card>
            <CardHeader>
              <CardTitle>{t('dashboard.recent_activity.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>{t('dashboard.recent_activity.empty')}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Invoices */}
      <InvoicesTable />

      {/* Onboarding Modal */}
      <OnboardingModal 
        open={showOnboarding} 
        onOpenChange={setShowOnboarding} 
      />

      {/* Floating Action Button for Onboarding */}
      <Button
        onClick={() => setShowOnboarding(true)}
        className="fixed bottom-6 right-6 rounded-full w-14 h-14 shadow-lg"
        data-testid="open-onboarding"
        title={t('dashboard.setup_account')}
      >
        <Plus className="h-6 w-6" />
      </Button>
    </Layout>
  );
}
