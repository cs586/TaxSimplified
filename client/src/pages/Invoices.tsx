import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useTier } from '@/contexts/TierContext';
import { useToast } from '@/hooks/use-toast';
import { isUnauthorizedError } from '@/lib/authUtils';
import { apiRequest } from '@/lib/queryClient';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { 
  FileText, 
  Plus, 
  Search, 
  Download, 
  Eye, 
  MoreHorizontal,
  Calculator,
  CheckCircle,
  Clock,
  FileEdit,
} from 'lucide-react';
import { format } from 'date-fns';
import { useEffect } from 'react';

interface Invoice {
  id: string;
  invoiceNumber: string;
  customerData: {
    name: string;
    email: string;
    address: {
      street: string;
      city: string;
      state: string;
      zip: string;
      country: string;
    };
  };
  lineItems: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    discount: number;
  }>;
  subtotal: string;
  tax: string;
  total: string;
  status: 'draft' | 'sent' | 'paid' | 'cancelled';
  createdAt: string;
}

interface CreateInvoiceForm {
  customerData: {
    name: string;
    email: string;
    address: {
      street: string;
      city: string;
      state: string;
      zip: string;
      country: string;
    };
  };
  lineItems: Array<{
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
    discount: number;
  }>;
  businessAddress: {
    street: string;
    city: string;
    state: string;
    zip: string;
  };
}

