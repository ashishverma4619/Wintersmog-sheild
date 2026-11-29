export type LocationType =
  | 'main_road_apartment'
  | 'inner_residential_lane'
  | 'suburban_independent'
  | 'industrial_construction_belt'
  | 'highrise_upper_floor';

export type PurifierSetup =
  | 'hepa_purifier'
  | 'no_purifier_basic'
  | 'diy_boxfan'
  | 'whole_house_central';

export type GoalMode = 'routine' | 'iaq_lab' | 'sustainable_swaps';

export type ScenarioId = 'scenarioA' | 'scenarioB' | 'scenarioC';

export type EngineMode = 'rule_engine' | 'gemini_live';

export type ActiveView = 'shield' | 'engine';

export type BadgeColor = 'rose' | 'amber' | 'emerald' | 'cyan' | 'indigo';

export interface HouseholdProfiles {
  kids: boolean;
  seniors: boolean;
  asthma: boolean;
  commuter: boolean;
  rwa: boolean;
  pets: boolean;
}

export interface SmogContext {
  aqi: number;
  location: LocationType;
  setup: PurifierSetup;
  mode: GoalMode;
  profiles: HouseholdProfiles;
}

export interface ActionStep {
  id: string;
  time: string;
  badge: string;
  badgeColor: BadgeColor;
  title: string;
  description: string;
  keyTactic: string;
}

export interface ImpactLedgerItem {
  action: string;
  category: string;
  exposure: string;
  community: string;
}

export interface PlanMetrics {
  exposureCut: string;
  indoorRedux: string;
  communityDelta: string;
  ventilationWindow: string;
}

export interface ReasoningAudit {
  summary: string;
  personalDoseGuard: string;
  sourceQuarantine: string;
}

export interface ActionPlan {
  title: string;
  subtitle: string;
  sourceLabel: string;
  metrics: PlanMetrics;
  actions: ActionStep[];
  ledger: ImpactLedgerItem[];
  reasoning: ReasoningAudit;
}

export interface PresetScenario {
  id: ScenarioId;
  shortLabel: string;
  badgeLabel: string;
  aqi: number;
  title: string;
  description: string;
  accent: 'rose' | 'amber' | 'indigo';
  context: SmogContext;
}

export type WeatherUnitSystem = 'METRIC' | 'IMPERIAL';

export interface WeatherSummaryData {
  locationName: string;
  formattedAddress: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  temperature: {
    degrees: number;
    unit: 'CELSIUS' | 'FAHRENHEIT';
  };
  feelsLike: {
    degrees: number;
    unit: 'CELSIUS' | 'FAHRENHEIT';
  } | null;
  relativeHumidity: number;
  conditionText: string;
  conditionType: string;
  iconUrl: string | null;
  windSpeed: {
    value: number;
    unit: string;
  } | null;
  currentTime: string | null;
  isDaytime: boolean | null;
}
