# Rogmir's Ruby — companion app

A personal, single-character companion for the homebrew magic item **Rogmir's Ruby**
(modified 5E). It tracks tier progression, rolls the tier-correct dice for each unlocked power,
and totals damage/healing with a full breakdown. Offline, local, no accounts, no backend.

The Ruby **is** the interface: a faceted gem (the original item art) sits at the centre with the
three active powers orbiting it; tapping one charges the gem, sends a flame licking up its wire amid
a burst of embers, and raises the activation drawer. The whole scene smoulders over an ambient
forge-fire backdrop. Passive effects sit in a quiet rail beneath.

Built by re-skinning the sibling **Mordewin's Sapphire** app — same engine, dice, state, unlock
gates, choreography and deploy pipeline; only the character data, power dataset, gem art and palette
differ.

## Character

**Rogmir** — Lvl 10 Fighter · Max HP 104 · Hit Die d10 · Proficiency +4. STR +5, CON +4, INT +2,
save DC 17 (all editable in `src/config.ts`). Seeds with **no powers unlocked** and **22 Aurum** banked.

## Run

```bash
npm install
npm run dev      # local dev server (http://localhost:5180)
npm test         # unit tests (dice engine, rollers, unlock gates) — 39 tests
npm run build    # static production build → dist/
npm run preview  # serve the built dist/
```

The build is fully static and self-contained (fonts + icons are self-hosted, the gem art is
bundled — **no CDN at runtime**). Deploy `dist/` to GitHub Pages / Netlify / Vercel, or just open it
locally. `base` is `./` so it works from any sub-path. State persists in `localStorage` (key
`rogmirs-ruby/v1`); use the **Export / Import** buttons in the progression view to back up or move
between the phone and Surface.

## Powers

Three active powers (orbit nodes) and three passives (rail), each with four tiers (Base · Enhanced ·
Superior · Ultimate, gated by level 1 / 6 / 8 / 11 and an Aurum cost):

| Power | Kind | Summary |
|---|---|---|
| **Mountain's Wrath** | active | 1/Day HP-gated transform: free Nd10 heal + a chosen signature strike (Hammer Fists → Blaze → Quake → Meteor Slam) + stacking buffs |
| **Mighty Guard** | active | 30/40/50 HP force barrier (defensive — no damage roll) |
| **Dwemer Construct** | active | Summon with a chosen activation ability (Force Cannon / Flame Thrower / Protection Altar) |
| **Bull's Strength** | passive | +1…+4 STR |
| **Bear's Endurance** | passive | +1…+4 CON |
| **Blessing of the Forge** | passive | Fire Resistance → Immunity → Absorb → Absorb + Reaction |

Damage and healing total **separately**; per-target multipliers go through the dice engine; manual
dice-entry override stays on (tap a die to type a physical roll).

## The gem is raster art, not SVG

The gem is **`Ruby.png` with its white background flood-filled out** (`src/assets/ruby.png`, produced
by `scripts/cut-bg.mjs`), with all the activation choreography animating around/with it — never a
generated SVG. `scripts/generate-icons.mjs` rebuilds the PWA icons from the transparent gem over a
ruby-dark gradient.

## Theme

Re-themed from Sapphire blue to **ruby crimson + gold**: `--ruby #c1121f`, `--ruby-bright #e23b3b`,
`--ruby-deep #6e0b14`, `--ruby-glow #ff4d4d`, gold setting kept. Tokens live in `src/index.css`,
`tailwind.config.js`, the `theme-color` meta and the PWA manifest.

## Flagged rules questions (docx vs. app)

The rules doc is the source of truth; where its table was ambiguous we surfaced a best-guess and
flagged rather than silently resolving (see `src/config.ts → RULES_CONFLICTS`):

- **Mighty Guard** tier boundaries flatten ambiguously in the source — best-guess mapping for which
  wall-HP / aura range / aura benefit sits in which tier. Confirm with Keith.
- **Mountain's Wrath** base strike is named both "Hammer Fists" and "Stone Pummel" — treated as one
  ability. The free Nd10 heal is **raw**, no CON modifier (matches the Sapphire self-heal decision).

## Out of scope (v1)

No HP / spell-slot / rest / usage tracking, no attack-roll to-hit, no save-result prompts, no
multi-character, no backend. Roll history is a later nice-to-have.
