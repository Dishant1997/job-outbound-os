/**
 * Curated industry list for profile selection (alphabetical).
 * Users can add free-text industries outside this list via "Other industries".
 */
export const INDUSTRY_PRESETS = [
  "Aerospace & defense",
  "Agriculture & farming",
  "Airlines & aviation",
  "Animation & VFX",
  "Architecture & design",
  "Automotive & mobility",
  "Banking & commercial banking",
  "Biotechnology",
  "Broadcasting & media",
  "Building materials & construction supply",
  "Chemicals",
  "Civic tech & govtech",
  "Cloud infrastructure & hosting",
  "Computer hardware & electronics",
  "Construction & civil engineering",
  "Consumer electronics",
  "Consumer packaged goods (CPG)",
  "Cybersecurity",
  "Data & analytics",
  "Defense contracting",
  "Dental & oral health",
  "E-commerce & online retail",
  "Edtech & online learning",
  "Electric vehicles & batteries",
  "Energy & utilities",
  "Enterprise software",
  "Environmental services & climate tech",
  "Events & conferences",
  "Fashion & apparel",
  "Film & television",
  "Fintech & financial services",
  "Food & beverage",
  "Forestry & paper",
  "Gaming & esports",
  "Healthcare IT & healthtech",
  "Higher education",
  "Hospital & health systems",
  "Hospitality & travel",
  "HR tech & recruiting",
  "Industrial automation & robotics",
  "Insurance & insurtech",
  "Investment banking & capital markets",
  "Journalism & publishing",
  "Legal services & legal tech",
  "Logistics & supply chain",
  "Manufacturing",
  "Maritime & shipping",
  "Marketing & advertising technology",
  "Medical devices",
  "Mining & metals",
  "Music & audio",
  "Nonprofit & NGOs",
  "Oil & gas",
  "Outsourcing & business services",
  "Payments & billing",
  "Pharmaceuticals & life sciences",
  "Primary & secondary education",
  "Professional services & consulting",
  "Prop tech & real estate technology",
  "Public relations & communications",
  "Real estate & property management",
  "Renewable energy & cleantech",
  "Restaurants & food service",
  "Retail & brick-and-mortar",
  "SaaS & subscription software",
  "Semiconductors",
  "Social networking & community",
  "Space technology",
  "Sports & fitness",
  "Telecommunications",
  "Transportation & trucking",
  "Venture capital & private equity",
  "Veterinary & animal health",
  "Warehousing & distribution",
  "Wealth management & RIA",
  "Wholesale & distribution",
  "Wine, spirits & beverages",
] as const;

const PRESET_LOWER = new Map<string, string>(
  INDUSTRY_PRESETS.map((p) => [p.toLowerCase(), p]),
);

/** Returns canonical preset label if `input` matches a preset (case-insensitive). */
export function canonicalPresetMatch(input: string): string | null {
  const t = input.trim();
  if (!t) return null;
  return PRESET_LOWER.get(t.toLowerCase()) ?? null;
}

export function partitionIndustries(industries: string[]): {
  preset: string[];
  custom: string[];
} {
  const preset: string[] = [];
  const custom: string[] = [];
  const seenPreset = new Set<string>();

  for (const raw of industries) {
    const canon = canonicalPresetMatch(raw);
    if (canon) {
      if (!seenPreset.has(canon)) {
        preset.push(canon);
        seenPreset.add(canon);
      }
    } else if (raw.trim()) {
      custom.push(raw.trim());
    }
  }
  return { preset, custom };
}

export function mergeIndustries(preset: string[], custom: string[]): string[] {
  const merged = [...preset, ...custom];
  return merged.slice(0, 50);
}
