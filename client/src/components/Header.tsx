import { useAuth } from '@/hooks/useAuth';
import { useTier } from '@/contexts/TierContext';
import { LanguageSwitcher } from './LanguageSwitcher';
import { AlertsPanel } from './AlertsPanel';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Calculator, ChevronDown, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function Header() {
  const { user } = useAuth();
  const { tier } = useTier();
  const { t } = useTranslation();

  const tierConfig = {
    free: { label: 'Free', className: 'tier-badge free bg-muted text-muted-foreground' },
    pro: { label: 'Pro', className: 'tier-badge pro bg-primary text-primary-foreground' },
    'white-glove': { label: 'White Glove', className: 'tier-badge pro bg-primary text-primary-foreground' },
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Calculator className="text-primary-foreground h-4 w-4" />
            </div>
            <span className="font-serif font-semibold text-lg">
              {t('app.name', 'TaxCompliance Pro')}
            </span>
          </div>
        </div>
        
        <nav className="hidden md:flex items-center space-x-6 text-sm font-medium">
          <a href="/dashboard" className="text-foreground transition-colors hover:text-primary" data-testid="nav-dashboard">
            {t('nav.dashboard')}
          </a>
          <a href="/invoices" className="text-muted-foreground transition-colors hover:text-primary" data-testid="nav-invoices">
            {t('nav.invoices')}
          </a>
          <a href="/compliance" className="text-muted-foreground transition-colors hover:text-primary" data-testid="nav-compliance">
            {t('nav.compliance')}
          </a>
          <a href="/settings" className="text-muted-foreground transition-colors hover:text-primary" data-testid="nav-settings">
            {t('nav.settings')}
          </a>
        </nav>
        
        <div className="flex items-center space-x-4">
          <AlertsPanel />
          <LanguageSwitcher />
          
          {/* Tier Badge */}
          <div className={tierConfig[tier].className} data-testid="tier-badge">
            <span>{tierConfig[tier].label}</span>
          </div>
          
          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center space-x-2" data-testid="user-menu-trigger">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={user?.profileImageUrl || undefined} />
                  <AvatarFallback>
                    <User className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <span className="hidden md:block font-medium">
                  {user?.companyName || user?.email}
                </span>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <a href="/settings" data-testid="menu-settings">
                  {t('nav.settings')}
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href="/api/logout" data-testid="menu-logout">
                  {t('auth.logout')}
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
