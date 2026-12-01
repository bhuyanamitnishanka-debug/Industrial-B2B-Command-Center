import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Mic,
  MicOff,
  Rocket,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  calculateUnitEconomics,
  CLUSTER_OPTIONS,
  DEFAULT_PPC_KEYWORDS,
  evaluatePpcRecommendation,
  formatCurrency,
  formatRawCurrency,
  fromInr,
  INDUSTRY_BLUEPRINTS,
  LISTING_PRESETS,
  RFQ_DATABASE,
  SUPPLIER_DIRECTORY,
  toInr,
} from '../data/industrialCatalog';
import type {
  ClusterRegion,
  IndustryId,
  PpcKeywordRow,
  RegionCode,
} from '../types/commandCenter';

interface SalesAutopilotTabProps {
  region: RegionCode;
  industryId: IndustryId;
  floorAreaSqFt: number;
  presetKey: string;
  onSelectPreset: (key: string) => void;
  seoTitle: string;
  onChangeSeoTitle: (val: string) => void;
  hsn: string;
  onChangeHsn: (val: string) => void;
  weightKg: number;
  onChangeWeightKg: (val: number) => void;
  b2cPriceInr: number;
  onChangeB2cPriceInr: (val: number) => void;
  b2bPriceInr: number;
  onChangeB2bPriceInr: (val: number) => void;
  bullets: string;
  onChangeBullets: (val: string) => void;
  mfgCostInr: number;
  onChangeMfgCostInr: (val: number) => void;
  gstPct: number;
  onChangeGstPct: (val: number) => void;
}

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