export default function Invoices() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const { canAccessFeature } = useTier();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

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

  const { data: invoices, isLoading: invoicesLoading } = useQuery<Invoice[]>({
    queryKey: ['/api/invoices'],
    enabled: isAuthenticated,
  });

  const createInvoiceMutation = useMutation({
    mutationFn: async (invoiceData: CreateInvoiceForm) => {
      const response = await apiRequest('POST', '/api/invoices/create', invoiceData);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: t('invoices.create.success.title'),
        description: t('invoices.create.success.description'),
      });
      queryClient.invalidateQueries({ queryKey: ['/api/invoices'] });
      setShowCreateModal(false);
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
        title: t('invoices.create.error.title'),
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid': return <CheckCircle className="h-3 w-3" />;
      case 'sent': case 'pending': return <Clock className="h-3 w-3" />;
      case 'draft': return <FileEdit className="h-3 w-3" />;
      default: return <FileText className="h-3 w-3" />;
    }
  };

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'paid': return 'default';
      case 'sent': case 'pending': return 'secondary';
      case 'draft': return 'outline';
      default: return 'outline';
    }
  };

  const filteredInvoices = invoices?.filter(invoice =>
    invoice.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
    invoice.customerData.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    invoice.customerData.email.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const handleCreateInvoice = () => {
    if (!canAccessFeature('invoice-creation')) {
      toast({
        title: t('upgrade.required'),
        description: t('upgrade.invoice_feature'),
        variant: 'destructive',
      });
      return;
    }
    setShowCreateModal(true);
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-serif font-semibold">{t('invoices.title')}</h1>
            <p className="text-muted-foreground">{t('invoices.description')}</p>
          </div>
          <Button onClick={handleCreateInvoice} data-testid="create-invoice-button">
            <Plus className="h-4 w-4 mr-2" />
            {t('invoices.create.title')}
          </Button>
        </div>

        {/* Search and Filters */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  type="text"
                  placeholder={t('invoices.search_placeholder')}
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="search-invoices"
                />
              </div>
              <Button variant="outline" data-testid="export-invoices">
                <Download className="h-4 w-4 mr-2" />
                {t('invoices.export')}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Invoices Table */}
        <Card>
          <CardContent className="p-0">
            {invoicesLoading ? (
              <div className="p-8 text-center">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
              </div>
            ) : filteredInvoices.length === 0 ? (
              <div className="p-8 text-center">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">{t('invoices.empty.title')}</h3>
                <p className="text-muted-foreground mb-4">{t('invoices.empty.description')}</p>
                <Button onClick={handleCreateInvoice} data-testid="create-first-invoice">
                  {t('invoices.create_first')}
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('invoices.table.invoice')}</TableHead>
                    <TableHead>{t('invoices.table.customer')}</TableHead>
                    <TableHead>{t('invoices.table.amount')}</TableHead>
                    <TableHead>{t('invoices.table.tax')}</TableHead>
                    <TableHead>{t('invoices.table.status')}</TableHead>
                    <TableHead>{t('invoices.table.date')}</TableHead>
                    <TableHead className="text-right">{t('invoices.table.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.map((invoice) => (
                    <TableRow key={invoice.id} data-testid={`invoice-row-${invoice.id}`}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                            <FileText className="text-primary h-4 w-4" />
                          </div>
                          <div>
                            <div className="font-medium text-sm">{invoice.invoiceNumber}</div>
                            <div className="text-xs text-muted-foreground">
                              {invoice.lineItems[0]?.description || 'Service'}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium text-sm">{invoice.customerData.name}</div>
                          <div className="text-xs text-muted-foreground">{invoice.customerData.email}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-sm font-mono">
                          {parseFloat(invoice.subtotal).toLocaleString('en-US', {
                            style: 'currency',
                            currency: 'USD',
                          })}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-sm font-mono text-chart-3">
                          {parseFloat(invoice.tax).toLocaleString('en-US', {
                            style: 'currency',
                            currency: 'USD',
                          })}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {invoice.customerData.address.state}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={getStatusVariant(invoice.status)}
                          className="flex items-center gap-1 w-fit"
                        >
                          {getStatusIcon(invoice.status)}
                          <span className="capitalize">{invoice.status}</span>
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {format(new Date(invoice.createdAt), 'MMM dd, yyyy')}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {format(new Date(invoice.createdAt), 'h:mm a')}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            data-testid={`view-invoice-${invoice.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            data-testid={`download-invoice-${invoice.id}`}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            data-testid={`invoice-menu-${invoice.id}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Create Invoice Modal */}
        <CreateInvoiceModal 
          open={showCreateModal}
          onOpenChange={setShowCreateModal}
          onSubmit={createInvoiceMutation.mutate}
          isSubmitting={createInvoiceMutation.isPending}
        />
      </div>
    </Layout>
  );
}

function CreateInvoiceModal({ 
  open, 
  onOpenChange, 
  onSubmit, 
  isSubmitting 
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: CreateInvoiceForm) => void;
  isSubmitting: boolean;
}) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<CreateInvoiceForm>({
    customerData: {
      name: '',
      email: '',
      address: {
        street: '',
        city: '',
        state: '',
        zip: '',
        country: 'US',
      },
    },
    lineItems: [{
      id: '1',
      description: '',
      quantity: 1,
      unitPrice: 0,
      discount: 0,
    }],
    businessAddress: {
      street: '',
      city: '',
      state: '',
      zip: '',
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const addLineItem = () => {
    setFormData(prev => ({
      ...prev,
      lineItems: [
        ...prev.lineItems,
        {
          id: (prev.lineItems.length + 1).toString(),
          description: '',
          quantity: 1,
          unitPrice: 0,
          discount: 0,
        }
      ]
    }));
  };

  const updateLineItem = (index: number, field: keyof typeof formData.lineItems[0], value: string | number) => {
    setFormData(prev => ({
      ...prev,
      lineItems: prev.lineItems.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const removeLineItem = (index: number) => {
    if (formData.lineItems.length > 1) {
      setFormData(prev => ({
        ...prev,
        lineItems: prev.lineItems.filter((_, i) => i !== index)
      }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('invoices.create.title')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Customer Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">{t('invoices.create.customer_info')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="customerName">{t('invoices.create.customer_name')}</Label>
                <Input
                  id="customerName"
                  required
                  value={formData.customerData.name}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    customerData: { ...prev.customerData, name: e.target.value }
                  }))}
                  data-testid="input-customer-name"
                />
              </div>
              <div>
                <Label htmlFor="customerEmail">{t('invoices.create.customer_email')}</Label>
                <Input
                  id="customerEmail"
                  type="email"
                  required
                  value={formData.customerData.email}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    customerData: { ...prev.customerData, email: e.target.value }
                  }))}
                  data-testid="input-customer-email"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="customerAddress">{t('invoices.create.customer_address')}</Label>
              <Input
                id="customerAddress"
                required
                value={formData.customerData.address.street}
                onChange={(e) => setFormData(prev => ({
                  ...prev,
                  customerData: { 
                    ...prev.customerData, 
                    address: { ...prev.customerData.address, street: e.target.value }
                  }
                }))}
                data-testid="input-customer-address"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="customerCity">{t('invoices.create.city')}</Label>
                <Input
                  id="customerCity"
                  required
                  value={formData.customerData.address.city}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    customerData: { 
                      ...prev.customerData, 
                      address: { ...prev.customerData.address, city: e.target.value }
                    }
                  }))}
                  data-testid="input-customer-city"
                />
              </div>
              <div>
                <Label htmlFor="customerState">{t('invoices.create.state')}</Label>
                <Input
                  id="customerState"
                  required
                  maxLength={2}
                  value={formData.customerData.address.state}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    customerData: { 
                      ...prev.customerData, 
                      address: { ...prev.customerData.address, state: e.target.value.toUpperCase() }
                    }
                  }))}
                  data-testid="input-customer-state"
                />
              </div>
              <div>
                <Label htmlFor="customerZip">{t('invoices.create.zip')}</Label>
                <Input
                  id="customerZip"
                  required
                  value={formData.customerData.address.zip}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    customerData: { 
                      ...prev.customerData, 
                      address: { ...prev.customerData.address, zip: e.target.value }
                    }
                  }))}
                  data-testid="input-customer-zip"
                />
              </div>
            </div>
          </div>

          {/* Business Address */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">{t('invoices.create.business_address')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="businessStreet">{t('invoices.create.street')}</Label>
                <Input
                  id="businessStreet"
                  required
                  value={formData.businessAddress.street}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    businessAddress: { ...prev.businessAddress, street: e.target.value }
                  }))}
                  data-testid="input-business-street"
                />
              </div>
              <div>
                <Label htmlFor="businessCity">{t('invoices.create.city')}</Label>
                <Input
                  id="businessCity"
                  required
                  value={formData.businessAddress.city}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    businessAddress: { ...prev.businessAddress, city: e.target.value }
                  }))}
                  data-testid="input-business-city"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="businessState">{t('invoices.create.state')}</Label>
                <Input
                  id="businessState"
                  required
                  maxLength={2}
                  value={formData.businessAddress.state}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    businessAddress: { ...prev.businessAddress, state: e.target.value.toUpperCase() }
                  }))}
                  data-testid="input-business-state"
                />
              </div>
              <div>
                <Label htmlFor="businessZip">{t('invoices.create.zip')}</Label>
                <Input
                  id="businessZip"
                  required
                  value={formData.businessAddress.zip}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    businessAddress: { ...prev.businessAddress, zip: e.target.value }
                  }))}
                  data-testid="input-business-zip"
                />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">{t('invoices.create.line_items')}</h3>
              <Button type="button" variant="outline" size="sm" onClick={addLineItem}>
                <Plus className="h-4 w-4 mr-2" />
                {t('invoices.create.add_item')}
              </Button>
            </div>
            
            {formData.lineItems.map((item, index) => (
              <div key={index} className="grid grid-cols-1 md:grid-cols-5 gap-3 p-3 border border-border rounded-lg">
                <div className="md:col-span-2">
                  <Label>{t('invoices.create.description')}</Label>
                  <Textarea
                    value={item.description}
                    onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                    placeholder={t('invoices.create.description_placeholder')}
                    className="min-h-[60px]"
                    data-testid={`input-description-${index}`}
                  />
                </div>
                <div>
                  <Label>{t('invoices.create.quantity')}</Label>
                  <Input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) => updateLineItem(index, 'quantity', parseInt(e.target.value) || 1)}
                    data-testid={`input-quantity-${index}`}
                  />
                </div>
                <div>
                  <Label>{t('invoices.create.unit_price')}</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unitPrice}
                    onChange={(e) => updateLineItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                    data-testid={`input-unit-price-${index}`}
                  />
                </div>
                <div className="flex items-end">
                  {formData.lineItems.length > 1 && (
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      onClick={() => removeLineItem(index)}
                      data-testid={`remove-item-${index}`}
                    >
                      {t('common.remove')}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-border">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              data-testid="cancel-invoice"
            >
              {t('common.cancel')}
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting}
              data-testid="create-invoice-submit"
            >
              <Calculator className="h-4 w-4 mr-2" />
              {isSubmitting ? t('invoices.create.creating') : t('invoices.create.create_invoice')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
