import { useEffect, useState } from 'react';
import { CheckCircle2, FileText } from 'lucide-react';
import { BENCHMARK_RATES, type BostonZipRecord } from '../data/bostonSupplierData';
import { formatCurrencyFull } from '../utils/lossCalculations';

interface PersonalRateCalculatorProps {
  records: BostonZipRecord[];
  selectedZip: string;
}

export function PersonalRateCalculator({
  records,
  selectedZip,
}: PersonalRateCalculatorProps) {
  const activeRecord = records.find((r) => r.zip === selectedZip) ?? records[0];

  const [monthlyKwh, setMonthlyKwh] = useState<number>(
    Math.round(activeRecord.annualKwhPerHousehold / 12),
  );
  const [supplierRateCents, setSupplierRateCents] = useState<number>(
    activeRecord.avgSupplierRateCents,
  );

  // Sync defaults when user clicks "Check Your Personal ZIP Electric Bill"
  useEffect(() => {
    setMonthlyKwh(Math.round(activeRecord.annualKwhPerHousehold / 12));
    setSupplierRateCents(activeRecord.avgSupplierRateCents);
  }, [activeRecord]);

  const annualKwh = monthlyKwh * 12;
  const bcceRate = BENCHMARK_RATES.bcceStandard.centsPerKwh;
  const eversourceRate = BENCHMARK_RATES.eversourceBasic.centsPerKwh;

  const annualCostSupplier = (supplierRateCents / 100) * annualKwh;
  const annualCostBcce = (bcceRate / 100) * annualKwh;
  const annualCostEversource = (eversourceRate / 100) * annualKwh;

  const annualOverpayVsBcce = annualCostSupplier - annualCostBcce;
  const tenYearOverpayVsBcce = annualOverpayVsBcce * 10;
  const annualOverpayVsEversource = annualCostSupplier - annualCostEversource;
  const tenYearOverpayVsEversource = annualOverpayVsEversource * 10;

  return (
    <section
      id="rate-calculator"
      className="bg-white border border-[#E2DDD3] rounded-lg p-6 sm:p-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Inputs */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <p className="text-xs text-[#57534E]">
              Household Bill Audit · ZIP {activeRecord.zip} ({activeRecord.neighborhood})
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
              Check Your 10-Year Supply Rate Impact
            </h2>
            <p className="text-sm text-[#57534E] mt-2 leading-relaxed">
              Look at the <strong className="text-[#1C1917]">Supply</strong> section on page 2 of
              your Eversource bill. Enter your listed price per kWh and monthly usage below to see
              your 1-year and 10-year difference versus Boston Community Choice Electricity (BCCE).
            </p>
          </div>

          {/* Preset Usage Buttons */}
          <div>
            <span className="block text-xs font-medium text-[#57534E] mb-2">
              Quick Household Usage Presets
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                { label: '1-Bed Apt (380 kWh/mo)', kwh: 380 },
                { label: 'Typical 2-Bed (540 kWh/mo)', kwh: 540 },
                { label: 'Single-Family (750 kWh/mo)', kwh: 750 },
              ].map((preset) => (
                <button
                  key={preset.kwh}
                  type="button"
                  onClick={() => setMonthlyKwh(preset.kwh)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    monthlyKwh === preset.kwh
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                      : 'bg-[#FBF9F5] text-[#1C1917] border-[#E2DDD3] hover:bg-[#F3EFE6]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="calc-rate"
                className="block text-xs font-medium text-[#1C1917] mb-1.5"
              >
                Your Supply Rate (¢/kWh)
              </label>
              <input
                id="calc-rate"
                type="number"
                min={5}
                max={45}
                step={0.1}
                value={supplierRateCents}
                onChange={(e) => setSupplierRateCents(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FBF9F5] border border-[#E2DDD3] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
              <span className="block text-xs text-[#57534E] mt-1">
                e.g. 21.85¢ for avg. {activeRecord.neighborhood} supplier
              </span>
            </div>

            <div>
              <label
                htmlFor="calc-kwh"
                className="block text-xs font-medium text-[#1C1917] mb-1.5"
              >
                Monthly Usage (kWh)
              </label>
              <input
                id="calc-kwh"
                type="number"
                min={50}
                max={4000}
                step={10}
                value={monthlyKwh}
                onChange={(e) => setMonthlyKwh(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FBF9F5] border border-[#E2DDD3] rounded-md text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
              />
              <span className="block text-xs text-[#57534E] mt-1 font-mono tabular-nums">
                {annualKwh.toLocaleString('en-US')} kWh / year
              </span>
            </div>
          </div>
        </div>

        {/* Right: Results & Civic Action Steps */}
        <div className="lg:col-span-6 space-y-5 lg:border-l lg:border-[#E2DDD3] lg:pl-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-[#E2DDD3]">
            <div>
              <div className="text-xs font-medium text-[#57534E]">
                10-Year Overpayment vs. BCCE Standard
              </div>
              <div
                className={`font-mono text-3xl font-semibold tabular-nums mt-1 ${
                  tenYearOverpayVsBcce > 0 ? 'text-[#991B1B]' : 'text-[#15803D]'
                }`}
              >
                {tenYearOverpayVsBcce >= 0
                  ? formatCurrencyFull(tenYearOverpayVsBcce)
                  : `-${formatCurrencyFull(Math.abs(tenYearOverpayVsBcce))}`}
              </div>
              <div className="text-xs font-mono tabular-nums text-[#57534E] mt-1">
                {annualOverpayVsBcce >= 0
                  ? `${formatCurrencyFull(annualOverpayVsBcce)} / year extra`
                  : `${formatCurrencyFull(Math.abs(annualOverpayVsBcce))} / year saved`}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#57534E]">
                10-Year Overpayment vs. Eversource Basic
              </div>
              <div
                className={`font-mono text-3xl font-semibold tabular-nums mt-1 ${
                  tenYearOverpayVsEversource > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
                }`}
              >
                {tenYearOverpayVsEversource >= 0
                  ? formatCurrencyFull(tenYearOverpayVsEversource)
                  : `-${formatCurrencyFull(Math.abs(tenYearOverpayVsEversource))}`}
              </div>
              <div className="text-xs font-mono tabular-nums text-[#57534E] mt-1">
                {annualOverpayVsEversource >= 0
                  ? `${formatCurrencyFull(annualOverpayVsEversource)} / year extra`
                  : `${formatCurrencyFull(Math.abs(annualOverpayVsEversource))} / year saved`}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917]">
              <FileText className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
              How Boston Residents Can Verify &amp; Switch Back
            </div>
            <ul className="space-y-2 text-xs text-[#57534E] leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-[#1E3A8A] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Inspect page 2 of your Eversource electric bill under{' '}
                  <strong className="text-[#1C1917]">Supplier</strong>. If it lists a private
                  company instead of <em>Eversource</em> or <em>City of Boston BCCE</em>, you are on
                  a third-party contract.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-[#1E3A8A] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Boston residents can opt into{' '}
                  <a
                    href="https://www.cityofbostoncce.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1E3A8A] font-medium underline hover:text-[#172D6E]"
                  >
                    Boston Community Choice Electricity
                  </a>{' '}
                  (14.214¢/kWh Standard fixed through Dec 2027) with zero exit fees once a
                  third-party contract ends.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-[#1E3A8A] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Report deceptive door-to-door or telemarketing enrollments to the{' '}
                  <a
                    href="https://www.mass.gov/competitive-electric-supply"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1E3A8A] font-medium underline hover:text-[#172D6E]"
                  >
                    MA Attorney General Consumer Advocacy Division
                  </a>
                  .
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
