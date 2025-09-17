import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Layout } from '@/components/Layout';
import { NexusMap } from '@/components/NexusMap';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  MapPin, 
  TrendingUp, 
  AlertCircle,
  CheckCircle,
  ExternalLink,
} from 'lucide-react';

interface ComplianceStatus {
  id: number;
  state: string;
  hasNexus: boolean;
  isRegistered: boolean;
  currentRevenue: string;
  transactionCount: number;
}

interface NexusRule {
  id: number;
  state: string;
  economicThreshold: number;
  transactionThreshold: number;
}

export default function Nexus() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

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

  const { data: complianceStatus } = useQuery<ComplianceStatus[]>({
    queryKey: ['/api/compliance/status'],
    enabled: isAuthenticated,
  });

  const { data: nexusRules } = useQuery<NexusRule[]>({
    queryKey: ['/api/nexus/rules'],
    enabled: isAuthenticated,
  });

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

  const formatCurrency = (amount: string) => {
    return parseFloat(amount).toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    });
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-destructive';
    if (percentage >= 75) return 'bg-chart-3';
    if (percentage >= 50) return 'bg-chart-2';
    return 'bg-chart-1';
  };

  const getStatusIcon = (status: ComplianceStatus, rules: NexusRule[]) => {
    if (status.isRegistered) {
      return <CheckCircle className="h-4 w-4 text-chart-4" />;
    }
    if (status.hasNexus) {
      return <AlertCircle className="h-4 w-4 text-destructive" />;
    }
    
    const rule = rules.find(r => r.state === status.state);
    if (rule) {
      const progress = (parseFloat(status.currentRevenue) / rule.economicThreshold) * 100;
      if (progress >= 75) {
        return <TrendingUp className="h-4 w-4 text-chart-3" />;
      }
    }
    
    return <MapPin className="h-4 w-4 text-muted-foreground" />;
  };

  // Filter states with activity for the sidebar
  const activeStates = complianceStatus?.filter(status => 
    parseFloat(status.currentRevenue) > 0 || status.transactionCount > 0
  ).sort((a, b) => parseFloat(b.currentRevenue) - parseFloat(a.currentRevenue)) || [];

  const totalRevenue = complianceStatus?.reduce((sum, status) => 
    sum + parseFloat(status.currentRevenue), 0
  ) || 0;

  const statesWithNexus = complianceStatus?.filter(status => status.hasNexus).length || 0;
  const registeredStates = complianceStatus?.filter(status => status.isRegistered).length || 0;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-serif font-semibold">{t('nexus.title')}</h1>
          <p className="text-muted-foreground">{t('nexus.description')}</p>
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-chart-1" />
                <div>
                  <div className="text-2xl font-bold">
                    {formatCurrency(totalRevenue.toString())}
                  </div>
                  <p className="text-xs text-muted-foreground">Total US Revenue</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <AlertCircle className="h-5 w-5 text-chart-3" />
                <div>
                  <div className="text-2xl font-bold">{statesWithNexus}</div>
                  <p className="text-xs text-muted-foreground">States with Nexus</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-chart-4" />
                <div>
                  <div className="text-2xl font-bold">{registeredStates}</div>
                  <p className="text-xs text-muted-foreground">Registered States</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Nexus Map */}
          <div className="lg:col-span-2">
            <NexusMap />
          </div>

          {/* State Details Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <MapPin className="h-5 w-5" />
                  <span>State Activity</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {activeStates.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No state activity yet</p>
                    <p className="text-sm">Complete onboarding to track nexus status</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {activeStates.slice(0, 8).map((status) => {
                      const rule = nexusRules?.find(r => r.state === status.state);
                      const revenue = parseFloat(status.currentRevenue);
                      const progressPercent = rule ? Math.min((revenue / rule.economicThreshold) * 100, 100) : 0;
                      
                      return (
                        <div key={status.state} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              {getStatusIcon(status, nexusRules || [])}
                              <span className="font-medium">{status.state}</span>
                              {status.isRegistered && (
                                <Badge variant="outline" className="text-xs">
                                  Registered
                                </Badge>
                              )}
                            </div>
                            <span className="text-sm font-mono">
                              {formatCurrency(status.currentRevenue)}
                            </span>
                          </div>
                          
                          {rule && (
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs text-muted-foreground">
                                <span>Progress to nexus</span>
                                <span>{progressPercent.toFixed(1)}%</span>
                              </div>
                              <div className="w-full bg-muted rounded-full h-2">
                                <div 
                                  className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(progressPercent)}`}
                                  style={{ width: `${Math.min(progressPercent, 100)}%` }}
                                />
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Threshold: {formatCurrency(rule.economicThreshold.toString())}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    
                    {activeStates.length > 8 && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="w-full"
                        data-testid="view-all-states"
                      >
                        View All States ({activeStates.length})
                        <ExternalLink className="h-4 w-4 ml-2" />
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Action Items */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <AlertCircle className="h-5 w-5" />
                  <span>Action Items</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {complianceStatus?.filter(s => s.hasNexus && !s.isRegistered).map((status) => (
                    <div key={status.state} className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-destructive">
                          Register in {status.state}
                        </span>
                        <Button size="sm" data-testid={`register-${status.state}`}>
                          Start
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Economic nexus threshold reached
                      </p>
                    </div>
                  ))}
                  
                  {complianceStatus?.filter(s => {
                    const rule = nexusRules?.find(r => r.state === s.state);
                    if (!rule) return false;
                    const progress = (parseFloat(s.currentRevenue) / rule.economicThreshold) * 100;
                    return progress >= 75 && progress < 100;
                  }).map((status) => {
                    const rule = nexusRules?.find(r => r.state === status.state);
                    if (!rule) return null;
                    
                    return (
                      <div key={status.state} className="p-3 bg-chart-3/10 border border-chart-3/20 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-chart-3">
                            Monitor {status.state}
                          </span>
                          <Button size="sm" variant="outline" data-testid={`monitor-${status.state}`}>
                            View
                          </Button>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Approaching nexus threshold
                        </p>
                      </div>
                    );
                  })}
                  
                  {/* Show message if no action items */}
                  {(!complianceStatus?.some(s => s.hasNexus && !s.isRegistered) && 
                    !complianceStatus?.some(s => {
                      const rule = nexusRules?.find(r => r.state === s.state);
                      if (!rule) return false;
                      const progress = (parseFloat(s.currentRevenue) / rule.economicThreshold) * 100;
                      return progress >= 75 && progress < 100;
                    })) && (
                    <div className="text-center py-6 text-muted-foreground">
                      <CheckCircle className="h-8 w-8 mx-auto mb-2 text-chart-4" />
                      <p className="text-sm">All caught up!</p>
                      <p className="text-xs">No immediate action items</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
