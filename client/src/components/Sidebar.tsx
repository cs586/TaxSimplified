import { useTier } from '@/contexts/TierContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart3, 
  FileText, 
  MapPin, 
  Shield, 
  Settings, 
  ArrowRight,
  Plus,
  TriangleAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'wouter';

export function Sidebar() {
  const { canAccessFeature } = useTier();
  const { t } = useTranslation();
  const [location] = useLocation();

  const navigation = [
    {
      name: t('nav.dashboard'),
      href: '/dashboard',
      icon: BarChart3,
      current: location === '/dashboard' || location === '/',
    },
    {
      name: t('nav.invoices'),
      href: '/invoices',
      icon: FileText,
      current: location === '/invoices',
      badge: '3',
    },
    {
      name: t('nav.nexus_tracking'),
      href: '/nexus',
      icon: MapPin,
      current: location === '/nexus',
    },
    {
      name: t('nav.compliance'),
      href: '/compliance',
      icon: Shield,
      current: location === '/compliance',
      badge: '!',
      badgeVariant: 'destructive' as const,
    },
    {
      name: t('nav.settings'),
      href: '/settings',
      icon: Settings,
      current: location === '/settings',
    },
  ];

  return (
    <aside className="w-64 bg-card border-r border-border">
      <div className="p-6">
        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.name}
                href={item.href}
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                  item.current
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
                data-testid={`sidebar-${item.href.replace('/', '')}`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.name}</span>
                {item.badge && (
                  <Badge 
                    variant={item.badgeVariant || 'secondary'} 
                    className="ml-auto text-xs px-2 py-0.5"
                  >
                    {item.badge}
                  </Badge>
                )}
              </a>
            );
          })}
          
          <div className="pt-4 mt-4 border-t border-border">
            <div className="px-3 py-2">
              <div className="text-xs font-medium text-muted-foreground mb-2">
                {t('upgrade.title')}
              </div>
              <div className="bg-gradient-to-r from-primary/10 to-accent/10 p-3 rounded-lg">
                <div className="text-sm font-medium mb-1">
                  {t('upgrade.pro_title')}
                </div>
                <div className="text-xs text-muted-foreground mb-2">
                  {t('upgrade.pro_description')}
                </div>
                <Button 
                  size="sm" 
                  className="w-full" 
                  data-testid="upgrade-button"
                  onClick={() => window.location.href = '/subscribe'}
                >
                  {t('upgrade.button')}
                </Button>
              </div>
            </div>
          </div>
        </nav>
      </div>
    </aside>
  );
}
