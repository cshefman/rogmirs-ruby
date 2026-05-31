// Player's real values + the seeded default save state (Rogmir's Ruby rules doc).
import type { PowerKey, SaveState, TierKey } from "./types";

export const config = {
  character: {
    name: "Rogmir",
    level: 10,
    class: "Fighter",
    subtitle: "Lvl 10 Fighter",
    signatureWeapon: "Mountain's Embrace", // the shield that merges in Mountain's Wrath
    hitDie: "d10", // Mountain's Wrath free heal = raw d10, NO modifier
    maxHP: 104, // exists on the sheet; NOT tracked in this app
    proficiencyBonus: 4,
    // Damage / save modifiers used by the rollers (editable).
    strMod: 5, // Hammer Fists (1d6 + STR)
    conMod: 4, // Regeneration (1d8 + CON)
    intMod: 2, // Dwemer Construct abilities (Nd8 + INT)
    spellSaveDC: 17, // DEX saves vs Blaze / Quake / Meteor Slam / Flame Thrower
  },

  // Aurum unlock economy. Costs per tier match Mordewin's Sapphire; base assumed = 1 (editable).
  aurumCostByTier: { base: 1, enhanced: 2, superior: 3, ultimate: 4 } as Record<TierKey, number>,
  defaultAurumPool: 22, // 22 Aurum banked at seed

  // Level gating — HARD BLOCK (rules doc min-level per tier).
  levelRequirement: { base: 1, enhanced: 6, superior: 8, ultimate: 11 } as Record<TierKey, number>,
} as const;

/** Seeded unlock levels: 0 locked · 1 Base · 2 Enhanced · 3 Superior · 4 Ultimate. */
export const SEED_UNLOCKS: Record<PowerKey, 0 | 1 | 2 | 3 | 4> = {
  wrath: 0, // no powers unlocked yet
  guard: 0,
  construct: 0,
  bull: 0,
  bear: 0,
  forge: 0,
};

export const SAVE_VERSION = 1;

export function makeSeedState(): SaveState {
  return {
    version: SAVE_VERSION,
    characterLevel: config.character.level,
    aurumPool: config.defaultAurumPool,
    unlocked: { ...SEED_UNLOCKS },
    baseAurumCost: config.aurumCostByTier.base,
    aurumModel: "spend",
    manualOverride: true,
  };
}

/**
 * Ambiguities flagged from the rules doc (the doc is the source of truth; where the source
 * table is ambiguous we surface a best-guess and ask, rather than silently resolving).
 * Shown in-app per the build instruction to flag, not silently resolve.
 */
export const RULES_CONFLICTS = [
  {
    power: "guard" as PowerKey,
    tier: "superior" as TierKey,
    summary:
      "Mighty Guard tier boundaries: the source table flattens ambiguously. Best-guess mapping — " +
      "wall HP 30/40/50; Enhanced adds allies-Resistance-to-Magic (5ft), Superior bumps the aura to " +
      "10ft + Advantage on saves, Ultimate self-regenerates the wall each turn. Confirm with Keith.",
  },
  {
    power: "wrath" as PowerKey,
    tier: "base" as TierKey,
    summary:
      "Mountain's Wrath · Base strike is named both “Hammer Fists” and “Stone Pummel” in the doc — " +
      "treated as one ability (shown as Hammer Fists). Free heal is raw Nd10, no CON modifier.",
  },
];
