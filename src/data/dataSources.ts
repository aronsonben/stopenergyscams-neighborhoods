export interface PrimarySourceItem {
  id: string;
  agency: string;
  title: string;
  vintage: string;
  cadence: string;
  url: string;
  roleInApp: string;
}

export interface ApiIntegrationPath {
  id: string;
  pathway: string;
  protocol: string;
  dataUnlocked: string;
  currentStatus: string;
}

export const VERIFIED_DATASOURCES: PrimarySourceItem[] = [
  {
    id: 'ma-ago',
    agency: "Massachusetts Attorney General's Office",
    title: 'Competitive Electric Supply Reports ("Are Consumers Benefiting from Competition?")',
    vintage: '2015 – March 2026',
    cadence: 'Periodic regulatory report & data appendices (PDF / XLSX)',
    url: 'https://www.mass.gov/competitive-electric-supply',
    roleInApp:
      'Establishes statewide 10-year cumulative loss ($738.7M+), latest 12-month loss ($87.4M), $286/yr low-income vs. $181/yr non-low-income loss disparity, and 30%+ low-income participation rates in Dorchester, Roxbury, Mattapan, and Mission Hill.',
  },
  {
    id: 'bcce',
    agency: 'City of Boston Environment Department',
    title: 'Boston Community Choice Electricity (BCCE) Tariff Schedule',
    vintage: 'Dec 2025 – Dec 2027 Contract',
    cadence: 'Fixed multi-year municipal aggregation rates',
    url: 'https://www.cityofbostoncce.com/',
    roleInApp:
      'Provides the 14.214¢/kWh BCCE Standard fixed municipal benchmark (and 13.644¢/kWh Optional Basic) used to quantify preventable household overpayments.',
  },
  {
    id: 'eversource',
    agency: 'Eversource Energy (Eastern MA)',
    title: 'Greater Boston Residential Basic Service Fixed Supply Rates',
    vintage: 'Feb 2026 – Jan 2027',
    cadence: 'Semi-annual DPU-approved tariff filings (Feb 1 & Aug 1)',
    url: 'https://www.eversource.com/',
    roleInApp:
      'Supplies the 15.629¢/kWh (Feb–Jul 2026) and 17.323¢/kWh (Aug 2026–Jan 2027) utility Basic Service counterfactual.',
  },
  {
    id: 'doer',
    agency: 'MA Department of Energy Resources (DOER)',
    title: 'Electric & Gas Customer Choice Data & Municipal Aggregation Dashboard',
    vintage: 'Ongoing Annual Filings',
    cadence: 'Dashboard & DPU docket spreadsheets (no public REST API)',
    url: 'https://www.mass.gov/orgs/massachusetts-department-of-energy-resources',
    roleInApp:
      'Tracks statewide residential competitive supply switching totals (~500,000 accounts) and municipal aggregation performance.',
  },
  {
    id: 'tiger-massgis',
    agency: 'U.S. Census TIGERweb & MassGIS',
    title: '5-Digit ZIP Code Tabulation Area (ZCTA5) & MassGIS HERE Boundaries',
    vintage: 'Current / 2020 Vintage',
    cadence: 'Live ArcGIS REST GeoJSON Feature Services',
    url: 'https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/tigerWMS_Current/MapServer/2',
    roleInApp:
      'Supplies exact polygon geometries for all 28 Boston ZIP codes (02108–02215) rendered in the Leaflet choropleth map.',
  },
];

export const FUTURE_API_INTEGRATIONS: ApiIntegrationPath[] = [
  {
    id: 'dpu-docket',
    pathway: 'MA DPU / DOER Docket Ingestion Pipeline',
    protocol: 'Scheduled document scraper + XLSX/PDF tabular parser',
    dataUnlocked: 'Supplier-reported residential enrollment counts and billed revenue by utility zone',
    currentStatus: 'Not real-time (annual/periodic filings only; no open JSON/REST API exists today)',
  },
  {
    id: 'green-button',
    pathway: 'UtilityAPI / Green Button Connect My Data',
    protocol: 'OAuth 2.0 + ESPI XML/JSON customer-authorized meter & bill feed',
    dataUnlocked: 'Verified individual supplier name, exact kWh rate (¢/kWh), and monthly usage',
    currentStatus: 'Requires individual resident account linking and utility vendor registration',
  },
  {
    id: 'edi-814',
    pathway: 'Eversource Electronic Data Interchange (EDI)',
    protocol: 'EDI 814 (Enrollment/Drop) & EDI 867 (Usage) via authorized partner',
    dataUnlocked: 'Near-real-time aggregate enrollment and drop volume per Boston ZIP code',
    currentStatus: 'Restricted to licensed suppliers, BCCE municipal aggregators, or DPU-approved researchers',
  },
];