export const SalesAutopilotTab: React.FC<SalesAutopilotTabProps> = ({
  region,
  industryId,
  floorAreaSqFt,
  presetKey,
  onSelectPreset,
  seoTitle,
  onChangeSeoTitle,
  hsn,
  onChangeHsn,
  weightKg,
  onChangeWeightKg,
  b2cPriceInr,
  onChangeB2cPriceInr,
  b2bPriceInr,
  onChangeB2bPriceInr,
  bullets,
  onChangeBullets,
  mfgCostInr,
  onChangeMfgCostInr,
  gstPct,
  onChangeGstPct,
}) => {
  const blueprint = INDUSTRY_BLUEPRINTS[industryId];

  // Voice & AI listing state
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string>('');
  const [isAiEnriching, setIsAiEnriching] = useState(false);
  const [aiListingError, setAiListingError] = useState<string>('');
  const [backendKeywords, setBackendKeywords] = useState<string>(
    LISTING_PRESETS.find((p) => p.key === presetKey)?.backendKeywords ||
      'industrial b2b machinery, msme manufacturing, bulk gst invoice'
  );
  const [stagedCatalogLog, setStagedCatalogLog] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    weight?: string;
    price?: string;
  }>({});

  // IndiaMART RFQ & Supplier state
  const [selectedCluster, setSelectedCluster] = useState<ClusterRegion>(blueprint.primaryCluster);
  const [showAllClusters, setShowAllClusters] = useState(false);
  const [rfqRequirement, setRfqRequirement] = useState<string>(
    `Custom ${blueprint.shortName} OEM machinery & sub-assemblies (${floorAreaSqFt} Sq. Ft. setup)`
  );
  const [rfqOutput, setRfqOutput] = useState<string>('');
  const [isDraftingRfq, setIsDraftingRfq] = useState(false);
  const [aiRfqError, setAiRfqError] = useState<string>('');

  // Unit Economics inputs (stored in active region currency for direct editing, derived cleanly)
  const [referralPct, setReferralPct] = useState<number>(8);
  const [ppcSpendInr, setPpcSpendInr] = useState<number>(3500);
  const [customFreightInr, setCustomFreightInr] = useState<number | null>(null);

  // PPC Keywords state
  const [keywords, setKeywords] = useState<PpcKeywordRow[]>(DEFAULT_PPC_KEYWORDS);

  const autoFreightInr = useMemo(() => Math.round(weightKg * 75), [weightKg]);
  const effectiveFreightInr = customFreightInr ?? autoFreightInr;

  const economics = useMemo(() => {
    const sellingPrice = fromInr(b2cPriceInr, region);
    const manufacturingCost = fromInr(mfgCostInr, region);
    const freightCost =
      region === 'US' && customFreightInr === null
        ? Math.round(weightKg * 2.5)
        : fromInr(effectiveFreightInr, region);
    const ppcSpendPerUnit = fromInr(ppcSpendInr, region);

    return calculateUnitEconomics({
      sellingPrice,
      manufacturingCost,
      freightCost,
      referralPct,
      ppcSpendPerUnit,
      gstPct,
    });
  }, [b2cPriceInr, mfgCostInr, effectiveFreightInr, customFreightInr, weightKg, ppcSpendInr, referralPct, gstPct, region]);

  const matchedSuppliers = useMemo(() => {
    return SUPPLIER_DIRECTORY.filter((s) => {
      const clusterMatch = showAllClusters || s.cluster === selectedCluster;
      const industryMatch = s.industries.includes(industryId);
      return clusterMatch || industryMatch;
    });
  }, [selectedCluster, showAllClusters, industryId]);

  const rfqBuyers = RFQ_DATABASE[industryId];

  const ppcTotals = useMemo(() => {
    const totalSpendInr = keywords.reduce((sum, k) => sum + k.spendInr, 0);
    const totalRevInr = keywords.reduce((sum, k) => sum + k.revenueInr, 0);
    const totalOrders = keywords.reduce((sum, k) => sum + k.orders, 0);
    const blendedAcos = totalRevInr > 0 ? (totalSpendInr / totalRevInr) * 100 : 0;
    const roas = totalSpendInr > 0 ? totalRevInr / totalSpendInr : 0;
    return { totalSpendInr, totalRevInr, totalOrders, blendedAcos, roas };
  }, [keywords]);

  const applyDemoAutoFill = (reason: string) => {
    onChangeSeoTitle(
      `Premium Industrial Grade ${blueprint.shortName} Unit — Commercial Heavy-Duty B2B Edition`
    );
    onChangeHsn('84798999');
    onChangeWeightKg(42);
    onChangeB2cPriceInr(149900);
    onChangeB2bPriceInr(134900);
    setVoiceNotice(reason);
  };

  const handleVoiceFill = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (!SpeechRec) {
      applyDemoAutoFill(
        'Browser speech API unavailable — applied instant AI Voice-Over demo specification.'
      );
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = region === 'IN' ? 'en-IN' : 'en-US';
      recognition.interimResults = false;
      setIsListening(true);
      setVoiceNotice('Listening for product name, capacity, weight, or price...');

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          onChangeSeoTitle(`Industrial Grade ${transcript} — B2B Commercial Unit`);
          setVoiceNotice(`Voice captured: "${transcript}". Click "Enrich with Gemini AI" to structure full bullets.`);
        } else {
          applyDemoAutoFill('No speech detected — applied demo specification.');
        }
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
        applyDemoAutoFill('Microphone unavailable in browser preview — applied structured demo auto-fill.');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      applyDemoAutoFill('Speech input blocked — applied structured demo auto-fill.');
    }
  };

  const handleGeminiEnrich = async () => {
    setIsAiEnriching(true);
    setAiListingError('');
    try {
      const response = await fetch('/api/ai/enrich-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: seoTitle,
          industryName: blueprint.name,
          region,
          currentTitle: seoTitle,
          currentHsn: hsn,
          weightKg,
          b2cPrice: fromInr(b2cPriceInr, region),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to enrich listing with Gemini AI.');
      }
      if (data.seoTitle) onChangeSeoTitle(data.seoTitle);
      if (data.hsnCode) onChangeHsn(data.hsnCode);
      if (data.bulletPoints) onChangeBullets(data.bulletPoints);
      if (data.backendKeywords) setBackendKeywords(data.backendKeywords);
      setVoiceNotice('Listing enriched via Gemini AI (SEO title, HSN code, 5 industrial bullets & keywords updated).');
    } catch (err) {
      setAiListingError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Gemini AI endpoint. Verify internet connection and GEMINI_API_KEY.'
      );
    } finally {
      setIsAiEnriching(false);
    }
  };

  const validateListingFields = (): boolean => {
    const nextErrors: { title?: string; weight?: string; price?: string } = {};
    if (seoTitle.trim().length < 10) {
      nextErrors.title = 'SEO title must contain at least 10 characters.';
    }
    if (!Number.isFinite(weightKg) || weightKg <= 0) {
      nextErrors.weight = 'Shipping weight must be greater than zero.';
    }
    if (!Number.isFinite(b2cPriceInr) || b2cPriceInr <= 0) {
      nextErrors.price = 'Enter a valid selling price greater than zero.';
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleStageCatalog = () => {
    if (!validateListingFields()) return;
    const sku = `IND-${industryId.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const currSym = region === 'US' ? '$' : '₹';
    setStagedCatalogLog(
      `STAGED TO AMAZON BUSINESS (${region === 'US' ? 'USA Marketplace' : 'India Marketplace'})\n` +
        `SKU: ${sku} | HSN: ${hsn} | Weight: ${weightKg} kg (LTL Freight)\n` +
        `Title: ${seoTitle}\n` +
        `B2C Price: ${currSym}${fromInr(b2cPriceInr, region).toLocaleString()} | B2B Bulk (3+): ${currSym}${fromInr(b2bPriceInr, region).toLocaleString()}\n` +
        `Keywords: ${backendKeywords}`
    );
  };

  const handleExportCsv = () => {
    if (!validateListingFields()) return;
    const clean = (s: string) => `"${String(s ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['SKU', 'Title', 'HSN', 'Weight_KG', 'Price', 'BulkPrice', 'Keywords', 'Bullets'],
      [
        `IND-${industryId.toUpperCase()}-001`,
        seoTitle,
        hsn,
        String(weightKg),
        String(fromInr(b2cPriceInr, region)),
        String(fromInr(b2bPriceInr, region)),
        backendKeywords,
        bullets.replace(/\n/g, ' | '),
      ],
    ];
    const csv = rows.map((row) => row.map(clean).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'amazon_b2b_inventory.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleGenerateDeterministicRfq = () => {
    setAiRfqError('');
    const refId = `RFQ-2026-IND-${Math.floor(100 + Math.random() * 899)}`;
    setRfqOutput(
      `${refId} — TECHNICAL OEM PROCUREMENT SHEET\n` +
        `Industry Vertical: ${blueprint.name} (${floorAreaSqFt} Sq. Ft. Plant)\n` +
        `Target Cluster: ${selectedCluster}\n` +
        `Requirement Scope: ${rfqRequirement}\n` +
        `Inspection Standard: Dimensional CMM (±0.05 mm tolerance) + Material Test Certificate (MTC) + Pre-Dispatch Load Run\n` +
        `Commercial Terms: 100% GST Tax Invoice · ISPM-15 Pallet Dispatch to Plant Site`
    );
  };

  const handleAiDraftRfq = async () => {
    setIsDraftingRfq(true);
    setAiRfqError('');
    try {
      const response = await fetch('/api/ai/draft-rfq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          industryName: blueprint.name,
          requirement: rfqRequirement,
          cluster: selectedCluster,
          floorAreaSqFt,
          region,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to draft technical RFQ with Gemini AI.');
      }
      setRfqOutput(data.rfqText || '');
    } catch (err) {
      setAiRfqError(
        err instanceof Error
          ? err.message
          : 'Unable to reach Gemini AI RFQ service. Use standard RFQ template or check connectivity.'
      );
    } finally {
      setIsDraftingRfq(false);
    }
  };

  const adjustKeywordBid = (id: string, deltaInr: number) => {
    setKeywords((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const nextBid = Math.max(5, Math.round(row.bidInr + deltaInr));
        const ratio = nextBid / Math.max(1, row.bidInr);
        const nextSpend = Math.round(row.spendInr * ratio);
        const nextRev = deltaInr > 0 ? Math.round(row.revenueInr * (1 + (ratio - 1) * 1.25)) : row.revenueInr;
        return {
          ...row,
          bidInr: nextBid,
          spendInr: nextSpend,
          revenueInr: nextRev,
        };
      })
    );
  };

  const applyKeywordRule = (id: string) => {
    const target = keywords.find((k) => k.id === id);
    if (!target) return;
    const acos = target.revenueInr > 0 ? (target.spendInr / target.revenueInr) * 100 : 100;
    const rec = evaluatePpcRecommendation(acos);
    if (rec.label === 'Scale Keywords') {
      adjustKeywordBid(id, Math.max(4, Math.round(target.bidInr * 0.15)));
    } else if (rec.label === 'Reduce Bid') {
      adjustKeywordBid(id, -Math.max(4, Math.round(target.bidInr * 0.25)));
    }
  };

  const currSym = region === 'US' ? '$' : '₹';

  return (
    <div className="space-y-6">
      {/* 1. Sales KPI Overview Strip */}
      <section aria-label="Sales Operations Health" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#D5D9D9] rounded-lg p-4">
          <div className="text-xs font-medium text-[#565959]">30-Day B2B GMV</div>
          <div className="text-xl font-bold font-mono text-[#131921] mt-1 tabular-nums">
            {formatCurrency(1480000, region)}
          </div>
          <div className="text-xs text-[#067D62] mt-1 font-medium">
            8 Industrial Lots Dispatched
          </div>
        </div>
        <div className="bg-white border border-[#D5D9D9] rounded-lg p-4">
          <div className="text-xs font-medium text-[#565959]">Blended PPC ACOS</div>
          <div className="text-xl font-bold font-mono text-[#131921] mt-1 tabular-nums">
            {ppcTotals.blendedAcos.toFixed(1)}% ACOS
          </div>
          <div className="text-xs text-[#565959] mt-1 font-mono tabular-nums">
            {formatCurrency(ppcTotals.totalSpendInr, region)} Spend · {ppcTotals.roas.toFixed(1)}x ROAS
          </div>
        </div>
        <div className="bg-white border border-[#D5D9D9] rounded-lg p-4">
          <div className="text-xs font-medium text-[#565959]">Order Defect Rate (ODR)</div>
          <div className="text-xl font-bold font-mono text-[#067D62] mt-1 tabular-nums">0.00%</div>
          <div className="text-xs text-[#565959] mt-1">Target &lt; 1.00% · Account Nominal</div>
        </div>
        <div className="bg-white border border-[#D5D9D9] rounded-lg p-4">
          <div className="text-xs font-medium text-[#565959]">Active Factory Vertical</div>
          <div className="text-base font-bold text-[#131921] mt-1.5 truncate">{blueprint.name}</div>
          <div className="text-xs text-[#00A699] mt-1 font-medium">
            Amazon Business + IndiaMART Ready
          </div>
        </div>
      </section>

      {/* 2. Hybrid Voice + Manual Amazon Listing Engine & Profit/GST Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Listing Builder */}
        <section className="lg:col-span-7 bg-white border border-[#D5D9D9] rounded-lg p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EAEDED]">
            <div>
              <h2 className="text-base font-bold text-[#131921]">
                01. Hybrid Manual + AI Voice Listing Engine
              </h2>
              <p className="text-xs text-[#565959] mt-0.5">
                Configure Seller Central B2B pricing, HSN tax codes, and heavy LTL freight or dictate specs via voice.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleVoiceFill}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isListening ? 'bg-[#B12704]' : 'bg-[#131921] hover:bg-[#232F3E]'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-3.5 h-3.5 text-[#FF9900]" aria-hidden="true" />
                ) : (
                  <Mic className="w-3.5 h-3.5 text-[#FF9900]" aria-hidden="true" />
                )}
                {isListening ? 'Listening...' : 'AI Voice-Over Auto-Fill'}
              </button>
              <button
                type="button"
                onClick={handleGeminiEnrich}
                disabled={isAiEnriching}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#D5D9D9] bg-[#F7FAFA] px-3 py-2 text-xs font-semibold text-[#131921] hover:border-[#131921] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#00A699]" aria-hidden="true" />
                {isAiEnriching ? 'Enriching...' : 'Enrich SEO with AI'}
              </button>
            </div>
          </div>

          {voiceNotice && (
            <div className="mt-3 rounded-md border border-[#D5D9D9] bg-[#F7FAFA] px-3 py-2 text-xs text-[#067D62] flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{voiceNotice}</span>
            </div>
          )}

          {aiListingError && (
            <div
              role="alert"
              className="mt-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-[#B12704] flex items-center gap-2"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{aiListingError}</span>
            </div>
          )}

          <div className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="preset-select" className="block text-xs font-semibold text-[#0F1111] mb-1">
                Preset Product / Machinery SKU
              </label>
              <select
                id="preset-select"
                value={presetKey}
                onChange={(e) => onSelectPreset(e.target.value)}
                className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
              >
                {LISTING_PRESETS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="seo-title" className="block text-xs font-semibold text-[#0F1111]">
                  Amazon SEO Product Title
                </label>
                <span className="text-[11px] font-mono text-[#565959] tabular-nums">
                  {seoTitle.length}/200 chars
                </span>
              </div>
              <input
                id="seo-title"
                type="text"
                maxLength={200}
                value={seoTitle}
                onChange={(e) => {
                  onChangeSeoTitle(e.target.value);
                  if (fieldErrors.title) setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }}
                className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
              />
              {fieldErrors.title && (
                <p id="titleError" className="text-xs text-[#B12704] mt-1">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="hsn-code" className="block text-xs font-semibold text-[#0F1111] mb-1">
                  HSN Tax Code
                </label>
                <input
                  id="hsn-code"
                  type="text"
                  value={hsn}
                  onChange={(e) => onChangeHsn(e.target.value)}
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-2.5 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ship-weight" className="block text-xs font-semibold text-[#0F1111] mb-1">
                  Weight (kg)
                </label>
                <input
                  id="ship-weight"
                  type="number"
                  min={0}
                  value={weightKg}
                  onChange={(e) => {
                    onChangeWeightKg(Math.max(0, Number(e.target.value) || 0));
                    if (fieldErrors.weight) setFieldErrors((prev) => ({ ...prev, weight: undefined }));
                  }}
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-2.5 py-2 text-sm font-mono tabular-nums"
                />
                {fieldErrors.weight && (
                  <p id="weightError" className="text-[11px] text-[#B12704] mt-1">
                    {fieldErrors.weight}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="b2c-price" className="block text-xs font-semibold text-[#0F1111] mb-1">
                  Single Price ({currSym})
                </label>
                <input
                  id="b2c-price"
                  type="number"
                  min={0}
                  value={fromInr(b2cPriceInr, region)}
                  onChange={(e) => {
                    onChangeB2cPriceInr(toInr(Math.max(0, Number(e.target.value) || 0), region));
                    if (fieldErrors.price) setFieldErrors((prev) => ({ ...prev, price: undefined }));
                  }}
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-2.5 py-2 text-sm font-mono tabular-nums"
                />
                {fieldErrors.price && (
                  <p id="priceError" className="text-[11px] text-[#B12704] mt-1">
                    {fieldErrors.price}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="b2b-price" className="block text-xs font-semibold text-[#0F1111] mb-1">
                  Bulk 3+ ({currSym})
                </label>
                <input
                  id="b2b-price"
                  type="number"
                  min={1}
                  value={fromInr(b2bPriceInr, region)}
                  onChange={(e) => onChangeB2bPriceInr(toInr(Math.max(1, Number(e.target.value) || 1), region))}
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-2.5 py-2 text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="industrial-bullets" className="block text-xs font-semibold text-[#0F1111] mb-1">
                Key Industrial Bullet Points
              </label>
              <textarea
                id="industrial-bullets"
                rows={4}
                value={bullets}
                onChange={(e) => onChangeBullets(e.target.value)}
                className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-xs leading-relaxed text-[#0F1111]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleStageCatalog}
                className="inline-flex items-center gap-2 rounded-md bg-[#FF9900] px-4 py-2 text-xs font-bold text-[#131921] hover:bg-[#e68a00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Rocket className="w-3.5 h-3.5" aria-hidden="true" />
                Stage to Amazon B2B Catalog
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 rounded-md bg-[#232F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#131921] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#FF9900]" aria-hidden="true" />
                Export Amazon Flat-File (.CSV)
              </button>
            </div>

            {stagedCatalogLog && (
              <pre className="rounded-md border border-dashed border-[#B5BABA] bg-[#F7FAFA] p-3 text-xs font-mono text-[#131921] whitespace-pre-wrap overflow-x-auto">
                {stagedCatalogLog}
              </pre>
            )}
          </div>
        </section>

        {/* Profit, Freight & GST Input Credit Calculator */}
        <section className="lg:col-span-5 bg-white border border-[#D5D9D9] rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EAEDED]">
            <h2 className="text-base font-bold text-[#131921]">
              02. Profit, Freight &amp; GST Credit Calculator
            </h2>
            <button
              type="button"
              onClick={() => setCustomFreightInr(null)}
              className="text-xs font-medium text-[#00A699] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Sync {weightKg} kg Freight
            </button>
          </div>

          {/* 4 Metric Cards */}
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
              <div className="text-xs text-[#565959]">Net Profit / Unit</div>
              <div
                className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                  economics.netProfit >= 0 ? 'text-[#067D62]' : 'text-[#B12704]'
                }`}
              >
                {formatRawCurrency(economics.netProfit, region)}
              </div>
            </div>
            <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
              <div className="text-xs text-[#565959]">Gross Margin</div>
              <div className="text-xl font-bold font-mono text-[#131921] tabular-nums mt-0.5">
                {economics.grossMarginPct.toFixed(1)}%
              </div>
            </div>
            <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
              <div className="text-xs text-[#565959]">Unit ACOS</div>
              <div className="text-xl font-bold font-mono text-[#131921] tabular-nums mt-0.5">
                {economics.acosPct.toFixed(1)}%
              </div>
            </div>
            <div className="border border-[#EAEDED] rounded-md p-3 bg-[#F7FAFA]">
              <div className="text-xs text-[#565959]">GST Input Credit ({gstPct}%)</div>
              <div className="text-xl font-bold font-mono text-[#00A699] tabular-nums mt-0.5">
                {formatRawCurrency(economics.gstInputCredit, region)}
              </div>
            </div>
          </div>

          {/* Interactive Cost Inputs */}
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div>
              <label htmlFor="mfg-cost" className="block text-xs font-semibold text-[#0F1111] mb-1">
                Manufacturing Cost ({currSym})
              </label>
              <input
                id="mfg-cost"
                type="number"
                min={0}
                value={fromInr(mfgCostInr, region)}
                onChange={(e) => onChangeMfgCostInr(toInr(Math.max(0, Number(e.target.value) || 0), region))}
                className="w-full rounded-md border border-[#D5D9D9] px-2.5 py-1.5 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="freight-cost" className="block text-xs font-semibold text-[#0F1111] mb-1">
                LTL Freight ({currSym})
              </label>
              <input
                id="freight-cost"
                type="number"
                min={0}
                value={
                  region === 'US' && customFreightInr === null
                    ? Math.round(weightKg * 2.5)
                    : fromInr(effectiveFreightInr, region)
                }
                onChange={(e) => setCustomFreightInr(toInr(Math.max(0, Number(e.target.value) || 0), region))}
                className="w-full rounded-md border border-[#D5D9D9] px-2.5 py-1.5 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="referral-pct" className="block text-xs font-semibold text-[#0F1111] mb-1">
                Referral Fee (%)
              </label>
              <input
                id="referral-pct"
                type="number"
                min={0}
                max={40}
                step={0.5}
                value={referralPct}
                onChange={(e) => setReferralPct(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-md border border-[#D5D9D9] px-2.5 py-1.5 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ppc-unit-spend" className="block text-xs font-semibold text-[#0F1111] mb-1">
                PPC Spend / Unit ({currSym})
              </label>
              <input
                id="ppc-unit-spend"
                type="number"
                min={0}
                value={fromInr(ppcSpendInr, region)}
                onChange={(e) => setPpcSpendInr(toInr(Math.max(0, Number(e.target.value) || 0), region))}
                className="w-full rounded-md border border-[#D5D9D9] px-2.5 py-1.5 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="gst-pct" className="block text-xs font-semibold text-[#0F1111] mb-1">
                GST Slab (%)
              </label>
              <select
                id="gst-pct"
                value={gstPct}
                onChange={(e) => onChangeGstPct(Number(e.target.value))}
                className="w-full rounded-md border border-[#D5D9D9] bg-white px-2.5 py-1.5 text-sm font-mono tabular-nums"
              >
                <option value={5}>5% GST</option>
                <option value={12}>12% GST</option>
                <option value={18}>18% GST</option>
                <option value={28}>28% GST</option>
              </select>
            </div>
            <div className="flex flex-col justify-end">
              <div className="rounded-md border border-[#EAEDED] bg-[#F7FAFA] px-2.5 py-1.5">
                <div className="text-[11px] text-[#565959]">B2B Bulk (3 Units)</div>
                <div className="text-sm font-bold font-mono text-[#131921] tabular-nums">
                  {formatCurrency(b2bPriceInr * 3, region)}
                </div>
              </div>
            </div>
          </div>

          {/* Itemized Fee Table */}
          <table className="w-full text-left border-collapse text-xs mt-4">
            <thead>
              <tr className="border-b border-[#D5D9D9] bg-[#F7FAFA] text-[#565959]">
                <th className="py-2 px-2">Cost Component</th>
                <th className="py-2 px-2 text-right">Amount</th>
                <th className="py-2 px-2 text-right">Rule</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-[#EAEDED]">
                <td className="py-2 px-2 text-[#0F1111]">Manufacturing / OEM Sourcing</td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">
                  {formatCurrency(mfgCostInr, region)}
                </td>
                <td className="py-2 px-2 text-right text-[#565959]">Ex-Factory</td>
              </tr>
              <tr className="border-b border-[#EAEDED]">
                <td className="py-2 px-2 text-[#0F1111]">Amazon Referral Fee ({referralPct}%)</td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">
                  {formatRawCurrency(economics.referralFee, region)}
                </td>
                <td className="py-2 px-2 text-right text-[#565959]">Category Slab</td>
              </tr>
              <tr className="border-b border-[#EAEDED]">
                <td className="py-2 px-2 text-[#0F1111]">Heavy-Bulky Pallet Freight</td>
                <td className="py-2 px-2 text-right font-mono tabular-nums">
                  {formatRawCurrency(
                    region === 'US' && customFreightInr === null
                      ? Math.round(weightKg * 2.5)
                      : fromInr(effectiveFreightInr, region),
                    region
                  )}
                </td>
                <td className="py-2 px-2 text-right font-mono text-[#565959] tabular-nums">
                  {weightKg} kg LTL
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      {/* 3. IndiaMART RFQ Matcher & Cluster Supplier Finder */}
      <section className="bg-white border border-[#D5D9D9] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EAEDED]">
          <div>
            <h2 className="text-base font-bold text-[#131921]">
              03. IndiaMART Foundry, Cluster &amp; B2B RFQ Matcher
            </h2>
            <p className="text-xs text-[#565959] mt-0.5">
              Connect factory output directly with verified bulk buyer segments and source OEM sub-assemblies from Indian clusters.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F1111] cursor-pointer">
            <input
              type="checkbox"
              checked={showAllClusters}
              onChange={(e) => setShowAllClusters(e.target.checked)}
              className="rounded border-[#D5D9D9]"
            />
            Show All Clusters
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4">
          {/* Left: RFQ Search & Technical Sheet Generator */}
          <div className="lg:col-span-5 space-y-4">
            <div>
              <label htmlFor="cluster-select" className="block text-xs font-semibold text-[#0F1111] mb-1">
                Preferred Industrial Cluster
              </label>
              <select
                id="cluster-select"
                value={selectedCluster}
                onChange={(e) => setSelectedCluster(e.target.value as ClusterRegion)}
                className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
              >
                {CLUSTER_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rfq-query" className="block text-xs font-semibold text-[#0F1111] mb-1">
                Machinery / Casting / Bulk Order Requirement
              </label>
              <input
                id="rfq-query"
                type="text"
                value={rfqRequirement}
                onChange={(e) => setRfqRequirement(e.target.value)}
                className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleGenerateDeterministicRfq}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#00A699] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                Run RFQ &amp; Buyer Match
              </button>
              <button
                type="button"
                onClick={handleAiDraftRfq}
                disabled={isDraftingRfq}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#D5D9D9] bg-[#F7FAFA] px-3.5 py-2 text-xs font-semibold text-[#131921] hover:border-[#131921] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#00A699]" aria-hidden="true" />
                {isDraftingRfq ? 'Drafting RFQ...' : 'Draft Technical RFQ with AI'}
              </button>
            </div>

            {aiRfqError && (
              <div
                role="alert"
                className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-[#B12704] flex items-center gap-2"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{aiRfqError}</span>
              </div>
            )}

            {rfqOutput && (
              <pre className="rounded-md border border-dashed border-[#B5BABA] bg-[#F7FAFA] p-3 text-xs font-mono text-[#131921] whitespace-pre-wrap">
                {rfqOutput}
              </pre>
            )}

            {/* Matched Industry Bulk Buyers */}
            <div className="pt-2 border-t border-[#EAEDED]">
              <h3 className="text-xs font-bold text-[#131921] mb-2">
                Matched B2B Buyer Segments ({blueprint.shortName})
              </h3>
              <div className="space-y-2">
                {rfqBuyers.map((buyer) => (
                  <div
                    key={buyer.segment}
                    className="rounded-md border border-[#EAEDED] bg-[#F7FAFA] px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#131921]">{buyer.segment}</span>
                      <span className="text-[11px] font-mono text-[#00A699] font-semibold whitespace-nowrap">
                        {buyer.orderVolume}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#565959] mt-0.5">
                      {buyer.channel} · {buyer.compliance}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Verified Cluster OEM Suppliers Table */}
          <div className="lg:col-span-7 overflow-x-auto">
            <h3 className="text-xs font-bold text-[#131921] mb-2">
              Shortlisted Verified Suppliers ({matchedSuppliers.length})
            </h3>
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D5D9D9] bg-[#F7FAFA] text-xs font-semibold text-[#565959]">
                  <th className="py-2.5 px-2.5">Verified IndiaMART Supplier</th>
                  <th className="py-2.5 px-2.5">Capability</th>
                  <th className="py-2.5 px-2.5 text-right">Lead Time</th>
                  <th className="py-2.5 px-2.5 text-right">Est. Quote</th>
                </tr>
              </thead>
              <tbody>
                {matchedSuppliers.map((sup) => (
                  <tr key={sup.id} className="border-b border-[#EAEDED] hover:bg-[#F7FAFA]">
                    <td className="py-2.5 px-2.5">
                      <div className="font-semibold text-[#131921] text-xs sm:text-sm">
                        {sup.name}
                      </div>
                      <div className="text-[11px] text-[#565959]">
                        {sup.location} · {sup.verification}
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 text-xs text-[#0F1111]">{sup.capability}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono text-xs text-[#565959] tabular-nums whitespace-nowrap">
                      {sup.leadTimeDays} Days
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono text-xs sm:text-sm font-semibold text-[#00A699] tabular-nums whitespace-nowrap">
                      {formatCurrency(sup.estQuoteInr, region)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. PPC ACOS Optimizer & Keyword Bid Manager */}
      <section className="bg-white border border-[#D5D9D9] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EAEDED]">
          <div>
            <h2 className="text-base font-bold text-[#131921]">
              04. Amazon PPC ACOS Optimizer &amp; Scaling Engine
            </h2>
            <p className="text-xs text-[#565959] mt-0.5">
              Automated scaling rules: ACOS &lt; 15% → Scale Keywords · 15%–30% → Maintain · &gt; 30% → Reduce Bid.
            </p>
          </div>
          <div className="text-xs font-mono text-[#131921] tabular-nums">
            Total Orders: <strong>{ppcTotals.totalOrders}</strong> · Revenue:{' '}
            <strong>{formatCurrency(ppcTotals.totalRevInr, region)}</strong>
          </div>
        </div>

        <div className="overflow-x-auto mt-3">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D5D9D9] bg-[#F7FAFA] text-xs font-semibold text-[#565959]">
                <th className="py-2.5 px-2.5">Target B2B Keyword</th>
                <th className="py-2.5 px-2.5">Match</th>
                <th className="py-2.5 px-2.5 text-right">Bid ({currSym})</th>
                <th className="py-2.5 px-2.5 text-right">Clicks</th>
                <th className="py-2.5 px-2.5 text-right">Orders</th>
                <th className="py-2.5 px-2.5 text-right">ACOS</th>
                <th className="py-2.5 px-2.5">Scaling Engine</th>
                <th className="py-2.5 px-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {keywords.map((row) => {
                const acos = row.revenueInr > 0 ? (row.spendInr / row.revenueInr) * 100 : 100;
                const rec = evaluatePpcRecommendation(acos);
                return (
                  <tr key={row.id} className="border-b border-[#EAEDED] hover:bg-[#F7FAFA]">
                    <td className="py-2.5 px-2.5 font-medium text-[#131921] text-xs sm:text-sm">
                      {row.keyword}
                    </td>
                    <td className="py-2.5 px-2.5 text-xs text-[#565959]">{row.matchType}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => adjustKeywordBid(row.id, -3)}
                          aria-label={`Decrease bid for ${row.keyword}`}
                          className="w-6 h-6 rounded border border-[#D5D9D9] bg-white hover:bg-[#F3F5F7] text-xs font-bold cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-12 text-right font-semibold">
                          {formatCurrency(row.bidInr, region)}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustKeywordBid(row.id, 3)}
                          aria-label={`Increase bid for ${row.keyword}`}
                          className="w-6 h-6 rounded border border-[#D5D9D9] bg-white hover:bg-[#F3F5F7] text-xs font-bold cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono text-xs text-[#565959] tabular-nums">
                      {row.clicks}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono text-xs text-[#131921] font-semibold tabular-nums">
                      {row.orders}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                      <span
                        className={
                          rec.tone === 'green'
                            ? 'text-[#067D62]'
                            : rec.tone === 'red'
                            ? 'text-[#B12704]'
                            : 'text-[#B26A00]'
                        }
                      >
                        {acos.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          rec.tone === 'green'
                            ? 'text-[#067D62]'
                            : rec.tone === 'red'
                            ? 'text-[#B12704]'
                            : 'text-[#B26A00]'
                        }`}
                      >
                        {rec.tone === 'green' && <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />}
                        {rec.tone === 'red' && <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />}
                        {rec.label}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                      {rec.label !== 'Maintain' ? (
                        <button
                          type="button"
                          onClick={() => applyKeywordRule(row.id)}
                          className="rounded border border-[#D5D9D9] bg-[#F7FAFA] px-2.5 py-1 text-xs font-semibold text-[#131921] hover:border-[#131921] cursor-pointer"
                        >
                          Apply Rule
                        </button>
                      ) : (
                        <span className="text-xs text-[#565959]">Optimal</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
