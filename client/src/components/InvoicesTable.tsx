import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  FileText, 
  Search, 
  Download, 
  Eye, 
  MoreHorizontal,
  NotebookPen,
  Edit,
  CheckCircle,
  Clock,
  FileEdit,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { format } from 'date-fns';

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
    };
  };
  subtotal: string;
  tax: string;
  total: string;
  status: 'draft' | 'sent' | 'paid' | 'cancelled';
  createdAt: string;
}

export function InvoicesTable() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  const { data: invoices, isLoading } = useQuery<Invoice[]>({
    queryKey: ['/api/invoices'],
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      // This would typically export invoices to CSV/PDF
      console.log('Exporting invoices...');
    },
    onSuccess: () => {
      console.log('Export completed');
    },
  });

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

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{t('invoices.title')}</CardTitle>
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                type="text"
                placeholder={t('invoices.search_placeholder')}
                className="pl-10 pr-4 py-2 w-64"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="search-invoices"
              />
            </div>
            <Button 
              variant="outline"
              onClick={() => exportMutation.mutate()}
              disabled={exportMutation.isPending}
              data-testid="export-invoices"
            >
              <Download className="h-4 w-4 mr-2" />
              {t('invoices.export')}
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        {filteredInvoices.length === 0 ? (
          <div className="p-8 text-center">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">{t('invoices.empty.title')}</h3>
            <p className="text-muted-foreground mb-4">{t('invoices.empty.description')}</p>
            <Button data-testid="create-first-invoice">
              {t('invoices.create_first')}
            </Button>
          </div>
        ) : (
          <>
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
                            {invoice.customerData.name}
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
            
            <div className="p-4 border-t border-border">
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>
                  {t('invoices.pagination.showing', { 
                    shown: filteredInvoices.length, 
                    total: invoices?.length || 0 
                  })}
                </span>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" data-testid="prev-page">
                    {t('invoices.pagination.previous')}
                  </Button>
                  <Button variant="outline" size="sm" data-testid="next-page">
                    {t('invoices.pagination.next')}
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
