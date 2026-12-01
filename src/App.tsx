import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  FolderOpen,
  Globe,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { FactorySetupTab } from './components/FactorySetupTab';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { SalesAutopilotTab } from './components/SalesAutopilotTab';
import {
  buildStandaloneHtmlSnapshot,
  calculatePower,
  calculateReadinessPct,
  calculateTeam,
  calculateZoning,
  formatCurrency,
  INDUSTRY_BLUEPRINTS,
  LISTING_PRESETS,
} from './data/industrialCatalog';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import type {
  ActiveTab,
  IndustryId,
  RegionCode,
  SavedFactoryProject,
} from './types/commandCenter';

const STORAGE_KEY = 'ibcc_saved_projects_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('factory');
  const [region, setRegion] = useState<RegionCode>('IN');
  const [industryId, setIndustryId] = useState<IndustryId>('food');
  const [floorAreaSqFt, setFloorAreaSqFt] = useState<number>(1000);
  const [capexInr, setCapexInr] = useState<number>(5000000);
  const [excludedMachineIds, setExcludedMachineIds] = useState<string[]>([]);

  // Sales Autopilot synced listing state
  const defaultPreset = LISTING_PRESETS.find((p) => p.key === 'masala') || LISTING_PRESETS[0];
  const [presetKey, setPresetKey] = useState<string>(defaultPreset.key);
  const [seoTitle, setSeoTitle] = useState<string>(defaultPreset.seoTitle);
  const [hsn, setHsn] = useState<string>(defaultPreset.hsn);
  const [weightKg, setWeightKg] = useState<number>(defaultPreset.weightKg);
  const [b2cPriceInr, setB2cPriceInr] = useState<number>(defaultPreset.b2cPriceInr);
  const [b2bPriceInr, setB2bPriceInr] = useState<number>(defaultPreset.b2bBulkPriceInr);
  const [bullets, setBullets] = useState<string>(defaultPreset.bullets);
  const [mfgCostInr, setMfgCostInr] = useState<number>(defaultPreset.manufacturingCostInr);
  const [gstPct, setGstPct] = useState<number>(defaultPreset.gstPct);

  // Saved blueprints drawer
  const [showSavedPanel, setShowSavedPanel] = useState(false);
  const [projectNameInput, setProjectNameInput] = useState('');
  const [savedProjects, setSavedProjects] = useState<SavedFactoryProject[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedFactoryProject[]) : [];
    } catch {
      return [];
    }
  });

  const { isInstallable, isIOS, isInstalled } = usePWAInstall();
  const isOnline = useOnlineStatus();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedProjects));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedProjects]);

  const blueprint = INDUSTRY_BLUEPRINTS[industryId];

  const includedMachines = useMemo(
    () => blueprint.machines.filter((m) => !excludedMachineIds.includes(m.id)),
    [blueprint.machines, excludedMachineIds]
  );

  const bomTotalInr = useMemo(
    () => includedMachines.reduce((sum, m) => sum + m.costInr, 0),
    [includedMachines]
  );

  const machineKwSum = useMemo(
    () => includedMachines.reduce((sum, m) => sum + m.powerKw, 0),
    [includedMachines]
  );

  const readinessPct = useMemo(
    () => calculateReadinessPct(floorAreaSqFt, capexInr, bomTotalInr, includedMachines.length),
    [floorAreaSqFt, capexInr, bomTotalInr, includedMachines.length]
  );

  const applyPreset = (key: string) => {
    const found = LISTING_PRESETS.find((p) => p.key === key);
    if (!found) return;
    setPresetKey(found.key);
    setSeoTitle(found.seoTitle);
    setHsn(found.hsn);
    setWeightKg(found.weightKg);
    setB2cPriceInr(found.b2cPriceInr);
    setB2bPriceInr(found.b2bBulkPriceInr);
    setBullets(found.bullets);
    setMfgCostInr(found.manufacturingCostInr);
    setGstPct(found.gstPct);
  };

  const handleSelectIndustry = (id: IndustryId) => {
    const next = INDUSTRY_BLUEPRINTS[id];
    setIndustryId(id);
    setFloorAreaSqFt(next.defaultAreaSqFt);
    setCapexInr(next.defaultCapexInr);
    setExcludedMachineIds([]);
    applyPreset(next.defaultPresetKey);
  };

  const handleToggleMachine = (machineId: string) => {
    setExcludedMachineIds((prev) =>
      prev.includes(machineId) ? prev.filter((id) => id !== machineId) : [...prev, machineId]
    );
  };

  const handleSyncToSalesTab = () => {
    applyPreset(blueprint.defaultPresetKey);
    setActiveTab('sales');
  };

  const handleDownloadHtmlExport = () => {
    const zoning = calculateZoning(floorAreaSqFt);
    const power = calculatePower(floorAreaSqFt, machineKwSum);
    const team = calculateTeam(blueprint, floorAreaSqFt);
    const html = buildStandaloneHtmlSnapshot({
      blueprint,
      region,
      floorAreaSqFt,
      capexInr,
      bomTotalInr,
      zoning,
      power,
      dailyUnits: team.dailyUnits,
      listingTitle: seoTitle,
      hsn,
      b2cPriceInr,
      b2bPriceInr,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `industrial_b2b_${industryId}_blueprint.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      projectNameInput.trim() || `${blueprint.shortName} · ${floorAreaSqFt} Sq.Ft.`;
    const entry: SavedFactoryProject = {
      id: `proj-${Date.now()}`,
      name: label,
      updatedAt: new Date().toLocaleDateString(),
      region,
      industryId,
      floorAreaSqFt,
      capexInr,
      excludedMachineIds,
      listingTitle: seoTitle,
      hsn,
      b2cPriceInr,
      b2bPriceInr,
    };
    setSavedProjects((prev) => [entry, ...prev].slice(0, 12));
    setProjectNameInput('');
  };

  const handleLoadProject = (proj: SavedFactoryProject) => {
    setRegion(proj.region);
    setIndustryId(proj.industryId);
    setFloorAreaSqFt(proj.floorAreaSqFt);
    setCapexInr(proj.capexInr);
    setExcludedMachineIds(proj.excludedMachineIds);
    setSeoTitle(proj.listingTitle);
    setHsn(proj.hsn);
    setB2cPriceInr(proj.b2cPriceInr);
    setB2bPriceInr(proj.b2bPriceInr);
    setShowSavedPanel(false);
  };

  const handleDeleteProject = (id: string) => {
    setSavedProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const showInstallInHeader = !isInstalled && (isInstallable || isIOS);

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-[#0F1111] flex flex-col">
      {/* Top Navigation Bar — Clean 3-Zone Contract */}
      <header className="bg-[#131921] text-white border-b-2 border-[#FF9900]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('factory')}
            className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            Industrial B2B Command Center
          </button>

          {/* Zone 2: Primary Navigation Links */}
          <nav aria-label="Main workflows" className="hidden md:flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              data-tab="factory"
              aria-selected={activeTab === 'factory'}
              onClick={() => setActiveTab('factory')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'factory'
                  ? 'border-[#FF9900] text-white font-semibold'
                  : 'border-transparent text-slate-300 hover:text-white'
              }`}
            >
              Factory Setup &amp; Team
            </button>
            <button
              type="button"
              data-tab="sales"
              aria-selected={activeTab === 'sales'}
              onClick={() => setActiveTab('sales')}
              className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'sales'
                  ? 'border-[#FF9900] text-white font-semibold'
                  : 'border-transparent text-slate-300 hover:text-white'
              }`}
            >
              Sales Autopilot
            </button>
            <button
              type="button"
              onClick={() => setShowSavedPanel((v) => !v)}
              className="py-2 border-b-2 border-transparent text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Saved Blueprints ({savedProjects.length})
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            {showInstallInHeader ? (
              <PWAInstallButton />
            ) : (
              <button
                type="button"
                onClick={handleDownloadHtmlExport}
                className="inline-flex items-center gap-2 rounded-md bg-[#FF9900] px-3.5 py-2 text-xs font-semibold text-[#131921] hover:bg-[#e68a00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Export HTML
              </button>
            )}
          </div>
        </div>

        {/* Mobile Tab Switcher Row */}
        <div className="md:hidden bg-[#232F3E] px-4 py-2 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('factory')}
            className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'factory' ? 'bg-[#FF9900] text-[#131921]' : 'text-slate-200'
            }`}
          >
            Factory Setup &amp; Team
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sales')}
            className={`px-3 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'sales' ? 'bg-[#FF9900] text-[#131921]' : 'text-slate-200'
            }`}
          >
            Sales Autopilot
          </button>
          <button
            type="button"
            onClick={() => setShowSavedPanel((v) => !v)}
            className="px-3 py-1.5 rounded text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Saved ({savedProjects.length})
          </button>
        </div>
      </header>

      {/* Workspace Control Strip (Region Switch, Live CAPEX Summary, Factory Readiness %) */}
      <div className="bg-[#232F3E] text-white border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#FF9900]" aria-hidden="true" />
              <label htmlFor="region-select" className="text-slate-300 font-medium whitespace-nowrap">
                Region:
              </label>
              <select
                id="region-select"
                value={region}
                onChange={(e) => setRegion(e.target.value as RegionCode)}
                className="rounded border border-slate-600 bg-[#131921] px-2.5 py-1 text-xs font-semibold text-white cursor-pointer"
              >
                <option value="IN">India (₹ INR)</option>
                <option value="US">USA ($ USD)</option>
              </select>
            </div>

            <div className="flex items-center gap-2 border-l border-slate-600 pl-4">
              <span className="text-slate-300">CAPEX Budget:</span>
              <span className="font-mono font-bold text-white tabular-nums">
                {formatCurrency(capexInr, region)}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-300">BOM:</span>
              <span className="font-mono font-bold text-[#FF9900] tabular-nums">
                {formatCurrency(bomTotalInr, region)}
              </span>
            </div>

            <div className="flex items-center gap-2 border-l border-slate-600 pl-4">
              <span className="text-slate-300">Factory Readiness:</span>
              <span className="font-mono font-bold text-[#00A699] tabular-nums">
                {readinessPct}%
              </span>
            </div>

            <div className="flex items-center gap-1.5 border-l border-slate-600 pl-4 text-xs">
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-[#00A699]" aria-hidden="true" />
                  <span className="text-slate-200 font-medium">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-[#FF9900]" aria-hidden="true" />
                  <span className="text-[#FF9900] font-medium">Offline Mode</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSavedPanel((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded border border-slate-600 bg-[#131921] px-3 py-1.5 text-xs font-medium text-white hover:border-[#FF9900] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-[#FF9900]" aria-hidden="true" />
              Save Blueprint
            </button>
            {showInstallInHeader && (
              <button
                type="button"
                onClick={handleDownloadHtmlExport}
                className="inline-flex items-center gap-1.5 rounded border border-slate-600 bg-[#131921] px-3 py-1.5 text-xs font-medium text-white hover:border-[#00A699] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#00A699]" aria-hidden="true" />
                Export HTML
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Saved Projects Panel */}
      {showSavedPanel && (
        <div className="bg-white border-b border-[#D5D9D9]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EAEDED]">
              <div>
                <h2 className="text-sm font-bold text-[#131921]">
                  Saved Micro-Factory &amp; Sales Blueprints
                </h2>
                <p className="text-xs text-[#565959]">
                  Store multiple client factory setups locally for instant switching offline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSavedPanel(false)}
                aria-label="Close saved blueprints panel"
                className="p-1 text-[#565959] hover:text-[#131921] self-end sm:self-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="flex flex-wrap items-center gap-2 mt-3">
              <input
                type="text"
                value={projectNameInput}
                onChange={(e) => setProjectNameInput(e.target.value)}
                placeholder={`Name blueprint (e.g., Cuttack ${blueprint.shortName} Plant)`}
                className="flex-1 min-w-[220px] rounded-md border border-[#D5D9D9] px-3 py-1.5 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#131921] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#232F3E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-[#FF9900]" aria-hidden="true" />
                Save Current State
              </button>
            </form>

            {savedProjects.length === 0 ? (
              <p className="text-xs text-[#565959] mt-3">
                No saved blueprints yet. Save your active factory configuration above to compare setups.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                {savedProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-[#D5D9D9] bg-[#F7FAFA] p-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#131921] truncate">{proj.name}</div>
                      <div className="text-[11px] text-[#565959] font-mono tabular-nums mt-0.5">
                        {proj.floorAreaSqFt} sq.ft · {formatCurrency(proj.capexInr, proj.region)} · {proj.updatedAt}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadProject(proj)}
                        aria-label={`Load ${proj.name}`}
                        className="inline-flex items-center gap-1 rounded border border-[#D5D9D9] bg-white px-2 py-1 text-xs font-semibold text-[#131921] hover:border-[#00A699] cursor-pointer"
                      >
                        <FolderOpen className="w-3 h-3 text-[#00A699]" aria-hidden="true" />
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(proj.id)}
                        aria-label={`Delete ${proj.name}`}
                        className="p-1 text-[#565959] hover:text-[#B12704] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'factory' ? (
          <FactorySetupTab
            region={region}
            industryId={industryId}
            onSelectIndustry={handleSelectIndustry}
            floorAreaSqFt={floorAreaSqFt}
            onChangeFloorArea={setFloorAreaSqFt}
            capexInr={capexInr}
            onChangeCapexInr={setCapexInr}
            excludedMachineIds={excludedMachineIds}
            onToggleMachine={handleToggleMachine}
            onSyncToSalesTab={handleSyncToSalesTab}
          />
        ) : (
          <SalesAutopilotTab
            region={region}
            industryId={industryId}
            floorAreaSqFt={floorAreaSqFt}
            presetKey={presetKey}
            onSelectPreset={applyPreset}
            seoTitle={seoTitle}
            onChangeSeoTitle={setSeoTitle}
            hsn={hsn}
            onChangeHsn={setHsn}
            weightKg={weightKg}
            onChangeWeightKg={setWeightKg}
            b2cPriceInr={b2cPriceInr}
            onChangeB2cPriceInr={setB2cPriceInr}
            b2bPriceInr={b2bPriceInr}
            onChangeB2bPriceInr={setB2bPriceInr}
            bullets={bullets}
            onChangeBullets={setBullets}
            mfgCostInr={mfgCostInr}
            onChangeMfgCostInr={setMfgCostInr}
            gstPct={gstPct}
            onChangeGstPct={setGstPct}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#D5D9D9] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#565959]">
          <span>Industrial B2B Command Center · Turnkey Micro-Factory &amp; Sales Autopilot</span>
          <span>Offline-capable PWA · Dual-channel Amazon Business &amp; IndiaMART workflow</span>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}
