// Power dataset (Rogmir's Ruby rules doc) + roller behaviour.
// Tier numbers come straight from the doc; flagged ambiguities live in RULES_CONFLICTS (config.ts).
import { config } from "./config";
import { RollBuilder, type Rng } from "./dice";
import type { DamageType, PowerKey, PowerKind, RollOutput, TierLevel } from "./types";

const { strMod: STR, conMod: CON, intMod: INT, spellSaveDC: DC } = config.character;

// ----------------------------------------------------------------------------
// Static descriptors (layout, icon, identity)
// ----------------------------------------------------------------------------
export interface PowerMeta {
  key: PowerKey;
  name: string;
  kind: PowerKind;
  /** Tabler icon name (mapped to the component in the UI). */
  icon: string;
  /** Fire-button verb for active powers. */
  fire?: string;
  /** Orbit-node position on the stage, % of stage box (active + passive nodes). */
  node: { x: number; y: number };
}

export const POWERS: Record<PowerKey, PowerMeta> = {
  wrath: { key: "wrath", name: "Mountain's Wrath", kind: "active", icon: "mountain", fire: "Embrace the mountain", node: { x: 50, y: 7 } },
  guard: { key: "guard", name: "Mighty Guard", kind: "active", icon: "shield", fire: "Raise the barrier", node: { x: 10, y: 35 } },
  construct: { key: "construct", name: "Dwemer Construct", kind: "active", icon: "robot", fire: "Fabricate the construct", node: { x: 90, y: 35 } },
  bull: { key: "bull", name: "Bull's Strength", kind: "passive", icon: "barbell", node: { x: 14, y: 74 } },
  bear: { key: "bear", name: "Bear's Endurance", kind: "passive", icon: "paw", node: { x: 86, y: 74 } },
  forge: { key: "forge", name: "Blessing of the Forge", kind: "passive", icon: "flame", node: { x: 50, y: 88 } },
};

/** Short display name used on the orbit nodes + progression cards. */
export const SHORT_NAME: Record<PowerKey, string> = {
  wrath: "Mountain's Wrath",
  guard: "Mighty Guard",
  construct: "Dwemer Construct",
  bull: "Bull's Strength",
  bear: "Bear's Endurance",
  forge: "Blessing of the Forge",
};

export const POWER_ORDER: PowerKey[] = ["wrath", "guard", "construct", "bull", "bear", "forge"];

// ----------------------------------------------------------------------------
// Per-tier numbers (index 0 = Base … 3 = Ultimate)
// ----------------------------------------------------------------------------
const wrathTiers = {
  hpGate: ["≤25%", "≤50%", "≤75%", "any"],
  freeHealHD: [2, 3, 4, 4], // d10 raw, no modifier
  duration: 5, // turns, all tiers
};

/** Signature strikes that replace a melee attack, unlocked cumulatively by tier. */
const WRATH_STRIKES = [
  { id: "hammer", name: "Hammer Fists", minLevel: 1 },
  { id: "blaze", name: "Blaze", minLevel: 2 },
  { id: "quake", name: "Quake", minLevel: 3 },
  { id: "meteor", name: "Meteor Slam", minLevel: 4 },
] as const;

function wrathStrikeOptions(level: TierLevel): string[] {
  return ["None (heal + buffs)", ...WRATH_STRIKES.filter((s) => s.minLevel <= level).map((s) => s.name)];
}

const guardTiers = {
  wallHP: [30, 40, 50, 50],
};

const constructTiers = {
  hp: [30, 40, 50, 50],
  ac: [12, 13, 14, 14],
  count: [1, 1, 1, 2],
};
/** Dwemer Construct activation abilities (Superior+ adds +1d8 to each). */
const CONSTRUCT_ABILITIES = [
  { id: "cannon", name: "Force Cannon", baseN: 2, sides: 8, type: "force" as DamageType, heal: false, note: `120ft ranged spell attack · push 5ft` },
  { id: "flame", name: "Flame Thrower", baseN: 2, sides: 8, type: "fire" as DamageType, heal: false, note: `15ft cone · DEX save DC${DC} → ½` },
  { id: "altar", name: "Protection Altar", baseN: 1, sides: 8, type: "heal" as DamageType, heal: true, note: "temp HP to allies ≤10ft" },
] as const;

const bullStr = ["+1", "+2", "+3", "+4"];
const bearCon = ["+1", "+2", "+3", "+4"];
const forgeFx = ["Resistance", "Immunity", "Absorb", "Absorb + Reaction"];

