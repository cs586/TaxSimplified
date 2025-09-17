import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface ComplianceStatus {
  id: number;
  state: string;
  hasNexus: boolean;
  isRegistered: boolean;
  currentRevenue: string;
}

const statePositions: Record<string, { row: number; col: number; name: string }> = {
  'WA': { row: 1, col: 1, name: 'Washington' },
  'OR': { row: 2, col: 1, name: 'Oregon' },
  'CA': { row: 3, col: 1, name: 'California' },
  'NV': { row: 3, col: 2, name: 'Nevada' },
  'ID': { row: 1, col: 2, name: 'Idaho' },
  'MT': { row: 1, col: 3, name: 'Montana' },
  'WY': { row: 2, col: 3, name: 'Wyoming' },
  'UT': { row: 2, col: 2, name: 'Utah' },
  'CO': { row: 3, col: 3, name: 'Colorado' },
  'AZ': { row: 4, col: 2, name: 'Arizona' },
  'NM': { row: 4, col: 3, name: 'New Mexico' },
  'TX': { row: 4, col: 4, name: 'Texas' },
  'OK': { row: 3, col: 4, name: 'Oklahoma' },
  'KS': { row: 3, col: 5, name: 'Kansas' },
  'NE': { row: 2, col: 4, name: 'Nebraska' },
  'SD': { row: 1, col: 4, name: 'South Dakota' },
  'ND': { row: 1, col: 5, name: 'North Dakota' },
  'MN': { row: 1, col: 6, name: 'Minnesota' },
  'IA': { row: 2, col: 6, name: 'Iowa' },
  'MO': { row: 3, col: 6, name: 'Missouri' },
  'AR': { row: 4, col: 5, name: 'Arkansas' },
  'LA': { row: 5, col: 5, name: 'Louisiana' },
  'MS': { row: 5, col: 6, name: 'Mississippi' },
  'AL': { row: 5, col: 7, name: 'Alabama' },
  'TN': { row: 4, col: 6, name: 'Tennessee' },
  'KY': { row: 3, col: 7, name: 'Kentucky' },
  'IL': { row: 2, col: 7, name: 'Illinois' },
  'WI': { row: 1, col: 7, name: 'Wisconsin' },
  'IN': { row: 2, col: 8, name: 'Indiana' },
  'MI': { row: 1, col: 8, name: 'Michigan' },
  'OH': { row: 2, col: 9, name: 'Ohio' },
  'WV': { row: 3, col: 9, name: 'West Virginia' },
  'VA': { row: 4, col: 9, name: 'Virginia' },
  'NC': { row: 5, col: 8, name: 'North Carolina' },
  'SC': { row: 5, col: 9, name: 'South Carolina' },
  'GA': { row: 6, col: 8, name: 'Georgia' },
  'FL': { row: 7, col: 8, name: 'Florida' },
  'PA': { row: 3, col: 10, name: 'Pennsylvania' },
  'NY': { row: 2, col: 10, name: 'New York' },
  'VT': { row: 1, col: 10, name: 'Vermont' },
  'NH': { row: 1, col: 11, name: 'New Hampshire' },
  'ME': { row: 1, col: 12, name: 'Maine' },
  'MA': { row: 2, col: 11, name: 'Massachusetts' },
  'RI': { row: 3, col: 11, name: 'Rhode Island' },
  'CT': { row: 2, col: 12, name: 'Connecticut' },
  'NJ': { row: 4, col: 10, name: 'New Jersey' },
  'DE': { row: 5, col: 10, name: 'Delaware' },
  'MD': { row: 4, col: 11, name: 'Maryland' },
};

export function NexusMap() {
  const { t } = useTranslation();

  const { data: complianceStatus } = useQuery<ComplianceStatus[]>({
    queryKey: ['/api/compliance/status'],
  });

  const getStateStatus = (state: string): 'registered' | 'nexus' | 'approaching' | 'action' | 'none' => {
    const status = complianceStatus?.find(s => s.state === state);
    if (!status) return 'none';
    
    if (status.isRegistered) return 'registered';
    if (status.hasNexus) return 'action';
    
    const revenue = parseFloat(status.currentRevenue);
    if (revenue > 75000) return 'approaching';
    if (revenue > 0) return 'nexus';
    
    return 'none';
  };

  const getStateColor = (status: string): string => {
    switch (status) {
      case 'registered': return 'bg-chart-4/50 border-chart-4';
      case 'nexus': return 'bg-chart-2/50 border-chart-2';
      case 'approaching': return 'bg-chart-3/50 border-chart-3';
      case 'action': return 'bg-destructive/50 border-destructive';
      default: return 'bg-muted/30 border-muted/50 opacity-50';
    }
  };

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>{t('nexus.map.title')}</CardTitle>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-sm text-muted-foreground hover:text-foreground"
            data-testid="view-full-map"
          >
            {t('nexus.map.view_details')} <ExternalLink className="ml-1 h-3 w-3" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* US Map Grid */}
        <div className="h-80 bg-muted/20 rounded-lg flex items-center justify-center relative overflow-hidden p-4">
          <div className="grid grid-cols-12 grid-rows-8 gap-1 h-full w-full max-w-4xl">
            {Object.entries(statePositions).map(([state, pos]) => {
              const status = getStateStatus(state);
              const colors = getStateColor(status);
              
              return (
                <div
                  key={state}
                  className={`${colors} rounded border relative group cursor-pointer transition-all hover:scale-110 hover:z-10`}
                  style={{
                    gridColumn: pos.col,
                    gridRow: pos.row,
                  }}
                  title={`${pos.name} - ${t(`nexus.status.${status}`)}`}
                  data-testid={`state-${state}`}
                >
                  <div className="absolute inset-0 flex items-center justify-center text-xs font-mono opacity-0 group-hover:opacity-100 bg-background/90 rounded">
                    {state}
                  </div>
                </div>
              );
            })}
          </div>
          
          {/* Legend */}
          <div className="absolute bottom-4 left-4 bg-background/90 backdrop-blur-sm border border-border rounded-lg p-3">
            <div className="text-xs font-medium mb-2">{t('nexus.map.legend')}</div>
            <div className="space-y-1 text-xs">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-chart-4/50 rounded border border-chart-4"></div>
                <span>{t('nexus.status.registered')}</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-chart-2/50 rounded border border-chart-2"></div>
                <span>{t('nexus.status.nexus')}</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-chart-3/50 rounded border border-chart-3"></div>
                <span>{t('nexus.status.approaching')}</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-destructive/50 rounded border border-destructive"></div>
                <span>{t('nexus.status.action')}</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
