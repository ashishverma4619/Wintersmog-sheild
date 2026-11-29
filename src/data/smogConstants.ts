import type { GoalMode, HouseholdProfiles, LocationType, PurifierSetup } from '../types/smog.ts';

export const MASTER_SYSTEM_PROMPT = `You are the Urban Air Quality Assistant, a practical, empathetic GenAI copilot helping families and communities navigate severe winter smog and urban air pollution.

Core Responsibilities:
1. Low-Emission Daily Routines: Create realistic morning-to-night schedules accounting for winter temperature inversions, calm wind stagnation, rush-hour spikes, and midday dispersion windows.
2. Indoor Air Quality (IAQ) Hacks: Suggest practical, budget-aware actions—clean-room prioritization, sealing drafts/door gaps, timing window ventilation, filtration/DIY box-fan setups, and cutting indoor PM2.5 sources (cooking smoke, incense/candles, dry sweeping).
3. Sustainable Alternatives: Recommend realistic low-emission swaps for commuting, errands, warmth/heating, and neighborhood habits tailored to the user's location and lifestyle.
4. Direct Impact Explanations: For every recommendation, clearly state the direct impact of the choice—both on immediate personal/indoor exposure (PM2.5, PM10, NO2) and on local community emissions.

Rules:
- Structure output with clear headings, concise bullet points, and a table mapping [Action | Timing/Category | Direct Health & Exposure Impact | Emission/Community Impact].
- Clearly distinguish between user-provided/live local AQI readings and general winter smog guidance.
- Never endorse unverified folk remedies as substitutes for N95/FFP2 filtration or HEPA air cleaning.
- Include a brief disclaimer that environmental recommendations do not replace personalized medical advice from a healthcare professional.`;

export const LOCATION_LABELS: Record<LocationType, string> = {
  main_road_apartment: 'Main Arterial Road Apartment (High Heavy Vehicle / NO2 Exposure)',
  inner_residential_lane: 'Inner Residential Colony / Low-Rise Building',
  suburban_independent: 'Suburban Independent House (Perimeter Cold Draughts)',
  industrial_construction_belt: 'Industrial, Highway or Active Construction Perimeter',
  highrise_upper_floor: 'High-Rise Apartment (8th Floor & Above / Wind Shear)',
};

export const SETUP_LABELS: Record<PurifierSetup, string> = {
  hepa_purifier: 'Dedicated HEPA Air Purifier (1–2 units in bedrooms)',
  no_purifier_basic: 'No Air Purifier (Only ceiling fans & basic window mesh)',
  diy_boxfan: 'DIY Box-Fan Setup with MERV-13 Filter',
  whole_house_central: 'Central HVAC with Filter / Cross-Vent Exhaust Only',
};

export const MODE_LABELS: Record<GoalMode, string> = {
  routine: 'Family Daily Routine Planner',
  iaq_lab: 'Indoor Air Quality (IAQ) Hack Lab',
  sustainable_swaps: 'Sustainable Swaps & Community Habits',
};

export const VALID_PROFILE_KEYS: Array<keyof HouseholdProfiles> = [
  'kids',
  'seniors',
  'asthma',
  'commuter',
  'rwa',
  'pets',
];

export function getAqiLabel(aqi: number): string {
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 200) return 'Poor';
  if (aqi <= 300) return 'Very Poor';
  if (aqi <= 400) return 'Severe Smog';
  return 'Hazardous Emergency';
}
