import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Layout } from '@/components/Layout';
import { ComplianceAlerts } from '@/components/ComplianceAlerts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Shield, 
  Search, 
  Filter,
  Download,
  ExternalLink,
  CheckCircle,
  AlertTriangle,
  Clock,
  XCircle,
} from 'lucide-react';

interface ComplianceStatus {
  id: number;
  state: string;
  hasNexus: boolean;
  isRegistered: boolean;
  currentRevenue: string;
  transactionCount: number;
  createdAt: string;
  updatedAt: string;
}

interface NexusRule {
  id: number;
  state: string;
  economicThreshold: number;
  transactionThreshold: number;
}

export default function Compliance() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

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

  const { data: complianceStatus, isLoading: statusLoading } = useQuery<ComplianceStatus[]>({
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

  const getComplianceStatus = (status: ComplianceStatus, rules: NexusRule[]) => {
    if (status.isRegistered) return 'registered';
    if (status.hasNexus) return 'action';
    
    const rule = rules?.find(r => r.state === status.state);
    if (rule) {
      const revenue = parseFloat(status.currentRevenue);
      const progressPercent = (revenue / rule.economicThreshold) * 100;
      
      if (progressPercent >= 75) return 'approaching';
      if (progressPercent > 0) return 'monitoring';
    }
    
    return 'none';
  };

  const getStatusBadge = (statusType: string) => {
    switch (statusType) {
      case 'registered':
        return (
          <Badge className="bg-chart-4/20 text-chart-4 hover:bg-chart-4/30">
            <CheckCircle className="h-3 w-3 mr-1" />
            {t('compliance.states.registered')}
          </Badge>
        );
      case 'action':
        return (
          <Badge variant="destructive">
            <AlertTriangle className="h-3 w-3 mr-1" />
            {t('nexus.status.action')}
          </Badge>
        );
      case 'approaching':
        return (
          <Badge className="bg-chart-3/20 text-chart-3 hover:bg-chart-3/30">
            <Clock className="h-3 w-3 mr-1" />
            {t('compliance.states.approaching')}
          </Badge>
        );
      case 'monitoring':
        return (
          <Badge className="bg-chart-2/20 text-chart-2 hover:bg-chart-2/30">
            <Shield className="h-3 w-3 mr-1" />
            {t('compliance.states.nexus')}
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            <XCircle className="h-3 w-3 mr-1" />
            {t('compliance.states.no_activity')}
          </Badge>
        );
    }
  };

  const formatCurrency = (amount: string) => {
    return parseFloat(amount).toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    });
  };

  const filteredStatuses = complianceStatus?.filter(status => {
    const matchesSearch = status.state.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (statusFilter === 'all') return matchesSearch;
    
    const statusType = getComplianceStatus(status, nexusRules || []);
    return matchesSearch && statusType === statusFilter;
  }) || [];

  const statusCounts = {
    all: complianceStatus?.length || 0,
    registered: complianceStatus?.filter(s => s.isRegistered).length || 0,
    action: complianceStatus?.filter(s => s.hasNexus && !s.isRegistered).length || 0,
    approaching: complianceStatus?.filter(s => {
      const rule = nexusRules?.find(r => r.state === s.state);
      if (!rule) return false;
      const progress = (parseFloat(s.currentRevenue) / rule.economicThreshold) * 100;
      return progress >= 75 && progress < 100;
    }).length || 0,
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-semibold">{t('compliance.title')}</h1>
            <p className="text-muted-foreground">{t('compliance.description')}</p>
          </div>
          <Button variant="outline" data-testid="export-compliance">
            <Download className="h-4 w-4 mr-2" />
            {t('common.export')}
          </Button>
        </div>

        {/* Compliance Alerts */}
        <ComplianceAlerts />

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{statusCounts.all}</div>
              <p className="text-xs text-muted-foreground">{t('compliance.states.all')}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-chart-4">{statusCounts.registered}</div>
              <p className="text-xs text-muted-foreground">{t('compliance.states.registered')}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-destructive">{statusCounts.action}</div>
              <p className="text-xs text-muted-foreground">{t('nexus.status.action')}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-chart-3">{statusCounts.approaching}</div>
              <p className="text-xs text-muted-foreground">{t('compliance.states.approaching')}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search by state..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="search-states"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48" data-testid="status-filter">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('compliance.states.all')}</SelectItem>
                  <SelectItem value="registered">{t('compliance.states.registered')}</SelectItem>
                  <SelectItem value="action">{t('nexus.status.action')}</SelectItem>
                  <SelectItem value="approaching">{t('compliance.states.approaching')}</SelectItem>
                  <SelectItem value="none">{t('compliance.states.no_activity')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Compliance Table */}
        <Card>
          <CardContent className="p-0">
            {statusLoading ? (
              <div className="p-8 text-center">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
              </div>
            ) : filteredStatuses.length === 0 ? (
              <div className="p-8 text-center">
                <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No compliance data</h3>
                <p className="text-muted-foreground mb-4">
                  Complete the onboarding process to set up your compliance tracking.
                </p>
                <Button data-testid="setup-compliance">
                  Setup Compliance Tracking
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('compliance.table.state')}</TableHead>
                    <TableHead>{t('compliance.table.revenue')}</TableHead>
                    <TableHead>{t('compliance.table.transactions')}</TableHead>
                    <TableHead>{t('compliance.table.threshold')}</TableHead>
                    <TableHead>{t('compliance.table.status')}</TableHead>
                    <TableHead className="text-right">{t('compliance.table.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStatuses.map((status) => {
                    const rule = nexusRules?.find(r => r.state === status.state);
                    const statusType = getComplianceStatus(status, nexusRules || []);
                    const revenue = parseFloat(status.currentRevenue);
                    const progressPercent = rule ? (revenue / rule.economicThreshold) * 100 : 0;
                    
                    return (
                      <TableRow key={status.id} data-testid={`compliance-row-${status.state}`}>
                        <TableCell>
                          <div className="font-medium">{status.state}</div>
                        </TableCell>
                        <TableCell>
                          <div className="font-mono">{formatCurrency(status.currentRevenue)}</div>
                          {rule && (
                            <div className="text-xs text-muted-foreground">
                              {progressPercent.toFixed(1)}% of threshold
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="font-mono">{status.transactionCount.toLocaleString()}</div>
                        </TableCell>
                        <TableCell>
                          {rule ? (
                            <div>
                              <div className="font-mono text-sm">
                                {formatCurrency(rule.economicThreshold.toString())}
                              </div>
                              {rule.transactionThreshold > 0 && (
                                <div className="text-xs text-muted-foreground">
                                  or {rule.transactionThreshold} transactions
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">No threshold</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(statusType)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end space-x-2">
                            {statusType === 'action' && (
                              <Button 
                                size="sm" 
                                data-testid={`register-${status.state}`}
                              >
                                Register
                              </Button>
                            )}
                            <Button 
                              variant="ghost" 
                              size="sm"
                              data-testid={`view-details-${status.state}`}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
