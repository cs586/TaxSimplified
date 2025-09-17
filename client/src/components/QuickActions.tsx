import { useTier } from '@/contexts/TierContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Plus, 
  Shield, 
  Bot, 
  ArrowRight 
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function QuickActions() {
  const { t } = useTranslation();
  const { canAccessFeature } = useTier();
  const { toast } = useToast();

  const handleCreateInvoice = () => {
    if (!canAccessFeature('invoice-creation')) {
      toast({
        title: t('upgrade.required'),
        description: t('upgrade.invoice_feature'),
        variant: 'destructive',
      });
      return;
    }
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
                  <Icon className={`h-4 w-4 ${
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
                  <Badge variant="secondary" className="text-xs">PRO</Badge>
                )}
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
}
