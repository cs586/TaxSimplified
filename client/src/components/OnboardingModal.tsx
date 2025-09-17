import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { ArrowRight, ArrowLeft } from 'lucide-react';

interface OnboardingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface OnboardingData {
  companyName: string;
  businessType: string;
  businessAddress: string;
  foundedYear: number;
  employeeCount: string;
  historicalRevenue: Array<{
    state: string;
    revenue: number;
    transactions: number;
  }>;
}

const initialData: OnboardingData = {
  companyName: '',
  businessType: '',
  businessAddress: '',
  foundedYear: new Date().getFullYear(),
  employeeCount: '',
  historicalRevenue: [],
};

export function OnboardingModal({ open, onOpenChange }: OnboardingModalProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<OnboardingData>(initialData);

  const totalSteps = 3;
  const progress = (currentStep / totalSteps) * 100;

  const submitMutation = useMutation({
    mutationFn: async (onboardingData: OnboardingData) => {
      await apiRequest('POST', '/api/onboarding/initial-assessment', onboardingData);
    },
    onSuccess: () => {
      toast({
        title: t('onboarding.success.title'),
        description: t('onboarding.success.description'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/compliance/status'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      onOpenChange(false);
      setCurrentStep(1);
      setData(initialData);
    },
    onError: (error) => {
      toast({
        title: t('onboarding.error.title'),
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      submitMutation.mutate(data);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return data.companyName && data.businessType && data.businessAddress;
      case 2:
        return data.foundedYear && data.employeeCount;
      case 3:
        return data.historicalRevenue.length > 0;
      default:
        return false;
    }
  };

  const addRevenueEntry = () => {
    setData(prev => ({
      ...prev,
      historicalRevenue: [
        ...prev.historicalRevenue,
        { state: '', revenue: 0, transactions: 0 }
      ]
    }));
  };

  const updateRevenueEntry = (index: number, field: keyof typeof data.historicalRevenue[0], value: string | number) => {
    setData(prev => ({
      ...prev,
      historicalRevenue: prev.historicalRevenue.map((entry, i) =>
        i === index ? { ...entry, [field]: value } : entry
      )
    }));
  };

  const removeRevenueEntry = (index: number) => {
    setData(prev => ({
      ...prev,
      historicalRevenue: prev.historicalRevenue.filter((_, i) => i !== index)
    }));
  };

  const steps = [
    {
      title: t('onboarding.step1.title'),
      description: t('onboarding.step1.description'),
    },
    {
      title: t('onboarding.step2.title'),
      description: t('onboarding.step2.description'),
    },
    {
      title: t('onboarding.step3.title'),
      description: t('onboarding.step3.description'),
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('onboarding.title')}</DialogTitle>
          <p className="text-muted-foreground">{t('onboarding.subtitle')}</p>
        </DialogHeader>

        <div className="space-y-6">
          {/* Progress */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{t('onboarding.step')} {currentStep} {t('onboarding.of')} {totalSteps}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Step Content */}
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">{steps[currentStep - 1].title}</h3>
              <p className="text-muted-foreground">{steps[currentStep - 1].description}</p>
            </div>

            {/* Step 1: Company Information */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="companyName">{t('onboarding.company_name')}</Label>
                    <Input
                      id="companyName"
                      value={data.companyName}
                      onChange={(e) => setData(prev => ({ ...prev, companyName: e.target.value }))}
                      placeholder="Acme SaaS Inc."
                      data-testid="input-company-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="businessType">{t('onboarding.business_type')}</Label>
                    <Select 
                      value={data.businessType} 
                      onValueChange={(value) => setData(prev => ({ ...prev, businessType: value }))}
                    >
                      <SelectTrigger data-testid="select-business-type">
                        <SelectValue placeholder={t('onboarding.select_business_type')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="saas">SaaS/Software</SelectItem>
                        <SelectItem value="ecommerce">E-commerce</SelectItem>
                        <SelectItem value="digital">Digital Services</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="businessAddress">{t('onboarding.business_address')}</Label>
                  <Input
                    id="businessAddress"
                    value={data.businessAddress}
                    onChange={(e) => setData(prev => ({ ...prev, businessAddress: e.target.value }))}
                    placeholder="123 Main St, San Francisco, CA 94102"
                    data-testid="input-business-address"
                  />
                </div>
              </div>
            )}

            {/* Step 2: Business Details */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="foundedYear">{t('onboarding.founded_year')}</Label>
                    <Input
                      id="foundedYear"
                      type="number"
                      value={data.foundedYear}
                      onChange={(e) => setData(prev => ({ ...prev, foundedYear: parseInt(e.target.value) }))}
                      min="1900"
                      max={new Date().getFullYear()}
                      data-testid="input-founded-year"
                    />
                  </div>
                  <div>
                    <Label htmlFor="employeeCount">{t('onboarding.employee_count')}</Label>
                    <Select 
                      value={data.employeeCount} 
                      onValueChange={(value) => setData(prev => ({ ...prev, employeeCount: value }))}
                    >
                      <SelectTrigger data-testid="select-employee-count">
                        <SelectValue placeholder={t('onboarding.select_employee_count')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1-10">1-10</SelectItem>
                        <SelectItem value="11-50">11-50</SelectItem>
                        <SelectItem value="51-200">51-200</SelectItem>
                        <SelectItem value="200+">200+</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Historical Revenue */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-medium">{t('onboarding.historical_revenue')}</h4>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={addRevenueEntry}
                    data-testid="add-revenue-entry"
                  >
                    {t('onboarding.add_state')}
                  </Button>
                </div>
                
                {data.historicalRevenue.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>{t('onboarding.no_revenue_data')}</p>
                    <Button 
                      variant="outline" 
                      onClick={addRevenueEntry} 
                      className="mt-2"
                      data-testid="add-first-revenue-entry"
                    >
                      {t('onboarding.add_first_state')}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {data.historicalRevenue.map((entry, index) => (
                      <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-3 p-3 border border-border rounded-lg">
                        <div>
                          <Label>{t('onboarding.state')}</Label>
                          <Select 
                            value={entry.state} 
                            onValueChange={(value) => updateRevenueEntry(index, 'state', value)}
                          >
                            <SelectTrigger data-testid={`select-state-${index}`}>
                              <SelectValue placeholder={t('onboarding.select_state')} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="CA">California</SelectItem>
                              <SelectItem value="NY">New York</SelectItem>
                              <SelectItem value="TX">Texas</SelectItem>
                              <SelectItem value="FL">Florida</SelectItem>
                              <SelectItem value="WA">Washington</SelectItem>
                              <SelectItem value="IL">Illinois</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>{t('onboarding.revenue')}</Label>
                          <Input
                            type="number"
                            value={entry.revenue}
                            onChange={(e) => updateRevenueEntry(index, 'revenue', parseFloat(e.target.value) || 0)}
                            placeholder="0"
                            data-testid={`input-revenue-${index}`}
                          />
                        </div>
                        <div>
                          <Label>{t('onboarding.transactions')}</Label>
                          <Input
                            type="number"
                            value={entry.transactions}
                            onChange={(e) => updateRevenueEntry(index, 'transactions', parseInt(e.target.value) || 0)}
                            placeholder="0"
                            data-testid={`input-transactions-${index}`}
                          />
                        </div>
                        <div className="flex items-end">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => removeRevenueEntry(index)}
                            data-testid={`remove-revenue-${index}`}
                          >
                            {t('common.remove')}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="flex justify-between pt-6 border-t border-border">
            <Button 
              variant="ghost" 
              onClick={() => onOpenChange(false)}
              data-testid="skip-onboarding"
            >
              {t('onboarding.skip')}
            </Button>
            
            <div className="flex space-x-3">
              {currentStep > 1 && (
                <Button 
                  variant="outline" 
                  onClick={prevStep}
                  data-testid="prev-step"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  {t('onboarding.back')}
                </Button>
              )}
              <Button 
                onClick={nextStep}
                disabled={!canProceed() || submitMutation.isPending}
                data-testid="next-step"
              >
                {currentStep === totalSteps ? (
                  submitMutation.isPending ? t('onboarding.completing') : t('onboarding.complete')
                ) : (
                  <>
                    {t('onboarding.next')}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
