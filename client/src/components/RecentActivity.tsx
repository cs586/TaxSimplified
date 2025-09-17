import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  CheckCircle, 
  TriangleAlert, 
  FileText,
  TrendingUp 
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';

interface ActivityItem {
  id: string;
  type: 'invoice_paid' | 'invoice_created' | 'nexus_approaching' | 'nexus_reached';
  title: string;
  description: string;
  timestamp: string;
  metadata?: {
    invoiceNumber?: string;
    amount?: number;
    state?: string;
  };
}

export function RecentActivity() {
  const { t } = useTranslation();

  const { data: activities } = useQuery<ActivityItem[]>({
    queryKey: ['/api/dashboard/activity'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'invoice_paid':
        return <CheckCircle className="h-4 w-4 text-chart-2" />;
      case 'nexus_approaching':
      case 'nexus_reached':
        return <TriangleAlert className="h-4 w-4 text-chart-3" />;
      case 'invoice_created':
        return <FileText className="h-4 w-4 text-primary" />;
      default:
        return <TrendingUp className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getActivityBgColor = (type: string) => {
    switch (type) {
      case 'invoice_paid':
        return 'bg-chart-2/20';
      case 'nexus_approaching':
      case 'nexus_reached':
        return 'bg-chart-3/20';
      case 'invoice_created':
        return 'bg-primary/20';
      default:
        return 'bg-muted/50';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.recent_activity.title')}</CardTitle>
      </CardHeader>
      <CardContent>
        {!activities || activities.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>{t('dashboard.recent_activity.empty')}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.slice(0, 5).map((activity) => (
              <div key={activity.id} className="flex items-start space-x-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${getActivityBgColor(activity.type)}`}>
                  {getActivityIcon(activity.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{activity.title}</p>
                  <p className="text-xs text-muted-foreground">{activity.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(activity.timestamp), 'MMM dd, h:mm a')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
