import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckSquare,
  Cpu,
  Factory,
  Hammer,
  Layers,
  Shirt,
  Square,
  TrendingUp,
  Users,
  Utensils,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  calculatePower,
  calculateTeam,
  calculateZoning,
  formatCurrency,
  formatRawCurrency,
  fromInr,
  INDUSTRY_BLUEPRINTS,
  toInr,
} from '../data/industrialCatalog';
import type { BomSource, IndustryId, RegionCode } from '../types/commandCenter';

interface FactorySetupTabProps {
  region: RegionCode;
  industryId: IndustryId;
  onSelectIndustry: (id: IndustryId) => void;
  floorAreaSqFt: number;
  onChangeFloorArea: (area: number) => void;
  capexInr: number;
  onChangeCapexInr: (capex: number) => void;
  excludedMachineIds: string[];
  onToggleMachine: (machineId: string) => void;
  onSyncToSalesTab: () => void;
}

const INDUSTRY_ICONS: Record<IndustryId, React.ReactNode> = {
  food: <Utensils className="w-4 h-4" aria-hidden="true" />,
  motors: <Cpu className="w-4 h-4" aria-hidden="true" />,
  foundry: <Hammer className="w-4 h-4" aria-hidden="true" />,
  furniture: <Layers className="w-4 h-4" aria-hidden="true" />,
  garments: <Shirt className="w-4 h-4" aria-hidden="true" />,
};

const DEFAULT_UNIT_MARGIN_INR: Record<IndustryId, number> = {
  food: 25,
  motors: 180,
  foundry: 65,
  furniture: 110,
  garments: 22,
};

