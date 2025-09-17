import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useTier } from '@/contexts/TierContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { apiRequest } from '@/lib/queryClient';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { 
  User, 
  Building2, 
  CreditCard, 
  Globe, 
  Shield,
  Crown,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';

export default function Settings() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { tier, isPro } = useTier();
  const { currentLanguage, setLanguage } = useLanguage();
  const queryClient = useQueryClient();

  const [profileData, setProfileData] = useState({
    companyName: '',
    email: '',
    firstName: '',
    lastName: '',
  });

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

  // Update form data when user data changes
  useEffect(() => {
    if (user) {
      setProfileData({
        companyName: user.companyName || '',
        email: user.email || '',
        firstName: user.firstName || '',
        lastName: user.lastName || '',
      });
    }
  }, [user]);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: typeof profileData) => {
      await apiRequest('PUT', '/api/auth/profile', data);
    },
    onSuccess: () => {
      toast({
        title: t('settings.profile.update_success.title'),
        description: t('settings.profile.update_success.description'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: t('settings.profile.update_error.title'),
        description: error.message,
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

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate(profileData);
  };

  const handleUpgrade = () => {
    window.location.href = '/subscribe';
  };

  const handleManageBilling = () => {
    // This would typically redirect to Stripe customer portal
    toast({
      title: t('settings.billing.manage.title'),
      description: t('settings.billing.manage.description'),
    });
  };

  const tierConfig = {
    free: { 
      label: t('settings.subscription.free'), 
      color: 'bg-muted text-muted-foreground',
      description: t('settings.subscription.free_description'),
    },
    pro: { 
      label: t('settings.subscription.pro'), 
      color: 'bg-primary text-primary-foreground',
      description: t('settings.subscription.pro_description'),
    },
    'white-glove': { 
      label: t('settings.subscription.white_glove'), 
      color: 'bg-primary text-primary-foreground',
      description: t('settings.subscription.white_glove_description'),
    },
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-serif font-semibold">{t('settings.title')}</h1>
          <p className="text-muted-foreground">{t('settings.description')}</p>
        </div>

        {/* Profile Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <User className="h-5 w-5" />
              <span>{t('settings.profile.title')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">{t('settings.profile.first_name')}</Label>
                  <Input
                    id="firstName"
                    value={profileData.firstName}
                    onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
                    data-testid="input-first-name"
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">{t('settings.profile.last_name')}</Label>
                  <Input
                    id="lastName"
                    value={profileData.lastName}
                    onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
                    data-testid="input-last-name"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="email">{t('settings.profile.email')}</Label>
                <Input
                  id="email"
                  type="email"
                  value={profileData.email}
                  disabled
                  className="bg-muted"
                  data-testid="input-email"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  {t('settings.profile.email_readonly')}
                </p>
              </div>
              <div>
                <Label htmlFor="companyName">{t('settings.profile.company_name')}</Label>
                <Input
                  id="companyName"
                  value={profileData.companyName}
                  onChange={(e) => setProfileData(prev => ({ ...prev, companyName: e.target.value }))}
                  data-testid="input-company-name"
                />
              </div>
              <div className="flex justify-end">
                <Button 
                  type="submit" 
                  disabled={updateProfileMutation.isPending}
                  data-testid="save-profile"
                >
                  {updateProfileMutation.isPending 
                    ? t('settings.profile.saving') 
                    : t('settings.profile.save_changes')
                  }
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Language Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Globe className="h-5 w-5" />
              <span>{t('settings.language.title')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="language">{t('settings.language.preferred')}</Label>
                <Select value={currentLanguage} onValueChange={setLanguage}>
                  <SelectTrigger data-testid="language-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">🇺🇸 English</SelectItem>
                    <SelectItem value="zh">🇨🇳 中文</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground mt-1">
                  {t('settings.language.description')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Subscription Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CreditCard className="h-5 w-5" />
              <span>{t('settings.subscription.title')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted/20 rounded-lg">
                <div className="flex items-center space-x-3">
                  {tier === 'free' ? (
                    <Shield className="h-8 w-8 text-muted-foreground" />
                  ) : (
                    <Crown className="h-8 w-8 text-primary" />
                  )}
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-medium">{t('settings.subscription.current_plan')}</span>
                      <Badge className={tierConfig[tier].color}>
                        {tierConfig[tier].label}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {tierConfig[tier].description}
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  {!isPro && (
                    <Button onClick={handleUpgrade} data-testid="upgrade-subscription">
                      <Crown className="h-4 w-4 mr-2" />
                      {t('settings.subscription.upgrade')}
                    </Button>
                  )}
                  {isPro && (
                    <Button variant="outline" onClick={handleManageBilling} data-testid="manage-billing">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      {t('settings.subscription.manage_billing')}
                    </Button>
                  )}
                </div>
              </div>

              {!isPro && (
                <div className="bg-gradient-to-r from-primary/10 to-accent/10 p-4 rounded-lg">
                  <h4 className="font-medium mb-2">{t('settings.subscription.upgrade_benefits.title')}</h4>
                  <ul className="text-sm text-muted-foreground space-y-1 mb-3">
                    <li>• {t('settings.subscription.upgrade_benefits.invoice_generation')}</li>
                    <li>• {t('settings.subscription.upgrade_benefits.automated_tracking')}</li>
                    <li>• {t('settings.subscription.upgrade_benefits.auto_registration')}</li>
                    <li>• {t('settings.subscription.upgrade_benefits.priority_support')}</li>
                  </ul>
                  <Button onClick={handleUpgrade} data-testid="upgrade-cta">
                    {t('settings.subscription.upgrade_now')}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Account Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Building2 className="h-5 w-5" />
              <span>{t('settings.account.title')}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border border-border rounded-lg">
                <div>
                  <h4 className="font-medium">{t('settings.account.data_export.title')}</h4>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.account.data_export.description')}
                  </p>
                </div>
                <Button variant="outline" data-testid="export-data">
                  {t('settings.account.data_export.button')}
                </Button>
              </div>

              <Separator />

              <div className="flex items-center justify-between p-4 border border-destructive/20 rounded-lg bg-destructive/5">
                <div>
                  <h4 className="font-medium text-destructive">{t('settings.account.danger_zone.title')}</h4>
                  <p className="text-sm text-muted-foreground">
                    {t('settings.account.danger_zone.description')}
                  </p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" data-testid="delete-account">
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      {t('settings.account.danger_zone.button')}
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{t('settings.account.delete_confirm.title')}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {t('settings.account.delete_confirm.description')}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel data-testid="cancel-delete">
                        {t('common.cancel')}
                      </AlertDialogCancel>
                      <AlertDialogAction 
                        className="bg-destructive hover:bg-destructive/90"
                        data-testid="confirm-delete"
                      >
                        {t('settings.account.delete_confirm.confirm')}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
