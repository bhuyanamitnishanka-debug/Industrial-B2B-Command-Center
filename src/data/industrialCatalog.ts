import type {
  ClusterRegion,
  IndustryBlueprint,
  IndustryId,
  ListingPreset,
  PowerSpec,
  PpcKeywordRow,
  RegionCode,
  RfqBuyerSegment,
  SupplierEntry,
  UnitEconomicsInput,
  ZoningAllocation,
} from '../types/commandCenter';

const USD_RATE = 84;

export function fromInr(amountInr: number, region: RegionCode): number {
  if (region === 'US') {
    return Math.round(amountInr / USD_RATE);
  }
  return Math.round(amountInr);
}

export function toInr(amount: number, region: RegionCode): number {
  if (region === 'US') {
    return Math.round(amount * USD_RATE);
  }
  return Math.round(amount);
}

export function formatCurrency(amountInr: number, region: RegionCode): string {
  const val = fromInr(amountInr, region);
  if (region === 'US') {
    return `$${val.toLocaleString('en-US')}`;
  }
  return `₹${val.toLocaleString('en-IN')}`;
}

export function formatRawCurrency(value: number, region: RegionCode): string {
  const rounded = Math.round(value);
  if (region === 'US') {
    return `$${rounded.toLocaleString('en-US')}`;
  }
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export const INDUSTRY_BLUEPRINTS: Record<IndustryId, IndustryBlueprint> = {
  food: {
    id: 'food',
    name: 'Food Processing',
    shortName: 'Food & Spices',
    summary: 'Spices/Masala grinding, cold-pressed oil extraction, bakery batching, and automatic FFS pouch packaging.',
    defaultAreaSqFt: 1000,
    defaultCapexInr: 5000000,
    baseOutputFactor: 0.8,
    outputUnitLabel: 'Packs / Day',
    primaryCluster: 'Gujarat (Rajkot / Ahmedabad)',
    defaultPresetKey: 'masala',
    machines: [
      {
        id: 'food-pulverizer',
        source: 'IndiaMART OEM',
        name: 'SS-304 Impact Masala Pulverizer (10 HP)',
        spec: '120 kg/hr cyclone dust collector, food-grade stainless',
        clusterOrChannel: 'Rajkot Agro-Machinery Hub',
        costInr: 450000,
        powerKw: 7.5,
      },
      {
        id: 'food-ffs-packer',
        source: 'IndiaMART OEM',
        name: 'Automatic Multi-Track Pouch Packing Machine (FFS)',
        spec: 'PLC volumetric cup filler, 40–60 pouches/min',
        clusterOrChannel: 'Ahmedabad Packaging OEM',
        costInr: 850000,
        powerKw: 3.5,
      },
      {
        id: 'food-expeller',
        source: 'IndiaMART OEM',
        name: 'Cold-Pressed Oil Expeller & Filter Press',
        spec: '80 kg/hr seed capacity, food-grade SS chamber',
        clusterOrChannel: 'Coimbatore Oil Mill OEM',
        costInr: 380000,
        powerKw: 5.5,
        optional: true,
      },
      {
        id: 'food-scale',
        source: 'Amazon Business',
        name: 'Digital Platform Weighing Scale (300 kg, Legal Metrology)',
        spec: 'SS pan, RS-232 serial port, battery backup',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 12000,
        powerKw: 0.1,
      },
      {
        id: 'food-table',
        source: 'Amazon Business',
        name: 'Heavy-Duty SS-304 Packing & QA Work Tables (Set of 2)',
        spec: '16-gauge food-grade top with undershelf',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 18000,
        powerKw: 0,
      },
      {
        id: 'food-coding',
        source: 'Amazon Business',
        name: 'Thermal Inkjet Batch Coder + FSSAI Hygiene Safety Kit',
        spec: 'MRP/Expiry printer, hairnets, aprons, fire extinguisher',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 32000,
        powerKw: 0.2,
      },
    ],
    roles: [
      { role: 'Production Supervisor', qty: 1, skillLevel: 'FSSAI & QA Certified', shift: 'Day Shift (8h)' },
      { role: 'Machine Operator', qty: 3, skillLevel: 'Pulverizer & FFS Trained', shift: 'Single / Rotational' },
      { role: 'Packaging & Sealing Staff', qty: 2, skillLevel: 'Batch Coding & Carton Prep', shift: 'Day Shift (8h)' },
      { role: 'Maintenance Technician', qty: 1, skillLevel: 'Electrical & Belt Servicing', shift: 'On-Call / Preventive' },
    ],
    roadmapPhases: [
      { phase: 'Phase 1: Floor & Compliance', weeks: 'Weeks 1–3', deliverable: 'Zone epoxy flooring, Udyam/FSSAI filing & exhaust ducting' },
      { phase: 'Phase 2: Dual Procurement', weeks: 'Weeks 4–7', deliverable: 'IndiaMART pulverizer/FFS delivery + Amazon Business QA tools' },
      { phase: 'Phase 3: Trial Run & Launch', weeks: 'Weeks 8–10', deliverable: 'Moisture/shelf-life test batch & Amazon B2B catalog live' },
    ],
  },
  motors: {
    id: 'motors',
    name: 'Electric Motors & Pumps',
    shortName: 'Motors & Pumps',
    summary: 'CNC coil winding, stator/rotor core assembly, vacuum varnishing, and calibrated load-testing bench.',
    defaultAreaSqFt: 1200,
    defaultCapexInr: 4200000,
    baseOutputFactor: 0.08,
    outputUnitLabel: 'Motors / Day',
    primaryCluster: 'Tamil Nadu (Coimbatore)',
    defaultPresetKey: 'pump',
    machines: [
      {
        id: 'motor-winder',
        source: 'IndiaMART OEM',
        name: 'Automatic Multi-Spindle Coil Winding Machine',
        spec: 'Programmable turns counter, 0.2–2.0 mm copper wire',
        clusterOrChannel: 'Coimbatore Pump & Motor Hub',
        costInr: 620000,
        powerKw: 3.0,
      },
      {
        id: 'motor-oven',
        source: 'IndiaMART OEM',
        name: 'Stator Varnish Dipping & PID Baking Oven',
        spec: '200°C forced air circulation, digital thermostat',
        clusterOrChannel: 'Pune Electrical OEM',
        costInr: 480000,
        powerKw: 9.0,
      },
      {
        id: 'motor-press',
        source: 'IndiaMART OEM',
        name: '15-Ton Hydraulic Rotor & Bearing Assembly Press',
        spec: 'Precision shaft alignment fixture, foot pedal control',
        clusterOrChannel: 'Rajkot Hydraulic Cluster',
        costInr: 290000,
        powerKw: 2.2,
      },
      {
        id: 'motor-testbench',
        source: 'Amazon Business',
        name: 'Digital Dynamometer & No-Load Motor Testing Panel',
        spec: 'Voltage, amp, kW, RPM & power factor logging',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 95000,
        powerKw: 1.5,
      },
      {
        id: 'motor-megger',
        source: 'Amazon Business',
        name: 'Fluke Insulation Tester (Megger) & Torque Wrench Kit',
        spec: '1000V insulation check + calibrated fastener set',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 38000,
        powerKw: 0,
      },
    ],
    roles: [
      { role: 'Production Supervisor', qty: 1, skillLevel: 'IS-325 / BEE Testing Lead', shift: 'Day Shift (8h)' },
      { role: 'Coil Winding & Assembly Tech', qty: 3, skillLevel: 'Copper Winding & Rotor Fit', shift: 'Day Shift (8h)' },
      { role: 'QA & Load-Test Inspector', qty: 1, skillLevel: 'Hi-Pot & Insulation Testing', shift: 'Day Shift (8h)' },
      { role: 'Maintenance Technician', qty: 1, skillLevel: '3-Phase Panel & Press Care', shift: 'Shared Shift' },
    ],
    roadmapPhases: [
      { phase: 'Phase 1: Power & Foundations', weeks: 'Weeks 1–3', deliverable: '3-Phase panel wiring, oven ventilation & BIS/Udyam setup' },
      { phase: 'Phase 2: Winding & Test Rig', weeks: 'Weeks 4–7', deliverable: 'Coimbatore winding/oven install + Amazon Business test gauges' },
      { phase: 'Phase 3: BEE Calibration & Dispatch', weeks: 'Weeks 8–10', deliverable: 'First 50 pump lot load-certified & listed for contractor RFQs' },
    ],
  },
  foundry: {
    id: 'foundry',
    name: 'Industrial Tools & Foundry',
    shortName: 'Tools & Foundry',
    summary: '15 kW induction brass/bronze melting, lost-wax investment shell casting, and 3-axis CNC precision milling.',
    defaultAreaSqFt: 1000,
    defaultCapexInr: 3800000,
    baseOutputFactor: 0.25,
    outputUnitLabel: 'Cast Parts / Day',
    primaryCluster: 'Odisha (Cuttack / Bhubaneswar / Rourkela)',
    defaultPresetKey: 'cnc',
    machines: [
      {
        id: 'foundry-furnace',
        source: 'IndiaMART OEM',
        name: '15 kW Digital Induction Brass/Bronze Melting Furnace',
        spec: 'Silicon carbide crucible, 18-min melt cycle, water-cooled',
        clusterOrChannel: 'Coimbatore Induction Tech',
        costInr: 785000,
        powerKw: 15.0,
      },
      {
        id: 'foundry-cnc',
        source: 'IndiaMART OEM',
        name: '3-Axis Cast-Iron CNC Milling & Mold Router',
        spec: '2.2 kW ER20 spindle, ±0.01 mm repeatability, Mach3/GRBL',
        clusterOrChannel: 'Rajkot CNC Systems',
        costInr: 680000,
        powerKw: 4.5,
      },
      {
        id: 'foundry-wax',
        source: 'IndiaMART OEM',
        name: 'Wax Injection Press & Ceramic Slurry Shell Station',
        spec: 'Vacuum degassing tank + pneumatic wax injector',
        clusterOrChannel: 'Cuttack Foundry Works',
        costInr: 310000,
        powerKw: 2.0,
      },
      {
        id: 'foundry-qa',
        source: 'Amazon Business',
        name: 'Infrared Laser Pyrometer (1600°C) & Mitutoyo Digital Vernier Kit',
        spec: 'Non-contact molten temp + 0.01 mm dimensional QC',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 28000,
        powerKw: 0,
      },
      {
        id: 'foundry-ppe',
        source: 'Amazon Business',
        name: 'Aluminized Foundry Heat Aprons, Crucible Tongs & Fume Hood',
        spec: 'EN-ISO radiant heat PPE for 2 operators',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 42000,
        powerKw: 0.8,
      },
    ],
    roles: [
      { role: 'Foundry & CNC Supervisor', qty: 1, skillLevel: 'Metallurgy & G-Code CAM', shift: 'Day Shift (8h)' },
      { role: 'Furnace & Pouring Operator', qty: 2, skillLevel: 'Crucible Handling & Shell Firing', shift: 'Morning Pour' },
      { role: 'CNC Machinist & Finisher', qty: 2, skillLevel: '3-Axis Milling & Deburring', shift: 'Day Shift (8h)' },
      { role: 'Maintenance & QA Tech', qty: 1, skillLevel: 'Chiller Loop & Tolerance Audit', shift: 'Day Shift (8h)' },
    ],
    roadmapPhases: [
      { phase: 'Phase 1: Cooling & Exhaust', weeks: 'Weeks 1–3', deliverable: 'Chiller water loop, fume extraction & 415V load sanction' },
      { phase: 'Phase 2: Furnace & CNC Setup', weeks: 'Weeks 4–7', deliverable: 'Induction furnace + Rajkot CNC install + Amazon PPE/QA kit' },
      { phase: 'Phase 3: First Melt & B2B Sync', weeks: 'Weeks 8–10', deliverable: 'Test brass/aluminum pours + Amazon/IndiaMART RFQ launch' },
    ],
  },
  furniture: {
    id: 'furniture',
    name: 'Modular Furniture & Wood/Metal Works',
    shortName: 'Modular Furniture',
    summary: 'Precision panel sawing, PVC edge banding, tubular steel MIG welding, and electrostatic powder coating.',
    defaultAreaSqFt: 1500,
    defaultCapexInr: 4500000,
    baseOutputFactor: 0.12,
    outputUnitLabel: 'Modules / Day',
    primaryCluster: 'Punjab (Ludhiana)',
    defaultPresetKey: 'desk',
    machines: [
      {
        id: 'furn-saw',
        source: 'IndiaMART OEM',
        name: 'Sliding Table Precision Panel Saw (3200 mm)',
        spec: 'Scoring blade for zero-chip laminated MDF/plywood',
        clusterOrChannel: 'Ludhiana Woodworking OEM',
        costInr: 540000,
        powerKw: 5.5,
      },
      {
        id: 'furn-edgebander',
        source: 'IndiaMART OEM',
        name: 'Automatic Through-Feed PVC Edge Banding Machine',
        spec: 'Pre-milling, glue pot, end-trim & buffing units',
        clusterOrChannel: 'Rajkot Panel Tech',
        costInr: 690000,
        powerKw: 6.0,
      },
      {
        id: 'furn-powder',
        source: 'IndiaMART OEM',
        name: 'Compact MIG Welding & Powder Coating Curing Booth',
        spec: '300A inverter MIG + electrostatic spray gun & batch oven',
        clusterOrChannel: 'Pune Fabrication Hub',
        costInr: 410000,
        powerKw: 8.5,
      },
      {
        id: 'furn-tools',
        source: 'Amazon Business',
        name: 'Bosch Industrial Plunge Router, Jigsaw & Clamping Workbench',
        spec: 'Heavy-duty bar clamps + carbide bit assortment',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 54000,
        powerKw: 1.4,
      },
      {
        id: 'furn-dust',
        source: 'Amazon Business',
        name: 'Twin-Bag Cyclone Dust Collector & PPE Respirator Kit',
        spec: '3 HP workshop dust extraction + eye/ear protection',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 36000,
        powerKw: 2.2,
      },
    ],
    roles: [
      { role: 'Production & CAD Supervisor', qty: 1, skillLevel: 'Cut-List Nesting & Finishing QA', shift: 'Day Shift (8h)' },
      { role: 'Panel Saw & Edge Operator', qty: 3, skillLevel: 'Laminate Sizing & Banding', shift: 'Day Shift (8h)' },
      { role: 'Welder & Powder Coater', qty: 2, skillLevel: 'Tubular Frame MIG & Spray', shift: 'Day Shift (8h)' },
      { role: 'Flat-Pack & Hardware Tech', qty: 1, skillLevel: 'Knock-Down Hardware Kitting', shift: 'Day Shift (8h)' },
    ],
    roadmapPhases: [
      { phase: 'Phase 1: Dust & Booth Layout', weeks: 'Weeks 1–3', deliverable: 'Dry storage racking, dust ducting & curing booth exhaust' },
      { phase: 'Phase 2: Panel & Metal Line', weeks: 'Weeks 4–7', deliverable: 'Panel saw + edge bander setup + Amazon Business power tools' },
      { phase: 'Phase 3: Flat-Pack Launch', weeks: 'Weeks 8–10', deliverable: 'B2B office/hotel sample prototypes & Amazon flat-pack listing' },
    ],
  },
  garments: {
    id: 'garments',
    name: 'Garments & Textile Unit',
    shortName: 'Garments & Textile',
    summary: 'Direct-drive lockstitch & overlock sewing line, straight-knife fabric cutting table, and vacuum steam pressing.',
    defaultAreaSqFt: 800,
    defaultCapexInr: 2200000,
    baseOutputFactor: 0.65,
    outputUnitLabel: 'Garments / Day',
    primaryCluster: 'Punjab (Ludhiana)',
    defaultPresetKey: 'apparel',
    machines: [
      {
        id: 'garm-lockstitch',
        source: 'IndiaMART OEM',
        name: 'Direct-Drive Industrial Lockstitch Line (6 Machines)',
        spec: 'Servo energy-saving motors, auto-thread trimmer',
        clusterOrChannel: 'Ludhiana Apparel Machinery',
        costInr: 360000,
        powerKw: 3.0,
      },
      {
        id: 'garm-overlock',
        source: 'IndiaMART OEM',
        name: '4-Thread Overlock & Flatlock Knitting Machines (Set of 3)',
        spec: 'High-speed 6,000 SPM for tees, polos & workwear',
        clusterOrChannel: 'Tiruppur / Coimbatore Hub',
        costInr: 240000,
        powerKw: 1.8,
      },
      {
        id: 'garm-steam',
        source: 'IndiaMART OEM',
        name: 'Industrial Electric Steam Boiler & Vacuum Ironing Table',
        spec: '12 kW boiler with 2 ergonomic finishing irons',
        clusterOrChannel: 'Ludhiana Finishing OEM',
        costInr: 165000,
        powerKw: 6.0,
      },
      {
        id: 'garm-cutter',
        source: 'Amazon Business',
        name: '8-Inch Straight-Knife Cloth Cutting Machine & 12-Ft Table',
        spec: 'Self-sharpening blade + steel modular cutting surface',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 48000,
        powerKw: 0.8,
      },
      {
        id: 'garm-qa',
        source: 'Amazon Business',
        name: 'Fabric GSM Round Cutter, Digital Scale & LED Inspection Light',
        spec: '100 sq.cm GSM cutter + 0.01 g analytical scale',
        clusterOrChannel: 'Amazon Business B2B',
        costInr: 22000,
        powerKw: 0.2,
      },
    ],
    roles: [
      { role: 'Floor Master & Pattern Lead', qty: 1, skillLevel: 'Grading, Lay Cutting & Line Balancing', shift: 'Day Shift (8h)' },
      { role: 'Industrial Sewing Operators', qty: 6, skillLevel: 'Lockstitch & Overlock Speed Spec', shift: 'Day Shift (8h)' },
      { role: 'Steam Press & Finishing Staff', qty: 2, skillLevel: 'Thread Trimming & Polybagging', shift: 'Day Shift (8h)' },
      { role: 'Sewing Machine Mechanic', qty: 1, skillLevel: 'Hook Timing & Tension Calibration', shift: 'On-Call / Daily' },
    ],
    roadmapPhases: [
      { phase: 'Phase 1: Line & Table Setup', weeks: 'Weeks 1–3', deliverable: 'Cutting table assembly, overhead busbars & lighting' },
      { phase: 'Phase 2: Sewing & Steam Line', weeks: 'Weeks 4–7', deliverable: 'Servo sewing cluster install + Amazon cutting/GSM QA kit' },
      { phase: 'Phase 3: Uniform & B2B Lots', weeks: 'Weeks 8–10', deliverable: 'Corporate workwear sample run & Amazon/IndiaMART bulk listing' },
    ],
  },
};

export const CLUSTER_OPTIONS: ClusterRegion[] = [
  'Odisha (Cuttack / Bhubaneswar / Rourkela)',
  'Gujarat (Rajkot / Ahmedabad)',
  'Tamil Nadu (Coimbatore)',
  'Maharashtra (Pune / Kolhapur)',
  'Punjab (Ludhiana)',
];

export const SUPPLIER_DIRECTORY: SupplierEntry[] = [
  {
    id: 'sup-utkal',
    name: 'Utkal Precision Castings & Works',
    location: 'Cuttack, Odisha',
    cluster: 'Odisha (Cuttack / Bhubaneswar / Rourkela)',
    verification: 'GST Verified · ISO 9001',
    capability: 'Brass/Bronze Lost-Wax & Sand Casting',
    leadTimeDays: 12,
    estQuoteInr: 92000,
    industries: ['foundry', 'motors'],
  },
  {
    id: 'sup-kalinga',
    name: 'Kalinga Heavy Fabricators & Dies',
    location: 'Bhubaneswar, Odisha',
    cluster: 'Odisha (Cuttack / Bhubaneswar / Rourkela)',
    verification: 'TrustSEAL · Udyam MSME',
    capability: 'SS-304 Hoppers, Shell Slurry Rigs & Jigs',
    leadTimeDays: 10,
    estQuoteInr: 115000,
    industries: ['food', 'foundry', 'furniture'],
  },
  {
    id: 'sup-rajkot-cnc',
    name: 'Rajkot CNC & Tooling Systems',
    location: 'Rajkot, Gujarat',
    cluster: 'Gujarat (Rajkot / Ahmedabad)',
    verification: 'TrustSEAL · Verified Exporter',
    capability: '3-Axis CNC Frames, Ball Screws & Pulverizers',
    leadTimeDays: 15,
    estQuoteInr: 112000,
    industries: ['foundry', 'food', 'furniture'],
  },
  {
    id: 'sup-ahmedabad-pack',
    name: 'Sabarmati AutoPack Engineering',
    location: 'Ahmedabad, Gujarat',
    cluster: 'Gujarat (Rajkot / Ahmedabad)',
    verification: 'GST Verified · CE Compliant',
    capability: 'Automatic FFS Pouch & Auger Packing Lines',
    leadTimeDays: 14,
    estQuoteInr: 245000,
    industries: ['food'],
  },
  {
    id: 'sup-coimbatore-kiln',
    name: 'Coimbatore Induction & Kiln Tech',
    location: 'Coimbatore, Tamil Nadu',
    cluster: 'Tamil Nadu (Coimbatore)',
    verification: '4.8★ Rated · TrustSEAL',
    capability: '15 kW Crucible Furnaces & Coil Winders',
    leadTimeDays: 10,
    estQuoteInr: 78500,
    industries: ['foundry', 'motors'],
  },
  {
    id: 'sup-pune-auto',
    name: 'Sahyadri Industrial Automation',
    location: 'Pune, Maharashtra',
    cluster: 'Maharashtra (Pune / Kolhapur)',
    verification: 'ISO 9001 · GST Verified',
    capability: 'Stator Baking Ovens & Powder Coating Booths',
    leadTimeDays: 14,
    estQuoteInr: 165000,
    industries: ['motors', 'furniture'],
  },
  {
    id: 'sup-ludhiana-mech',
    name: 'Sutlej Machine Tools & Apparel Tech',
    location: 'Ludhiana, Punjab',
    cluster: 'Punjab (Ludhiana)',
    verification: 'TrustSEAL · Star Supplier',
    capability: 'Panel Saws, Edge Banders & Servo Sewing Lines',
    leadTimeDays: 11,
    estQuoteInr: 138000,
    industries: ['furniture', 'garments'],
  },
];

export const RFQ_DATABASE: Record<IndustryId, RfqBuyerSegment[]> = {
  food: [
    { segment: 'Regional Spice & Masala Distributors', orderVolume: '500–2,000 kg / mo', channel: 'IndiaMART Verified Lead', compliance: 'FSSAI + Batch Code' },
    { segment: 'Supermarket & Kirana Retail Chains', orderVolume: '1,200+ Pouches / order', channel: 'Amazon Business B2B', compliance: 'Legal Metrology Barcode' },
    { segment: 'Gulf & EU Agro-Commodity Exporters', orderVolume: '5 MT Container Lots', channel: 'IndiaMART Export RFQ', compliance: 'APEDA + Moisture Lab Cert' },
  ],
  motors: [
    { segment: 'Agricultural Submersible Pump OEMs', orderVolume: '50–150 Motors / mo', channel: 'IndiaMART OEM Tender', compliance: 'IS-325 & BEE Star Rating' },
    { segment: 'Industrial MEP & Electrical Contractors', orderVolume: '20–80 Units / site', channel: 'Amazon Business Bulk', compliance: 'GST ITC + 1-Yr Warranty' },
    { segment: 'State Irrigation & Govt Tender Suppliers', orderVolume: '100+ Units / lot', channel: 'GeM / IndiaMART Bid', compliance: 'Test Bench Load Curve' },
  ],
  foundry: [
    { segment: 'Valve, Pump & Marine Brass OEMs', orderVolume: '300–1,500 Castings / mo', channel: 'IndiaMART Job-Shop RFQ', compliance: 'CMM ±0.05 mm + MTC' },
    { segment: 'MSME Workshop & Prototyping Labs', orderVolume: '3–10 CNC Units / order', channel: 'Amazon Business B2B', compliance: 'HSN 8459 + Pallet LTL' },
    { segment: 'Architectural Hardware & Handicraft Exporters', orderVolume: '1,000+ Brass Fittings', channel: 'IndiaMART Export RFQ', compliance: 'RoHS / Alloy Composition' },
  ],
  furniture: [
    { segment: 'Boutique Hotel & Hospitality Projects', orderVolume: '40–120 Room Sets', channel: 'IndiaMART Project RFQ', compliance: 'BWR Grade + Powder Coat' },
    { segment: 'Commercial Builders & Co-Working Spaces', orderVolume: '50–300 Desks / lot', channel: 'Amazon Business B2B', compliance: 'Flat-Pack Knockdown Spec' },
    { segment: 'Corporate Office Fit-Out Contractors', orderVolume: '25–100 Workstations', channel: 'IndiaMART Direct Lead', compliance: 'GST 18% Input Credit' },
  ],
  garments: [
    { segment: 'Industrial Uniform & Factory Workwear Buyers', orderVolume: '500–3,000 Sets / order', channel: 'Amazon Business Bulk', compliance: 'GSM Spec + Colorfastness' },
    { segment: 'D2C Apparel Brands & Private Labels', orderVolume: '300–1,000 Pcs / SKU', channel: 'IndiaMART Garment RFQ', compliance: 'AQL 2.5 Inspection' },
    { segment: 'Hospitality & School Linen Contractors', orderVolume: '1,000+ Units / term', channel: 'IndiaMART Tender Lead', compliance: 'GST Tax Invoice' },
  ],
};

export const LISTING_PRESETS: ListingPreset[] = [
  {
    key: 'cnc',
    industryId: 'foundry',
    label: '3-Axis Mini CNC Milling & Lost-Wax Mold Router (Heavy Duty)',
    seoTitle: 'Industrial 3-Axis Benchtop CNC Milling Machine for Brass, Aluminum & Lost-Wax Casting Molds - Heavy Cast Iron Frame (220V/415V)',
    hsn: '84596110',
    weightKg: 145,
    b2cPriceInr: 185000,
    b2bBulkPriceInr: 168000,
    bullets:
      '• PRECISION RIGIDITY: Stress-relieved cast-iron bed engineered for continuous metal & wax mold machining (±0.01 mm repeatability).\n• INDUSTRIAL SPINDLE: 2.2 kW water-cooled brushless spindle with ER20 collet for non-ferrous alloys and tooling steel.\n• READY FOR MSME WORKSHOPS: Runs on standard single/three-phase power with Mach3/GRBL G-code controller included.\n• HEAVY FREIGHT CRATED: Delivered in ISPM-15 palletized wooden crate with factory calibration report.\n• GST INPUT CREDIT: Full 18% B2B tax invoice support for registered workshops and OEMs.',
    backendKeywords: 'cnc milling machine, brass mold router, lost wax cnc, industrial desktop cnc, msme foundry tooling',
    manufacturingCostInr: 115000,
    gstPct: 18,
  },
  {
    key: 'furnace',
    industryId: 'foundry',
    label: '15 kW Induction & Crucible Brass/Bronze Foundry Furnace',
    seoTitle: '15 kW Digital Induction Melting Furnace for Brass, Bronze, Copper & Aluminum Foundry Casting - High-Efficiency Crucible System',
    hsn: '85142000',
    weightKg: 95,
    b2cPriceInr: 142000,
    b2bBulkPriceInr: 129000,
    bullets:
      '• RAPID MELT CYCLE: Melts up to 15 kg brass/bronze charge in 18 minutes with PID digital temperature control.\n• ZERO-WASTE FOUNDRY DESIGN: High-purity silicon carbide crucible with slag-skimming spout for clean lost-wax pours.\n• BUILT-IN SAFETY: Over-current, water-flow, and thermal interlocks engineered for continuous MSME shop-floor duty.\n• COMPACT FOOTPRINT: Fits inside 300+ sq. ft. micro-foundry bays with standard closed-loop water chiller.\n• B2B GST READY: Eligible for 18% GST input credit on Amazon Business.',
    backendKeywords: 'induction melting furnace, brass foundry kiln, bronze crucible furnace, 15kw metal melter',
    manufacturingCostInr: 88000,
    gstPct: 18,
  },
  {
    key: 'masala',
    industryId: 'food',
    label: 'Bulk Commercial Spice & Masala Pack (SS-Pulverized Export Lot)',
    seoTitle: 'Commercial Grade Cold-Ground Turmeric, Chilli & Garam Masala Spice Bulk Pack (25 kg Moisture-Lock Pouch) for HoReCa & Retailers',
    hsn: '09109100',
    weightKg: 25,
    b2cPriceInr: 7200,
    b2bBulkPriceInr: 6150,
    bullets:
      '• COLD-GRIND AROMA LOCK: Milled in SS-304 impact pulverizers below 42°C to retain natural volatile oils.\n• NITROGEN-FLUSHED FFS PACKAGING: Multi-layer barrier pouches prevent caking and extend shelf life to 12 months.\n• FSSAI & LAB CERTIFIED: Every batch carries thermal inkjet lot code, moisture test report, and Aflatoxin clearance.\n• READY FOR HORECA & DISTRIBUTORS: Standardized 500 g x 50 master cartons palletized for fast LTL dispatch.\n• 5% GST B2B INVOICE: Full tax-compliant wholesale billing for supermarkets and food processors.',
    backendKeywords: 'bulk masala wholesale, commercial spice pack, horeca spices, cold ground turmeric, fssai bulk spices',
    manufacturingCostInr: 4100,
    gstPct: 5,
  },
  {
    key: 'pump',
    industryId: 'motors',
    label: '2 HP Three-Phase Industrial Induction Motor & Centrifugal Pump',
    seoTitle: '2 HP Heavy-Duty IE2 Three-Phase Induction Motor & Cast Iron Centrifugal Pump (415V, Copper Wound) for Agricultural & Plant Duty',
    hsn: '85015210',
    weightKg: 34,
    b2cPriceInr: 18500,
    b2bBulkPriceInr: 16200,
    bullets:
      '• 100% ELECTROLYTIC COPPER WINDING: Class-F insulation vacuum-varnished and oven-baked for high thermal endurance.\n• CALIBRATED LOAD TESTED: Every unit ships with dynamometer no-load/full-load test sheet and Megger report.\n• RUGGED CAST-IRON HOUSING: Precision balanced rotor minimizes vibration and extends SKF bearing life.\n• DUAL VOLTAGE & FLANGE READY: B3 foot-mounted frame compatible with factory compressors and irrigation lines.\n• 18% GST INPUT CREDIT: Direct OEM pricing for electrical contractors and pump assemblers.',
    backendKeywords: '2hp induction motor, three phase electric motor, copper wound pump, ie2 industrial motor',
    manufacturingCostInr: 11200,
    gstPct: 18,
  },
  {
    key: 'desk',
    industryId: 'furniture',
    label: 'Modular Knock-Down Steel & Pre-Lam Office Workstation (2-Seater)',
    seoTitle: 'Heavy-Duty Modular 2-Seater Office Workstation Desk - 25mm Edge-Banded Pre-Lam Board & Powder-Coated CRCA Steel Frame',
    hsn: '94033010',
    weightKg: 48,
    b2cPriceInr: 16400,
    b2bBulkPriceInr: 13900,
    bullets:
      '• ZERO-CHIP 2MM PVC EDGE BANDING: Industrial through-feed sealed edges resist moisture and daily office wear.\n• ELECTROSTATIC POWDER-COATED FRAME: 16-gauge MIG-welded steel understructure rated for 150 kg distributed load.\n• 15-MINUTE FLAT-PACK ASSEMBLY: Ships with cam-lock hardware kit and concealed cable raceway tray.\n• CORPORATE & BUILDER READY: Uniform color matching across 50+ desk project orders.\n• 18% GST B2B INVOICE: Ideal for co-working operators, builders, and institutional fit-outs.',
    backendKeywords: 'modular office workstation, knock down office desk, steel frame desk bulk, corporate furniture b2b',
    manufacturingCostInr: 9600,
    gstPct: 18,
  },
  {
    key: 'apparel',
    industryId: 'garments',
    label: 'Corporate Industrial Workwear & Polo Uniform Bulk Lot (50 Pieces)',
    seoTitle: '240 GSM Combed Cotton Pique Industrial Workwear & Corporate Polo Uniform Lot (Pack of 50, Reinforced Overlock Stitching)',
    hsn: '61051020',
    weightKg: 14,
    b2cPriceInr: 19500,
    b2bBulkPriceInr: 16800,
    bullets:
      '• 240 GSM BREATHABLE PIQUE KNIT: Pre-shrunk bio-washed fabric tested for 50+ industrial wash cycles.\n• REINFORCED 4-THREAD OVERLOCK SEAMS: High-tensile bar-tacked shoulders and plackets built for shop-floor durability.\n• SIZE-GRADED MASTER PACK: Assorted M/L/XL/XXL breakdown sealed in moisture-proof polybags.\n• EMBROIDERY & LOGO READY: High-density collar rib maintains shape under daily factory use.\n• 5% / 12% GST TEXTILE BILLING: Instant B2B tax invoice for HR, plant safety, and facility teams.',
    backendKeywords: 'industrial uniform bulk, corporate polo pack, 240 gsm workwear, factory staff tshirts wholesale',
    manufacturingCostInr: 11400,
    gstPct: 12,
  },
];

export const DEFAULT_PPC_KEYWORDS: PpcKeywordRow[] = [
  {
    id: 'kw-1',
    keyword: 'cnc milling machine for metal',
    matchType: 'Exact',
    bidInr: 42,
    clicks: 310,
    orders: 4,
    spendInr: 13020,
    revenueInr: 224500,
  },
  {
    id: 'kw-2',
    keyword: 'brass melting induction furnace',
    matchType: 'Phrase',
    bidInr: 35,
    clicks: 195,
    orders: 3,
    spendInr: 6825,
    revenueInr: 111800,
  },
  {
    id: 'kw-3',
    keyword: 'commercial masala pulverizer 10hp',
    matchType: 'Exact',
    bidInr: 28,
    clicks: 240,
    orders: 2,
    spendInr: 6720,
    revenueInr: 36000,
  },
  {
    id: 'kw-4',
    keyword: 'cheap hobby mini drill',
    matchType: 'Broad',
    bidInr: 24,
    clicks: 140,
    orders: 1,
    spendInr: 3360,
    revenueInr: 8900,
  },
];

export function calculateZoning(areaSqFt: number): ZoningAllocation {
  const rawSqFt = Math.round(areaSqFt * 0.25);
  const processingSqFt = Math.round(areaSqFt * 0.45);
  const qaPackagingSqFt = Math.round(areaSqFt * 0.2);
  const dispatchSqFt = Math.max(10, areaSqFt - rawSqFt - processingSqFt - qaPackagingSqFt);
  return { rawSqFt, processingSqFt, qaPackagingSqFt, dispatchSqFt };
}

export function calculatePower(areaSqFt: number, machineKwSum: number): PowerSpec {
  const areaBasedKw = Math.max(3, Math.round(areaSqFt / 100));
  const loadKw = Math.max(areaBasedKw, Math.round(machineKwSum));
  const phaseType = loadKw < 15 ? 'Single Phase' : '3-Phase Industrial';
  const phaseLabel = loadKw < 15 ? 'Single Phase (220V)' : '3-Phase Industrial (415V)';
  const hybridNote =
    loadKw < 15
      ? 'Fits standard commercial single-phase supply; optional 3-phase hybrid tap recommended for peak surge.'
      : 'Requires 3-Phase 415V industrial sanction with MCB + earth leakage protection.';
  return { loadKw, phaseLabel, phaseType, hybridNote };
}

export function calculateTeam(blueprint: IndustryBlueprint, areaSqFt: number) {
  const multiplier = Math.max(1, Math.floor(areaSqFt / 1000));
  const roles = blueprint.roles.map((r) => ({
    ...r,
    scaledQty: r.role.includes('Supervisor') ? Math.max(1, Math.ceil(multiplier / 2)) : r.qty * multiplier,
  }));
  const totalHeadcount = roles.reduce((sum, r) => sum + r.scaledQty, 0);
  const dailyUnits = Math.max(10, Math.round(areaSqFt * blueprint.baseOutputFactor));
  return { multiplier, roles, totalHeadcount, dailyUnits };
}

export function calculateReadinessPct(
  areaSqFt: number,
  capexInr: number,
  bomTotalInr: number,
  includedMachineCount: number
): number {
  const spaceScore = areaSqFt >= 600 ? 35 : areaSqFt >= 300 ? 28 : 15;
  const budgetRatio = bomTotalInr > 0 ? Math.min(1, capexInr / bomTotalInr) : 1;
  const budgetScore = Math.round(budgetRatio * 40);
  const equipScore = includedMachineCount >= 4 ? 25 : Math.round((includedMachineCount / 4) * 25);
  return Math.min(100, spaceScore + budgetScore + equipScore);
}

export function calculateUnitEconomics(input: UnitEconomicsInput) {
  const sellingPrice = Number.isFinite(input.sellingPrice) ? Math.max(0, input.sellingPrice) : 0;
  const manufacturingCost = Number.isFinite(input.manufacturingCost) ? Math.max(0, input.manufacturingCost) : 0;
  const freightCost = Number.isFinite(input.freightCost) ? Math.max(0, input.freightCost) : 0;
  const referralPct = Number.isFinite(input.referralPct) ? Math.min(100, Math.max(0, input.referralPct)) : 0;
  const ppcSpendPerUnit = Number.isFinite(input.ppcSpendPerUnit) ? Math.max(0, input.ppcSpendPerUnit) : 0;
  const gstPct = Number.isFinite(input.gstPct) ? Math.min(100, Math.max(0, input.gstPct)) : 0;

  const referralFee = (sellingPrice * referralPct) / 100;
  const rawProfit = sellingPrice - manufacturingCost - freightCost - ppcSpendPerUnit - referralFee;
  const netProfit = Number.isFinite(rawProfit) ? rawProfit : 0;
  const grossMarginPct = sellingPrice > 0 ? (netProfit / sellingPrice) * 100 : 0;
  const acosPct = sellingPrice > 0 ? (ppcSpendPerUnit / sellingPrice) * 100 : 0;
  const gstInputCredit = (manufacturingCost * gstPct) / 100;
  return {
    referralFee: Number.isFinite(referralFee) ? referralFee : 0,
    netProfit,
    grossMarginPct: Number.isFinite(grossMarginPct) ? grossMarginPct : 0,
    acosPct: Number.isFinite(acosPct) ? acosPct : 0,
    gstInputCredit: Number.isFinite(gstInputCredit) ? gstInputCredit : 0,
  };
}

export function evaluatePpcRecommendation(acosPct: number): {
  label: 'Scale Keywords' | 'Maintain' | 'Reduce Bid';
  tone: 'green' | 'amber' | 'red';
} {
  if (acosPct === 0 || acosPct > 30) {
    return { label: 'Reduce Bid', tone: 'red' };
  }
  if (acosPct < 15) {
    return { label: 'Scale Keywords', tone: 'green' };
  }
  return { label: 'Maintain', tone: 'amber' };
}

export function buildStandaloneHtmlSnapshot(params: {
  blueprint: IndustryBlueprint;
  region: RegionCode;
  floorAreaSqFt: number;
  capexInr: number;
  bomTotalInr: number;
  zoning: ZoningAllocation;
  power: PowerSpec;
  dailyUnits: number;
  listingTitle: string;
  hsn: string;
  b2cPriceInr: number;
  b2bPriceInr: number;
}): string {
  const {
    blueprint,
    region,
    floorAreaSqFt,
    capexInr,
    bomTotalInr,
    zoning,
    power,
    dailyUnits,
    listingTitle,
    hsn,
    b2cPriceInr,
    b2bPriceInr,
  } = params;

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const bomRows = blueprint.machines
    .map(
      (m) =>
        `<tr><td>${esc(m.source)}</td><td>${esc(m.name)}</td><td>${esc(m.clusterOrChannel)}</td><td style="text-align:right;font-family:monospace;">${esc(formatCurrency(m.costInr, region))}</td></tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Industrial B2B Command Center — ${esc(blueprint.name)} Snapshot</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background:#F3F5F7; color:#0F1111; margin:0; padding:24px; }
  .wrap { max-width:1040px; margin:0 auto; }
  header { background:#131921; color:#fff; padding:18px 24px; border-radius:8px; border-bottom:3px solid #FF9900; margin-bottom:20px; }
  h1 { margin:0; font-size:20px; }
  .sub { color:#cbd5e1; font-size:13px; margin-top:4px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:14px; margin-bottom:18px; }
  .card { background:#fff; border:1px solid #D5D9D9; border-radius:8px; padding:16px; margin-bottom:16px; }
  .label { font-size:12px; color:#565959; font-weight:600; }
  .val { font-size:22px; font-weight:700; margin-top:4px; color:#131921; font-variant-numeric:tabular-nums; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { padding:10px; border-bottom:1px solid #EAEDED; text-align:left; }
  th { background:#F7FAFA; color:#565959; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>Industrial B2B Command Center — Portable Blueprint</h1>
    <div class="sub">${esc(blueprint.name)} · ${floorAreaSqFt} Sq. Ft. · Region: ${region === 'IN' ? 'India (INR ₹)' : 'USA (USD $)'}</div>
  </header>
  <div class="grid">
    <div class="card"><div class="label">Allocated CAPEX</div><div class="val">${esc(formatCurrency(capexInr, region))}</div></div>
    <div class="card"><div class="label">Machinery BOM Total</div><div class="val">${esc(formatCurrency(bomTotalInr, region))}</div></div>
    <div class="card"><div class="label">Power Requirement</div><div class="val">${power.loadKw} kW (${esc(power.phaseType)})</div></div>
    <div class="card"><div class="label">Daily Output Target</div><div class="val">${dailyUnits} ${esc(blueprint.outputUnitLabel)}</div></div>
  </div>
  <div class="card">
    <h2 style="margin-top:0;font-size:16px;">Floor Zoning Breakdown (${floorAreaSqFt} Sq. Ft.)</h2>
    <p style="font-size:14px;">Raw Material Intake: <strong>${zoning.rawSqFt} Sq. Ft. (25%)</strong> · Core Processing: <strong>${zoning.processingSqFt} Sq. Ft. (45%)</strong> · QA &amp; Packaging: <strong>${zoning.qaPackagingSqFt} Sq. Ft. (20%)</strong> · Dispatch Bay: <strong>${zoning.dispatchSqFt} Sq. Ft. (10%)</strong></p>
  </div>
  <div class="card">
    <h2 style="margin-top:0;font-size:16px;">Dual-Channel Machinery Bill of Materials</h2>
    <table><thead><tr><th>Channel</th><th>Equipment</th><th>Origin / Cluster</th><th style="text-align:right;">Cost</th></tr></thead><tbody>${bomRows}</tbody></table>
  </div>
  <div class="card">
    <h2 style="margin-top:0;font-size:16px;">Staged Amazon Business B2B Product Listing</h2>
    <p style="font-size:14px;"><strong>SEO Title:</strong> ${esc(listingTitle)}</p>
    <p style="font-size:13px;color:#565959;">HSN: ${esc(hsn)} · Single Unit: ${esc(formatCurrency(b2cPriceInr, region))} · B2B Bulk (3+): ${esc(formatCurrency(b2bPriceInr, region))}</p>
  </div>
</div>
</body>
</html>`;
}
