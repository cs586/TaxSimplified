import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Layout } from '@/components/Layout';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  Upload,
  Download,
  ExternalLink,
  Plus,
  ChevronRight,
  Building2,
  FileCheck,
} from 'lucide-react';

interface Registration {
  id: number;
  userId: string;
  state: string;
  status: 'not_started' | 'in_progress' | 'documents_submitted' | 'approved' | 'rejected';
  taxId?: string | null;
  registrationNumber?: string | null;
  effectiveDate?: string | null;
  expirationDate?: string | null;
  documentsSubmitted?: any;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface ComplianceStatus {
  id: number;
  state: string;
  hasNexus: boolean;
  isRegistered: boolean;
  currentRevenue: string;
  transactionCount: number;
}

interface RegistrationRequirement {
  state: string;
  requiredDocuments: string[];
  registrationUrl: string;
  processingTime: string;
  fee: number;
  notes?: string;
}

export default function Registration() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [showInitiateDialog, setShowInitiateDialog] = useState(false);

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
    }
  }, [isAuthenticated, isLoading, toast, t]);

  const { data: registrations, isLoading: registrationsLoading } = useQuery<Registration[]>({
    queryKey: ['/api/registrations'],
    enabled: isAuthenticated,
  });

  const { data: complianceStatus } = useQuery<ComplianceStatus[]>({
    queryKey: ['/api/compliance/status'],
    enabled: isAuthenticated,
  });

  const { data: requirements } = useQuery<RegistrationRequirement[]>({
    queryKey: ['/api/registrations/requirements'],
    enabled: isAuthenticated,
  });

  const initiateRegistrationMutation = useMutation({
    mutationFn: async (state: string) => {
      const res = await apiRequest('POST', '/api/registrations/initiate', { state });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/registrations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/compliance/status'] });
      setShowInitiateDialog(false);
      setSelectedState(null);
      toast({
        title: t('registration.initiated.title'),
        description: t('registration.initiated.description'),
      });
    },
    onError: (error: any) => {
      toast({
        title: t('registration.error.title'),
        description: error.message || t('registration.error.description'),
        variant: 'destructive',
      });
    },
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

  const getStatusBadge = (status: Registration['status']) => {
    const badges = {
      not_started: { variant: 'secondary' as const, label: t('registration.status.not_started') },
      in_progress: { variant: 'default' as const, label: t('registration.status.in_progress') },
      documents_submitted: { variant: 'outline' as const, label: t('registration.status.documents_submitted') },
      approved: { variant: 'default' as const, label: t('registration.status.approved'), className: 'bg-green-500 hover:bg-green-600' },
      rejected: { variant: 'destructive' as const, label: t('registration.status.rejected') },
    };
    const badge = badges[status];
    return <Badge variant={badge.variant} className={badge.className}>{badge.label}</Badge>;
  };

  const getProgressPercentage = (status: Registration['status']) => {
    const progress = {
      not_started: 0,
      in_progress: 33,
      documents_submitted: 66,
      approved: 100,
      rejected: 0,
    };
    return progress[status];
  };

  // States that need registration (have nexus but not registered)
  const statesNeedingRegistration = complianceStatus?.filter(
    cs => cs.hasNexus && !cs.isRegistered
  ) || [];

  // States without existing registration process
  const statesAvailableToStart = statesNeedingRegistration.filter(
    cs => !registrations?.find(r => r.state === cs.state)
  );

  const activeRegistrations = registrations?.filter(r => 
    r.status !== 'approved' && r.status !== 'rejected'
  ) || [];

  const completedRegistrations = registrations?.filter(r => 
    r.status === 'approved' || r.status === 'rejected'
  ) || [];

  return (
    <Layout>
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" data-testid="page-title">
            {t('registration.title')}
          </h1>
          <p className="text-muted-foreground">
            {t('registration.subtitle')}
          </p>
        </div>

        {/* Alert for states needing registration */}
        {statesAvailableToStart.length > 0 && (
          <Card className="mb-6 border-chart-3">
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-chart-3" />
                <CardTitle className="text-lg">
                  {t('registration.action_required')}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                {t('registration.nexus_triggered_message', { count: statesAvailableToStart.length })}
              </p>
              <div className="flex flex-wrap gap-2">
                {statesAvailableToStart.map(cs => (
                  <Button
                    key={cs.state}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedState(cs.state);
                      setShowInitiateDialog(true);
                    }}
                    data-testid={`initiate-registration-${cs.state}`}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    {t('registration.start_for_state', { state: cs.state })}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="active" className="space-y-6">
          <TabsList>
            <TabsTrigger value="active" data-testid="tab-active">
              {t('registration.tabs.active')} ({activeRegistrations.length})
            </TabsTrigger>
            <TabsTrigger value="completed" data-testid="tab-completed">
              {t('registration.tabs.completed')} ({completedRegistrations.length})
            </TabsTrigger>
            <TabsTrigger value="requirements" data-testid="tab-requirements">
              {t('registration.tabs.requirements')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {activeRegistrations.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">
                    {t('registration.no_active')}
                  </h3>
                  <p className="text-muted-foreground">
                    {t('registration.no_active_description')}
                  </p>
                </CardContent>
              </Card>
            ) : (
              activeRegistrations.map(registration => (
                <Card key={registration.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-xl">
                          {registration.state} {t('registration.state_registration')}
                        </CardTitle>
                        <CardDescription>
                          {t('registration.started_on', { 
                            date: new Date(registration.createdAt).toLocaleDateString() 
                          })}
                        </CardDescription>
                      </div>
                      {getStatusBadge(registration.status)}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium">
                          {t('registration.progress')}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {getProgressPercentage(registration.status)}%
                        </span>
                      </div>
                      <Progress value={getProgressPercentage(registration.status)} />
                    </div>

                    {registration.notes && (
                      <div className="bg-secondary/50 p-3 rounded-md">
                        <p className="text-sm">{registration.notes}</p>
                      </div>
                    )}

                    <div className="flex gap-2">
                      {registration.status === 'in_progress' && (
                        <Button variant="outline" size="sm" data-testid={`upload-docs-${registration.id}`}>
                          <Upload className="h-4 w-4 mr-2" />
                          {t('registration.upload_documents')}
                        </Button>
                      )}
                      {registration.status === 'documents_submitted' && (
                        <Button variant="outline" size="sm" disabled>
                          <Clock className="h-4 w-4 mr-2" />
                          {t('registration.pending_review')}
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" asChild>
                        <a
                          href={requirements?.find(r => r.state === registration.state)?.registrationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`state-portal-${registration.state}`}
                        >
                          <ExternalLink className="h-4 w-4 mr-2" />
                          {t('registration.state_portal')}
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedRegistrations.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileCheck className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">
                    {t('registration.no_completed')}
                  </h3>
                  <p className="text-muted-foreground">
                    {t('registration.no_completed_description')}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('registration.table.state')}</TableHead>
                    <TableHead>{t('registration.table.status')}</TableHead>
                    <TableHead>{t('registration.table.registration_number')}</TableHead>
                    <TableHead>{t('registration.table.effective_date')}</TableHead>
                    <TableHead>{t('registration.table.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {completedRegistrations.map(registration => (
                    <TableRow key={registration.id}>
                      <TableCell className="font-medium">{registration.state}</TableCell>
                      <TableCell>{getStatusBadge(registration.status)}</TableCell>
                      <TableCell>
                        {registration.registrationNumber || '-'}
                      </TableCell>
                      <TableCell>
                        {registration.effectiveDate 
                          ? new Date(registration.effectiveDate).toLocaleDateString()
                          : '-'}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          {t('registration.download_certificate')}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TabsContent>

          <TabsContent value="requirements" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{t('registration.requirements.title')}</CardTitle>
                <CardDescription>
                  {t('registration.requirements.description')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('registration.requirements.state')}</TableHead>
                      <TableHead>{t('registration.requirements.documents')}</TableHead>
                      <TableHead>{t('registration.requirements.processing_time')}</TableHead>
                      <TableHead>{t('registration.requirements.fee')}</TableHead>
                      <TableHead>{t('registration.requirements.link')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requirements?.map(req => (
                      <TableRow key={req.state}>
                        <TableCell className="font-medium">{req.state}</TableCell>
                        <TableCell>
                          <ul className="text-sm space-y-1">
                            {req.requiredDocuments.map((doc, idx) => (
                              <li key={idx}>• {doc}</li>
                            ))}
                          </ul>
                        </TableCell>
                        <TableCell>{req.processingTime}</TableCell>
                        <TableCell>${req.fee}</TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" asChild>
                            <a
                              href={req.registrationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid={`requirements-link-${req.state}`}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Initiate Registration Dialog */}
        <Dialog open={showInitiateDialog} onOpenChange={setShowInitiateDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {t('registration.initiate.title', { state: selectedState })}
              </DialogTitle>
              <DialogDescription>
                {t('registration.initiate.description')}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {selectedState && requirements?.find(r => r.state === selectedState) && (
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-medium mb-1">
                      {t('registration.initiate.required_documents')}
                    </p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {requirements.find(r => r.state === selectedState)?.requiredDocuments.map((doc, idx) => (
                        <li key={idx}>• {doc}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="font-medium">{t('registration.initiate.processing_time')}</p>
                      <p className="text-muted-foreground">
                        {requirements.find(r => r.state === selectedState)?.processingTime}
                      </p>
                    </div>
                    <div>
                      <p className="font-medium">{t('registration.initiate.fee')}</p>
                      <p className="text-muted-foreground">
                        ${requirements.find(r => r.state === selectedState)?.fee}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowInitiateDialog(false);
                    setSelectedState(null);
                  }}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  onClick={() => selectedState && initiateRegistrationMutation.mutate(selectedState)}
                  disabled={initiateRegistrationMutation.isPending}
                  data-testid="confirm-initiate-registration"
                >
                  {initiateRegistrationMutation.isPending ? (
                    <>
                      <Clock className="h-4 w-4 mr-2 animate-spin" />
                      {t('common.processing')}
                    </>
                  ) : (
                    <>
                      <ChevronRight className="h-4 w-4 mr-2" />
                      {t('registration.initiate.confirm')}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}