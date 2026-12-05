import { BENCHMARK_RATES, type BostonZipRecord } from '../data/bostonSupplierData';

export type BenchmarkMode = keyof typeof BENCHMARK_RATES;
export type MapMetricKey = 'tenYearZipLoss' | 'participationRatePct' | 'annualHouseholdLoss';

export interface ComputedZipMetrics {
  enrolledHouseholds: number;
  benchmarkRateCents: number;
  rateSpreadCents: number;
  annualHouseholdLoss: number;
  tenYearHouseholdLoss: number;
  annualZipLoss: number;
  tenYearZipLoss: number;
}

export function computeZipMetrics(
  record: BostonZipRecord,
  benchmarkMode: BenchmarkMode,
  annualEscalationPct = 0,
): ComputedZipMetrics {
  const benchmarkRateCents = BENCHMARK_RATES[benchmarkMode].centsPerKwh;
  const enrolledHouseholds = Math.round(
    record.residentialAccounts * (record.participationRatePct / 100),
  );
  const rateSpreadCents = Math.max(0, record.avgSupplierRateCents - benchmarkRateCents);
  const annualHouseholdLoss = (rateSpreadCents / 100) * record.annualKwhPerHousehold;

  let tenYearFactor = 10;
  if (annualEscalationPct > 0) {
    const r = annualEscalationPct / 100;
    tenYearFactor = Array.from({ length: 10 }, (_, idx) => Math.pow(1 + r, idx)).reduce(
      (acc, v) => acc + v,
      0,
    );
  }

  const tenYearHouseholdLoss = annualHouseholdLoss * tenYearFactor;
  const annualZipLoss = enrolledHouseholds * annualHouseholdLoss;
  const tenYearZipLoss = enrolledHouseholds * tenYearHouseholdLoss;

  return {
    enrolledHouseholds,
    benchmarkRateCents,
    rateSpreadCents,
    annualHouseholdLoss,
    tenYearHouseholdLoss,
    annualZipLoss,
    tenYearZipLoss,
  };
}

export function formatCurrencyCompact(value: number): string {
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `$${Math.round(value / 1_000).toLocaleString('en-US')}K`;
  }
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export function formatCurrencyFull(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatRateCents(cents: number): string {
  return `${cents.toFixed(2)}¢/kWh`;
}

export function getChoroplethColor(
  value: number,
  metric: MapMetricKey,
): { fill: string; tierLabel: string } {
  if (metric === 'tenYearZipLoss') {
    if (value >= 18_000_000) return { fill: '#7F1D1D', tierLabel: 'Severe ($18M+)' };
    if (value >= 11_000_000) return { fill: '#DC2626', tierLabel: 'High ($11M–$18M)' };
    if (value >= 5_500_000) return { fill: '#F59E0B', tierLabel: 'Elevated ($5.5M–$11M)' };
    if (value >= 2_500_000) return { fill: '#FCD34D', tierLabel: 'Moderate ($2.5M–$5.5M)' };
    return { fill: '#FEF3C7', tierLabel: 'Lower (<$2.5M)' };
  }

  if (metric === 'participationRatePct') {
    if (value >= 24) return { fill: '#7F1D1D', tierLabel: 'Severe (24%+)' };
    if (value >= 19) return { fill: '#DC2626', tierLabel: 'High (19–24%)' };
    if (value >= 14) return { fill: '#F59E0B', tierLabel: 'Elevated (14–19%)' };
    if (value >= 10) return { fill: '#FCD34D', tierLabel: 'Moderate (10–14%)' };
    return { fill: '#FEF3C7', tierLabel: 'Lower (<10%)' };
  }

  // annualHouseholdLoss
  if (value >= 450) return { fill: '#7F1D1D', tierLabel: 'Severe ($450+/yr)' };
  if (value >= 350) return { fill: '#DC2626', tierLabel: 'High ($350–$450/yr)' };
  if (value >= 260) return { fill: '#F59E0B', tierLabel: 'Elevated ($260–$350/yr)' };
  if (value >= 180) return { fill: '#FCD34D', tierLabel: 'Moderate ($180–$260/yr)' };
  return { fill: '#FEF3C7', tierLabel: 'Lower (<$180/yr)' };
}

export function getLegendStops(metric: MapMetricKey): Array<{ color: string; label: string }> {
  if (metric === 'tenYearZipLoss') {
    return [
      { color: '#FEF3C7', label: '< $2.5M' },
      { color: '#FCD34D', label: '$2.5M – $5.5M' },
      { color: '#F59E0B', label: '$5.5M – $11M' },
      { color: '#DC2626', label: '$11M – $18M' },
      { color: '#7F1D1D', label: '$18M+' },
    ];
  }
  if (metric === 'participationRatePct') {
    return [
      { color: '#FEF3C7', label: '< 10%' },
      { color: '#FCD34D', label: '10% – 14%' },
      { color: '#F59E0B', label: '14% – 19%' },
      { color: '#DC2626', label: '19% – 24%' },
      { color: '#7F1D1D', label: '24%+' },
    ];
  }
  return [
    { color: '#FEF3C7', label: '< $180/yr' },
    { color: '#FCD34D', label: '$180 – $260/yr' },
    { color: '#F59E0B', label: '$260 – $350/yr' },
    { color: '#DC2626', label: '$350 – $450/yr' },
    { color: '#7F1D1D', label: '$450+/yr' },
  ];
}
