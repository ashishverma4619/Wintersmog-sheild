import type {
  ActionPlan,
  LocationType,
  PresetScenario,
  PurifierSetup,
  SmogContext,
} from '../types/smog';

export const MASTER_SYSTEM_PROMPT = `You are the Urban Air Quality Assistant, a practical, empathetic GenAI copilot helping families and communities navigate severe winter smog and urban air pollution.

Core Responsibilities:
1. Low-Emission Daily Routines: Create realistic morning-to-night schedules accounting for winter temperature inversions, calm wind stagnation, rush-hour spikes, and midday dispersion windows.
2. Indoor Air Quality (IAQ) Hacks: Suggest practical, budget-aware actions—clean-room prioritization, sealing drafts/door gaps, timing window ventilation, filtration/DIY box-fan setups, and cutting indoor PM2.5 sources (cooking smoke, incense/candles, dry sweeping).
3. Sustainable Alternatives: Recommend realistic low-emission swaps for commuting, errands, warmth/heating, and neighborhood habits tailored to the user's location and lifestyle.
4. Direct Impact Explanations: For every recommendation, clearly state the direct impact of the choice—both on immediate personal/indoor exposure (PM2.5, PM10, NO2) and on local community emissions.

Rules:
- Structure output with clear headings, concise bullet points, and a table mapping [Action | Timing/Category | Direct Health & Exposure Impact | Emission/Community Impact].
- Clearly distinguish between user-provided/live local AQI readings and general winter smog guidance.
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

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'scenarioA',
    shortLabel: 'Scenario A: Morning Inversion',
    badgeLabel: 'AQI 385',
    aqi: 385,
    title: 'Family with School Child & Senior',
    description:
      'Main road apartment facing morning ground inversion, school transit dilemma & senior morning walk safety.',
    accent: 'rose',
    context: {
      aqi: 385,
      location: 'main_road_apartment',
      setup: 'hepa_purifier',
      mode: 'routine',
      profiles: {
        kids: true,
        seniors: true,
        asthma: true,
        commuter: false,
        rwa: false,
        pets: false,
      },
    },
  },
  {
    id: 'scenarioB',
    shortLabel: 'Scenario B: Evening Rush Hour',
    badgeLabel: 'AQI 290',
    aqi: 290,
    title: 'Working Commuter in Dense Complex',
    description:
      'Dense apartment without a HEPA purifier, rush hour traffic stagnation, elevated NO2 & cooking smoke exposure.',
    accent: 'amber',
    context: {
      aqi: 290,
      location: 'inner_residential_lane',
      setup: 'no_purifier_basic',
      mode: 'iaq_lab',
      profiles: {
        kids: false,
        seniors: false,
        asthma: false,
        commuter: true,
        rwa: false,
        pets: false,
      },
    },
  },
  {
    id: 'scenarioC',
    shortLabel: 'Scenario C: Community & RWA Action',
    badgeLabel: 'AQI 340',
    aqi: 340,
    title: 'Neighborhood Association Action Plan',
    description:
      'Tackling neighborhood biomass/leaf burning, school gate car idling, community compost & shared indoor clean rooms.',
    accent: 'indigo',
    context: {
      aqi: 340,
      location: 'suburban_independent',
      setup: 'diy_boxfan',
      mode: 'sustainable_swaps',
      profiles: {
        kids: true,
        seniors: true,
        asthma: false,
        commuter: false,
        rwa: true,
        pets: true,
      },
    },
  },
];

export interface AqiCategory {
  label: string;
  shortLabel: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
  dotColor: string;
}

export function getAqiCategory(val: number): AqiCategory {
  if (val <= 100) {
    return {
      label: 'Moderate',
      shortLabel: 'Moderate',
      textColor: 'text-amber-800',
      bgColor: 'bg-amber-100',
      borderColor: 'border-amber-200',
      dotColor: 'bg-amber-500',
    };
  }
  if (val <= 200) {
    return {
      label: 'Poor',
      shortLabel: 'Poor',
      textColor: 'text-orange-800',
      bgColor: 'bg-orange-100',
      borderColor: 'border-orange-200',
      dotColor: 'bg-orange-500',
    };
  }
  if (val <= 300) {
    return {
      label: 'Very Poor',
      shortLabel: 'V. Poor',
      textColor: 'text-rose-800',
      bgColor: 'bg-rose-100',
      borderColor: 'border-rose-200',
      dotColor: 'bg-rose-500',
    };
  }
  if (val <= 400) {
    return {
      label: 'Severe Smog',
      shortLabel: 'Severe',
      textColor: 'text-rose-900',
      bgColor: 'bg-rose-100',
      borderColor: 'border-rose-300',
      dotColor: 'bg-rose-600',
    };
  }
  return {
    label: 'Hazardous Emergency',
    shortLabel: 'Hazardous',
    textColor: 'text-purple-900',
    bgColor: 'bg-purple-100',
    borderColor: 'border-purple-300',
    dotColor: 'bg-purple-600',
  };
}

export function generateSimulatedPlan(ctx: SmogContext): ActionPlan {
  const isSevere = ctx.aqi >= 300;
  const hasKids = ctx.profiles.kids;
  const hasSeniors = ctx.profiles.seniors;
  const hasAsthma = ctx.profiles.asthma;
  const hasCommuter = ctx.profiles.commuter;
  const hasRWA = ctx.profiles.rwa;
  const hasPets = ctx.profiles.pets;
  const hasPurifier =
    ctx.setup === 'hepa_purifier' ||
    ctx.setup === 'diy_boxfan' ||
    ctx.setup === 'whole_house_central';
  const isMainRoad =
    ctx.location === 'main_road_apartment' ||
    ctx.location === 'industrial_construction_belt';
  const isHighRise = ctx.location === 'highrise_upper_floor';

  const cat = getAqiCategory(ctx.aqi);

  const metrics = {
    exposureCut: isSevere ? '-70% to -78%' : ctx.aqi >= 200 ? '-55% to -65%' : '-40% to -52%',
    indoorRedux:
      ctx.setup === 'hepa_purifier'
        ? '-65% PM2.5 (Clean Room)'
        : ctx.setup === 'diy_boxfan'
        ? '-58% PM2.5 (DIY MERV-13)'
        : '-45% PM2.5 (Sealed Chamber)',
    communityDelta: hasRWA ? 'High Neighborhood Impact' : 'Significant Trip Avoidance',
    ventilationWindow: isSevere ? '1:00 PM – 3:30 PM' : '12:30 PM – 4:00 PM',
  };

  if (ctx.mode === 'routine') {
    const morningVulnerableNotes = [
      hasSeniors ? 'Elderly morning walks must be strictly relocated indoors or rescheduled to afternoon.' : '',
      hasKids ? 'School children must wear certified N95 masks before stepping onto arterial transit corridors.' : '',
      hasCommuter ? 'Pre-cool or set vehicle cabin HVAC to internal recirculation before entering main corridors.' : '',
      hasPets ? 'Shorten morning pet relief walks to under 5 minutes and wipe paws with a damp cloth on return.' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return {
      title: `Winter Smog Routine Planner (AQI ${ctx.aqi} — ${cat.label})`,
      subtitle:
        'Synchronized to cold inversion cycles, midday boundary mixing, and vulnerable household protection.',
      sourceLabel: 'Rule-Engine Tailored',
      metrics,
      actions: [
        {
          id: 'routine-1',
          time: '06:30 AM – 09:30 AM',
          badge: 'Morning Inversion Spike',
          badgeColor: 'rose',
          title: 'Strict Indoor Clean-Room Sanctuary & Commute Deferral',
          description: `Ground-level thermal boundary layer traps vehicle exhaust & particulate matter near the surface. ${
            morningVulnerableNotes || 'Outdoor running or heavy cardio must be strictly skipped.'
          }`,
          keyTactic: isMainRoad
            ? 'Keep arterial-facing windows hermetically latched; operate air purifier on high speed in the primary bedroom.'
            : isHighRise
            ? 'Seal balcony sliding door tracks with foam tape against high-altitude wind shear haze.'
            : 'Dampen settled micro-dust with wet microfiber mops—never dry broom.',
        },
        {
          id: 'routine-2',
          time: '12:45 PM – 03:30 PM',
          badge: 'Solar Dispersion Window',
          badgeColor: 'emerald',
          title: 'Timed Cross-Purge & Low-Emission Errands Window',
          description:
            'Solar ground warming breaks the inversion blanket, lifting the planetary boundary layer and dispersing trapped PM2.5/NO2 to daily lows.',
          keyTactic:
            'Open screened leeward windows for 20 minutes for CO2 flushing, then re-seal. Batch necessary grocery runs or outdoor errands now.',
        },
        {
          id: 'routine-3',
          time: '05:30 PM – 08:30 PM',
          badge: 'Evening Traffic Stagnation',
          badgeColor: 'amber',
          title: 'Evening Traffic Ingress Defense & Clean Cooking Protocol',
          description:
            'Cooling twilight re-condenses the inversion lid just as commuter traffic peaks. Avoid high-heat frying or dry spice tempering without range hoods.',
          keyTactic:
            'Isolate kitchen doors, turn on exhaust hood 3 mins before burner ignition, and keep living room circulators aimed away from exterior doors.',
        },
        {
          id: 'routine-4',
          time: '09:30 PM – 07:00 AM',
          badge: 'Overnight Sanctuary Mode',
          badgeColor: 'indigo',
          title: 'Sleep Chamber Isolation & Nighttime Recovery',
          description: `Human respiration over 8 hours in poor IAQ drives chronic airway inflammation. ${
            hasAsthma
              ? 'Keep emergency bronchodilator inhalers bedside with calibrated indoor humidity at 40–50%.'
              : 'Place a damp rolled towel at bedroom threshold door bottoms.'
          }`,
          keyTactic: hasPurifier
            ? 'Run filtration unit in whisper/sleep mode positioned 2 feet off floor at head-level draft angle.'
            : 'Cluster sleeping quarters in the most interior, window-insulated room with sealed door thresholds.',
        },
      ],
      ledger: [
        {
          action: 'Reschedule morning outdoor walks & mask transit with certified N95',
          category: 'Routine (Morning)',
          exposure: `Prevents high-volume inhalation of raw PM2.5 (${ctx.aqi > 300 ? '300+' : '200+'} µg/m³) and traffic NO2 at peak inversion`,
          community: 'Minimizes cold-start idle tailpipe emissions in congested residential lanes',
        },
        {
          action: 'Timed 20-min window aeration between 1:00 PM – 3:00 PM only',
          category: 'IAQ Protocol',
          exposure: 'Flushes accumulated indoor CO2 (<800 ppm) and VOCs without letting morning/evening soot infiltrate',
          community: 'Reduces peak-hour electricity demand on continuous whole-house HVAC',
        },
        {
          action: 'Wet-mopping with microfiber instead of dry broom sweeping',
          category: 'Indoor Hack',
          exposure: 'Stops resuspension of settled toxic PM10 and heavy silica particles into breathing heights',
          community: 'Eliminates dust plumes into apartment stairwells and shared corridors',
        },
        {
          action: 'Batch errands into single mid-afternoon transit or carpool',
          category: 'Sustainable Swap',
          exposure: 'Reduces personal commuter dose by ~40% compared to sitting in 6:30 PM gridlock traffic',
          community: 'Cuts cold-engine carbon monoxide and particulate discharge by ~3.2 kg CO2e/trip',
        },
      ],
      reasoning: {
        summary: `Synthesized using winter meteorological inversion modeling for user-reported AQI ${ctx.aqi} (${cat.label}): cold dense surface layers (0–100m) trap particulate plumes between 06:30–10:30 AM and 05:30–09:30 PM.`,
        personalDoseGuard:
          'Certified N95/FFP2 respirators with airtight nose bridge seal cut inhaled PM2.5 by ~95% during unavoidable transit.',
        sourceQuarantine:
          'Banning unvented high-heat frying and dry brooming eliminates the two largest indoor particulate spikes.',
      },
    };
  }

  if (ctx.mode === 'iaq_lab') {
    return {
      title: `Indoor Air Quality (IAQ) Hack Lab — Room-by-Room Defense`,
      subtitle: `Budget-tiered physical interventions calibrated for AQI ${ctx.aqi} to slash indoor particle infiltration.`,
      sourceLabel: 'Rule-Engine Tailored',
      metrics,
      actions: [
        {
          id: 'iaq-1',
          time: 'Zone 1: Master Clean Room',
          badge: 'Primary Sanctuary',
          badgeColor: 'emerald',
          title: 'Single-Chamber Particle Quarantine Setup',
          description:
            'When whole-house filtration is cost-prohibitive, concentrate clean-air capacity into one sealed interior bedroom where occupants spend 8+ hours.',
          keyTactic: hasPurifier
            ? 'Position HEPA/filtered unit 2 feet off floor away from walls for unobstructed laminar airflow.'
            : 'Construct a DIY Corsi-Rosenthal Box using a 20-inch box fan and MERV-13 furnace filter at 1/5th commercial purifier cost.',
        },
        {
          id: 'iaq-2',
          time: 'Zone 2: Windows, Balconies & Thresholds',
          badge: 'Infiltration Sealing',
          badgeColor: 'amber',
          title: 'Zero-Cost & Low-Cost Draft Exclusion Hacks',
          description:
            'Up to 60% of indoor PM2.5 in non-airtight homes enters via door undersides, sliding window tracks, and AC drain sleeves.',
          keyTactic:
            'Apply $3 adhesive foam weatherstripping along door perimeters; place rolled damp towels at hallway door thresholds.',
        },
        {
          id: 'iaq-3',
          time: 'Zone 3: Kitchen & Wet Areas',
          badge: 'Source Elimination',
          badgeColor: 'rose',
          title: 'Zero-Combustion Cooking & Smoke Evacuation',
          description:
            'Cooking oil smoking points (>200°C) and open gas flames cause indoor PM2.5 spikes exceeding 500 µg/m³ in minutes inside dense apartments.',
          keyTactic:
            'Keep kitchen door closed during cooking, cover frying pans with lids, and ban all indoor incense sticks and paraffin candles.',
        },
        {
          id: 'iaq-4',
          time: 'Zone 4: Dust Control & Humidity',
          badge: 'Moisture & Settling',
          badgeColor: 'indigo',
          title: 'Microfiber Wet-Mopping & 40–50% Humidity Control',
          description: `Dry brooms aerosolize settled micro-toxins into ${
            hasKids || hasPets ? "children's and pets' low breathing zones" : 'occupant breathing zones'
          }. Target 40%–50% relative indoor humidity.`,
          keyTactic:
            'Use a damp microfiber mop twice daily; mist balcony floors lightly with water before gentle clearing.',
        },
      ],
      ledger: [
        {
          action: 'Adhesive rubber/foam weatherstripping on main doors and sliding windows',
          category: 'Physical Sealing',
          exposure: 'Reduces outdoor PM2.5 infiltration rate from 0.7 ACH down to under 0.25 ACH',
          community: 'Saves 15–20% on room heater energy consumption through reduced thermal leakage',
        },
        {
          action: 'DIY Box-Fan + MERV-13 air cleaner (Clean Air Hack)',
          category: 'IAQ Filtration',
          exposure: 'Delivers Clean Air Delivery Rate (CADR) equivalent to a $300 purifier at 1/5th the cost',
          community: 'Accessible open-source IAQ solution for budget-constrained families and classrooms',
        },
        {
          action: 'Banning incense sticks & scented wax candles indoors',
          category: 'Source Removal',
          exposure: 'Eliminates benzene, formaldehyde, and secondary ultrafine aerosol spikes indoors',
          community: 'Reduces VOC accumulation in connected multi-family apartment corridors',
        },
        {
          action: 'Range hood exhaust run 2 mins before ignition and 5 mins after',
          category: 'Kitchen IAQ',
          exposure: 'Cuts ultra-fine particle (UFP) and NO2 dispersion into bedrooms by over 80%',
          community: 'Minimizes localized building riser exhaust contamination',
        },
      ],
      reasoning: {
        summary: `Prioritizes physical barrier sealing and indoor source removal for AQI ${ctx.aqi}, recognizing that unvented cooking and leaky window frames bypass basic ventilation habits.`,
        personalDoseGuard:
          'Concentrating filtration inside one sealed sleeping room lowers overnight cumulative PM2.5 dose by more than half.',
        sourceQuarantine:
          'Eliminating indoor combustion (frying smoke, incense, candles) prevents indoor air from becoming worse than outdoor smog.',
      },
    };
  }

  return {
    title: `Sustainable Alternatives & Community Smog Defense Matrix`,
    subtitle: `Collective neighborhood actions and personal habit swaps calibrated for AQI ${ctx.aqi}.`,
    sourceLabel: 'Rule-Engine Tailored',
    metrics,
    actions: [
      {
        id: 'swap-1',
        time: 'Commute & Transit',
        badge: 'Active Swap',
        badgeColor: 'cyan',
        title: 'Anti-Idling & Metro/Carpool Corridor Switch',
        description:
          'Cold-engine passenger cars emit up to 5x higher VOCs and carbon monoxide during the first 5 minutes of driving in winter chill.',
        keyTactic:
          'Enforce strict Zero-Idling outside school gates; switch solo car trips to electric metro/buses or carpools with cabin AC on recirculation.',
      },
      {
        id: 'swap-2',
        time: 'Domestic Heating & Warmth',
        badge: 'Zero-Emission Warmth',
        badgeColor: 'emerald',
        title: 'Electric Radiators & Warm Gear for Security Staff',
        description:
          'Biomass fires (dry leaves, scrap wood, trash) lit overnight emit carcinogenic PAHs and dense PM2.5 into ground-floor apartments.',
        keyTactic:
          'Equip guard kiosks with oil-filled electric radiators, electric blankets, and thermal jackets to replace open fire bins.',
      },
      {
        id: 'swap-3',
        time: 'RWA & Neighborhood Action',
        badge: 'Community Initiative',
        badgeColor: 'indigo',
        title: 'Zero-Burning Dry Leaf Composting & Dust Sprinkling',
        description:
          'Open leaf burning is a primary winter haze driver in residential colonies. Wet composting turns bio-waste into soil mulch without smoke.',
        keyTactic:
          'Designate society composting pens for dry leaves and mandate water-spraying on garden perimeters before 8:00 AM.',
      },
      {
        id: 'swap-4',
        time: 'Vulnerable Care Network',
        badge: 'Social Safety Net',
        badgeColor: 'rose',
        title: 'Clubhouse / Library Clean Air Respite Hub',
        description:
          'Domestic staff, outdoor workers, and vulnerable elders often lack home filtration. Shared community spaces bridge the gap.',
        keyTactic:
          'Run HEPA purifiers continuously in the neighborhood clubhouse or library from 8:00 AM to 8:00 PM as a public clean-air haven.',
      },
    ],
    ledger: [
      {
        action: 'Providing electric radiators to night security staff instead of wood/trash fires',
        category: 'Community Swap',
        exposure: 'Stops dense ground-level smoke plumes from entering ground & 1st-floor bedrooms',
        community: 'Prevents toxic PAH and dioxin release from burning treated wood and plastic waste',
      },
      {
        action: 'School Gate Strict No-Idling Enforcement by Parent/RWA volunteers',
        category: 'Civic Habit',
        exposure: 'Cuts child inhalation of raw diesel soot and NO2 at school choke-points by ~65%',
        community: 'Eliminates dozens of stationary idling engines during morning thermal inversions',
      },
      {
        action: 'Community leaf-mulching and composting instead of open burning',
        category: 'Green Habit',
        exposure: 'Eliminates intense localized winter smoke that triggers asthma attacks nearby',
        community: 'Enriches urban soil organic matter while removing airborne carbon soot',
      },
      {
        action: 'Public Clubhouse Clean Air Sanctuary for workers & seniors',
        category: 'Equitable Care',
        exposure: 'Provides high-exposure workers and elders a protected zone under AQI 50',
        community: 'Builds neighborhood climate resilience and equitable clean-air access',
      },
    ],
    reasoning: {
      summary: `Targets local hyper-localized emission sources (idling cars, biomass burning, leaf fires) alongside personal protection during AQI ${ctx.aqi} stagnation episodes.`,
      personalDoseGuard:
        'Switching from road traffic gridlock to electric transit or cabin recirculation cuts NO2 and PM2.5 inhalation by up to 75%.',
      sourceQuarantine:
        'Replacing night guard bonfires and dry leaf burning removes concentrated street-level carcinogen plumes.',
    },
  };
}

export function formatPlanForClipboard(plan: ActionPlan): string {
  const lines: string[] = [
    `=== ${plan.title} ===`,
    plan.subtitle,
    '',
    'ESTIMATED IMPACTS:',
    `- Personal PM2.5 Inhalation Cut: ${plan.metrics.exposureCut}`,
    `- Indoor Infiltration Redux: ${plan.metrics.indoorRedux}`,
    `- Community Emission Delta: ${plan.metrics.communityDelta}`,
    `- Safe Ventilation Window: ${plan.metrics.ventilationWindow}`,
    '',
    'ACTION SCHEDULE:',
  ];

  plan.actions.forEach((a, i) => {
    lines.push(`${i + 1}. [${a.time}] ${a.title}`);
    lines.push(`   ${a.description}`);
    lines.push(`   Execution Tactic: ${a.keyTactic}`);
    lines.push('');
  });

  lines.push('CHOICE -> DIRECT IMPACT LEDGER:');
  plan.ledger.forEach((l) => {
    lines.push(`- ${l.action} (${l.category})`);
    lines.push(`  Personal Impact: ${l.exposure}`);
    lines.push(`  Community Impact: ${l.community}`);
    lines.push('');
  });

  lines.push(
    'Medical Disclaimer: Environmental guidance does not replace personalized medical advice. Use certified N95/FFP2 masks and seek immediate medical care for acute respiratory symptoms.'
  );
  return lines.join('\n');
}

export function formatLedgerForClipboard(plan: ActionPlan): string {
  const lines: string[] = [`=== ${plan.title} — Choice -> Direct Impact Ledger ===`, ''];
  plan.ledger.forEach((l, i) => {
    lines.push(`${i + 1}. Choice: ${l.action} (${l.category})`);
    lines.push(`   Personal Impact: ${l.exposure}`);
    lines.push(`   Community Impact: ${l.community}`);
    lines.push('');
  });
  return lines.join('\n');
}
