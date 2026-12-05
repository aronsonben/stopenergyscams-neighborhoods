import { ArrowDownRight, Calculator } from 'lucide-react';
import { BENCHMARK_RATES, type BostonZipRecord } from '../data/bostonSupplierData';
import {
  type BenchmarkMode,
  computeZipMetrics,
  formatCurrencyFull,
  formatRateCents,
} from '../utils/lossCalculations';

interface NeighborhoodDossierProps {
  record: BostonZipRecord;
  benchmarkMode: BenchmarkMode;
  onChangeBenchmark: (mode: BenchmarkMode) => void;
  escalationPct: number;
  onChangeEscalation: (pct: number) => void;
  onJumpToCalculator: (record: BostonZipRecord) => void;
}

export function NeighborhoodDossier({
  record,
  benchmarkMode,
  onChangeBenchmark,
  escalationPct,
  onChangeEscalation,
  onJumpToCalculator,
}: NeighborhoodDossierProps) {
  const metrics = computeZipMetrics(record, benchmarkMode, escalationPct);
  const bcceRate = BENCHMARK_RATES.bcceStandard.centsPerKwh;
  const eversourceRate = BENCHMARK_RATES.eversourceBasic.centsPerKwh;
  const maxRateScale = Math.max(record.avgSupplierRateCents, eversourceRate, bcceRate, 24);

  const markupPctOverBenchmark =
    metrics.benchmarkRateCents > 0
      ? ((metrics.rateSpreadCents / metrics.benchmarkRateCents) * 100).toFixed(1)
      : '0.0';

  return (
    <aside
      aria-label={`Neighborhood dossier for ZIP ${record.zip}`}
      className="bg-white border border-[#E2DDD3] rounded-lg flex flex-col justify-between"
    >
      <div className="p-5 sm:p-6 space-y-5">
        {/* Quiet unboxed metadata line */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
          <span className="font-mono font-semibold text-[#1C1917]">ZIP {record.zip}</span>
          <span aria-hidden="true">·</span>
          <span>{record.neighborhood}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              record.solicitationRisk === 'High'
                ? 'font-semibold text-[#991B1B]'
                : record.solicitationRisk === 'Elevated'
                  ? 'font-semibold text-[#B45309]'
                  : 'font-medium text-[#1C1917]'
            }
          >
            {record.solicitationRisk} Solicitation Risk
          </span>
        </div>

        {/* Title & Sub-Area */}
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917] leading-tight">
            {record.neighborhood} ({record.zip})
          </h2>
          <p className="text-sm text-[#57534E] mt-1">{record.subArea}</p>
        </div>

        {/* Benchmark Counterfactual Toggle */}
        <div className="pt-4 border-t border-[#E2DDD3]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-medium text-[#57534E]">
              Compare Loss Against Benchmark
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3EFE6] rounded-md border border-[#E2DDD3]">
            <button
              type="button"
              onClick={() => onChangeBenchmark('bcceStandard')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap truncate cursor-pointer ${
                benchmarkMode === 'bcceStandard'
                  ? 'bg-white text-[#1E3A8A] shadow-xs font-semibold'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              BCCE ({bcceRate.toFixed(2)}¢)
            </button>
            <button
              type="button"
              onClick={() => onChangeBenchmark('eversourceBasic')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap truncate cursor-pointer ${
                benchmarkMode === 'eversourceBasic'
                  ? 'bg-white text-[#1E3A8A] shadow-xs font-semibold'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Eversource ({eversourceRate.toFixed(2)}¢)
            </button>
          </div>
        </div>

        {/* Primary 10-Year Loss Anchor */}
        <div className="pt-4 border-t border-[#E2DDD3]">
          <div className="text-xs font-medium text-[#57534E]">
            Estimated 10-Year Neighborhood Drain
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <span className="font-mono text-3xl font-semibold tabular-nums text-[#991B1B]">
              {formatCurrencyFull(metrics.tenYearZipLoss)}
            </span>
            <span className="text-xs font-mono tabular-nums text-[#57534E]">
              {formatCurrencyFull(metrics.annualZipLoss)}/yr
            </span>
          </div>
          <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
            Across an estimated{' '}
            <span className="font-mono font-medium text-[#1C1917] tabular-nums">
              {metrics.enrolledHouseholds.toLocaleString('en-US')}
            </span>{' '}
            enrolled households ({record.participationRatePct.toFixed(1)}% of{' '}
            {record.residentialAccounts.toLocaleString('en-US')} residential accounts).
          </p>
        </div>

        {/* 10-Year Rate Escalation Sensitivity */}
        <div className="pt-3 border-t border-[#E2DDD3]">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="escalation-slider" className="font-medium text-[#57534E]">
              Annual Spread Escalation Sensitivity
            </label>
            <span className="font-mono font-semibold text-[#1C1917] tabular-nums">
              {escalationPct === 0 ? '0% (Flat 10-Yr)' : `+${escalationPct.toFixed(1)}%/yr`}
            </span>
          </div>
          <input
            id="escalation-slider"
            type="range"
            min={0}
            max={4}
            step={0.5}
            value={escalationPct}
            onChange={(e) => onChangeEscalation(Number(e.target.value))}
            className="w-full accent-[#1E3A8A] cursor-pointer"
          />
        </div>

        {/* Rate Comparison Bars */}
        <div className="pt-4 border-t border-[#E2DDD3] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#1C1917]">Supply Rate Comparison</span>
            <span className="font-mono text-[#991B1B] font-medium tabular-nums">
              +{markupPctOverBenchmark}% markup
            </span>
          </div>

          <div className="space-y-2">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#1C1917] font-medium">3rd-Party Supplier Avg.</span>
                <span className="font-mono font-semibold text-[#991B1B] tabular-nums">
                  {formatRateCents(record.avgSupplierRateCents)}
                </span>
              </div>
              <div className="h-2 w-full bg-[#F3EFE6] rounded-xs overflow-hidden">
                <div
                  className="h-full bg-[#DC2626] transition-all duration-150"
                  style={{ width: `${Math.min(100, (record.avgSupplierRateCents / maxRateScale) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#57534E]">Eversource Basic (2026)</span>
                <span className="font-mono text-[#1C1917] tabular-nums">
                  {formatRateCents(eversourceRate)}
                </span>
              </div>
              <div className="h-2 w-full bg-[#F3EFE6] rounded-xs overflow-hidden">
                <div
                  className="h-full bg-[#78716C] transition-all duration-150"
                  style={{ width: `${Math.min(100, (eversourceRate / maxRateScale) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#1E3A8A] font-medium">BCCE Standard (City Rate)</span>
                <span className="font-mono font-semibold text-[#1E3A8A] tabular-nums">
                  {formatRateCents(bcceRate)}
                </span>
              </div>
              <div className="h-2 w-full bg-[#F3EFE6] rounded-xs overflow-hidden">
                <div
                  className="h-full bg-[#1E3A8A] transition-all duration-150"
                  style={{ width: `${Math.min(100, (bcceRate / maxRateScale) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Key Equity & Household Metrics Grid */}
        <dl className="pt-4 border-t border-[#E2DDD3] grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
          <div>
            <dt className="text-[#57534E]">10-Yr Loss / Enrolled HH</dt>
            <dd className="font-mono text-sm font-semibold text-[#1C1917] tabular-nums mt-0.5">
              {formatCurrencyFull(metrics.tenYearHouseholdLoss)}
            </dd>
          </div>
          <div>
            <dt className="text-[#57534E]">Low-Income Participation</dt>
            <dd className="font-mono text-sm font-semibold text-[#1C1917] tabular-nums mt-0.5">
              {record.lowIncomeParticipationPct.toFixed(1)}%
            </dd>
          </div>
          <div>
            <dt className="text-[#57534E]">Median HH Income</dt>
            <dd className="font-mono text-sm font-medium text-[#1C1917] tabular-nums mt-0.5">
              {formatCurrencyFull(record.medianHouseholdIncome)}
            </dd>
          </div>
          <div>
            <dt className="text-[#57534E]">Avg. Annual Usage</dt>
            <dd className="font-mono text-sm font-medium text-[#1C1917] tabular-nums mt-0.5">
              {record.annualKwhPerHousehold.toLocaleString('en-US')} kWh
            </dd>
          </div>
        </dl>

        {/* Investigative Note */}
        <p className="pt-3 border-t border-[#E2DDD3] text-xs text-[#57534E] leading-relaxed">
          {record.notes}
        </p>
      </div>

      {/* Footer Action */}
      <div className="px-5 sm:px-6 py-3.5 border-t border-[#E2DDD3] bg-[#FBF9F5] flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onJumpToCalculator(record)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-md hover:bg-[#172D6E] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
          Check Your Personal {record.zip} Electric Bill
          <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
