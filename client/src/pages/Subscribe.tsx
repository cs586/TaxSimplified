import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Calculator,
  Crown, 
  Check, 
  ArrowLeft,
  Zap,
  Shield,
  Users,
  Headphones,
  FileText,
  TrendingUp,
  Bot,
} from 'lucide-react';

export default function Subscribe() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<'pro' | 'white-glove'>('pro');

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

  const createCheckoutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/billing/create-checkout-session', {
        plan: selectedPlan,
      });
      return response.json();
    },
    onSuccess: (data) => {
      if (data.url) {
        window.location.href = data.url;
      }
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
        title: t('subscribe.error.title'),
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

  const plans = [
    {
      id: 'pro' as const,
      name: t('subscribe.pro.title'),
      description: t('subscribe.pro.description'),
      price: '$29',
      period: t('subscribe.pricing.per_month'),
      icon: Crown,
      popular: true,
      features: [
        t('subscribe.pro.features.unlimited_invoices'),
        t('subscribe.pro.features.automated_tracking'),
        t('subscribe.pro.features.real_time_calculations'),
        t('subscribe.pro.features.compliance_alerts'),
        t('subscribe.pro.features.export_functionality'),
        t('subscribe.pro.features.email_support'),
      ],
      color: 'border-primary bg-primary/5',
      buttonColor: 'bg-primary hover:bg-primary/90',
    },
    {
      id: 'white-glove' as const,
      name: t('subscribe.white_glove.title'),
      description: t('subscribe.white_glove.description'),
      price: '$99',
      period: t('subscribe.pricing.per_month'),
      icon: Headphones,
      popular: false,
      features: [
        t('subscribe.white_glove.features.everything_pro'),
        t('subscribe.white_glove.features.dedicated_support'),
        t('subscribe.white_glove.features.custom_integrations'),
        t('subscribe.white_glove.features.priority_compliance'),
        t('subscribe.white_glove.features.phone_support'),
        t('subscribe.white_glove.features.quarterly_reviews'),
      ],
      color: 'border-accent bg-accent/5',
      buttonColor: 'bg-accent hover:bg-accent/90',
    },
  ];

  const handleSubscribe = () => {
    createCheckoutMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" asChild data-testid="back-to-dashboard">
                <a href="/dashboard">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  {t('subscribe.back_to_dashboard')}
                </a>
              </Button>
              <div className="h-6 w-px bg-border" />
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Calculator className="text-primary-foreground h-4 w-4" />
                </div>
                <span className="font-serif font-semibold text-lg">
                  {t('app.name')}
                </span>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              {user?.companyName || user?.email}
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-16 bg-gradient-to-br from-background to-muted/20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4">
            {t('subscribe.hero.title')}
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            {t('subscribe.hero.subtitle')}
          </p>
          <div className="flex items-center justify-center space-x-6 text-sm text-muted-foreground">
            <div className="flex items-center space-x-2">
              <Shield className="h-4 w-4 text-primary" />
              <span>{t('subscribe.hero.benefits.secure')}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Zap className="h-4 w-4 text-primary" />
              <span>{t('subscribe.hero.benefits.instant')}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-primary" />
              <span>{t('subscribe.hero.benefits.trusted')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Plans */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {plans.map((plan) => {
                const Icon = plan.icon;
                const isSelected = selectedPlan === plan.id;
                
                return (
                  <Card 
                    key={plan.id} 
                    className={`relative ${plan.color} ${isSelected ? 'ring-2 ring-primary' : ''}`}
                  >
                    {plan.popular && (
                      <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                        <Badge className="bg-primary text-primary-foreground px-4">
                          {t('subscribe.popular')}
                        </Badge>
                      </div>
                    )}
                    
                    <CardHeader className="text-center pb-2">
                      <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Icon className="text-primary h-8 w-8" />
                      </div>
                      <CardTitle className="text-2xl">{plan.name}</CardTitle>
                      <p className="text-muted-foreground">{plan.description}</p>
                      <div className="pt-4">
                        <div className="text-4xl font-bold">
                          {plan.price}
                          <span className="text-lg text-muted-foreground font-normal">
                            /{plan.period}
                          </span>
                        </div>
                      </div>
                    </CardHeader>
                    
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        {plan.features.map((feature, index) => (
                          <div key={index} className="flex items-start space-x-3">
                            <Check className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                            <span className="text-sm">{feature}</span>
                          </div>
                        ))}
                      </div>
                      
                      <div className="pt-4">
                        <Button
                          className={`w-full ${plan.buttonColor} text-white`}
                          size="lg"
                          onClick={() => {
                            setSelectedPlan(plan.id);
                            handleSubscribe();
                          }}
                          disabled={createCheckoutMutation.isPending}
                          data-testid={`subscribe-${plan.id}`}
                        >
                          {createCheckoutMutation.isPending && selectedPlan === plan.id ? (
                            <>
                              <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-2" />
                              {t('subscribe.processing')}
                            </>
                          ) : (
                            <>
                              <Crown className="h-4 w-4 mr-2" />
                              {t('subscribe.start_trial')}
                            </>
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Comparison */}
      <section className="py-16 bg-muted/20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-serif font-bold mb-4">
                {t('subscribe.comparison.title')}
              </h2>
              <p className="text-xl text-muted-foreground">
                {t('subscribe.comparison.subtitle')}
              </p>
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left p-4 font-medium">{t('subscribe.comparison.feature')}</th>
                        <th className="text-center p-4 font-medium">{t('subscribe.comparison.free')}</th>
                        <th className="text-center p-4 font-medium">{t('subscribe.comparison.pro')}</th>
                        <th className="text-center p-4 font-medium">{t('subscribe.comparison.white_glove')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { feature: t('subscribe.comparison.features.nexus_tracking'), free: true, pro: true, whiteGlove: true },
                        { feature: t('subscribe.comparison.features.compliance_alerts'), free: true, pro: true, whiteGlove: true },
                        { feature: t('subscribe.comparison.features.invoice_generation'), free: false, pro: true, whiteGlove: true },
                        { feature: t('subscribe.comparison.features.automated_tracking'), free: false, pro: true, whiteGlove: true },
                        { feature: t('subscribe.comparison.features.export_data'), free: false, pro: true, whiteGlove: true },
                        { feature: t('subscribe.comparison.features.email_support'), free: false, pro: true, whiteGlove: true },
                        { feature: t('subscribe.comparison.features.phone_support'), free: false, pro: false, whiteGlove: true },
                        { feature: t('subscribe.comparison.features.dedicated_manager'), free: false, pro: false, whiteGlove: true },
                      ].map((row, index) => (
                        <tr key={index} className="border-b border-border hover:bg-muted/20">
                          <td className="p-4">{row.feature}</td>
                          <td className="text-center p-4">
                            {row.free ? (
                              <Check className="h-5 w-5 text-primary mx-auto" />
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="text-center p-4">
                            {row.pro ? (
                              <Check className="h-5 w-5 text-primary mx-auto" />
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="text-center p-4">
                            {row.whiteGlove ? (
                              <Check className="h-5 w-5 text-primary mx-auto" />
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl font-serif font-bold mb-4">
              {t('subscribe.faq.title')}
            </h2>
            <p className="text-muted-foreground mb-8">
              {t('subscribe.faq.subtitle')}
            </p>
            <Button variant="outline" size="lg" asChild data-testid="contact-support">
              <a href="mailto:support@taxcompliancepro.com">
                <Headphones className="h-4 w-4 mr-2" />
                {t('subscribe.faq.contact_support')}
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border">
        <div className="container mx-auto px-4">
          <div className="text-center text-sm text-muted-foreground">
            <p>{t('subscribe.footer.secure_payment')}</p>
            <p className="mt-1">{t('subscribe.footer.cancel_anytime')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
