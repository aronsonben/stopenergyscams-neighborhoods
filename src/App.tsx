import { useMemo, useState } from 'react';
import {
  AGO_STATEWIDE_CONTEXT,
  BENCHMARK_RATES,
  BOSTON_ZIP_RECORDS,
  type BostonZipRecord,
} from './data/bostonSupplierData';
import {
  type BenchmarkMode,
  type MapMetricKey,
  computeZipMetrics,
  formatCurrencyCompact,
  formatCurrencyFull,
} from './utils/lossCalculations';
import { BostonChoroplethMap, type FilterPreset } from './components/BostonChoroplethMap';
import { NeighborhoodDossier } from './components/NeighborhoodDossier';
import { ZipLedgerTable } from './components/ZipLedgerTable';
import { PersonalRateCalculator } from './components/PersonalRateCalculator';
import { MethodologyAndSources } from './components/MethodologyAndSources';

export default function App() {
  const [selectedZip, setSelectedZip] = useState<string>('02124');
  const [activeMetric, setActiveMetric] = useState<MapMetricKey>('tenYearZipLoss');
  const [benchmarkMode, setBenchmarkMode] = useState<BenchmarkMode>('bcceStandard');
  const [escalationPct, setEscalationPct] = useState<number>(0);
  const [filterPreset, setFilterPreset] = useState<FilterPreset>('all');

  const selectedRecord = useMemo(
    () => BOSTON_ZIP_RECORDS.find((r) => r.zip === selectedZip) ?? BOSTON_ZIP_RECORDS[0],
    [selectedZip],
  );

  const citySummary = useMemo(() => {
    let totalTenYearLoss = 0;
    let totalEnrolled = 0;
    let totalAccounts = 0;
    let peakRecord = BOSTON_ZIP_RECORDS[0];
    let peakLoss = -1;

    for (const record of BOSTON_ZIP_RECORDS) {
      const m = computeZipMetrics(record, benchmarkMode, escalationPct);
      totalTenYearLoss += m.tenYearZipLoss;
      totalEnrolled += m.enrolledHouseholds;
      totalAccounts += record.residentialAccounts;
      if (m.tenYearZipLoss > peakLoss) {
        peakLoss = m.tenYearZipLoss;
        peakRecord = record;
      }
    }

    const avgParticipationPct = totalAccounts > 0 ? (totalEnrolled / totalAccounts) * 100 : 0;

    return {
      totalTenYearLoss,
      totalEnrolled,
      totalAccounts,
      avgParticipationPct,
      peakRecord,
      peakLoss,
    };
  }, [benchmarkMode, escalationPct]);

  const handleJumpToCalculator = (record: BostonZipRecord) => {
    setSelectedZip(record.zip);
    document.getElementById('rate-calculator')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917]">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-[1000] bg-[#FBF9F5]/95 backdrop-blur-xs border-b border-[#E2DDD3]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-serif text-lg sm:text-xl font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0"
          >
            Boston Energy Watch
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
          >
            <a
              href="#map-explorer"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Map Explorer
            </a>
            <a
              href="#zip-ledger"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              ZIP Ledger
            </a>
            <a
              href="#methodology"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Methodology
            </a>
            <a
              href="#sources"
              className="hover:text-[#1C1917] transition-colors whitespace-nowrap shrink-0"
            >
              Data Sources
            </a>
          </nav>

          <div className="shrink-0">
            <a
              href="#rate-calculator"
              className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-md hover:bg-[#172D6E] transition-colors whitespace-nowrap shrink-0"
            >
              Check Your Rate
            </a>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {/* Editorial Lead Headline */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
            <span>Investigative Civic Data Desk</span>
            <span aria-hidden="true">·</span>
            <span>Boston, Massachusetts</span>
            <span aria-hidden="true">·</span>
            <span>MA Attorney General {AGO_STATEWIDE_CONTEXT.reportDate} Report Benchmarks</span>
          </div>

          <h1
            className="font-serif font-semibold text-[#1C1917] tracking-tight max-w-4xl leading-[1.12]"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3.15rem)', textWrap: 'balance' }}
          >
            Mapping Third-Party Electric Supplier Enrollment &amp; 10-Year Neighborhood Losses in
            Boston
          </h1>

          <p className="text-base text-[#57534E] max-w-3xl leading-relaxed">
            Massachusetts residents enrolled with individual competitive electric suppliers have lost
            over $738.7 million in the past decade. Explore how enrollments and projected 10-year
            bill overpayments concentrate across Boston&apos;s 28 ZIP codes compared against{' '}
            {BENCHMARK_RATES[benchmarkMode].shortLabel}.
          </p>
        </section>

        {/* Full-Width 4-Column Citywide KPI Strip */}
        <section
          aria-label="Boston citywide summary metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2DDD3] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD3]"
        >
          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#57534E]">Boston Est. 10-Year Loss</div>
            <div className="font-mono text-2xl font-semibold text-[#991B1B] tabular-nums mt-1">
              {formatCurrencyCompact(citySummary.totalTenYearLoss)}
            </div>
            <div className="text-xs text-[#57534E] mt-1">
              vs. {BENCHMARK_RATES[benchmarkMode].shortLabel}
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#57534E]">Highest-Exposure ZIP</div>
            <div className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums mt-1">
              {citySummary.peakRecord.zip} · {citySummary.peakRecord.neighborhood}
            </div>
            <div className="text-xs text-[#57534E] mt-1 font-mono tabular-nums">
              {formatCurrencyCompact(citySummary.peakLoss)} projected over 10 yrs
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#57534E]">Est. Boston Accounts Enrolled</div>
            <div className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums mt-1">
              {citySummary.totalEnrolled.toLocaleString('en-US')}
            </div>
            <div className="text-xs text-[#57534E] mt-1 font-mono tabular-nums">
              {citySummary.avgParticipationPct.toFixed(1)}% citywide residential share
            </div>
          </div>

          <div className="p-4 sm:p-5">
            <div className="text-xs text-[#57534E]">BCCE Standard Fixed Rate</div>
            <div className="font-mono text-2xl font-semibold text-[#1E3A8A] tabular-nums mt-1">
              {BENCHMARK_RATES.bcceStandard.centsPerKwh.toFixed(2)}¢/kWh
            </div>
            <div className="text-xs text-[#57534E] mt-1">
              Locked through Dec 2027 ·{' '}
              {formatCurrencyFull(AGO_STATEWIDE_CONTEXT.lowIncomeAnnualLossPerCustomer)}/yr AG
              low-income loss avg.
            </div>
          </div>
        </section>

        {/* Interactive GIS Map + Dossier Workspace */}
        <section
          id="map-explorer"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-8">
            <BostonChoroplethMap
              records={BOSTON_ZIP_RECORDS}
              selectedZip={selectedZip}
              onSelectZip={setSelectedZip}
              activeMetric={activeMetric}
              onChangeMetric={setActiveMetric}
              benchmarkMode={benchmarkMode}
              escalationPct={escalationPct}
              filterPreset={filterPreset}
              onChangeFilterPreset={setFilterPreset}
            />
          </div>

          <div className="lg:col-span-4">
            <NeighborhoodDossier
              record={selectedRecord}
              benchmarkMode={benchmarkMode}
              onChangeBenchmark={setBenchmarkMode}
              escalationPct={escalationPct}
              onChangeEscalation={setEscalationPct}
              onJumpToCalculator={handleJumpToCalculator}
            />
          </div>
        </section>

        {/* Searchable & Sortable Boston ZIP Ledger */}
        <ZipLedgerTable
          records={BOSTON_ZIP_RECORDS}
          selectedZip={selectedZip}
          onSelectZip={setSelectedZip}
          benchmarkMode={benchmarkMode}
          escalationPct={escalationPct}
        />

        {/* Personal Household Rate Check Calculator */}
        <PersonalRateCalculator records={BOSTON_ZIP_RECORDS} selectedZip={selectedZip} />

        {/* Methodology, Verified Datasources & Real-Time API Audit */}
        <MethodologyAndSources />
      </main>

      <footer className="border-t border-[#E2DDD3] bg-[#F3EFE6] mt-14">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#57534E]">
          <div>
            Boston Energy Watch · Civic data journalism model grounded in MA AGO (March 2026),
            DOER, BCCE, and U.S. Census TIGERweb ZCTA5 boundaries.
          </div>
          <div>
            Real-time utility EDI feeds are omitted because no public Boston participation-rate API
            exists.
          </div>
        </div>
      </footer>
    </div>
  );
}
