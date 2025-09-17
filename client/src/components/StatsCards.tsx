import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { DollarSign, MapPin, Receipt, FileText, TrendingUp, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface DashboardStats {
  totalRevenue: number;
  nexusStates: number;
  taxCollected: number;
  invoiceCount: number;
}

export function StatsCards() {
  const { t } = useTranslation();

  const { data: stats } = useQuery<DashboardStats>({
    queryKey: ['/api/dashboard/stats'],
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const cards = [
    {
      title: t('stats.total_revenue'),
      value: stats ? formatCurrency(stats.totalRevenue) : '$0',
      icon: DollarSign,
      color: 'chart-1',
      change: '+12.5%',
      changeLabel: t('stats.vs_last_month'),
      testId: 'stat-total-revenue',
    },
    {
      title: t('stats.nexus_states'),
      value: stats ? stats.nexusStates.toString() : '0',
      icon: MapPin,
      color: 'chart-3',
      change: '+1 new',
      changeLabel: t('stats.this_month'),
      testId: 'stat-nexus-states',
    },
    {
      title: t('stats.tax_collected'),
      value: stats ? formatCurrency(stats.taxCollected) : '$0',
      icon: Receipt,
      color: 'chart-2',
      change: '+8.3%',
      changeLabel: t('stats.vs_last_month'),
      testId: 'stat-tax-collected',
    },
    {
      title: t('stats.invoices'),
      value: stats ? stats.invoiceCount.toString() : '0',
      icon: FileText,
      color: 'chart-4',
      change: `+${Math.max(0, (stats?.invoiceCount || 0) - 10)}`,
      changeLabel: t('stats.this_month'),
      testId: 'stat-invoices',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.title} data-testid={card.testId}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">{card.title}</p>
                  <p className="text-2xl font-semibold">{card.value}</p>
                </div>
                <div className={`w-12 h-12 bg-${card.color}/10 rounded-lg flex items-center justify-center`}>
                  <Icon className={`text-${card.color} h-5 w-5`} />
                </div>
              </div>
              <div className="mt-2 flex items-center text-sm">
                <span className={`text-${card.color} flex items-center`}>
                  {card.change.startsWith('+') ? (
                    <TrendingUp className="h-3 w-3 mr-1" />
                  ) : (
                    <Plus className="h-3 w-3 mr-1" />
                  )}
                  {card.change}
                </span>
                <span className="text-muted-foreground ml-1">{card.changeLabel}</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
