import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { GeoJsonObject, Feature, Geometry } from 'geojson';
import { RotateCcw } from 'lucide-react';
import bostonZipsGeo from '../data/bostonZipsGeo.json';
import type { BostonZipRecord } from '../data/bostonSupplierData';
import {
  type BenchmarkMode,
  type MapMetricKey,
  computeZipMetrics,
  formatCurrencyCompact,
  formatCurrencyFull,
  getChoroplethColor,
  getLegendStops,
} from '../utils/lossCalculations';

export type FilterPreset = 'all' | 'highExposure' | 'lowIncomeFocus';

interface BostonChoroplethMapProps {
  records: BostonZipRecord[];
  selectedZip: string;
  onSelectZip: (zip: string) => void;
  activeMetric: MapMetricKey;
  onChangeMetric: (metric: MapMetricKey) => void;
  benchmarkMode: BenchmarkMode;
  escalationPct: number;
  filterPreset: FilterPreset;
  onChangeFilterPreset: (preset: FilterPreset) => void;
}

interface ZctaFeatureProps {
  ZCTA5?: string;
  BASENAME?: string;
}

function matchesPreset(record: BostonZipRecord, preset: FilterPreset): boolean {
  if (preset === 'highExposure') {
    return record.participationRatePct >= 19 || record.solicitationRisk === 'High';
  }
  if (preset === 'lowIncomeFocus') {
    return record.lowIncomeParticipationPct >= 30;
  }
  return true;
}

