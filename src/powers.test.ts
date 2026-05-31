import { describe, it, expect } from "vitest";
import { rollPower, inputsFor, passiveValue } from "./powers";
import type { Rng } from "./dice";

const max: Rng = () => 0.999; // every die rolls its maximum face

describe("Mountain's Wrath @ Base (level 1)", () => {
  it("rolls 2d10 raw free heal (separate) + Hammer Fists 1d6+STR, heal excluded from damage", () => {
    // action index 1 = Hammer Fists (index 0 is "None")
    const out = rollPower("wrath", 1, { action: 1, prior: 0 }, max);
    const [heal, hammer] = out.effects;
    expect(heal.heal).toBe(true);
    expect(heal.faces).toHaveLength(2); // 2d10
    expect(heal.modifier).toBe(0); // raw, no modifier
    expect(out.healTotal).toBe(20); // 2×10
    expect(hammer.type).toBe("bludgeon");
    expect(hammer.faces).toHaveLength(1); // 1d6
    expect(hammer.subtotal).toBe(6 + 5); // max d6 + STR(5)
    expect(out.damageTotal).toBe(11);
  });

  it("Hammer Fists gains +2 per successive strike this turn", () => {
    const out = rollPower("wrath", 1, { action: 1, prior: 2 }, max);
    const hammer = out.effects[1];
    expect(hammer.subtotal).toBe(6 + 5 + 4); // STR + 2×2 successive
  });

  it("selecting None rolls only the heal (no strike damage) + Stoneskin reminder", () => {
    const out = rollPower("wrath", 1, { action: 0 }, max);
    expect(out.damageTotal).toBe(0);
    expect(out.healTotal).toBe(20);
    const stoneskin = out.effects.find((e) => e.label === "Stoneskin");
    expect(stoneskin?.subtotal).toBeNull();
  });
});

describe("Mountain's Wrath @ Superior (level 3)", () => {
  it("heals 4d10 raw + Regeneration 1d8+CON, and Quake rolls 4d6 + 2d6", () => {
    // options: None, Hammer Fists, Blaze, Quake → Quake = index 3
    const out = rollPower("wrath", 3, { action: 3 }, max);
    const heal = out.effects[0];
    const regen = out.effects[1];
    const impact = out.effects[2];
    const crater = out.effects[3];
    expect(heal.faces).toHaveLength(4); // 4d10
    expect(regen.heal).toBe(true);
    expect(regen.subtotal).toBe(8 + 4); // 1d8 + CON(4)
    expect(impact.type).toBe("bludgeon");
    expect(impact.faces).toHaveLength(4); // 4d6
    expect(crater.type).toBe("fire");
    expect(crater.faces).toHaveLength(2); // 2d6
    expect(out.healTotal).toBe(40 + 12);
    expect(out.damageTotal).toBe(24 + 12);
  });
});

describe("Mountain's Wrath @ Ultimate (level 4)", () => {
  it("Meteor Slam rolls 3d8 fire + 3d8 force and Last Chance is a reminder", () => {
    const out = rollPower("wrath", 4, { action: 4 }, max); // index 4 = Meteor Slam
    const fire = out.effects.find((e) => e.label === "Meteor Slam — fire");
    const force = out.effects.find((e) => e.label === "Meteor Slam — force");
    expect(fire?.type).toBe("fire");
    expect(fire?.faces).toHaveLength(3);
    expect(force?.type).toBe("force");
    expect(force?.faces).toHaveLength(3);
    expect(out.effects.some((e) => e.label === "Last Chance" && e.subtotal === null)).toBe(true);
  });
});

describe("Dwemer Construct", () => {
  it("Base Force Cannon is 2d8 + INT force", () => {
    const out = rollPower("construct", 1, { ability: 0 }, max);
    const cannon = out.effects[0];
    expect(cannon.type).toBe("force");
    expect(cannon.faces).toHaveLength(2); // 2d8
    expect(cannon.subtotal).toBe(16 + 2); // max 2d8 + INT(2)
  });

  it("Superior adds +1d8 to each ability (Force Cannon → 3d8)", () => {
    const out = rollPower("construct", 3, { ability: 0 }, max);
    expect(out.effects[0].faces).toHaveLength(3);
    expect(out.effects[0].subtotal).toBe(24 + 2);
  });

  it("Protection Altar heals temp HP (counted as heal, not damage)", () => {
    const out = rollPower("construct", 3, { ability: 2 }, max); // altar, 2d8 at Superior
    const altar = out.effects[0];
    expect(altar.heal).toBe(true);
    expect(altar.faces).toHaveLength(2);
    expect(out.healTotal).toBe(16 + 2);
    expect(out.damageTotal).toBe(0);
  });

  it("exposes a 3-option ability selector", () => {
    const [sel] = inputsFor("construct", 1);
    expect(sel.kind).toBe("select");
    expect(sel.options).toHaveLength(3);
  });
});

describe("Mighty Guard (defensive — no damage roll)", () => {
  it("has no inputs and rolls no damage or heal", () => {
    expect(inputsFor("guard", 1)).toEqual([]);
    const out = rollPower("guard", 1, {}, max);
    expect(out.damageTotal).toBe(0);
    expect(out.healTotal).toBe(0);
    expect(out.effects.every((e) => e.subtotal === null)).toBe(true);
  });
});

describe("passive values (totals, not additive)", () => {
  it("Bull's Strength Enhanced = +2 STR total", () => {
    expect(passiveValue("bull", 2)).toBe("+2 STR");
  });
  it("Bear's Endurance Superior = +3 CON", () => {
    expect(passiveValue("bear", 3)).toBe("+3 CON");
  });
  it("Blessing of the Forge: Superior = Absorb, Ultimate = Absorb + Reaction", () => {
    expect(passiveValue("forge", 3)).toBe("Absorb");
    expect(passiveValue("forge", 4)).toBe("Absorb + Reaction");
  });
  it("locked power shows —", () => {
    expect(passiveValue("forge", 0)).toBe("—");
  });
});
