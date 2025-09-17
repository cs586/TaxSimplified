import { createContext, useContext, ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';

type SubscriptionTier = 'free' | 'pro' | 'white-glove';

interface TierContextType {
  tier: SubscriptionTier;
  isPro: boolean;
  isWhiteGlove: boolean;
  canAccessFeature: (feature: string) => boolean;
}

const TierContext = createContext<TierContextType | undefined>(undefined);

const featureMap: Record<string, SubscriptionTier[]> = {
  'invoice-creation': ['pro', 'white-glove'],
  'automated-tracking': ['pro', 'white-glove'],
  'auto-registration': ['pro', 'white-glove'],
  'export-invoices': ['pro', 'white-glove'],
  'advanced-analytics': ['white-glove'],
  'dedicated-support': ['white-glove'],
};

export function TierProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const tier: SubscriptionTier = user?.subscriptionTier || 'free';

  const isPro = tier === 'pro' || tier === 'white-glove';
  const isWhiteGlove = tier === 'white-glove';

  const canAccessFeature = (feature: string): boolean => {
    const requiredTiers = featureMap[feature];
    if (!requiredTiers) return true; // Feature available to all
    return requiredTiers.includes(tier);
  };

  return (
    <TierContext.Provider value={{
      tier,
      isPro,
      isWhiteGlove,
      canAccessFeature,
    }}>
      {children}
    </TierContext.Provider>
  );
}

export function useTier() {
  const context = useContext(TierContext);
  if (context === undefined) {
    throw new Error('useTier must be used within a TierProvider');
  }
  return context;
}