export function BostonChoroplethMap({
  records,
  selectedZip,
  onSelectZip,
  activeMetric,
  onChangeMetric,
  benchmarkMode,
  escalationPct,
  filterPreset,
  onChangeFilterPreset,
}: BostonChoroplethMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const initialBoundsRef = useRef<L.LatLngBounds | null>(null);

  const recordByZip = useMemo(() => {
    const map = new Map<string, BostonZipRecord>();
    for (const r of records) {
      map.set(r.zip, r);
    }
    return map;
  }, [records]);

  const metricsByZip = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeZipMetrics>>();
    for (const r of records) {
      map.set(r.zip, computeZipMetrics(r, benchmarkMode, escalationPct));
    }
    return map;
  }, [records, benchmarkMode, escalationPct]);

  // Keep latest callbacks in refs so Leaflet event listeners never go stale
  const onSelectZipRef = useRef(onSelectZip);
  onSelectZipRef.current = onSelectZip;

  // Initialize Leaflet map + OSM tiles once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [42.318, -71.084],
      zoom: 12,
      minZoom: 11,
      maxZoom: 16,
      scrollWheelZoom: false,
      zoomControl: true,
    });

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors · ZCTA5 Census TIGERweb',
      maxZoom: 18,
    });
    tileLayer.addTo(map);

    // Subtle desaturation on OSM base layer so investigative choropleth stays legible
    const tilePane = map.getPane('tilePane');
    if (tilePane) {
      tilePane.style.filter = 'grayscale(86%) contrast(94%) brightness(105%)';
    }

    const geoLayer = L.geoJSON(bostonZipsGeo as GeoJsonObject, {
      style: () => ({
        weight: 1.25,
        color: '#44403C',
        fillColor: '#FCD34D',
        fillOpacity: 0.72,
      }),
    }).addTo(map);

    const bounds = geoLayer.getBounds();
    if (bounds.isValid()) {
      initialBoundsRef.current = bounds;
      map.fitBounds(bounds, { padding: [18, 18] });
    }

    mapInstanceRef.current = map;
    geoLayerRef.current = geoLayer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      geoLayerRef.current = null;
    };
  }, []);

  // Re-bind dynamic styles, tooltips, and click handlers when data/filters/selection change
  useEffect(() => {
    const geoLayer = geoLayerRef.current;
    if (!geoLayer) return;

    let selectedLayer: L.Path | null = null;

    geoLayer.eachLayer((layer) => {
      const featureLayer = layer as L.Path & {
        feature?: Feature<Geometry, ZctaFeatureProps>;
        bindTooltip: L.Layer['bindTooltip'];
        unbindTooltip: L.Layer['unbindTooltip'];
        off: L.Evented['off'];
        on: L.Evented['on'];
      };

      const zip = featureLayer.feature?.properties?.ZCTA5 ?? '';
      const record = recordByZip.get(zip);
      const metrics = metricsByZip.get(zip);
      if (!record || !metrics) return;

      const metricValue =
        activeMetric === 'tenYearZipLoss'
          ? metrics.tenYearZipLoss
          : activeMetric === 'participationRatePct'
            ? record.participationRatePct
            : metrics.annualHouseholdLoss;

      const { fill, tierLabel } = getChoroplethColor(metricValue, activeMetric);
      const isSelected = zip === selectedZip;
      const inFilter = matchesPreset(record, filterPreset);

      const baseStyle: L.PathOptions = {
        fillColor: fill,
        fillOpacity: isSelected ? 0.88 : inFilter ? 0.72 : 0.16,
        color: isSelected ? '#1E3A8A' : inFilter ? '#44403C' : '#A8A29E',
        weight: isSelected ? 2.75 : 1.15,
        opacity: inFilter || isSelected ? 1 : 0.45,
      };

      featureLayer.setStyle(baseStyle);
      if (isSelected) {
        selectedLayer = featureLayer;
      }

      const tooltipHtml = `
        <div class="min-w-[210px]">
          <div style="font-size:11px;color:#57534E;margin-bottom:2px;">
            ZIP <span style="font-family:'IBM Plex Mono',monospace;font-weight:600;color:#1C1917;">${record.zip}</span> · ${record.neighborhood}
          </div>
          <div style="font-size:13px;font-weight:600;color:#1C1917;margin-bottom:6px;">
            ${tierLabel}
          </div>
          <div style="display:flex;justify-content:space-between;gap:12px;font-size:12px;border-top:1px solid #E7E2D8;padding-top:6px;">
            <span style="color:#57534E;">10-Yr ZIP Loss</span>
            <span style="font-family:'IBM Plex Mono',monospace;font-weight:600;color:#991B1B;">${formatCurrencyCompact(metrics.tenYearZipLoss)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;gap:12px;font-size:12px;margin-top:2px;">
            <span style="color:#57534E;">3rd-Party Rate</span>
            <span style="font-family:'IBM Plex Mono',monospace;font-weight:600;color:#1C1917;">${record.participationRatePct.toFixed(1)}%</span>
          </div>
          <div style="display:flex;justify-content:space-between;gap:12px;font-size:12px;margin-top:2px;">
            <span style="color:#57534E;">Per-HH Loss/Yr</span>
            <span style="font-family:'IBM Plex Mono',monospace;font-weight:500;color:#1C1917;">${formatCurrencyFull(metrics.annualHouseholdLoss)}</span>
          </div>
        </div>
      `;

      featureLayer.unbindTooltip();
      featureLayer.bindTooltip(tooltipHtml, {
        sticky: true,
        direction: 'top',
        offset: [0, -10],
        className: 'editorial-map-tooltip',
        opacity: 1,
      });

      featureLayer.off('mouseover');
      featureLayer.off('mouseout');
      featureLayer.off('click');

      featureLayer.on('mouseover', () => {
        featureLayer.setStyle({
          weight: isSelected ? 3 : 2.25,
          color: isSelected ? '#1E3A8A' : '#1C1917',
          fillOpacity: 0.9,
        });
        featureLayer.bringToFront();
      });

      featureLayer.on('mouseout', () => {
        featureLayer.setStyle(baseStyle);
        if (selectedLayer) {
          selectedLayer.bringToFront();
        }
      });

      featureLayer.on('click', () => {
        onSelectZipRef.current(zip);
      });
    });

    if (selectedLayer) {
      (selectedLayer as L.Path).bringToFront();
    }
  }, [recordByZip, metricsByZip, activeMetric, selectedZip, filterPreset]);

  const handleResetZoom = () => {
    const map = mapInstanceRef.current;
    const bounds = initialBoundsRef.current;
    if (map && bounds && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [18, 18] });
    }
  };

  const legendStops = getLegendStops(activeMetric);

  return (
    <div className="bg-white border border-[#E2DDD3] rounded-lg overflow-hidden flex flex-col">
      {/* Map Controls Toolbar */}
      <div className="px-4 py-3 border-b border-[#E2DDD3] bg-[#FBF9F5] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#57534E] mr-1">Map Layer:</span>
          <div
            className="inline-flex items-center p-0.5 bg-[#EFEAE0] rounded-md border border-[#E2DDD3]"
            role="group"
            aria-label="Map metric selector"
          >
            <button
              type="button"
              onClick={() => onChangeMetric('tenYearZipLoss')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeMetric === 'tenYearZipLoss'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              10-Year Total Loss
            </button>
            <button
              type="button"
              onClick={() => onChangeMetric('participationRatePct')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeMetric === 'participationRatePct'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Enrollment Rate %
            </button>
            <button
              type="button"
              onClick={() => onChangeMetric('annualHouseholdLoss')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeMetric === 'annualHouseholdLoss'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Annual Loss / HH
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center p-0.5 bg-[#EFEAE0] rounded-md border border-[#E2DDD3]"
            role="group"
            aria-label="Neighborhood highlight filter"
          >
            <button
              type="button"
              onClick={() => onChangeFilterPreset('all')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterPreset === 'all'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              All 28 ZIPs
            </button>
            <button
              type="button"
              onClick={() => onChangeFilterPreset('highExposure')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterPreset === 'highExposure'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              High Risk
            </button>
            <button
              type="button"
              onClick={() => onChangeFilterPreset('lowIncomeFocus')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterPreset === 'lowIncomeFocus'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              30%+ Low-Income
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetZoom}
            title="Reset map extent to all of Boston"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#1C1917] bg-white border border-[#E2DDD3] rounded-md hover:bg-[#F3EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset View
          </button>
        </div>
      </div>

      {/* Leaflet Canvas */}
      <div className="relative w-full h-[480px] lg:h-[580px]">
        <div
          ref={mapContainerRef}
          className="w-full h-full"
          aria-label="Interactive choropleth map of Boston ZIP codes showing third-party electric supplier enrollment and 10-year financial losses"
        />
      </div>

      {/* Sequential Scale Legend Strip */}
      <div className="px-4 py-3 border-t border-[#E2DDD3] bg-[#FBF9F5] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs font-medium text-[#57534E]">
            {activeMetric === 'tenYearZipLoss'
              ? '10-Yr Cumulative ZIP Loss:'
              : activeMetric === 'participationRatePct'
                ? '3rd-Party Participation:'
                : 'Annual Loss per Enrolled HH:'}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {legendStops.map((stop) => (
              <div key={stop.label} className="inline-flex items-center gap-1.5">
                <span
                  className="w-3.5 h-3.5 rounded-xs border border-[#44403C]/30 shrink-0"
                  style={{ backgroundColor: stop.color }}
                  aria-hidden="true"
                />
                <span className="text-xs font-mono tabular-nums text-[#1C1917]">
                  {stop.label}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="text-xs text-[#57534E]">
          Click any ZIP polygon to inspect its neighborhood dossier
        </div>
      </div>
    </div>
  );
}
