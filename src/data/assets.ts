import type { BridgeRiskInput } from '../domain/bridgeRisk';

export type AssetType = 'bridge' | 'road' | 'drainage';

export type BridgeId = 'atal-setu' | 'sudarshan-setu';
export type AssetId =
  | BridgeId
  | 'demo-road-nh48'
  | 'demo-road-ring'
  | 'demo-drain-north'
  | 'demo-drain-west';

export type RiskProfile = {
  ndt: number;
  visual: number;
  traffic: number;
  water: number;
  age: number;
};

export interface AssetSource {
  id: string;
  title: string;
  url: string;
  type: 'Public reference' | 'Secondary report';
}

export interface AssetPart {
  id: string;
  name: string;
  material: string | null;
  purpose: string;
  watchFor: string;
  checkedBy: string;
  baselineObservation: string;
  scenarioObservation: string;
  nextAction: string;
}

export interface AssetFact {
  label: string;
  value: string;
  sourceId?: string;
  note?: string;
}

export interface InspectionExample {
  partId: string;
  partName: string;
  test: string;
  reading: string;
  meaning: string;
  standard?: string;
  result: 'Pass' | 'Watch' | 'Act';
  date: string;
}

export interface AssetDefinition {
  id: AssetId;
  type: AssetType;
  isDemoAsset: boolean;
  name: string;
  shortName: string;
  route: string;
  coordinates: [number, number];
  coordinatesNote?: string;
  length: string;
  primarySpecLabel: string;
  primarySpecValue: string;
  nextInspection: string;
  disclaimer: string;
  sources: AssetSource[];
  facts: AssetFact[];
  parts: AssetPart[];
  ndtExamples: InspectionExample[];
  normalRisk: RiskProfile;
  scenarioRisk: RiskProfile;
  scenarioPartId: string;
  scenarioName: string;
  scenarioFinding: string;
  scenarioTestLabel: string;
  scenarioReadingLabel: string;
  schedule: { task: string; when: string; date: string }[];
  milestones: { date: string; title: string; sourceId?: string }[];
}

export const ASSET_TYPE_LABELS: Record<AssetType, string> = {
  bridge: 'Bridge',
  road: 'Road',
  drainage: 'Drainage',
};

const demoDate = '18 Dec 2026';

