export type RegionCode = 'IN' | 'US';

export type ActiveTab = 'factory' | 'sales';

export type IndustryId = 'food' | 'motors' | 'foundry' | 'furniture' | 'garments';

export type BomSource = 'IndiaMART OEM' | 'Amazon Business';

export type ClusterRegion =
  | 'Odisha (Cuttack / Bhubaneswar / Rourkela)'
  | 'Gujarat (Rajkot / Ahmedabad)'
  | 'Tamil Nadu (Coimbatore)'
  | 'Maharashtra (Pune / Kolhapur)'
  | 'Punjab (Ludhiana)';

export interface MachineItem {
  id: string;
  source: BomSource;
  name: string;
  spec: string;
  clusterOrChannel: string;
  costInr: number;
  powerKw: number;
  optional?: boolean;
}

export interface TeamRole {
  role: string;
  qty: number;
  skillLevel: string;
  shift: string;
}

export interface IndustryBlueprint {
  id: IndustryId;
  name: string;
  shortName: string;
  summary: string;
  defaultAreaSqFt: number;
  defaultCapexInr: number;
  baseOutputFactor: number;
  outputUnitLabel: string;
  primaryCluster: ClusterRegion;
  defaultPresetKey: string;
  machines: MachineItem[];
  roles: TeamRole[];
  roadmapPhases: {
    phase: string;
    weeks: string;
    deliverable: string;
  }[];
}

export interface ZoningAllocation {
  rawSqFt: number;
  processingSqFt: number;
  qaPackagingSqFt: number;
  dispatchSqFt: number;
}

export interface PowerSpec {
  loadKw: number;
  phaseLabel: string;
  phaseType: 'Single Phase' | '3-Phase Industrial';
  hybridNote: string;
}

export interface ListingPreset {
  key: string;
  industryId: IndustryId;
  label: string;
  seoTitle: string;
  hsn: string;
  weightKg: number;
  b2cPriceInr: number;
  b2bBulkPriceInr: number;
  bullets: string;
  backendKeywords: string;
  manufacturingCostInr: number;
  gstPct: number;
}

export interface SupplierEntry {
  id: string;
  name: string;
  location: string;
  cluster: ClusterRegion;
  verification: string;
  capability: string;
  leadTimeDays: number;
  estQuoteInr: number;
  industries: IndustryId[];
}

export interface RfqBuyerSegment {
  segment: string;
  orderVolume: string;
  channel: string;
  compliance: string;
}

export interface UnitEconomicsInput {
  sellingPrice: number;
  manufacturingCost: number;
  freightCost: number;
  referralPct: number;
  ppcSpendPerUnit: number;
  gstPct: number;
}

export interface PpcKeywordRow {
  id: string;
  keyword: string;
  matchType: 'Exact' | 'Phrase' | 'Broad';
  bidInr: number;
  clicks: number;
  orders: number;
  spendInr: number;
  revenueInr: number;
}

export interface SavedFactoryProject {
  id: string;
  name: string;
  updatedAt: string;
  region: RegionCode;
  industryId: IndustryId;
  floorAreaSqFt: number;
  capexInr: number;
  excludedMachineIds: string[];
  listingTitle: string;
  hsn: string;
  b2cPriceInr: number;
  b2bPriceInr: number;
}