export const FactorySetupTab: React.FC<FactorySetupTabProps> = ({
  region,
  industryId,
  onSelectIndustry,
  floorAreaSqFt,
  onChangeFloorArea,
  capexInr,
  onChangeCapexInr,
  excludedMachineIds,
  onToggleMachine,
  onSyncToSalesTab,
}) => {
  const [bomFilter, setBomFilter] = useState<'ALL' | BomSource>('ALL');
  const [unitMarginOverrideInr, setUnitMarginOverrideInr] = useState<{
    industryId: IndustryId;
    value: number;
  } | null>(null);
  const [operatingDaysPerMonth, setOperatingDaysPerMonth] = useState<number>(25);

  const blueprint = INDUSTRY_BLUEPRINTS[industryId];

  const unitMarginInr =
    unitMarginOverrideInr && unitMarginOverrideInr.industryId === industryId
      ? unitMarginOverrideInr.value
      : DEFAULT_UNIT_MARGIN_INR[industryId];

  const includedMachines = useMemo(
    () => blueprint.machines.filter((m) => !excludedMachineIds.includes(m.id)),
    [blueprint.machines, excludedMachineIds]
  );

  const visibleMachines = useMemo(() => {
    if (bomFilter === 'ALL') return blueprint.machines;
    return blueprint.machines.filter((m) => m.source === bomFilter);
  }, [blueprint.machines, bomFilter]);

  const bomTotals = useMemo(() => {
    let totalInr = 0;
    let indiamartInr = 0;
    let amazonInr = 0;
    let machineKw = 0;
    includedMachines.forEach((m) => {
      totalInr += m.costInr;
      machineKw += m.powerKw;
      if (m.source === 'IndiaMART OEM') indiamartInr += m.costInr;
      else amazonInr += m.costInr;
    });
    return { totalInr, indiamartInr, amazonInr, machineKw };
  }, [includedMachines]);

  const zoning = useMemo(() => calculateZoning(floorAreaSqFt), [floorAreaSqFt]);
  const power = useMemo(
    () => calculatePower(floorAreaSqFt, bomTotals.machineKw),
    [floorAreaSqFt, bomTotals.machineKw]
  );
  const team = useMemo(
    () => calculateTeam(blueprint, floorAreaSqFt),
    [blueprint, floorAreaSqFt]
  );

  const roiProjection = useMemo(() => {
    const monthlyUnits = team.dailyUnits * operatingDaysPerMonth;
    const monthlyNetProfitInr = monthlyUnits * unitMarginInr;
    const breakevenMonths =
      monthlyNetProfitInr > 0 ? capexInr / monthlyNetProfitInr : Infinity;
    const horizonMonths = breakevenMonths > 20 && Number.isFinite(breakevenMonths) ? 36 : 24;

    const chartData = Array.from({ length: horizonMonths + 1 }, (_, month) => {
      const cumulativeProfitInr = month * monthlyNetProfitInr;
      const netPositionInr = cumulativeProfitInr - capexInr;
      return {
        month,
        label: `M${month}`,
        netPosition: fromInr(netPositionInr, region),
        cumulativeProfit: fromInr(cumulativeProfitInr, region),
        capexTarget: fromInr(capexInr, region),
      };
    });

    const net24MonthInr = monthlyNetProfitInr * horizonMonths - capexInr;
    const roiPct = capexInr > 0 ? (net24MonthInr / capexInr) * 100 : 0;

    return {
      monthlyUnits,
      monthlyNetProfitInr,
      breakevenMonths,
      horizonMonths,
      chartData,
      roiPct,
      net24MonthInr,
    };
  }, [team.dailyUnits, operatingDaysPerMonth, unitMarginInr, capexInr, region]);

  const capexDisplayValue = fromInr(capexInr, region);
  const minCapexDisplay = fromInr(500000, region);
  const maxCapexDisplay = fromInr(10000000, region);
  const capexStep = region === 'US' ? 1000 : 100000;

  const budgetDeltaInr = capexInr - bomTotals.totalInr;
  const isWithinBudget = budgetDeltaInr >= 0;

  return (
    <div className="space-y-6">
      {/* 1. Industry Blueprint Selector */}
      <section aria-labelledby="blueprint-heading" className="bg-white border border-[#D5D9D9] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#EAEDED]">
          <div>
            <h2 id="blueprint-heading" className="text-base font-bold text-[#131921]">
              01. Industry Blueprint Selector
            </h2>
            <p className="text-xs text-[#565959] mt-0.5">
              Select an MSME vertical to load its dual-channel equipment BOM, electrical profile, and shift staffing model.
            </p>
          </div>
          <button
            type="button"
            onClick={onSyncToSalesTab}
            className="inline-flex items-center gap-2 rounded-md bg-[#131921] px-4 py-2 text-xs font-semibold text-white hover:bg-[#232F3E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Launch Output in Sales Autopilot</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#FF9900]" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-4">
          {(Object.values(INDUSTRY_BLUEPRINTS) as typeof blueprint[]).map((item) => {
            const active = item.id === industryId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectIndustry(item.id)}
                className={`text-left rounded-md border p-3.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#FF9900] bg-[#FFF8EB]'
                    : 'border-[#D5D9D9] bg-white hover:border-[#232F3E] hover:bg-[#F7FAFA]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-md ${
                      active ? 'bg-[#131921] text-[#FF9900]' : 'bg-[#F3F5F7] text-[#232F3E]'
                    }`}
                  >
                    {INDUSTRY_ICONS[item.id]}
                  </span>
                  <span className="text-[11px] font-mono text-[#565959] tabular-nums">
                    {item.defaultAreaSqFt} sq.ft
                  </span>
                </div>
                <div className="mt-2.5 text-sm font-bold text-[#131921] leading-snug">
                  {item.name}
                </div>
                <p className="mt-1 text-xs text-[#565959] line-clamp-2">{item.summary}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Micro-Space Configurator & Layout Zoning Engine */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Configurator Controls */}
        <section className="lg:col-span-5 bg-white border border-[#D5D9D9] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[#131921] pb-3 border-b border-[#EAEDED]">
              02. Micro-Space &amp; CAPEX Configurator
            </h2>

            {/* Floor Area Control */}
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="floor-area-range" className="text-xs font-semibold text-[#0F1111]">
                  Available Floor Area (Sq. Ft.)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="floor-area-number"
                    type="number"
                    min={300}
                    max={5000}
                    step={50}
                    value={floorAreaSqFt}
                    onChange={(e) => {
                      const val = Math.min(5000, Math.max(300, Number(e.target.value) || 300));
                      onChangeFloorArea(val);
                    }}
                    className="w-24 rounded-md border border-[#D5D9D9] px-2.5 py-1 text-right font-mono text-sm font-semibold text-[#131921] tabular-nums"
                  />
                  <span className="text-xs text-[#565959]">Sq.Ft.</span>
                </div>
              </div>
              <input
                id="floor-area-range"
                type="range"
                min={300}
                max={5000}
                step={50}
                value={floorAreaSqFt}
                onChange={(e) => onChangeFloorArea(Number(e.target.value))}
                className="w-full mt-2.5 cursor-pointer"
              />
              <div className="flex items-center justify-between text-[11px] text-[#565959] mt-1 font-mono tabular-nums">
                <span>300 Sq.Ft. (Micro Bay)</span>
                <span>2,500 Sq.Ft.</span>
                <span>5,000 Sq.Ft. (Shed)</span>
              </div>

              <div className="flex flex-wrap gap-2 mt-3">
                {[300, 600, 1000, 2000, 3500].map((presetArea) => (
                  <button
                    key={presetArea}
                    type="button"
                    onClick={() => onChangeFloorArea(presetArea)}
                    className={`px-2.5 py-1 rounded text-xs font-mono font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      floorAreaSqFt === presetArea
                        ? 'bg-[#131921] text-white border-[#131921]'
                        : 'bg-[#F7FAFA] text-[#0F1111] border-[#D5D9D9] hover:border-[#232F3E]'
                    }`}
                  >
                    {presetArea} sq.ft
                  </button>
                ))}
              </div>
            </div>

            {/* CAPEX Budget Control */}
            <div className="mt-6 pt-5 border-t border-[#EAEDED]">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="capex-range" className="text-xs font-semibold text-[#0F1111]">
                  Target CAPEX Budget ({region === 'IN' ? 'INR ₹' : 'USD $'})
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-mono text-[#565959]">{region === 'IN' ? '₹' : '$'}</span>
                  <input
                    id="capex-number"
                    type="number"
                    min={minCapexDisplay}
                    max={maxCapexDisplay}
                    step={capexStep}
                    value={capexDisplayValue}
                    onChange={(e) => {
                      const raw = Number(e.target.value) || minCapexDisplay;
                      const clamped = Math.min(maxCapexDisplay, Math.max(minCapexDisplay, raw));
                      onChangeCapexInr(toInr(clamped, region));
                    }}
                    className="w-32 rounded-md border border-[#D5D9D9] px-2.5 py-1 text-right font-mono text-sm font-semibold text-[#131921] tabular-nums"
                  />
                </div>
              </div>
              <input
                id="capex-range"
                type="range"
                min={minCapexDisplay}
                max={maxCapexDisplay}
                step={capexStep}
                value={capexDisplayValue}
                onChange={(e) => onChangeCapexInr(toInr(Number(e.target.value), region))}
                className="w-full mt-2.5 cursor-pointer"
              />
              <div className="flex items-center justify-between text-[11px] text-[#565959] mt-1 font-mono tabular-nums">
                <span>{formatCurrency(500000, region)}</span>
                <span>{formatCurrency(5000000, region)}</span>
                <span>{formatCurrency(10000000, region)}</span>
              </div>
            </div>
          </div>

          {/* CAPEX Variance Summary */}
          <div className="mt-6 pt-4 border-t border-[#EAEDED] flex items-center justify-between gap-3">
            <div>
              <div className="text-xs text-[#565959]">Working Capital Buffer vs BOM</div>
              <div
                className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                  isWithinBudget ? 'text-[#067D62]' : 'text-[#B12704]'
                }`}
              >
                {isWithinBudget ? '+' : '-'}
                {formatCurrency(Math.abs(budgetDeltaInr), region)}
              </div>
            </div>
            <div className="text-right text-xs text-[#565959]">
              <div className="font-semibold text-[#131921]">
                {isWithinBudget ? 'Budget Covered' : 'CAPEX Shortfall'}
              </div>
              <div>{includedMachines.length} of {blueprint.machines.length} units active</div>
            </div>
          </div>
        </section>

        {/* Interactive Factory Layout & Utilities Engine */}
        <section className="lg:col-span-7 bg-white border border-[#D5D9D9] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EAEDED]">
              <h2 className="text-base font-bold text-[#131921]">
                03. Factory Layout Zoning &amp; Electrical Utilities
              </h2>
              <span className="text-xs font-mono text-[#565959] tabular-nums">
                Total Footprint: {floorAreaSqFt.toLocaleString()} Sq. Ft.
              </span>
            </div>

            {/* Proportional Blueprint Floor Strip */}
            <div className="mt-4">
              <div className="text-xs text-[#565959] mb-2">
                Proportional Workstation Flow · Raw Material 25% → Processing 45% → QA &amp; Packaging 20% → Dispatch 10%
              </div>
              <div className="w-full h-14 rounded-md overflow-hidden border border-[#D5D9D9] flex font-mono text-xs font-semibold">
                <div
                  style={{ width: '25%' }}
                  className="bg-[#232F3E] text-white flex flex-col items-center justify-center px-1 border-r border-white/20"
                  title={`Raw Material Intake: ${zoning.rawSqFt} Sq. Ft.`}
                >
                  <span className="truncate">Raw 25%</span>
                  <span className="text-[11px] opacity-80 tabular-nums">{zoning.rawSqFt} sf</span>
                </div>
                <div
                  style={{ width: '45%' }}
                  className="bg-[#FF9900] text-[#131921] flex flex-col items-center justify-center px-1 border-r border-[#131921]/20"
                  title={`Core Processing Area: ${zoning.processingSqFt} Sq. Ft.`}
                >
                  <span className="truncate">Processing 45%</span>
                  <span className="text-[11px] font-bold tabular-nums">{zoning.processingSqFt} sf</span>
                </div>
                <div
                  style={{ width: '20%' }}
                  className="bg-[#00A699] text-white flex flex-col items-center justify-center px-1 border-r border-white/20"
                  title={`QA & Packaging: ${zoning.qaPackagingSqFt} Sq. Ft.`}
                >
                  <span className="truncate">QA 20%</span>
                  <span className="text-[11px] opacity-90 tabular-nums">{zoning.qaPackagingSqFt} sf</span>
                </div>
                <div
                  style={{ width: '10%' }}
                  className="bg-[#EAEDED] text-[#131921] flex flex-col items-center justify-center px-1"
                  title={`Dispatch Bay: ${zoning.dispatchSqFt} Sq. Ft.`}
                >
                  <span className="truncate">10%</span>
                  <span className="text-[10px] tabular-nums">{zoning.dispatchSqFt}</span>
                </div>
              </div>
            </div>

            {/* Detailed Zone Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
              <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
                <div className="text-[11px] text-[#565959] font-medium">Raw Material Intake</div>
                <div className="text-base font-bold font-mono text-[#131921] mt-1 tabular-nums">
                  {zoning.rawSqFt} Sq.Ft.
                </div>
                <div className="text-[11px] text-[#565959] mt-0.5">25% floor share</div>
              </div>
              <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
                <div className="text-[11px] text-[#565959] font-medium">Core Processing</div>
                <div className="text-base font-bold font-mono text-[#131921] mt-1 tabular-nums">
                  {zoning.processingSqFt} Sq.Ft.
                </div>
                <div className="text-[11px] text-[#565959] mt-0.5">45% machine bay</div>
              </div>
              <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
                <div className="text-[11px] text-[#565959] font-medium">QA &amp; Packaging</div>
                <div className="text-base font-bold font-mono text-[#131921] mt-1 tabular-nums">
                  {zoning.qaPackagingSqFt} Sq.Ft.
                </div>
                <div className="text-[11px] text-[#565959] mt-0.5">20% sealing &amp; QC</div>
              </div>
              <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
                <div className="text-[11px] text-[#565959] font-medium">Dispatch Bay</div>
                <div className="text-base font-bold font-mono text-[#131921] mt-1 tabular-nums">
                  {zoning.dispatchSqFt} Sq.Ft.
                </div>
                <div className="text-[11px] text-[#565959] mt-0.5">10% pallet staging</div>
              </div>
            </div>
          </div>

          {/* Power & Utility Requirement Strip */}
          <div className="mt-5 pt-4 border-t border-[#EAEDED] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-md bg-[#131921] text-[#FF9900] flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#131921]">
                  {power.phaseLabel} · Estimated Load: <span className="font-mono tabular-nums">{power.loadKw} kW</span>
                </div>
                <p className="text-xs text-[#565959] mt-0.5">{power.hybridNote}</p>
              </div>
            </div>
            <div className="text-xs font-mono text-[#00A699] font-semibold whitespace-nowrap shrink-0">
              {floorAreaSqFt < 500 ? 'Micro-Space Compliant' : 'Standard Shed Spec'}
            </div>
          </div>
        </section>
      </div>

      {/* 3. Dual-Channel Machinery BOM & Automated Team Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Factory BOM Planner */}
        <section className="lg:col-span-7 bg-white border border-[#D5D9D9] rounded-lg p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EAEDED]">
            <div>
              <h2 className="text-base font-bold text-[#131921]">
                04. Dual-Channel Machinery BOM
              </h2>
              <p className="text-xs text-[#565959] mt-0.5">
                IndiaMART OEM: {formatCurrency(bomTotals.indiamartInr, region)} · Amazon Business: {formatCurrency(bomTotals.amazonInr, region)}
              </p>
            </div>
            <div className="inline-flex items-center p-1 rounded-md bg-[#F3F5F7] border border-[#D5D9D9]">
              {(['ALL', 'IndiaMART OEM', 'Amazon Business'] as const).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setBomFilter(src)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    bomFilter === src
                      ? 'bg-[#131921] text-white'
                      : 'text-[#565959] hover:text-[#131921]'
                  }`}
                >
                  {src === 'ALL' ? 'All Sources' : src}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D5D9D9] bg-[#F7FAFA] text-xs font-semibold text-[#565959]">
                  <th className="py-2.5 px-2.5 w-8">Use</th>
                  <th className="py-2.5 px-2.5">Channel</th>
                  <th className="py-2.5 px-2.5">Equipment &amp; Specification</th>
                  <th className="py-2.5 px-2.5 text-right">kW</th>
                  <th className="py-2.5 px-2.5 text-right">Est. Cost</th>
                </tr>
              </thead>
              <tbody>
                {visibleMachines.map((m) => {
                  const isIncluded = !excludedMachineIds.includes(m.id);
                  return (
                    <tr
                      key={m.id}
                      className={`border-b border-[#EAEDED] transition-colors ${
                        isIncluded ? 'hover:bg-[#F7FAFA]' : 'opacity-50 bg-[#F9FAFB]'
                      }`}
                    >
                      <td className="py-2.5 px-2.5 align-top">
                        <button
                          type="button"
                          onClick={() => onToggleMachine(m.id)}
                          aria-label={`Toggle ${m.name}`}
                          className="text-[#131921] hover:text-[#FF9900] cursor-pointer mt-0.5"
                        >
                          {isIncluded ? (
                            <CheckSquare className="w-4 h-4 text-[#00A699]" />
                          ) : (
                            <Square className="w-4 h-4 text-[#565959]" />
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-2.5 align-top whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            m.source === 'IndiaMART OEM' ? 'text-[#00A699]' : 'text-[#B26A00]'
                          }`}
                        >
                          {m.source}
                        </span>
                        <div className="text-[11px] text-[#565959]">{m.clusterOrChannel}</div>
                      </td>
                      <td className="py-2.5 px-2.5 align-top">
                        <div className="font-semibold text-[#131921] text-xs sm:text-sm">
                          {m.name}
                        </div>
                        <div className="text-xs text-[#565959] mt-0.5">{m.spec}</div>
                      </td>
                      <td className="py-2.5 px-2.5 align-top text-right font-mono text-xs text-[#565959] tabular-nums whitespace-nowrap">
                        {m.powerKw.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-2.5 align-top text-right font-mono text-xs sm:text-sm font-semibold text-[#131921] tabular-nums whitespace-nowrap">
                        {formatCurrency(m.costInr, region)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#F7FAFA] font-bold text-[#131921]">
                  <td colSpan={3} className="py-3 px-2.5 text-xs sm:text-sm">
                    Total Selected Machinery BOM ({includedMachines.length} items)
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono text-xs tabular-nums">
                    {bomTotals.machineKw.toFixed(1)} kW
                  </td>
                  <td className="py-3 px-2.5 text-right font-mono text-sm tabular-nums">
                    {formatCurrency(bomTotals.totalInr, region)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* Automated Team Builder + Commissioning Roadmap */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#D5D9D9] rounded-lg p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EAEDED]">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#131921]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#131921]">
                  05. Automated Team &amp; Shift Plan
                </h2>
              </div>
              <span className="text-xs font-mono text-[#565959] tabular-nums">
                Scale: {team.multiplier}x Shift Unit
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
                <div className="text-xs text-[#565959]">Daily Output Target</div>
                <div className="text-lg font-bold font-mono text-[#131921] tabular-nums mt-0.5">
                  {team.dailyUnits.toLocaleString()} {blueprint.outputUnitLabel}
                </div>
              </div>
              <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
                <div className="text-xs text-[#565959]">Readymade Headcount</div>
                <div className="text-lg font-bold font-mono text-[#00A699] tabular-nums mt-0.5">
                  {team.totalHeadcount} Staff Members
                </div>
              </div>
            </div>

            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D5D9D9] bg-[#F7FAFA] text-xs font-semibold text-[#565959]">
                    <th className="py-2 px-2.5">Role &amp; Skill Spec</th>
                    <th className="py-2 px-2.5">Shift</th>
                    <th className="py-2 px-2.5 text-right">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {team.roles.map((r) => (
                    <tr key={r.role} className="border-b border-[#EAEDED]">
                      <td className="py-2.5 px-2.5">
                        <div className="text-xs sm:text-sm font-semibold text-[#131921]">
                          {r.role}
                        </div>
                        <div className="text-[11px] text-[#565959]">{r.skillLevel}</div>
                      </td>
                      <td className="py-2.5 px-2.5 text-xs text-[#565959] whitespace-nowrap">
                        {r.shift}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono font-bold text-[#131921] tabular-nums">
                        {r.scaledQty}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 10-Week Commissioning Schedule */}
          <section className="bg-white border border-[#D5D9D9] rounded-lg p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EAEDED]">
              <div className="flex items-center gap-2">
                <Factory className="w-4 h-4 text-[#131921]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#131921]">
                  06. Turnkey Execution Roadmap
                </h2>
              </div>
              <span className="text-xs text-[#565959] flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                {blueprint.primaryCluster.split(' ')[0]} Hub
              </span>
            </div>

            <div className="mt-3 divide-y divide-[#EAEDED]">
              {blueprint.roadmapPhases.map((step) => (
                <div key={step.phase} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#131921]">{step.phase}</span>
                    <span className="text-xs font-mono font-semibold text-[#00A699] tabular-nums">
                      {step.weeks}
                    </span>
                  </div>
                  <p className="text-xs text-[#565959] mt-1">{step.deliverable}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* 4. Estimated ROI & Time-to-Breakeven Projection (Recharts) */}
      <section aria-labelledby="estimated-roi-heading" className="bg-white border border-[#D5D9D9] rounded-lg p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#EAEDED]">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-md bg-[#131921] text-[#00A699] flex items-center justify-center shrink-0 mt-0.5">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="estimated-roi-heading" className="text-base font-bold text-[#131921]">
                07. Estimated ROI &amp; Time-to-Breakeven
              </h2>
              <p className="text-xs text-[#565959] mt-0.5">
                Cumulative payback curve modeled from {formatCurrency(capexInr, region)} CAPEX and{' '}
                <span className="font-mono font-semibold text-[#131921] tabular-nums">
                  {team.dailyUnits.toLocaleString()} {blueprint.outputUnitLabel}
                </span>
                .
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label htmlFor="roi-unit-margin" className="block text-[11px] font-semibold text-[#565959] mb-1">
                Est. Net Margin / Unit ({region === 'IN' ? '₹' : '$'})
              </label>
              <input
                id="roi-unit-margin"
                type="number"
                min={1}
                value={Math.max(1, fromInr(unitMarginInr, region))}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  setUnitMarginOverrideInr({
                    industryId,
                    value: toInr(val, region),
                  });
                }}
                className="w-28 rounded-md border border-[#D5D9D9] px-2.5 py-1.5 text-right font-mono text-xs font-semibold text-[#131921] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="roi-days-month" className="block text-[11px] font-semibold text-[#565959] mb-1">
                Operating Days / Mo
              </label>
              <select
                id="roi-days-month"
                value={operatingDaysPerMonth}
                onChange={(e) => setOperatingDaysPerMonth(Number(e.target.value))}
                className="rounded-md border border-[#D5D9D9] bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-[#131921] tabular-nums"
              >
                <option value={22}>22 Days</option>
                <option value={25}>25 Days</option>
                <option value={26}>26 Days</option>
                <option value={30}>30 Days</option>
              </select>
            </div>
          </div>
        </div>

        {/* ROI Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
            <div className="text-xs text-[#565959]">Projected Breakeven</div>
            <div className="text-lg font-bold font-mono text-[#00A699] tabular-nums mt-0.5">
              {Number.isFinite(roiProjection.breakevenMonths)
                ? `${roiProjection.breakevenMonths.toFixed(1)} Months`
                : 'N/A'}
            </div>
          </div>
          <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
            <div className="text-xs text-[#565959]">Monthly Output Volume</div>
            <div className="text-lg font-bold font-mono text-[#131921] tabular-nums mt-0.5">
              {roiProjection.monthlyUnits.toLocaleString()} Units
            </div>
          </div>
          <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
            <div className="text-xs text-[#565959]">Monthly Net Cash Flow</div>
            <div className="text-lg font-bold font-mono text-[#131921] tabular-nums mt-0.5">
              {formatCurrency(roiProjection.monthlyNetProfitInr, region)}
            </div>
          </div>
          <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
            <div className="text-xs text-[#565959]">
              {roiProjection.horizonMonths}-Month Net ROI
            </div>
            <div
              className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                roiProjection.roiPct >= 0 ? 'text-[#067D62]' : 'text-[#B12704]'
              }`}
            >
              {roiProjection.roiPct >= 0 ? '+' : ''}
              {roiProjection.roiPct.toFixed(0)}%
            </div>
          </div>
        </div>

        {/* Recharts AreaChart */}
        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs text-[#565959]">
            <span>Cumulative Net Cash Position vs. Breakeven Line (0)</span>
            <span className="font-mono tabular-nums">
              Horizon: Month 0 – Month {roiProjection.horizonMonths}
            </span>
          </div>
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={roiProjection.chartData}
                margin={{ top: 12, right: 16, left: 12, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="roiCashGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00A699" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#00A699" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EAEDED" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#565959', fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: '#D5D9D9' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(val: number) => {
                    const sym = region === 'US' ? '$' : '₹';
                    const abs = Math.abs(val);
                    const prefix = val < 0 ? '-' : '';
                    if (abs >= 1000000) return `${prefix}${sym}${(abs / 1000000).toFixed(1)}M`;
                    if (abs >= 1000) return `${prefix}${sym}${Math.round(abs / 1000)}k`;
                    return `${prefix}${sym}${abs}`;
                  }}
                  tick={{ fontSize: 11, fill: '#565959', fontFamily: 'JetBrains Mono, monospace' }}
                  axisLine={{ stroke: '#D5D9D9' }}
                  tickLine={false}
                  width={72}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => {
                    const num = typeof value === 'number' ? value : Number(value) || 0;
                    const label =
                      name === 'netPosition'
                        ? 'Net Cash Position'
                        : 'Cumulative Operating Profit';
                    return [formatRawCurrency(num, region), label];
                  }}
                  labelFormatter={(label: unknown) => `Month ${String(label).replace('M', '')}`}
                  contentStyle={{
                    backgroundColor: '#131921',
                    border: '1px solid #232F3E',
                    borderRadius: '6px',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontFamily: 'JetBrains Mono, monospace',
                  }}
                  itemStyle={{ color: '#FF9900' }}
                />
                <ReferenceLine
                  y={0}
                  stroke="#FF9900"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  label={{
                    value: 'Breakeven',
                    position: 'insideTopRight',
                    fill: '#B26A00',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
                {Number.isFinite(roiProjection.breakevenMonths) &&
                  roiProjection.breakevenMonths <= roiProjection.horizonMonths && (
                    <ReferenceLine
                      x={`M${Math.round(roiProjection.breakevenMonths)}`}
                      stroke="#00A699"
                      strokeDasharray="3 3"
                    />
                  )}
                <Area
                  type="monotone"
                  dataKey="netPosition"
                  stroke="#00A699"
                  strokeWidth={2.5}
                  fill="url(#roiCashGrad)"
                  activeDot={{ r: 5, fill: '#FF9900', stroke: '#131921', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
};
