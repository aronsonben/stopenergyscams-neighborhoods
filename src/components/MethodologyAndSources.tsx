import { ExternalLink } from 'lucide-react';
import { AGO_STATEWIDE_CONTEXT } from '../data/bostonSupplierData';
import { FUTURE_API_INTEGRATIONS, VERIFIED_DATASOURCES } from '../data/dataSources';
import { formatCurrencyCompact } from '../utils/lossCalculations';

export function MethodologyAndSources() {
  return (
    <div className="space-y-12">
      {/* Methodology Section */}
      <section id="methodology" className="pt-8 border-t border-[#E2DDD3]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4">
            <p className="text-xs text-[#57534E]">01. Investigation Methodology</p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
              How the 10-Year Loss Model Works
            </h2>
          </div>

          <div className="lg:col-span-8 space-y-5 max-w-prose text-[15px] text-[#1C1917] leading-relaxed">
            <p>
              Across Massachusetts, residential customers who sign individual contracts with
              third-party competitive electric suppliers have paid{' '}
              <strong className="font-semibold">
                {formatCurrencyCompact(AGO_STATEWIDE_CONTEXT.cumulative10YrLossUsd)}+ more
              </strong>{' '}
              over the last decade than they would have paid on standard utility Basic Service,
              according to the Massachusetts Attorney General&apos;s{' '}
              {AGO_STATEWIDE_CONTEXT.reportDate} report. In the most recent 12-month reporting
              window alone ({AGO_STATEWIDE_CONTEXT.dataWindow}), residents lost{' '}
              <strong className="font-semibold">
                {formatCurrencyCompact(AGO_STATEWIDE_CONTEXT.latestAnnualLossUsd)}
              </strong>{' '}
              — averaging{' '}
              <span className="font-mono font-medium">
                ${AGO_STATEWIDE_CONTEXT.lowIncomeAnnualLossPerCustomer}/yr
              </span>{' '}
              for low-income customers and{' '}
              <span className="font-mono font-medium">
                ${AGO_STATEWIDE_CONTEXT.nonLowIncomeAnnualLossPerCustomer}/yr
              </span>{' '}
              for non-low-income customers.
            </p>

            <p className="text-[#57534E]">
              For Boston ZIP codes, this tracker projects cumulative 10-year financial drain by
              multiplying estimated enrolled residential households by the neighborhood&apos;s annual
              per-kWh markup over either{' '}
              <strong className="text-[#1C1917]">Boston Community Choice Electricity (14.214¢/kWh)</strong>{' '}
              or <strong className="text-[#1C1917]">Eversource Basic Service (16.476¢/kWh)</strong>:
            </p>

            <div className="bg-[#F3EFE6] border border-[#E2DDD3] rounded-md px-4 py-3 font-mono text-xs text-[#1C1917] overflow-x-auto">
              10-Yr ZIP Loss = (Residential Accts × Participation %) × ((Supplier Rate − Benchmark
              Rate) × Annual kWh) × 10 yrs
            </div>

            <p className="text-sm text-[#57534E]">
              ZIP-level participation and rate spreads are calibrated to the Attorney General&apos;s
              empirical findings that low-income neighborhoods—including Dorchester, Roxbury,
              Mattapan, and Mission Hill—experience{' '}
              <strong className="text-[#1C1917]">
                {AGO_STATEWIDE_CONTEXT.lowIncomeNeighborhoodFloorPct}%+ low-income participation
              </strong>{' '}
              and steeper rate markups than higher-income ZIP codes.
            </p>
          </div>
        </div>
      </section>

      {/* Verified Datasources & Real-Time API Audit Section */}
      <section id="sources" className="pt-8 border-t border-[#E2DDD3] space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4">
            <p className="text-xs text-[#57534E]">02. Public Record &amp; API Audit</p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
              Verified Sources &amp; Real-Time Feasibility
            </h2>
            <p className="text-sm text-[#57534E] mt-3 leading-relaxed">
              Every geospatial boundary and rate benchmark in this application is tied to an
              authoritative public filing. Real-time reporting is intentionally excluded because no
              public API exposes live Boston ZIP-code supplier enrollment counts.
            </p>
          </div>

          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white border border-[#E2DDD3] rounded-lg divide-y divide-[#E2DDD3]">
              {VERIFIED_DATASOURCES.map((src) => (
                <div key={src.id} className="p-4 sm:p-5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#57534E]">
                      <span className="font-semibold text-[#1C1917]">{src.agency}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{src.vintage}</span>
                    </div>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline whitespace-nowrap"
                    >
                      Source Record
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                  <h3 className="text-sm font-semibold text-[#1C1917]">{src.title}</h3>
                  <p className="text-xs text-[#57534E] leading-relaxed">{src.roleInApp}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Future Real-Time Integration Roadmap */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
          <div className="lg:col-span-4">
            <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
              Potential API Integrations for Live Reporting
            </h3>
            <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
              Operational enrollment transactions flow privately via utility EDI rather than open
              municipal APIs. Adding live updates in a future phase would require one of these
              three institutional integrations:
            </p>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#E2DDD3] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E2DDD3] bg-[#FBF9F5] text-[#57534E] font-semibold">
                    <th className="py-3 px-4">Integration Pathway</th>
                    <th className="py-3 px-4">Protocol</th>
                    <th className="py-3 px-4">Data Unlocked</th>
                    <th className="py-3 px-4">Access Requirement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DDD3]">
                  {FUTURE_API_INTEGRATIONS.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 px-4 font-semibold text-[#1C1917] align-top">
                        {item.pathway}
                      </td>
                      <td className="py-3 px-4 font-mono text-[#57534E] align-top">
                        {item.protocol}
                      </td>
                      <td className="py-3 px-4 text-[#1C1917] align-top">{item.dataUnlocked}</td>
                      <td className="py-3 px-4 text-[#57534E] align-top">{item.currentStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