export const assets: AssetDefinition[] = [
  {
    id: 'atal-setu',
    type: 'bridge',
    isDemoAsset: false,
    name: 'Atal Bihari Vajpayee Sewri–Nhava Sheva Atal Setu',
    shortName: 'Atal Setu',
    route: 'Sewri, Mumbai → Chirle, near Nhava Sheva',
    coordinates: [18.98, 72.95],
    coordinatesNote: 'Approximate weather point',
    length: '21.8 km',
    primarySpecLabel: 'Length',
    primarySpecValue: '21.8 km',
    nextInspection: '12 Jan 2027',
    disclaimer: 'Inspection and maintenance records are simulated for demonstration. Not issued by MMRDA or the Government of Gujarat.',
    sources: [
      { id: 'mthl-wiki', title: 'Mumbai Trans Harbour Link', url: 'https://en.wikipedia.org/wiki/Mumbai_Trans_Harbour_Link', type: 'Public reference' },
      { id: 'mthl-dna', title: 'Atal Setu: all you need to know', url: 'https://www.dnaindia.com/india/report-atal-setu-all-you-need-to-know-about-india-s-longest-sea-link-3074356', type: 'Secondary report' },
      { id: 'mthl-materials', title: 'Atal Setu overview and reported quantities', url: 'https://mumbaihomesnow.com/atal-setu/', type: 'Secondary report' },
    ],
    facts: [
      { label: 'Route', value: 'Sewri (Mumbai) to Chirle, near Nhava Sheva (Navi Mumbai)', sourceId: 'mthl-wiki' },
      { label: 'Length', value: '21.8 km total; about 16.5 km over sea', sourceId: 'mthl-wiki' },
      { label: 'Lanes', value: '6 lanes, with an emergency lane on each side', sourceId: 'mthl-wiki' },
      { label: 'Opened', value: '12 January 2024', sourceId: 'mthl-wiki' },
      { label: 'Construction started', value: 'April 2018', sourceId: 'mthl-wiki' },
      { label: 'Owner', value: 'Mumbai Metropolitan Region Development Authority (MMRDA)', sourceId: 'mthl-wiki' },
      { label: 'Contractors', value: 'Package 1: L&T with IHI · Package 2: Tata Projects with Daewoo E&C', sourceId: 'mthl-dna' },
      { label: 'Approved estimate', value: '₹17,843 crore', sourceId: 'mthl-wiki' },
      { label: 'Structure', value: 'Precast concrete segmental spans and orthotropic steel deck spans up to 180 m', sourceId: 'mthl-dna' },
      { label: 'Materials', value: 'Reported: 8,30,000 m³ concrete · 1,65,000 t reinforcement steel · 96,250 t structural steel', sourceId: 'mthl-materials', note: 'Secondary-source quantities; reported, not independently verified here.' },
      { label: 'Seismic bearings', value: '254 isolation bearings (media report)', sourceId: 'mthl-dna', note: 'Reported by media; not a current inspection record.' },
      { label: 'Design life', value: '100+ years', sourceId: 'mthl-dna' },
    ],
    parts: [
      { id: 'foundations', name: 'Piles & foundations', material: null, purpose: 'Transfer loads from the bridge supports into the ground.', watchFor: 'Settlement, scour exposure, cracking, or movement.', checkedBy: 'Visual checks, level survey, and suitable concrete NDT.', baselineObservation: 'No defect is recorded in this demo baseline.', scenarioObservation: 'A bearing movement finding is simulated nearby; foundation condition remains unverified.', nextAction: 'Record a baseline visual and level survey.' },
      { id: 'piers', name: 'Piers', material: null, purpose: 'Support the deck and transfer span loads to the foundations.', watchFor: 'Cracks, impact damage, tilt, or bearing-seat distress.', checkedBy: 'Close visual inspection, level survey, and concrete NDT where appropriate.', baselineObservation: 'No defect is recorded in this demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Include pier faces and bearing seats in the next inspection.' },
      { id: 'bearings', name: 'Bearings', material: null, purpose: 'Transfer deck loads while accommodating movement and rotation.', watchFor: 'Unexpected displacement, restraint, corrosion, or damaged seating.', checkedBy: 'Visual examination and movement / level measurements.', baselineObservation: 'No defect is recorded in this demo baseline.', scenarioObservation: 'Demo only: bearing movement noted for follow-up measurement.', nextAction: 'Technician records movement; engineer verifies against design limits.' },
      { id: 'concrete-spans', name: 'Precast concrete spans', material: 'Precast concrete', purpose: 'Carry traffic loads between supports.', watchFor: 'Cracking, spalling, leakage, or reinforcement corrosion indicators.', checkedBy: 'Visual inspection, rebound hammer, UPV, half-cell potential, and cover meter as appropriate.', baselineObservation: 'Illustrative sample readings only; no field result is attached.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Confirm readings against drawings and a qualified inspection.' },
      { id: 'steel-deck', name: 'Orthotropic steel deck', material: 'Structural steel', purpose: 'Carry deck loads through a stiffened steel plate system.', watchFor: 'Weld cracking, coating breakdown, corrosion, or local deformation.', checkedBy: 'Visual inspection, ultrasonic / magnetic-particle examination, and coating-thickness check as appropriate.', baselineObservation: 'Illustrative sample readings only; no field result is attached.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Use a qualified steel inspection agency for any indicated follow-up.' },
      { id: 'joints', name: 'Expansion joints', material: null, purpose: 'Accommodate movement between deck sections.', watchFor: 'Blocked movement, leakage, seal damage, or loose components.', checkedBy: 'Visual inspection and movement measurement.', baselineObservation: 'No defect is recorded in this demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Check movement and drainage at the next site visit.' },
    ],
    ndtExamples: [
      { partId: 'concrete-spans', partName: 'Precast concrete spans', test: 'Rebound hammer', reading: '32', meaning: 'Surface-hardness indicator only; not exact strength.', standard: 'IS 13311 Part 2', result: 'Pass', date: demoDate },
      { partId: 'concrete-spans', partName: 'Precast concrete spans', test: 'UPV', reading: '3.4 km/s', meaning: 'Illustrative medium concrete-quality range; not a strength value.', standard: 'IS 13311 Part 1', result: 'Watch', date: demoDate },
      { partId: 'concrete-spans', partName: 'Precast concrete spans', test: 'Half-cell (Cu/CuSO₄)', reading: '−290 mV', meaning: 'Corrosion potential is uncertain; interpret with other evidence.', standard: 'ASTM C876', result: 'Watch', date: demoDate },
      { partId: 'concrete-spans', partName: 'Precast concrete spans', test: 'Cover meter', reading: '35 mm', meaning: 'Compare with approved design cover.', result: 'Watch', date: demoDate },
      { partId: 'steel-deck', partName: 'Orthotropic steel deck', test: 'Ultrasonic weld check', reading: 'No indication reported', meaning: 'Illustrative clean sample only; not a field result.', result: 'Pass', date: demoDate },
      { partId: 'steel-deck', partName: 'Orthotropic steel deck', test: 'Magnetic-particle check', reading: 'No surface indication', meaning: 'Illustrative clean sample only; not a field result.', result: 'Pass', date: demoDate },
      { partId: 'steel-deck', partName: 'Orthotropic steel deck', test: 'Coating thickness', reading: '125 μm', meaning: 'Compare with the coating specification.', result: 'Pass', date: demoDate },
      { partId: 'bearings', partName: 'Bearings', test: 'Visual + movement measurement', reading: 'No displacement reported', meaning: 'Illustrative baseline; use design limits for acceptance.', result: 'Pass', date: demoDate },
      { partId: 'joints', partName: 'Expansion joints', test: 'Visual + movement measurement', reading: 'Movement check due', meaning: 'Check free movement, seal condition, and drainage.', result: 'Watch', date: demoDate },
    ],
    normalRisk: { ndt: 20, visual: 25, traffic: 60, water: 35, age: 10 },
    scenarioRisk: { ndt: 50, visual: 65, traffic: 60, water: 35, age: 10 },
    scenarioPartId: 'bearings',
    scenarioName: 'Bearing movement',
    scenarioFinding: 'Demo only: bearing movement noted for follow-up measurement.',
    scenarioTestLabel: 'Bearing movement check',
    scenarioReadingLabel: 'Measurement required',
    schedule: [
      { task: 'Routine visual inspection', when: 'Quarterly · demo plan', date: '12 Jan 2027' },
      { task: 'Pre-monsoon inspection', when: 'Before monsoon · demo plan', date: '15 Apr 2027' },
      { task: 'Post-monsoon inspection', when: 'After monsoon · demo plan', date: '15 Oct 2027' },
      { task: 'Detailed inspection', when: 'Annual · demo plan', date: '12 Jan 2028' },
    ],
    milestones: [
      { date: 'Apr 2018', title: 'Construction started', sourceId: 'mthl-wiki' },
      { date: '12 Jan 2024', title: 'Opened to traffic', sourceId: 'mthl-wiki' },
    ],
  },
  {
    id: 'sudarshan-setu',
    type: 'bridge',
    isDemoAsset: false,
    name: 'Sudarshan Setu (Okha–Beyt Dwarka Signature Bridge)',
    shortName: 'Sudarshan Setu',
    route: 'Okha to Beyt Dwarka, Gujarat · Gulf of Kutch',
    coordinates: [22.4519, 69.0847],
    length: '2,320 m',
    primarySpecLabel: 'Length',
    primarySpecValue: '2,320 m',
    nextInspection: '25 Feb 2027',
    disclaimer: 'Inspection and maintenance records are simulated for demonstration. Not issued by MMRDA or the Government of Gujarat.',
    sources: [
      { id: 'sudarshan-wiki', title: 'Sudarshan Setu', url: 'https://en.wikipedia.org/wiki/Sudarshan_Setu', type: 'Public reference' },
      { id: 'sudarshan-menafn', title: 'Sudarshan Setu opening report', url: 'https://menafn.com/1107893491/Sudarshan-Setu-Indias-Longest-Cable-Stayed-Bridge-To-Open-On-February-25-WATCH', type: 'Secondary report' },
    ],
    facts: [
      { label: 'Route', value: 'Okha to Beyt Dwarka, across the Gulf of Kutch', sourceId: 'sudarshan-wiki' },
      { label: 'Coordinates', value: '22.4519° N, 69.0847° E', sourceId: 'sudarshan-wiki' },
      { label: 'Length', value: '2,320 m', sourceId: 'sudarshan-wiki' },
      { label: 'Main cable-stayed span', value: '500 m', sourceId: 'sudarshan-wiki' },
      { label: 'Width and lanes', value: '27.2 m wide · 4 lanes · 2.5 m footpath on each side', sourceId: 'sudarshan-wiki' },
      { label: 'Approaches', value: '770 m (Okha side) · 650 m (Beyt Dwarka side)', sourceId: 'sudarshan-wiki' },
      { label: 'Structure', value: 'Cable-stayed fan arrangement · two A-shaped composite pylons about 130 m high · composite steel and reinforced-concrete deck', sourceId: 'sudarshan-wiki' },
      { label: 'Solar', value: '1 MW solar panels over the footpaths', sourceId: 'sudarshan-wiki' },
      { label: 'Opened', value: '25 February 2024', sourceId: 'sudarshan-menafn' },
      { label: 'Foundation stone', value: 'October 2017', sourceId: 'sudarshan-wiki' },
      { label: 'Contractor', value: 'SP Singla Construction Pvt Ltd', sourceId: 'sudarshan-wiki' },
      { label: 'Cost', value: 'About ₹979 crore', sourceId: 'sudarshan-menafn' },
    ],
    parts: [
      { id: 'foundations', name: 'Foundations', material: null, purpose: 'Transfer pylon and deck loads into the ground.', watchFor: 'Settlement, scour exposure, cracking, or movement.', checkedBy: 'Visual checks, level survey, and suitable concrete NDT.', baselineObservation: 'No defect is recorded in this demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Record a baseline visual and level survey.' },
      { id: 'pylons', name: 'A-shaped pylons', material: 'Composite pylons', purpose: 'Support the stay-cable system and transfer cable forces to the foundations.', watchFor: 'Cracking, local distress, movement, or cable-anchor zone concerns.', checkedBy: 'Close visual inspection, level survey, and appropriate concrete / steel checks.', baselineObservation: 'No defect is recorded in this demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Include pylon faces and cable anchorage zones in the next inspection.' },
      { id: 'stay-cables', name: 'Stay cables', material: null, purpose: 'Support the deck from the pylons through inclined cable stays.', watchFor: 'Corrosion, broken wires, vibration change, or water ingress at anchorages.', checkedBy: 'Visual inspection and vibration-based cable-force check.', baselineObservation: 'No defect is recorded in this demo baseline.', scenarioObservation: 'A moisture finding is simulated at an anchorage; cable condition itself remains unverified.', nextAction: 'Check the anchorage enclosure and record a cable-force baseline.' },
      { id: 'anchorages', name: 'Cable anchorages', material: null, purpose: 'Transfer stay-cable forces into the pylon and deck anchorage zones.', watchFor: 'Moisture ingress, corrosion, cracking, or seal damage.', checkedBy: 'Visual inspection and targeted NDT selected by the qualified engineer.', baselineObservation: 'No defect is recorded in this demo baseline.', scenarioObservation: 'Demo only: moisture observed at one cable anchorage; investigate and document.', nextAction: 'Field Officer records the location and after-photo; engineer reviews the evidence.' },
      { id: 'deck', name: 'Bridge deck', material: 'Composite steel and reinforced concrete', purpose: 'Carry road and footpath loads between the stay-cable supports.', watchFor: 'Cracking, corrosion, weld issues, coating breakdown, or local deformation.', checkedBy: 'Visual inspection plus material-appropriate concrete and steel NDT.', baselineObservation: 'Illustrative sample readings only; no field result is attached.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Match each test to the deck material and approved inspection plan.' },
      { id: 'bearings-joints', name: 'Bearings & joints', material: null, purpose: 'Accommodate movement while transferring loads across deck interfaces.', watchFor: 'Restricted movement, seal damage, leakage, or loose components.', checkedBy: 'Visual inspection and movement measurement.', baselineObservation: 'No defect is recorded in this demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Check movement and drainage at the next site visit.' },
    ],
    ndtExamples: [
      { partId: 'deck', partName: 'Bridge deck', test: 'Rebound hammer', reading: '32', meaning: 'Surface-hardness indicator only; not exact strength.', standard: 'IS 13311 Part 2', result: 'Pass', date: demoDate },
      { partId: 'deck', partName: 'Bridge deck', test: 'UPV', reading: '3.4 km/s', meaning: 'Illustrative medium concrete-quality range; not a strength value.', standard: 'IS 13311 Part 1', result: 'Watch', date: demoDate },
      { partId: 'deck', partName: 'Bridge deck', test: 'Half-cell (Cu/CuSO₄)', reading: '−290 mV', meaning: 'Corrosion potential is uncertain; interpret with other evidence.', standard: 'ASTM C876', result: 'Watch', date: demoDate },
      { partId: 'deck', partName: 'Bridge deck', test: 'Cover meter', reading: '35 mm', meaning: 'Compare with approved design cover.', result: 'Watch', date: demoDate },
      { partId: 'deck', partName: 'Bridge deck · steel', test: 'Ultrasonic weld check', reading: 'No indication reported', meaning: 'Illustrative clean sample only; not a field result.', result: 'Pass', date: demoDate },
      { partId: 'deck', partName: 'Bridge deck · steel', test: 'Magnetic-particle check', reading: 'No surface indication', meaning: 'Illustrative clean sample only; not a field result.', result: 'Pass', date: demoDate },
      { partId: 'deck', partName: 'Bridge deck · steel', test: 'Coating thickness', reading: '125 μm', meaning: 'Compare with the coating specification.', result: 'Pass', date: demoDate },
      { partId: 'stay-cables', partName: 'Stay cables', test: 'Visual cable inspection', reading: 'No damage reported', meaning: 'Illustrative clean sample only; not a field result.', result: 'Pass', date: demoDate },
      { partId: 'stay-cables', partName: 'Stay cables', test: 'Vibration-based cable-force check', reading: 'Baseline comparison due', meaning: 'Compare measured response with an engineer-approved baseline.', result: 'Watch', date: demoDate },
      { partId: 'anchorages', partName: 'Cable anchorages', test: 'Visual anchorage check', reading: 'No moisture reported', meaning: 'Illustrative baseline; not a current inspection record.', result: 'Pass', date: demoDate },
      { partId: 'bearings-joints', partName: 'Bearings & joints', test: 'Visual + movement measurement', reading: 'Movement check due', meaning: 'Check free movement, seal condition, and drainage.', result: 'Watch', date: demoDate },
    ],
    normalRisk: { ndt: 18, visual: 30, traffic: 35, water: 40, age: 10 },
    scenarioRisk: { ndt: 55, visual: 70, traffic: 35, water: 40, age: 10 },
    scenarioPartId: 'anchorages',
    scenarioName: 'Moisture at a cable anchorage',
    scenarioFinding: 'Demo only: moisture observed at one cable anchorage; investigate and document.',
    scenarioTestLabel: 'Anchorage moisture check',
    scenarioReadingLabel: 'Moisture noted · demo',
    schedule: [
      { task: 'Routine visual inspection', when: 'Quarterly · demo plan', date: '25 Feb 2027' },
      { task: 'Pre-monsoon inspection', when: 'Before monsoon · demo plan', date: '15 Apr 2027' },
      { task: 'Post-monsoon inspection', when: 'After monsoon · demo plan', date: '15 Oct 2027' },
      { task: 'Detailed inspection', when: 'Annual · demo plan', date: '25 Feb 2028' },
    ],
    milestones: [
      { date: 'Oct 2017', title: 'Foundation stone laid', sourceId: 'sudarshan-wiki' },
      { date: '25 Feb 2024', title: 'Opened to traffic', sourceId: 'sudarshan-menafn' },
    ],
  },
  {
    id: 'demo-road-nh48',
    type: 'road',
    isDemoAsset: true,
    name: 'Western Corridor Arterial · Segment 04 (DEMO)',
    shortName: 'Corridor Road 04',
    route: 'Sample urban arterial · Pune Metro Zone (DEMO)',
    coordinates: [18.5204, 73.8567],
    coordinatesNote: 'Sample demo road point',
    length: '6.4 km',
    primarySpecLabel: 'Surface & lanes',
    primarySpecValue: '6.4 km · 4-lane bituminous',
    nextInspection: '18 Jan 2027',
    disclaimer: 'All road specifications, condition scores, and maintenance records on this asset are simulated DEMO data.',
    sources: [],
    facts: [
      { label: 'Asset class', value: 'DEMO urban arterial road segment' },
      { label: 'Length', value: '6.4 km (chainage 0+000 to 6+400, demo)' },
      { label: 'Carriageway', value: '4-lane divided bituminous concrete (demo)' },
      { label: 'Pavement structure', value: 'Dense bituminous macadam + BC wearing course (demo)' },
      { label: 'Traffic profile', value: 'Heavy commuter and freight corridor (demo assumption)' },
      { label: 'Drainage interface', value: 'Roadside lined storm drains with 4 cross-culverts (demo)' },
    ],
    parts: [
      { id: 'pavement', name: 'Pavement surface', material: 'Bituminous concrete', purpose: 'Provide a smooth, skid-resistant riding surface and seal out water.', watchFor: 'Alligator cracking, potholes, raveling, rutting, or edge distress.', checkedBy: 'Visual distress survey, roughness (IRI), and rut-depth gauge.', baselineObservation: 'Sample surface distress noted at chainage 2+300 in demo baseline.', scenarioObservation: 'Demo only: severe pothole cluster and surface rutting simulated at outer lane.', nextAction: 'Patch distressed bays and verify sub-base moisture.' },
      { id: 'subbase', name: 'Base & sub-base', material: 'Wet mix macadam / GSB', purpose: 'Distribute axle loads and prevent moisture-induced pumping.', watchFor: 'Pumping fines, localized settlement, or deflection spikes.', checkedBy: 'Falling weight deflectometer (FWD) or Benkelman beam deflection.', baselineObservation: 'Illustrative deflection within demo watch band.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Schedule deflection check before resurfacing.' },
      { id: 'shoulders', name: 'Shoulders & kerbs', material: 'Paved shoulder / concrete kerb', purpose: 'Provide lateral support to pavement edges and emergency pull-off.', watchFor: 'Edge drop-off, kerb displacement, or erosion.', checkedBy: 'Visual walkover and edge-drop measurement.', baselineObservation: 'No major edge drop recorded in demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Check shoulder grading during routine patrol.' },
      { id: 'markings', name: 'Markings & signage', material: 'Thermoplastic paint', purpose: 'Guide lane discipline and warn drivers at junctions.', watchFor: 'Faded lane lines, missing cat-eyes, or obscured signs.', checkedBy: 'Nighttime retro-reflectivity check and visual audit.', baselineObservation: 'Illustrative baseline; repainting due on junction approaches.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Include in quarterly road safety audit.' },
      { id: 'road-drainage', name: 'Roadside drains & culverts', material: 'RCC / masonry', purpose: 'Keep stormwater off the carriageway and protect the subgrade.', watchFor: 'Silted inlets, standing water, or blocked cross-culverts.', checkedBy: 'Visual inspection and pre-monsoon clearance check.', baselineObservation: 'Minor silt buildup noted near Km 4.1 in demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Clear inlet grates before monsoon.' },
    ],
    ndtExamples: [
      { partId: 'pavement', partName: 'Pavement surface', test: 'Roughness index (IRI)', reading: '3.6 m/km', meaning: 'Illustrative fair-to-watch riding quality; confirm with profilometer.', standard: 'IRC:SP:16', result: 'Watch', date: demoDate },
      { partId: 'pavement', partName: 'Pavement surface', test: 'Rut depth gauge', reading: '14 mm', meaning: 'Demo rutting reading in heavy-vehicle wheel path.', result: 'Watch', date: demoDate },
      { partId: 'subbase', partName: 'Base & sub-base', test: 'Benkelman beam deflection', reading: '1.15 mm', meaning: 'Illustrative characteristic deflection; compare with design threshold.', standard: 'IRC:81', result: 'Watch', date: demoDate },
      { partId: 'shoulders', partName: 'Shoulders & kerbs', test: 'Edge drop-off check', reading: '25 mm', meaning: 'Within demo tolerance; monitor after rain.', result: 'Pass', date: demoDate },
      { partId: 'markings', partName: 'Markings & signage', test: 'Retro-reflectivity check', reading: '140 mcd/m²/lx', meaning: 'Illustrative reading; repainting planned.', result: 'Watch', date: demoDate },
    ],
    normalRisk: { ndt: 35, visual: 55, traffic: 75, water: 45, age: 40 },
    scenarioRisk: { ndt: 75, visual: 80, traffic: 75, water: 45, age: 40 },
    scenarioPartId: 'pavement',
    scenarioName: 'Outer-lane pothole cluster',
    scenarioFinding: 'Demo only: pothole cluster and surface rutting simulated at outer lane.',
    scenarioTestLabel: 'Pavement distress check',
    scenarioReadingLabel: 'Rutting / pothole noted · demo',
    schedule: [
      { task: 'Weekly carriageway patrol', when: 'Weekly · demo plan', date: '18 Jan 2027' },
      { task: 'Pre-monsoon drain & pothole sweep', when: 'Before monsoon · demo plan', date: '20 Apr 2027' },
      { task: 'Roughness & deflection survey', when: 'Annual · demo plan', date: '18 Jan 2028' },
    ],
    milestones: [
      { date: 'Nov 2021', title: 'Sample resurfacing cycle (DEMO)' },
      { date: 'Dec 2026', title: 'Demo baseline condition review' },
    ],
  },
  {
    id: 'demo-road-ring',
    type: 'road',
    isDemoAsset: true,
    name: 'Ring Road Connector · Sector 09 (DEMO)',
    shortName: 'Ring Connector 09',
    route: 'Sample peri-urban connector · Surat Zone (DEMO)',
    coordinates: [21.1702, 72.8311],
    coordinatesNote: 'Sample demo road point',
    length: '4.1 km',
    primarySpecLabel: 'Surface & lanes',
    primarySpecValue: '4.1 km · 2-lane concrete',
    nextInspection: '02 Feb 2027',
    disclaimer: 'All road specifications, condition scores, and maintenance records on this asset are simulated DEMO data.',
    sources: [],
    facts: [
      { label: 'Asset class', value: 'DEMO peri-urban connector road' },
      { label: 'Length', value: '4.1 km (demo)' },
      { label: 'Carriageway', value: '2-lane rigid pavement (PQC, demo)' },
      { label: 'Joint spacing', value: '4.5 m transverse contraction joints (demo)' },
      { label: 'Traffic profile', value: 'Moderate mixed commercial traffic (demo assumption)' },
    ],
    parts: [
      { id: 'pavement', name: 'Concrete pavement slabs', material: 'Pavement quality concrete', purpose: 'Carry traffic loads across rigid jointed slabs.', watchFor: 'Corner cracks, joint spalling, or slab rocking.', checkedBy: 'Visual slab walkover and joint seal inspection.', baselineObservation: 'No structural slab cracking recorded in demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Monitor joint seals before monsoon.' },
      { id: 'subbase', name: 'Dry lean concrete sub-base', material: 'DLC', purpose: 'Provide uniform support under concrete slabs.', watchFor: 'Voiding at slab corners or water pumping.', checkedBy: 'Deflection check at slab edges.', baselineObservation: 'Illustrative clean baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Check corner deflection if pumping appears.' },
      { id: 'shoulders', name: 'Earthen & gravel shoulders', material: 'Compacted granular fill', purpose: 'Support road edge and allow safe vehicle pull-off.', watchFor: 'Washouts or rutting along pavement edge.', checkedBy: 'Visual inspection after rain.', baselineObservation: 'Demo only: minor shoulder washout simulated near Km 2.4.', scenarioObservation: 'Demo only: shoulder erosion noted after heavy rain.', nextAction: 'Regrade and compact granular shoulder.' },
      { id: 'markings', name: 'Markings & reflectors', material: 'Thermoplastic + studs', purpose: 'Maintain nighttime visibility along unlit stretches.', watchFor: 'Missing road studs or faded centreline.', checkedBy: 'Nighttime visibility check.', baselineObservation: 'Good visibility in demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Replace missing studs during routine patrol.' },
    ],
    ndtExamples: [
      { partId: 'pavement', partName: 'Concrete pavement slabs', test: 'Rebound hammer', reading: '36', meaning: 'Illustrative surface hardness on PQC slab.', standard: 'IS 13311 Part 2', result: 'Pass', date: demoDate },
      { partId: 'pavement', partName: 'Concrete pavement slabs', test: 'Joint seal inspection', reading: 'Intact', meaning: 'Demo baseline; reseal any brittle joints.', result: 'Pass', date: demoDate },
      { partId: 'shoulders', partName: 'Earthen & gravel shoulders', test: 'Edge drop-off check', reading: '15 mm', meaning: 'Within demo tolerance.', result: 'Pass', date: demoDate },
    ],
    normalRisk: { ndt: 15, visual: 25, traffic: 45, water: 25, age: 20 },
    scenarioRisk: { ndt: 50, visual: 65, traffic: 45, water: 25, age: 20 },
    scenarioPartId: 'shoulders',
    scenarioName: 'Shoulder washout',
    scenarioFinding: 'Demo only: shoulder erosion simulated near Km 2.4.',
    scenarioTestLabel: 'Shoulder edge check',
    scenarioReadingLabel: 'Erosion noted · demo',
    schedule: [
      { task: 'Routine carriageway patrol', when: 'Bi-weekly · demo plan', date: '02 Feb 2027' },
      { task: 'Joint resealing check', when: 'Pre-monsoon · demo plan', date: '10 May 2027' },
    ],
    milestones: [
      { date: 'Mar 2023', title: 'Sample rigid pavement opening (DEMO)' },
    ],
  },
  {
    id: 'demo-drain-north',
    type: 'drainage',
    isDemoAsset: true,
    name: 'North Basin Stormwater Drain · Reach 12 (DEMO)',
    shortName: 'North Drain 12',
    route: 'Sample stormwater channel · Thane Creek Basin (DEMO)',
    coordinates: [19.2183, 72.9781],
    coordinatesNote: 'Sample demo drain point',
    length: '3.2 km',
    primarySpecLabel: 'Channel & capacity',
    primarySpecValue: '3.2 km · trapezoidal RCC',
    nextInspection: '10 Jan 2027',
    disclaimer: 'All drainage dimensions, flow checks, and maintenance records on this asset are simulated DEMO data.',
    sources: [],
    facts: [
      { label: 'Asset class', value: 'DEMO primary stormwater drain' },
      { label: 'Length', value: '3.2 km open + box-culvert reach (demo)' },
      { label: 'Cross-section', value: 'Trapezoidal RCC lined channel, 4.5 m bed width (demo)' },
      { label: 'Catchment', value: 'Mixed urban residential and industrial basin (demo)' },
      { label: 'Outfall', value: 'Tidal creek outfall with flap gate (demo)' },
    ],
    parts: [
      { id: 'channel-lining', name: 'Channel bed & side lining', material: 'Reinforced concrete', purpose: 'Convey stormwater without scouring banks.', watchFor: 'Spalling, joint separation, bank undercutting, or settlement.', checkedBy: 'Visual walkover, crack mapping, and invert level check.', baselineObservation: 'Minor joint opening noted at Reach 12B in demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Seal open construction joints before monsoon.' },
      { id: 'silt-trap', name: 'Silt traps & screens', material: 'RCC chamber / steel screen', purpose: 'Capture sediment and floating solid waste before culverts.', watchFor: 'Silt depth > 30% of chamber, clogged bar screens, or odour.', checkedBy: 'Silt-depth sounding rod and visual screen check.', baselineObservation: 'Demo baseline shows elevated silt accumulation.', scenarioObservation: 'Demo only: severe blockage and debris accumulation simulated at north culvert.', nextAction: 'Schedule mechanical desilting and debris removal.' },
      { id: 'inlet-culverts', name: 'Box culverts & inlets', material: 'Precast RCC box', purpose: 'Pass stormwater beneath road crossings.', watchFor: 'Obstruction at headwall, wing-wall cracks, or surcharge.', checkedBy: 'Visual inspection and post-rain watermark check.', baselineObservation: 'Flow restricted at northern road crossing in demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Verify clear hydraulic opening.' },
      { id: 'outfall-gate', name: 'Outfall & flap gate', material: 'Galvanized steel / RCC', purpose: 'Discharge basin flow while preventing tidal backflow.', watchFor: 'Jammed hinges, corrosion, or sediment bar at apron.', checkedBy: 'Gate actuation test and apron inspection.', baselineObservation: 'Gate hinges lubricated in last demo cycle.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Test flap gate movement monthly.' },
    ],
    ndtExamples: [
      { partId: 'silt-trap', partName: 'Silt traps & screens', test: 'Silt depth sounding', reading: '42% full', meaning: 'Illustrative reading above 30% desilting trigger.', result: 'Watch', date: demoDate },
      { partId: 'channel-lining', partName: 'Channel bed & side lining', test: 'Invert level & slope check', reading: '1:850', meaning: 'Matches demo design gradient; no reverse slope.', result: 'Pass', date: demoDate },
      { partId: 'inlet-culverts', partName: 'Box culverts & inlets', test: 'Hydraulic clearance check', reading: '65% clear', meaning: 'Partial debris obstruction simulated; clear before rain.', result: 'Watch', date: demoDate },
      { partId: 'outfall-gate', partName: 'Outfall & flap gate', test: 'Gate actuation check', reading: 'Opens freely', meaning: 'Illustrative baseline check.', result: 'Pass', date: demoDate },
    ],
    normalRisk: { ndt: 60, visual: 70, traffic: 30, water: 85, age: 65 },
    scenarioRisk: { ndt: 80, visual: 85, traffic: 30, water: 95, age: 65 },
    scenarioPartId: 'silt-trap',
    scenarioName: 'Culvert debris blockage',
    scenarioFinding: 'Demo only: heavy debris and silt blockage simulated at the north culvert.',
    scenarioTestLabel: 'Flow & blockage check',
    scenarioReadingLabel: 'Obstruction noted · demo',
    schedule: [
      { task: 'Desilting & screen clearance', when: 'Monthly · demo plan', date: '10 Jan 2027' },
      { task: 'Pre-monsoon full reach audit', when: 'Before monsoon · demo plan', date: '01 May 2027' },
      { task: 'Post-monsoon structural check', when: 'After monsoon · demo plan', date: '20 Oct 2027' },
    ],
    milestones: [
      { date: 'May 2025', title: 'Sample pre-monsoon desilting (DEMO)' },
      { date: 'Nov 2026', title: 'Demo basin capacity review' },
    ],
  },
  {
    id: 'demo-drain-west',
    type: 'drainage',
    isDemoAsset: true,
    name: 'West Coastal Outfall · Reach 06 (DEMO)',
    shortName: 'West Outfall 06',
    route: 'Sample tidal outfall · Bharuch Zone (DEMO)',
    coordinates: [21.7051, 72.9959],
    coordinatesNote: 'Sample demo drain point',
    length: '1.8 km',
    primarySpecLabel: 'Channel & capacity',
    primarySpecValue: '1.8 km · twin RCC box',
    nextInspection: '20 Feb 2027',
    disclaimer: 'All drainage dimensions, flow checks, and maintenance records on this asset are simulated DEMO data.',
    sources: [],
    facts: [
      { label: 'Asset class', value: 'DEMO coastal stormwater outfall' },
      { label: 'Length', value: '1.8 km twin-cell box + lined approach (demo)' },
      { label: 'Structure', value: 'Twin 2.4 m × 2.0 m RCC box drain (demo)' },
      { label: 'Exposure', value: 'Brackish / tidal outfall zone (demo)' },
    ],
    parts: [
      { id: 'channel-lining', name: 'Twin box barrel', material: 'Sulfate-resistant concrete', purpose: 'Carry peak storm discharge safely under coastal roads.', watchFor: 'Chloride corrosion, cover spalling, or joint leakage.', checkedBy: 'Visual inspection and concrete cover / half-cell check.', baselineObservation: 'No structural defect recorded in demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Include in annual coastal durability check.' },
      { id: 'outfall-gate', name: 'Tidal outfall apron', material: 'Stone pitching & RCC', purpose: 'Dissipate exit velocity and prevent scour at the creek.', watchFor: 'Apron scour, displaced pitching, or silt bar.', checkedBy: 'Low-tide visual inspection.', baselineObservation: 'Apron intact in demo baseline.', scenarioObservation: 'Demo only: minor apron scour simulated at low-tide toe.', nextAction: 'Inspect apron pitching at next low tide.' },
      { id: 'silt-trap', name: 'Approach trash rack', material: 'Coated steel', purpose: 'Prevent large debris from entering the twin box.', watchFor: 'Debris buildup or coating corrosion.', checkedBy: 'Visual check and manual clearing.', baselineObservation: 'Clean in demo baseline.', scenarioObservation: 'No demo finding assigned to this part.', nextAction: 'Clear after storm events.' },
    ],
    ndtExamples: [
      { partId: 'channel-lining', partName: 'Twin box barrel', test: 'Cover meter', reading: '45 mm', meaning: 'Illustrative coastal concrete cover reading.', result: 'Pass', date: demoDate },
      { partId: 'outfall-gate', partName: 'Tidal outfall apron', test: 'Low-tide apron check', reading: 'No scour reported', meaning: 'Illustrative baseline at low tide.', result: 'Pass', date: demoDate },
      { partId: 'silt-trap', partName: 'Approach trash rack', test: 'Screen clearance', reading: '90% clear', meaning: 'Within normal demo operating range.', result: 'Pass', date: demoDate },
    ],
    normalRisk: { ndt: 25, visual: 30, traffic: 20, water: 60, age: 30 },
    scenarioRisk: { ndt: 55, visual: 65, traffic: 20, water: 75, age: 30 },
    scenarioPartId: 'outfall-gate',
    scenarioName: 'Outfall apron scour',
    scenarioFinding: 'Demo only: minor toe scour simulated at the tidal outfall apron.',
    scenarioTestLabel: 'Outfall scour check',
    scenarioReadingLabel: 'Toe scour noted · demo',
    schedule: [
      { task: 'Low-tide outfall check', when: 'Quarterly · demo plan', date: '20 Feb 2027' },
      { task: 'Pre-monsoon barrel & rack check', when: 'Before monsoon · demo plan', date: '15 May 2027' },
    ],
    milestones: [
      { date: 'Jun 2024', title: 'Sample outfall commissioning (DEMO)' },
    ],
  },
];

