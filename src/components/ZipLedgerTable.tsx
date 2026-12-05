import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Search } from 'lucide-react';
import type { BostonZipRecord } from '../data/bostonSupplierData';
import {
  type BenchmarkMode,
  computeZipMetrics,
  formatCurrencyCompact,
  formatCurrencyFull,
  formatRateCents,
} from '../utils/lossCalculations';

type SortKey =
  | 'zip'
  | 'neighborhood'
  | 'residentialAccounts'
  | 'participationRatePct'
  | 'lowIncomeParticipationPct'
  | 'avgSupplierRateCents'
  | 'annualHouseholdLoss'
  | 'tenYearZipLoss'
  | 'medianHouseholdIncome';

interface ZipLedgerTableProps {
  records: BostonZipRecord[];
  selectedZip: string;
  onSelectZip: (zip: string) => void;
  benchmarkMode: BenchmarkMode;
  escalationPct: number;
}

export function ZipLedgerTable({
  records,
  selectedZip,
  onSelectZip,
  benchmarkMode,
  escalationPct,
}: ZipLedgerTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('tenYearZipLoss');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const enrichedRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return records
      .map((record) => ({
        record,
        metrics: computeZipMetrics(record, benchmarkMode, escalationPct),
      }))
      .filter(({ record }) => {
        if (!query) return true;
        return (
          record.zip.toLowerCase().includes(query) ||
          record.neighborhood.toLowerCase().includes(query) ||
          record.subArea.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const valA =
          sortKey === 'annualHouseholdLoss'
            ? a.metrics.annualHouseholdLoss
            : sortKey === 'tenYearZipLoss'
              ? a.metrics.tenYearZipLoss
              : a.record[sortKey];
        const valB =
          sortKey === 'annualHouseholdLoss'
            ? b.metrics.annualHouseholdLoss
            : sortKey === 'tenYearZipLoss'
              ? b.metrics.tenYearZipLoss
              : b.record[sortKey];

        if (typeof valA === 'string' && typeof valB === 'string') {
          return sortDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        const numA = Number(valA);
        const numB = Number(valB);
        return sortDir === 'asc' ? numA - numB : numB - numA;
      });
  }, [records, searchQuery, sortKey, sortDir, benchmarkMode, escalationPct]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'zip' || key === 'neighborhood' ? 'asc' : 'desc');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'ZIP',
      'Neighborhood',
      'Sub-Area',
      'Residential Accounts',
      '3rd-Party Participation (%)',
      'Low-Income Participation (%)',
      'Avg Supplier Rate (cents/kWh)',
      'Benchmark Rate (cents/kWh)',
      'Annual Loss per Enrolled HH (USD)',
      '10-Year Neighborhood Loss (USD)',
      'Median HH Income (USD)',
      'Solicitation Risk',
    ];
    const csvRows = [
      headers.join(','),
      ...enrichedRows.map(({ record, metrics }) =>
        [
          record.zip,
          `"${record.neighborhood}"`,
          `"${record.subArea}"`,
          record.residentialAccounts,
          record.participationRatePct.toFixed(1),
          record.lowIncomeParticipationPct.toFixed(1),
          record.avgSupplierRateCents.toFixed(2),
          metrics.benchmarkRateCents.toFixed(3),
          Math.round(metrics.annualHouseholdLoss),
          Math.round(metrics.tenYearZipLoss),
          record.medianHouseholdIncome,
          record.solicitationRisk,
        ].join(','),
      ),
    ];

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `boston-third-party-supply-${benchmarkMode}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-[#A8A29E]" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
    );
  };

  return (
    <section id="zip-ledger" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#57534E]">
            Complete Directory · 28 Boston ZIP Codes · Tabular Audit
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
            Neighborhood Enrollment &amp; 10-Year Loss Ledger
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by ZIP or neighborhood..."
              aria-label="Filter Boston ZIP codes"
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E2DDD3] rounded-md text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1E3A8A] w-64"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#1C1917] bg-white border border-[#E2DDD3] rounded-md hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download CSV
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#E2DDD3] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2DDD3] bg-[#FBF9F5] text-xs font-semibold text-[#57534E]">
                <th className="py-3 px-4 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('zip')}
                    className="inline-flex items-center gap-1 hover:text-[#1C1917] cursor-pointer"
                  >
                    ZIP {renderSortIcon('zip')}
                  </button>
                </th>
                <th className="py-3 px-4 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('neighborhood')}
                    className="inline-flex items-center gap-1 hover:text-[#1C1917] cursor-pointer"
                  >
                    Neighborhood {renderSortIcon('neighborhood')}
                  </button>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('residentialAccounts')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#1C1917] cursor-pointer"
                  >
                    Accts {renderSortIcon('residentialAccounts')}
                  </button>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('participationRatePct')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#1C1917] cursor-pointer"
                  >
                    3rd-Party % {renderSortIcon('participationRatePct')}
                  </button>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('lowIncomeParticipationPct')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#1C1917] cursor-pointer"
                  >
                    Low-Income % {renderSortIcon('lowIncomeParticipationPct')}
                  </button>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('avgSupplierRateCents')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#1C1917] cursor-pointer"
                  >
                    Avg. Rate {renderSortIcon('avgSupplierRateCents')}
                  </button>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('annualHouseholdLoss')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#1C1917] cursor-pointer"
                  >
                    Loss / HH / Yr {renderSortIcon('annualHouseholdLoss')}
                  </button>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('tenYearZipLoss')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#1C1917] cursor-pointer"
                  >
                    10-Yr ZIP Loss {renderSortIcon('tenYearZipLoss')}
                  </button>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('medianHouseholdIncome')}
                    className="inline-flex items-center justify-end gap-1 hover:text-[#1C1917] cursor-pointer"
                  >
                    Median Income {renderSortIcon('medianHouseholdIncome')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2DDD3] text-sm">
              {enrichedRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 px-4 text-center text-[#57534E]">
                    <p className="text-sm">No Boston ZIP codes match "{searchQuery}".</p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="mt-2 text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                    >
                      Clear filter
                    </button>
                  </td>
                </tr>
              ) : (
                enrichedRows.map(({ record, metrics }) => {
                  const isSelected = record.zip === selectedZip;
                  return (
                    <tr
                      key={record.zip}
                      onClick={() => {
                        onSelectZip(record.zip);
                        document
                          .getElementById('map-explorer')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#1E3A8A]/[0.06] hover:bg-[#1E3A8A]/[0.09]'
                          : 'hover:bg-[#FBF9F5]'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#1C1917] tabular-nums whitespace-nowrap">
                        {record.zip}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#1C1917] whitespace-nowrap">
                          {record.neighborhood}
                        </div>
                        <div className="text-xs text-[#57534E] truncate max-w-[230px]">
                          {record.subArea}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#57534E]">
                        {record.residentialAccounts.toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-medium tabular-nums text-[#1C1917]">
                        {record.participationRatePct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#1C1917]">
                        {record.lowIncomeParticipationPct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#57534E]">
                        {formatRateCents(record.avgSupplierRateCents)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#1C1917]">
                        {formatCurrencyFull(metrics.annualHouseholdLoss)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-[#991B1B]">
                        {formatCurrencyCompact(metrics.tenYearZipLoss)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#57534E]">
                        {formatCurrencyFull(record.medianHouseholdIncome)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