// ----------------------------------------------------------------------------
// Roller inputs (only what changes the math). A select input picks a sub-ability.
// ----------------------------------------------------------------------------
export interface InputDef {
  id: string;
  label: string;
  /** "number" (default) renders a +/− stepper; "select" renders a segmented control. */
  kind?: "number" | "select";
  /** number: the current value · select: the chosen option index. */
  val: number;
  min: number;
  max: number;
  /** option labels for a select input. */
  options?: string[];
}

export function inputsFor(key: PowerKey, level: TierLevel): InputDef[] {
  if (level === 0) return [];
  const t = level - 1;

  if (key === "wrath") {
    const strikes = wrathStrikeOptions(level);
    return [
      { id: "action", label: "Signature strike", kind: "select", val: 0, min: 0, max: strikes.length - 1, options: strikes },
      { id: "prior", label: "Hammer Fists — prior strikes this turn", val: 0, min: 0, max: 6 },
    ];
  }

  if (key === "construct") {
    return [
      { id: "ability", label: "Activation ability", kind: "select", val: 0, min: 0, max: CONSTRUCT_ABILITIES.length - 1, options: CONSTRUCT_ABILITIES.map((a) => a.name) },
    ];
  }

  void t;
  return []; // guard: no inputs (defensive); passives never roll
}

// ----------------------------------------------------------------------------
// Rollers — each returns the output contract via RollBuilder
// ----------------------------------------------------------------------------
export function rollPower(key: PowerKey, level: TierLevel, inputs: Record<string, number>, rng?: Rng): RollOutput {
  const t = level - 1;
  const b = new RollBuilder(rng);
  if (level === 0) return b.build();

  if (key === "wrath") {
    const hd = wrathTiers.freeHealHD[t];
    b.add({ label: `Free heal (${hd}HD)`, n: hd, sides: 10, type: "heal", heal: true, note: "raw d10 · no modifier" });
    if (level >= 3) b.add({ label: "Regeneration (each turn)", n: 1, sides: 8, type: "heal", heal: true, modifier: CON, note: "1d8 + CON · re-roll at the start of each turn" });

    const strike = wrathStrikeOptions(level)[inputs.action ?? 0];
    if (strike === "Hammer Fists") {
      const prior = Math.max(0, inputs.prior ?? 0);
      const bonus = STR + 2 * prior;
      b.add({ label: "Hammer Fists", n: 1, sides: 6, type: "bludgeon", modifier: bonus, note: prior > 0 ? `1d6 + STR + ${2 * prior} (successive) · magic` : "1d6 + STR · counts as magic" });
    } else if (strike === "Blaze") {
      b.add({ label: "Blaze", n: 3, sides: 8, type: "fire", note: `10ft · DEX save DC${DC} → ½ + Burned · costs 2 attacks` });
    } else if (strike === "Quake") {
      b.add({ label: "Quake — impact", n: 4, sides: 6, type: "bludgeon", note: "two 10×10 craters ≤30ft · pushed off + Prone" });
      b.add({ label: "Quake — crater (per turn)", n: 2, sides: 6, type: "fire", note: "ends turn ≤5ft or passes over · difficult terrain" });
    } else if (strike === "Meteor Slam") {
      b.add({ label: "Meteor Slam — fire", n: 3, sides: 8, type: "fire", note: "15ft of landing" });
      b.add({ label: "Meteor Slam — force", n: 3, sides: 8, type: "force", note: `DEX save → ½ · Prone + Burned · ends Mountain's Wrath` });
    }

    b.reminder("Stoneskin", "Resistance to non-magical bludgeon / pierce / slash", "generic");
    if (level >= 2) b.reminder("Stalwart", "Immune to Knock Back & Prone", "generic");
    if (level >= 4) b.reminder("Last Chance", "If dropped to 0 HP, revive next turn at 25% max HP", "generic");
    return b.build();
  }

  if (key === "guard") {
    b.reminder("Force barrier", `${guardTiers.wallHP[t]} HP · 15ft · impenetrable while it has HP · lasts ≤1 min`, "generic");
    b.reminder("Cost", "Sacrifice 2HD of healing to raise it", "generic");
    if (level >= 2) b.reminder("Magic ward", "Allies within 5ft gain Resistance to Magic Attacks", "generic");
    if (level >= 3) b.reminder("Aura", "Range 10ft · allies within gain Advantage on all saves", "generic");
    if (level >= 4) b.reminder("Self-repair", "Wall fully regenerates at the start of your turn (or spend a Reaction)", "generic");
    return b.build();
  }

  if (key === "construct") {
    const bonusN = level >= 3 ? 1 : 0; // Superior+ adds +1d8 to each activation ability
    const ability = CONSTRUCT_ABILITIES[inputs.ability ?? 0];
    b.add({ label: ability.name, n: ability.baseN + bonusN, sides: ability.sides, type: ability.type, heal: ability.heal, modifier: INT, note: ability.note });
    if (level >= 4) b.reminder("Twin constructs", "Fabricate 2 constructs (4HD total) — one acts free each turn", "generic");
    return b.build();
  }

  // passives never roll
  return b.build();
}