export const bridges = assets.filter((asset) => asset.type === 'bridge');

export function getAsset(assetId: AssetId): AssetDefinition {
  const found = assets.find((asset) => asset.id === assetId);
  if (!found) throw new RangeError(`Unknown asset id: ${assetId}`);
  return found;
}

export function getAssetPart(asset: AssetDefinition, partId: string): AssetPart {
  const found = asset.parts.find((part) => part.id === partId);
  if (!found) throw new RangeError(`Unknown part "${partId}" for ${asset.shortName}.`);
  return found;
}

export function getRiskFactors(profile: RiskProfile, assetType: AssetType = 'bridge'): BridgeRiskInput[] {
  if (assetType === 'road') {
    return [
      { label: 'Pavement & surface tests', weight: 40, risk: profile.ndt, reason: 'Demo surface/deflection input; requires a qualified survey.' },
      { label: 'Visual surface condition', weight: 25, risk: profile.visual, reason: 'Demo visual judgement; no actual defect is asserted.' },
      { label: 'Traffic and axle load', weight: 15, risk: profile.traffic, reason: 'Illustrative traffic exposure input.' },
      { label: 'Drainage and moisture exposure', weight: 10, risk: profile.water, reason: 'Illustrative moisture exposure input; live weather does not alter this score.' },
      { label: 'Age and resurfacing history', weight: 10, risk: profile.age, reason: 'Illustrative age / resurfacing-history input.' },
    ];
  }
  if (assetType === 'drainage') {
    return [
      { label: 'Flow & structural checks', weight: 40, risk: profile.ndt, reason: 'Demo hydraulic/structural input; requires a qualified inspection.' },
      { label: 'Visual lining & blockage condition', weight: 25, risk: profile.visual, reason: 'Demo visual judgement; no actual defect is asserted.' },
      { label: 'Catchment & surcharge load', weight: 15, risk: profile.traffic, reason: 'Illustrative catchment load input.' },
      { label: 'Monsoon & tidal exposure', weight: 10, risk: profile.water, reason: 'Illustrative water exposure input; live weather does not alter this score.' },
      { label: 'Age and desilting history', weight: 10, risk: profile.age, reason: 'Illustrative age / desilting-history input.' },
    ];
  }
  return [
    { label: 'NDT results', weight: 40, risk: profile.ndt, reason: 'Demo test evidence; requires a qualified inspection.' },
    { label: 'Visual condition', weight: 25, risk: profile.visual, reason: 'Demo visual judgement; no actual defect is asserted.' },
    { label: 'Traffic and heavy vehicles', weight: 15, risk: profile.traffic, reason: 'Illustrative traffic exposure input.' },
    { label: 'Water and weather exposure', weight: 10, risk: profile.water, reason: 'Illustrative water exposure input; live weather does not alter this score.' },
    { label: 'Age and repair history', weight: 10, risk: profile.age, reason: 'Illustrative age / repair-history input.' },
  ];
}
