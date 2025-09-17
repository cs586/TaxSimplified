import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calculator, MapPin, FileText, Shield, ArrowRight, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Landing() {
  const { t } = useTranslation();

  const features = [
    {
      icon: MapPin,
      title: t('landing.features.nexus_tracking.title'),
      description: t('landing.features.nexus_tracking.description'),
    },
    {
      icon: FileText,
      title: t('landing.features.invoice_generation.title'),
      description: t('landing.features.invoice_generation.description'),
    },
    {
      icon: Shield,
      title: t('landing.features.compliance.title'),
      description: t('landing.features.compliance.description'),
    },
  ];

  const benefits = [
    t('landing.benefits.automated_tracking'),
    t('landing.benefits.real_time_calculations'),
    t('landing.benefits.compliance_alerts'),
    t('landing.benefits.professional_invoices'),
    t('landing.benefits.bilingual_support'),
    t('landing.benefits.expert_guidance'),
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Calculator className="text-primary-foreground h-4 w-4" />
              </div>
              <span className="font-serif font-semibold text-lg">
                {t('app.name')}
              </span>
            </div>
            <Button asChild data-testid="login-button">
              <a href="/api/login">
                {t('auth.login')}
              </a>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 bg-gradient-to-br from-background to-muted/20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-serif font-bold mb-6">
            {t('landing.hero.title')}
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
            {t('landing.hero.subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild data-testid="get-started-button">
              <a href="/api/login">
                {t('landing.hero.get_started')}
                <ArrowRight className="ml-2 h-5 w-5" />
              </a>
            </Button>
            <Button size="lg" variant="outline" data-testid="learn-more-button">
              {t('landing.hero.learn_more')}
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-serif font-bold mb-4">
              {t('landing.features.title')}
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {t('landing.features.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="text-center">
                  <CardHeader>
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                      <Icon className="text-primary h-6 w-6" />
                    </div>
                    <CardTitle>{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-base">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-muted/20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-serif font-bold mb-6">
                {t('landing.benefits.title')}
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                {t('landing.benefits.subtitle')}
              </p>
              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-start space-x-3">
                    <CheckCircle className="text-primary h-5 w-5 mt-0.5 flex-shrink-0" />
                    <span>{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-card border border-border rounded-lg p-8">
              <h3 className="text-xl font-semibold mb-4">
                {t('landing.cta.title')}
              </h3>
              <p className="text-muted-foreground mb-6">
                {t('landing.cta.description')}
              </p>
              <Button className="w-full" size="lg" asChild data-testid="start-free-trial">
                <a href="/api/login">
                  {t('landing.cta.button')}
                </a>
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-3">
                {t('landing.cta.no_credit_card')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-border">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <div className="w-6 h-6 bg-primary rounded-lg flex items-center justify-center">
                <Calculator className="text-primary-foreground h-3 w-3" />
              </div>
              <span className="font-serif font-semibold">
                {t('app.name')}
              </span>
            </div>
            <p className="text-muted-foreground">
              {t('landing.footer.copyright')}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