// ----------------------------------------------------------------------------
// Informational meta (prereqs + key effects), derived from the active tier
// ----------------------------------------------------------------------------
export function metaFor(key: PowerKey, level: TierLevel): string {
  if (level === 0) return "";
  const t = level - 1;
  if (key === "wrath")
    return `<b>1/Day</b> · usable at <b>${wrathTiers.hpGate[t]} HP</b>. Mountain's Embrace merges into your armor for <b>${wrathTiers.duration} turns</b>. Immediately recover <b>${wrathTiers.freeHealHD[t]}HD</b> (free). Pick a signature strike to replace a melee attack.`;
  if (key === "guard")
    return `<b>2/short rest</b> · As an Action, sacrifice <b>2HD</b> of healing to raise a <b>15ft</b> force barrier (<b>${guardTiers.wallHP[t]} HP</b>) that moves with you. Impenetrable while it has HP; one-handed attacks beside/behind only.`;
  if (key === "construct")
    return `<b>2/short rest</b> · Sacrifice <b>3HD</b> of healing to fabricate <b>${constructTiers.count[t]}</b> construct${constructTiers.count[t] > 1 ? "s" : ""} (<b>${constructTiers.hp[t]} HP · AC ${constructTiers.ac[t]}</b>) within 15ft. Activate once per round to fire an ability.`;
  return "";
}

/** Current effect string for a passive at a tier; "—" when locked. */
export function passiveValue(key: PowerKey, level: TierLevel): string {
  if (level === 0) return "—";
  const t = level - 1;
  if (key === "bull") return `${bullStr[t]} STR`;
  if (key === "bear") return `${bearCon[t]} CON`;
  if (key === "forge") return forgeFx[t];
  return "";
}

// ----------------------------------------------------------------------------
// Tier reference for the progression view
// ----------------------------------------------------------------------------
export interface TierRefRow {
  field: string;
  values: [string, string, string, string]; // Base, Enhanced, Superior, Ultimate
}

export const TIER_REFERENCE: Record<PowerKey, TierRefRow[]> = {
  wrath: [
    { field: "HP gate", values: ["≤25%", "≤50%", "≤75%", "any"] },
    { field: "Free heal", values: ["2d10", "3d10", "4d10", "4d10"] },
    { field: "Signature strike", values: ["Hammer Fists", "+ Blaze 3d8", "+ Quake 4d6", "+ Meteor 3d8+3d8"] },
    { field: "Buff gained", values: ["Stoneskin", "+ Stalwart", "+ Regen 1d8+CON", "+ Last Chance"] },
  ],
  guard: [
    { field: "Wall HP", values: ["30", "40", "50", "50"] },
    { field: "Cost", values: ["2HD", "2HD", "2HD", "2HD"] },
    { field: "Aura", values: ["—", "Allies R: magic", "+Adv. saves (10ft)", "—"] },
    { field: "Self-repair", values: ["Reaction ½", "Reaction ½", "Reaction ½", "Full each turn"] },
  ],
  construct: [
    { field: "Construct HP", values: ["30", "40", "50", "50"] },
    { field: "Construct AC", values: ["12", "13", "14", "14"] },
    { field: "Ability dice", values: ["2d8", "2d8", "3d8", "3d8"] },
    { field: "Mobility", values: ["—", "Wheels 15ft", "Wheels", "Wheels"] },
    { field: "Constructs", values: ["1", "1", "1", "2"] },
  ],
  bull: [{ field: "STR bonus (total)", values: ["+1", "+2", "+3", "+4"] }],
  bear: [{ field: "CON bonus (total)", values: ["+1", "+2", "+3", "+4"] }],
  forge: [{ field: "Fire defence", values: ["Resistance", "Immunity", "Absorb", "Absorb + Reaction"] }],
};

/** Chip colour mapping for damage types. */
export const TYPE_CLASS: Record<DamageType, string> = {
  fire: "fi",
  force: "fo",
  heal: "he",
  bludgeon: "",
  generic: "",
};
