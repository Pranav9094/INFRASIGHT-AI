import type { BridgeRiskInput } from '../domain/bridgeRisk';

export type BridgeId = 'atal-setu' | 'sudarshan-setu';

export type RiskProfile = {
  ndt: number;
  visual: number;
  traffic: number;
  water: number;
  age: number;
};

export interface BridgeSource {
  id: string;
  title: string;
  url: string;
  type: 'Public reference' | 'Secondary report';
}

export interface BridgePart {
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

export interface BridgeFact {
  label: string;
  value: string;
  sourceId: string;
  note?: string;
}

export interface NdtExample {
  partId: string;
  partName: string;
  test: string;
  reading: string;
  meaning: string;
  standard?: string;
  result: 'Pass' | 'Watch' | 'Act';
  date: string;
}

export interface BridgeDefinition {
  id: BridgeId;
  name: string;
  shortName: string;
  route: string;
  coordinates: [number, number];
  coordinatesNote?: string;
  length: string;
  nextInspection: string;
  sources: BridgeSource[];
  facts: BridgeFact[];
  parts: BridgePart[];
  ndtExamples: NdtExample[];
  normalRisk: RiskProfile;
  scenarioRisk: RiskProfile;
  scenarioPartId: string;
  scenarioName: string;
  scenarioFinding: string;
  schedule: { task: string; when: string; date: string }[];
  milestones: { date: string; title: string; sourceId: string }[];
}

function makeRiskFactors(profile: RiskProfile): BridgeRiskInput[] {
  return [
    { label: 'NDT results', weight: 40, risk: profile.ndt, reason: 'Demo test evidence; requires a qualified inspection.' },
    { label: 'Visual condition', weight: 25, risk: profile.visual, reason: 'Demo visual judgement; no actual defect is asserted.' },
    { label: 'Traffic and heavy vehicles', weight: 15, risk: profile.traffic, reason: 'Illustrative traffic exposure input.' },
    { label: 'Water and weather exposure', weight: 10, risk: profile.water, reason: 'Illustrative water exposure input; live weather does not alter this score.' },
    { label: 'Age and repair history', weight: 10, risk: profile.age, reason: 'Illustrative age / repair-history input.' },
  ];
}

const demoDate = '18 Dec 2026';

export const bridges: BridgeDefinition[] = [
  {
    id: 'atal-setu',
    name: 'Atal Bihari Vajpayee Sewri–Nhava Sheva Atal Setu',
    shortName: 'Atal Setu',
    route: 'Sewri, Mumbai → Chirle, near Nhava Sheva',
    coordinates: [18.98, 72.95],
    coordinatesNote: 'Approximate weather point',
    length: '21.8 km',
    nextInspection: '12 Jan 2027',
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
    name: 'Sudarshan Setu (Okha–Beyt Dwarka Signature Bridge)',
    shortName: 'Sudarshan Setu',
    route: 'Okha to Beyt Dwarka, Gujarat · Gulf of Kutch',
    coordinates: [22.4519, 69.0847],
    length: '2,320 m',
    nextInspection: '25 Feb 2027',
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
];

export function getBridge(bridgeId: BridgeId): BridgeDefinition {
  const found = bridges.find((bridge) => bridge.id === bridgeId);
  if (!found) throw new RangeError(`Unknown bridge id: ${bridgeId}`);
  return found;
}

export function getBridgePart(bridge: BridgeDefinition, partId: string): BridgePart {
  const found = bridge.parts.find((part) => part.id === partId);
  if (!found) throw new RangeError(`Unknown part "${partId}" for ${bridge.shortName}.`);
  return found;
}

export function getRiskFactors(profile: RiskProfile): BridgeRiskInput[] {
  return makeRiskFactors(profile);
}
