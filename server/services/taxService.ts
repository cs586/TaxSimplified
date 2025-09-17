import { z } from 'zod';

// TaxJar API types and schemas
const taxCalculationSchema = z.object({
  from_country: z.string().default('US'),
  from_zip: z.string(),
  from_state: z.string(),
  from_city: z.string().optional(),
  from_street: z.string().optional(),
  to_country: z.string().default('US'),
  to_zip: z.string(),
  to_state: z.string(),
  to_city: z.string().optional(),
  to_street: z.string().optional(),
  amount: z.number(),
  shipping: z.number().default(0),
  line_items: z.array(z.object({
    id: z.string(),
    quantity: z.number(),
    product_tax_code: z.string().optional(),
    unit_price: z.number(),
    discount: z.number().default(0),
  })).optional(),
});

type TaxCalculationRequest = z.infer<typeof taxCalculationSchema>;

interface TaxCalculationResponse {
  tax: {
    order_total_amount: number;
    shipping: number;
    taxable_amount: number;
    amount_to_collect: number;
    rate: number;
    has_nexus: boolean;
    freight_taxable: boolean;
    tax_source: string;
    jurisdictions: {
      country: string;
      state: string;
      county?: string;
      city?: string;
    };
    breakdown?: {
      taxable_amount: number;
      tax_collectable: number;
      combined_tax_rate: number;
      state_taxable_amount: number;
      state_tax_rate: number;
      state_tax_collectable: number;
      county_taxable_amount?: number;
      county_tax_rate?: number;
      county_tax_collectable?: number;
      city_taxable_amount?: number;
      city_tax_rate?: number;
      city_tax_collectable?: number;
      special_district_taxable_amount?: number;
      special_tax_rate?: number;
      special_district_tax_collectable?: number;
      line_items?: Array<{
        id: string;
        taxable_amount: number;
        tax_collectable: number;
        combined_tax_rate: number;
        state_taxable_amount: number;
        state_sales_tax_rate: number;
        state_amount: number;
        county_taxable_amount?: number;
        county_tax_rate?: number;
        county_amount?: number;
        city_taxable_amount?: number;
        city_tax_rate?: number;
        city_amount?: number;
        special_district_taxable_amount?: number;
        special_tax_rate?: number;
        special_district_amount?: number;
      }>;
    };
  };
}

interface MockTaxCalculationResponse {
  amount_to_collect: number;
  rate: number;
  has_nexus: boolean;
  tax_source: string;
  breakdown: {
    combined_tax_rate: number;
    state_tax_rate: number;
    county_tax_rate?: number;
    city_tax_rate?: number;
  };
}

class TaxService {
  private apiKey: string | undefined;
  private apiUrl = 'https://api.taxjar.com/v2';
  private timeout = 5000; // 5 second timeout

  constructor() {
    this.apiKey = process.env.TAXJAR_API_KEY;
  }

  async calculateTax(params: TaxCalculationRequest): Promise<TaxCalculationResponse | MockTaxCalculationResponse> {
    // Validate input
    const validatedParams = taxCalculationSchema.parse(params);

    // If no API key is available, use mock service
    if (!this.apiKey) {
      console.warn('TaxJar API key not found, using mock tax calculation service');
      return this.getMockTaxCalculation(validatedParams);
    }

    try {
      // Make request to TaxJar API with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.apiUrl}/taxes`, {
        method: 'POST',
        headers: {
          'Authorization': `Token token="${this.apiKey}"`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validatedParams),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`TaxJar API error: ${response.status} ${response.statusText}`);
      }

      const data: TaxCalculationResponse = await response.json();
      return data;

    } catch (error) {
      console.error('TaxJar API error, falling back to mock service:', error);
      return this.getMockTaxCalculation(validatedParams);
    }
  }

  private getMockTaxCalculation(params: TaxCalculationRequest): MockTaxCalculationResponse {
    // Mock tax rates by state (simplified)
    const stateTaxRates: Record<string, { state: number; local?: number }> = {
      'CA': { state: 0.0725, local: 0.0175 }, // California: 7.25% + 1.75% avg local
      'NY': { state: 0.08, local: 0.048 }, // New York: 8% + 4.8% avg local
      'TX': { state: 0.0625, local: 0.02 }, // Texas: 6.25% + 2% avg local
      'FL': { state: 0.06, local: 0.0075 }, // Florida: 6% + 0.75% avg local
      'WA': { state: 0.065, local: 0.025 }, // Washington: 6.5% + 2.5% avg local
      'NV': { state: 0.0475, local: 0.035 }, // Nevada: 4.75% + 3.5% avg local
    };

    const stateInfo = stateTaxRates[params.to_state.toUpperCase()];
    
    if (!stateInfo) {
      // No nexus for unsupported states
      return {
        amount_to_collect: 0,
        rate: 0,
        has_nexus: false,
        tax_source: 'mock',
        breakdown: {
          combined_tax_rate: 0,
          state_tax_rate: 0,
        },
      };
    }

    const stateRate = stateInfo.state;
    const localRate = stateInfo.local || 0;
    const combinedRate = stateRate + localRate;
    const taxAmount = params.amount * combinedRate;

    return {
      amount_to_collect: Math.round(taxAmount * 100) / 100, // Round to 2 decimal places
      rate: combinedRate,
      has_nexus: true,
      tax_source: 'mock',
      breakdown: {
        combined_tax_rate: combinedRate,
        state_tax_rate: stateRate,
        county_tax_rate: localRate > 0 ? localRate * 0.6 : undefined,
        city_tax_rate: localRate > 0 ? localRate * 0.4 : undefined,
      },
    };
  }

  async validateAddress(address: {
    country?: string;
    state: string;
    zip: string;
    city?: string;
    street?: string;
  }): Promise<boolean> {
    // Simple validation for mock service
    if (!this.apiKey) {
      // Basic US state validation
      const validStates = ['CA', 'NY', 'TX', 'FL', 'WA', 'NV', 'IL', 'OH', 'PA', 'MI'];
      return validStates.includes(address.state.toUpperCase());
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.apiUrl}/addresses/validate`, {
        method: 'POST',
        headers: {
          'Authorization': `Token token="${this.apiKey}"`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(address),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      return response.ok;

    } catch (error) {
      console.error('Address validation error:', error);
      return false;
    }
  }

  async getNexusRegions(): Promise<Array<{ country_code: string; region_code: string }>> {
    if (!this.apiKey) {
      // Mock nexus regions
      return [
        { country_code: 'US', region_code: 'CA' },
        { country_code: 'US', region_code: 'NY' },
        { country_code: 'US', region_code: 'TX' },
        { country_code: 'US', region_code: 'FL' },
      ];
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.apiUrl}/nexus/regions`, {
        method: 'GET',
        headers: {
          'Authorization': `Token token="${this.apiKey}"`,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`TaxJar API error: ${response.status}`);
      }

      const data = await response.json();
      return data.regions || [];

    } catch (error) {
      console.error('Nexus regions API error, using mock data:', error);
      return [
        { country_code: 'US', region_code: 'CA' },
        { country_code: 'US', region_code: 'NY' },
        { country_code: 'US', region_code: 'TX' },
        { country_code: 'US', region_code: 'FL' },
      ];
    }
  }
}

export const taxService = new TaxService();
export type { TaxCalculationRequest, TaxCalculationResponse };
