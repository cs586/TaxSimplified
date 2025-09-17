import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { 
  Bell, 
  AlertTriangle, 
  TrendingUp, 
  FileText,
  Clock,
  CheckCircle,
  X,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';

interface Alert {
  id: number;
  userId: string;
  type: 'nexus_triggered' | 'approaching_threshold' | 'registration_reminder' | 'tax_filing_deadline' | 'compliance_update';
  state: string | null;
  title: string;
  message: string;
  priority: string;
  isRead: boolean;
  isDismissed: boolean;
  emailSent: boolean;
  metadata: any;
  createdAt: string;
}

export function AlertsPanel() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);

  const { data: alerts = [], isLoading } = useQuery<Alert[]>({
    queryKey: ['/api/alerts'],
    refetchInterval: 60000, // Refetch every minute
  });

  const { data: unreadCount } = useQuery<{ count: number }>({
    queryKey: ['/api/alerts/unread-count'],
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (alertId: number) => {
      const res = await apiRequest('PATCH', `/api/alerts/${alertId}/read`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/alerts/unread-count'] });
    },
  });

  const dismissAlertMutation = useMutation({
    mutationFn: async (alertId: number) => {
      const res = await apiRequest('PATCH', `/api/alerts/${alertId}/dismiss`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/alerts/unread-count'] });
      setSelectedAlert(null);
    },
  });

  const checkThresholdsMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/monitoring/check-thresholds');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/alerts'] });
    },
  });

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'nexus_triggered':
        return <AlertTriangle className="h-4 w-4 text-destructive" />;
      case 'approaching_threshold':
        return <TrendingUp className="h-4 w-4 text-warning" />;
      case 'registration_reminder':
        return <FileText className="h-4 w-4 text-blue-500" />;
      case 'tax_filing_deadline':
        return <Clock className="h-4 w-4 text-orange-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'critical':
        return <Badge variant="destructive">Critical</Badge>;
      case 'high':
        return <Badge className="bg-orange-500 text-white">High</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-500 text-white">Medium</Badge>;
      default:
        return <Badge variant="secondary">Low</Badge>;
    }
  };

  const handleAlertClick = (alert: Alert) => {
    setSelectedAlert(alert);
    if (!alert.isRead) {
      markAsReadMutation.mutate(alert.id);
    }
  };

  const visibleAlerts = alerts.filter(a => !a.isDismissed);
  const unreadAlerts = visibleAlerts.filter(a => !a.isRead);

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            data-testid="alerts-button"
          >
            <Bell className="h-5 w-5" />
            {unreadCount?.count && unreadCount.count > 0 && (
              <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-[10px] font-bold text-white flex items-center justify-center">
                {unreadCount.count > 9 ? '9+' : unreadCount.count}
              </span>
            )}
          </Button>
        </SheetTrigger>
        
        <SheetContent className="w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle className="flex items-center justify-between">
              <span>{t('alerts.title', 'Compliance Alerts')}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => checkThresholdsMutation.mutate()}
                disabled={checkThresholdsMutation.isPending}
                data-testid="check-thresholds-button"
              >
                {checkThresholdsMutation.isPending ? (
                  <>Checking...</>
                ) : (
                  <>Check Now</>
                )}
              </Button>
            </SheetTitle>
          </SheetHeader>

          <div className="mt-6">
            {unreadAlerts.length > 0 && (
              <div className="mb-4">
                <p className="text-sm text-muted-foreground mb-2">
                  {unreadAlerts.length} unread alert{unreadAlerts.length !== 1 ? 's' : ''}
                </p>
              </div>
            )}

            <ScrollArea className="h-[calc(100vh-180px)]">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
                </div>
              ) : visibleAlerts.length === 0 ? (
                <div className="text-center py-8">
                  <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No alerts at this time</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleAlerts.map((alert) => (
                    <Card 
                      key={alert.id}
                      className={`cursor-pointer transition-colors ${
                        !alert.isRead ? 'bg-accent/50' : ''
                      } ${selectedAlert?.id === alert.id ? 'ring-2 ring-primary' : ''}`}
                      onClick={() => handleAlertClick(alert)}
                      data-testid={`alert-${alert.id}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-start space-x-3">
                            {getAlertIcon(alert.type)}
                            <div className="flex-1">
                              <h4 className="font-semibold text-sm">{alert.title}</h4>
                              {alert.state && (
                                <Badge variant="outline" className="mt-1 text-xs">
                                  {alert.state}
                                </Badge>
                              )}
                            </div>
                          </div>
                          {getPriorityBadge(alert.priority)}
                        </div>
                        
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-2">
                          {alert.message}
                        </p>
                        
                        <div className="flex items-center justify-between mt-3">
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}
                          </span>
                          <div className="flex items-center space-x-2">
                            {alert.emailSent && (
                              <Badge variant="secondary" className="text-xs">
                                Email sent
                              </Badge>
                            )}
                            {!alert.isRead && (
                              <div className="h-2 w-2 rounded-full bg-primary" />
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>

      {/* Alert Detail Modal */}
      {selectedAlert && (
        <Sheet open={!!selectedAlert} onOpenChange={(open) => !open && setSelectedAlert(null)}>
          <SheetContent className="w-[400px] sm:w-[540px]">
            <SheetHeader>
              <SheetTitle className="flex items-start justify-between">
                <div className="flex items-start space-x-2">
                  {getAlertIcon(selectedAlert.type)}
                  <span>{selectedAlert.title}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedAlert(null)}
                  data-testid="close-alert-detail"
                >
                  <X className="h-4 w-4" />
                </Button>
              </SheetTitle>
            </SheetHeader>

            <div className="mt-6 space-y-4">
              <div className="flex items-center space-x-2">
                {selectedAlert.state && (
                  <Badge variant="outline">{selectedAlert.state}</Badge>
                )}
                {getPriorityBadge(selectedAlert.priority)}
                {selectedAlert.emailSent && (
                  <Badge variant="secondary">Email sent</Badge>
                )}
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Message:</p>
                <p className="text-sm">{selectedAlert.message}</p>
              </div>

              {selectedAlert.metadata && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Details:</p>
                  <div className="bg-muted p-3 rounded-md space-y-2">
                    {selectedAlert.metadata.currentRevenue && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Current Revenue:</span>
                        <span className="font-medium">
                          ${selectedAlert.metadata.currentRevenue.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {selectedAlert.metadata.threshold && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Threshold:</span>
                        <span className="font-medium">
                          ${selectedAlert.metadata.threshold.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {selectedAlert.metadata.percentageOfThreshold && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Progress:</span>
                        <span className="font-medium">
                          {selectedAlert.metadata.percentageOfThreshold.toFixed(1)}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs text-muted-foreground">
                  Created {formatDistanceToNow(new Date(selectedAlert.createdAt), { addSuffix: true })}
                </p>
              </div>

              <div className="flex items-center space-x-2 pt-4">
                {selectedAlert.type === 'nexus_triggered' && (
                  <Button 
                    className="flex-1"
                    data-testid="start-registration"
                  >
                    Start Registration
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
                {selectedAlert.type === 'approaching_threshold' && (
                  <Button 
                    variant="outline" 
                    className="flex-1"
                    data-testid="view-compliance"
                  >
                    View Compliance Status
                  </Button>
                )}
                <Button
                  variant="ghost"
                  onClick={() => dismissAlertMutation.mutate(selectedAlert.id)}
                  disabled={dismissAlertMutation.isPending}
                  data-testid="dismiss-alert"
                >
                  Dismiss
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      )}
    </>
  );
}