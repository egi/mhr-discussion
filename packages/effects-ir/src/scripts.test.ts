import { describe, expect, it } from "vitest";
import {
  EFFECT_DESTINATION_AREAS,
  EFFECT_OP_KINDS,
  type EffectArea,
  type EffectOp,
  type EffectIR,
  scriptClauses,
} from "./ir";
import { EffectIRSchema } from "./schema";
import { CARD_SCRIPTS } from "./scripts";
import { EFFECT_RULES_VERSION } from "./version";

type ScriptModule = { readonly CARD_NO: string };
const modules = (
  import.meta as unknown as {
    glob(
      pattern: string,
      options: { eager: true },
    ): Record<string, ScriptModule>;
  }
).glob("./scripts/*.ts", { eager: true });

function fileCardNo(key: string): string | undefined {
  const entry = Object.entries(modules).find(([path]) =>
    path.endsWith(`/${key}.ts`),
  );
  return entry?.[1].CARD_NO;
}

function kindsIn(op: EffectOp): string[] {
  switch (op.kind) {
    case "sequence":
      return [op.kind, ...op.steps.flatMap((s) => kindsIn(s.op))];
    case "conditional":
      return [
        op.kind,
        ...kindsIn(op.then),
        ...(op.otherwise ? kindsIn(op.otherwise) : []),
      ];
    case "optional":
      return [op.kind, ...kindsIn(op.op)];
    case "choose-one":
      return [op.kind, ...op.options.flatMap(kindsIn)];
    default:
      return [op.kind];
  }
}

/** Op kinds with no authored script, pinned so opening or closing a gap fails the test. */
const NOT_AUTHORED: readonly string[] = [];

describe("card scripts", () => {
  const entries = Object.entries(CARD_SCRIPTS);

  it.each(entries)(
    "%s parses, names its own file and carries the current revision",
    (key, script) => {
      for (const ir of scriptClauses(script)) {
        expect(EffectIRSchema.safeParse(ir).success).toBe(true);
        expect(ir.cardNo).toBe(key);
        expect(fileCardNo(key)).toBe(key);
        expect(ir.rulesVersion).toBe(EFFECT_RULES_VERSION);
      }
    },
  );

  it("uses only kinds from the frozen vocabulary", () => {
    const frozen = new Set<string>(EFFECT_OP_KINDS);
    for (const [, script] of entries) {
      for (const ir of scriptClauses(script))
        for (const kind of kindsIn(ir.op)) expect(frozen.has(kind)).toBe(true);
    }
  });

  it("authors every kind except the pinned gaps", () => {
    const used = new Set(entries.flatMap(([, script]) =>
        scriptClauses(script).flatMap((ir) => kindsIn(ir.op)),
      ));
    const missing = EFFECT_OP_KINDS.filter((kind) => !used.has(kind));
    expect(missing).toEqual([...NOT_AUTHORED]);
  });
});

type Tag = {
  event: string;
  area: EffectArea;
  attacker?: object;
  subject?: object;
};
/**
 * Every tagged script with the Effect Location printed in its header (201.10.d.2).
 * Multi-clause card: the value is an array of tag objects indexed by clause (every clause tagged).
 */
const TAGGED: Readonly<Record<string, Tag | readonly Tag[]>> = {
  "BP01-002": { event: "activate-counter", area: "HAND" },
  "BP01-003": { event: "turn-ends", area: "WING" },
  "BP01-016": {
    event: "own-character-enters-field-by-call",
    area: "BATTLE",
    subject: { levelAtLeast: 4 },
  },
  "EB01-010": {
    event: "own-character-enters-field-by-call",
    area: "BATTLE",
    subject: { levelAtLeast: 4 },
  },
  "BP01-085": { event: "any-turn-ends", area: "FIELD" },
  "SD03-018": { event: "any-turn-ends", area: "FIELD" },
  "BP01-007": {
    event: "this-card-enters-void",
    area: "VOID",
    subject: { fromArea: "RETREAT" },
  },
  "BP01-066": {
    event: "own-character-enters-retreat-by-fight-or-opponent-effect",
    area: "HAND",
    subject: { feature: "Human", levelAtMost: 4 },
  },
  "EB01-012": {
    event: "own-character-enters-retreat-by-fight-or-opponent-effect",
    area: "HAND",
    subject: { feature: "Human", levelAtMost: 4 },
  },
  "SD03-009": {
    event: "own-character-wins-fight",
    area: "FIELD",
    subject: { otherThanSource: true },
  },
  "SP01-016": { event: "own-base-count-increases", area: "BATTLE" },
  "BP01-005": {
    event: "attacks",
    area: "HAND",
    attacker: { controller: "self", color: "red" },
  },
  "BP01-008": { event: "enters-field", area: "FIELD" },
  "BP01-010": [
    { event: "activate", area: "HAND" },
    { event: "activate", area: "BACK" },
  ],
  "BP01-011": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-012": { event: "enters-field-by-call", area: "BATTLE" },
  "BP01-015": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-017": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-018": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-020": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-009": { event: "activate", area: "BATTLE" },
  "BP01-014": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-019": { event: "attacks", area: "BATTLE" },
  "BP01-021": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-026": { event: "enters-retreat-by-call", area: "RETREAT" },
  "BP01-032": { event: "both-lose", area: "HAND", subject: { color: "yellow" } },
  "BP01-034": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-039": { event: "activate", area: "HAND" },
  "BP01-040": { event: "activate", area: "HAND" },
  "BP01-042": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-065": { event: "enters-retreat-by-losing-fight", area: "RETREAT" },
  "BP01-111": { event: "enters-retreat-from-field", area: "RETREAT" },
  "SD01-018": { event: "enters-retreat-by-call", area: "RETREAT" },
  "SD04-015": { event: "enters-retreat-from-field", area: "RETREAT" },
  "EB01-008": { event: "base-move", area: "FIELD" },
  "EB01-013": {
    event: "attacks",
    area: "HAND",
    attacker: { controller: "self", color: "red" },
  },
  "SD02-005": { event: "activate", area: "BASE" },
  "SD02-008": { event: "activate", area: "BASE" },
  "SD03-003": { event: "base-move", area: "FIELD" },
  "SD03-005": { event: "base-move", area: "FIELD" },
  "SD04-006": { event: "base-move", area: "FIELD" },
  "SD04-007": { event: "activate", area: "FIELD" },
  "SD04-011": { event: "activate", area: "BATTLE" },
  "SP01-062": { event: "activate", area: "BASE" },
  "BP01-022": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-013": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-023": { event: "activate-counter", area: "FIELD" },
  "BP01-028": [
    { event: "activate", area: "HAND" },
    { event: "enters-field", area: "FIELD" },
  ],
  "BP01-030": { event: "activate", area: "HAND" },
  "BP01-033": {
    event: "attacks",
    area: "BACK",
    attacker: { controller: "self", feature: "Avengers" },
  },
  "BP01-037": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-038": { event: "opponent-turn-starts", area: "BATTLE" },
  "BP01-041": { event: "attacks-weakness-successfully", area: "BATTLE" },
  "BP01-043": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-044": {
    event: "opponent-character-enters-field",
    area: "FIELD",
    subject: { turn: "own" },
  },
  "BP01-045": { event: "power-increases", area: "BATTLE" },
  "BP01-047": { event: "activate-counter", area: "FIELD" },
  "BP01-050": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-053": { event: "attacks", area: "BATTLE" },
  "BP01-054": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-057": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-059": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-060": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-061": { event: "activate-counter", area: "HAND" },
  "SD01-010": { event: "activate", area: "HAND" },
  "SD02-017": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-063": { event: "own-character-power-decreases", area: "HAND" },
  "BP01-067": { event: "opponent-character-attacks", area: "FIELD" },
  "BP01-068": { event: "enters-retreat-by-losing-fight", area: "RETREAT" },
  "BP01-069": { event: "activate", area: "FIELD" },
  "BP01-077": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-073": { event: "card-moved-to-deck-bottom", area: "FIELD" },
  "BP01-090": { event: "activate", area: "HAND" },
  "BP01-093": { event: "attacks", area: "WING" },
  "BP01-096": { event: "activate-counter", area: "FIELD" },
  "BP01-048": { event: "activate", area: "BATTLE" },
  "BP01-051": { event: "enters-retreat-by-call", area: "RETREAT" },
  "BP01-052": {
    event: "own-character-enters-field",
    area: "HAND",
    subject: { levelAtLeast: 4, feature: "Machine" },
  },
  "BP01-070": {
    event: "own-character-enters-field",
    area: "FIELD",
    subject: { color: "blue" },
  },
  "BP01-072": { event: "own-weakness-attacked", area: "HAND" },
  "BP01-078": { event: "enters-retreat-by-losing-fight", area: "RETREAT" },
  "BP01-001": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-094": { event: "turn-ends", area: "FIELD" },
  "SP01-067": { event: "enters-field-by-call", area: "BATTLE" },
  "BP01-100": { event: "enters-field", area: "FIELD" },
  "TB01-001": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-101": { event: "own-weakness-attacked", area: "FIELD" },
  "SP01-066": { event: "activate", area: "BATTLE" },
  "BP01-080": {
    event: "opponent-character-attacks",
    area: "HAND",
    subject: { effectiveLevel: 3 },
  },
  "BP01-081": {
    event: "own-character-attacked",
    area: "HAND",
    subject: { color: "blue" },
  },
  "BP01-092": { event: "enters-retreat-from-field", area: "RETREAT" },
  "BP01-095": { event: "enters-retreat-by-discard-effect", area: "RETREAT" },
  "BP01-102": { event: "enters-retreat-from-field", area: "RETREAT" },
  "BP01-107": { event: "enters-retreat-by-discard-effect", area: "RETREAT" },
  "BP01-108": { event: "activate", area: "FIELD" },
  "BP01-120": { event: "enters-retreat-from-field", area: "RETREAT" },
  "BP01-103": { event: "base-move", area: "FIELD" },
  "BP01-104": [
    { event: "enters-retreat-by-discard-effect", area: "RETREAT" },
    { event: "activate", area: "BATTLE" },
  ],
  "BP01-105": {
    event: "attacks",
    area: "FIELD",
    attacker: { controller: "self" },
  },
  "BP01-106": { event: "enters-field-by-call", area: "FIELD" },
  "BP01-109": { event: "enters-field", area: "FIELD" },
  "BP01-112": { event: "enters-field", area: "FIELD" },
  "BP01-113": {
    event: "opponent-character-attacks",
    area: "FIELD",
    subject: { lane: "BACK" },
  },
  "BP01-091": { event: "opponent-set-card-in-base-increases", area: "FIELD" },
  "BP01-099": {
    event: "opponent-character-enters-field",
    area: "FIELD",
    subject: { levelAtLeast: 4 },
  },
  "BP01-114": { event: "base-move", area: "FIELD" },
  "BP01-116": {
    event: "opponent-character-attacks",
    area: "FIELD",
    subject: { lane: "WING" },
  },
  "BP01-118": { event: "base-move", area: "FIELD" },
  "BP01-119": { event: "enters-retreat-by-discard-effect", area: "RETREAT" },
  "EB01-006": {
    event: "opponent-character-enters-field",
    area: "BATTLE",
    subject: { level: 6 },
  },
  "EB01-007": { event: "activate", area: "BATTLE" },
  "EB01-009": { event: "wins-fight", area: "BATTLE" },
  "PB01-001": { event: "wins-fight", area: "BATTLE" },
  "PB01-002": { event: "attacks", area: "BATTLE" },
  "PB01-003": {
    event: "opponent-character-enters-field-by-effect",
    area: "BASE",
  },
  "PB01-005": { event: "activate", area: "HAND" },
  "PB01-007": { event: "attacks", area: "BATTLE" },
  "PB01-009": { event: "activate", area: "HAND" },
  "PB01-010": [
    { event: "activate", area: "HAND" },
    { event: "enters-field", area: "BATTLE" },
  ],
  "PB01-011": { event: "activate", area: "VOID" },
  "SD02-007": { event: "activate", area: "HAND" },
  "SD02-009": { event: "activate", area: "BASE" },
  "SD02-011": {
    event: "own-character-loses-fight",
    area: "BACK",
    subject: { levelAtMost: 3 },
  },
  "SD02-014": { event: "attacks", area: "BATTLE" },
  "SD03-010": {
    event: "opponent-character-enters-field",
    area: "HAND",
    subject: { level: 6 },
  },
  "SP01-004": [
    {
      event: "opponent-character-enters-field",
      area: "HAND",
      subject: { feature: "Human", levelAtMost: 3 },
    },
    { event: "enters-retreat-from-field-by-effect", area: "RETREAT" },
  ],
  "SD03-015": {
    event: "opponent-character-attacks",
    area: "HAND",
    subject: { effectiveLevel: 3 },
  },
  "SD03-016": {
    event: "own-character-attacked",
    area: "HAND",
    subject: { color: "blue" },
  },
  "SD03-017": { event: "activate-counter", area: "BATTLE" },
  "SD04-001": { event: "activate-counter", area: "HAND" },
  "SP01-012": { event: "activate", area: "BATTLE" },
  "SP01-020": { event: "activate", area: "BASE" },
  "SD01-003": { event: "own-character-r-or-power-increases", area: "BATTLE" },
  "SD01-006": { event: "activate", area: "HAND" },
  "SD01-016": { event: "activate-counter", area: "FIELD" },
  "SP01-032": { event: "this-card-enters-void", area: "VOID" },
  "SP01-038": { event: "activate", area: "BATTLE" },
  "SP01-039": { event: "enters-field-from-retreat", area: "BATTLE" },
  "SD01-009": [
    { event: "activate", area: "HAND" },
    { event: "enters-retreat-from-field", area: "RETREAT" },
  ],
  "SD03-002": { event: "enters-field", area: "FIELD" },
  "SD03-006": { event: "activate", area: "BATTLE" },
  "SP01-008": {
    event: "own-character-enters-retreat",
    area: "FIELD",
    subject: { feature: "Human" },
  },
  "SP01-010": { event: "activate", area: "BATTLE" },
  "SP01-015": [
    { event: "host-attacks", area: "BATTLE" },
    { event: "enters-field-by-effect", area: "BATTLE" },
  ],
  "SP01-041": { event: "wins-fight", area: "BATTLE" },
  "SP01-042": [
    { event: "activate", area: "BATTLE" },
    { event: "turn-starts", area: "FIELD" },
  ],
  "SD03-008": { event: "activate", area: "BATTLE" },
  "SD01-007": { event: "enters-field-by-call", area: "FIELD" },
  "SP01-001": [
    { event: "enters-retreat-from-field", area: "RETREAT" },
    { event: "this-card-attached", area: "BATTLE" },
  ],
  "SP01-006": { event: "activate", area: "BATTLE" },
  "SP01-031": { event: "enters-retreat-by-losing-fight", area: "RETREAT" },
  "SP01-022": [
    { event: "this-card-attached", area: "FIELD" },
    {
      event: "wins-fight-by-attacking",
      area: "HAND",
      subject: { feature: "Web" },
    },
  ],
  "SP01-023": [
    { event: "this-card-attached", area: "FIELD" },
    { event: "activate-counter", area: "BATTLE" },
  ],
  "SP01-050": { event: "enters-field-by-call", area: "FIELD" },
  "SD03-001": { event: "enters-field", area: "FIELD" },
  "SD02-010": { event: "enters-field-by-call", area: "BATTLE" },
  "SD02-016": { event: "enters-field-by-call", area: "FIELD" },
  "SD04-002": { event: "enters-field", area: "FIELD" },
  "SD04-003": { event: "enters-retreat-from-field", area: "RETREAT" },
  "SD04-004": { event: "activate-counter", area: "BATTLE" },
  "SD04-014": { event: "enters-retreat-by-discard-effect", area: "RETREAT" },
  "SD03-007": { event: "base-move", area: "FIELD" },
  "SD04-005": { event: "enters-retreat-from-field", area: "RETREAT" },
  "SD04-008": { event: "enters-retreat-by-discard-effect", area: "RETREAT" },
  "SD04-009": { event: "enters-retreat-by-discard-effect", area: "RETREAT" },
  "SD04-017": { event: "base-move", area: "FIELD" },
  "SD04-018": { event: "base-move", area: "FIELD" },
  "SD01-005": { event: "enters-field-by-call", area: "FIELD" },
  "SD01-014": { event: "enters-field-by-call", area: "FIELD" },
  "SD01-015": { event: "enters-field-by-call", area: "FIELD" },
  "SD02-006": [
    { event: "enters-field-by-call", area: "BATTLE" },
    { event: "activate", area: "BATTLE" },
  ],
  "SD02-015": { event: "enters-field-by-call", area: "FIELD" },
  "SD01-001": { event: "this-card-attached", area: "BATTLE" },
  "SP01-014": [
    { event: "follows-host-to-retreat", area: "RETREAT" },
    { event: "activate", area: "HAND" },
  ],
  "SP01-024": { event: "follows-host-to-retreat", area: "RETREAT" },
  "SP01-028": { event: "follows-host-to-retreat", area: "RETREAT" },
  "SP01-037": { event: "follows-host-to-retreat", area: "RETREAT" },
  "SP01-027": { event: "this-card-attached", area: "FIELD" },
  "SP01-029": { event: "activate", area: "BASE" },
  "SP01-021": [
    {
      event: "own-card-enters-field",
      area: "BASE",
      subject: { feature: "Web", otherThanSource: true },
    },
    { event: "this-card-enters-void", area: "VOID", subject: { causeSide: "own" } },
  ],
  "SP01-025": [
    { event: "host-attacks", area: "BATTLE" },
    { event: "enters-field-by-call", area: "FIELD" },
  ],
  "SP01-030": [
    { event: "this-card-attached", area: "FIELD" },
    { event: "activate", area: "BATTLE" },
  ],
  "SP01-053": { event: "opponent-character-attacks", area: "HAND", subject: { feature: "Human" } },
  "SP01-054": { event: "opponent-base-move", area: "BATTLE" },
  "SP01-055": { event: "base-move", area: "FIELD" },
  "SP01-056": { event: "base-move", area: "FIELD" },
  "SP01-060": { event: "base-move", area: "FIELD" },
  "BP01-035": [
    { event: "activate-counter", area: "FIELD" },
    { event: "this-card-attached", area: "BATTLE" },
  ],
  "EB01-014": [
    { event: "this-card-attached", area: "FIELD" },
    { event: "activate", area: "HAND" },
  ],
  "SP01-034": [
    { event: "this-card-attached", area: "FIELD" },
    { event: "activate-counter", area: "FIELD" },
  ],
  "SP01-003": [
    { event: "activate", area: "RETREAT" },
    { event: "enters-field-from-retreat", area: "BATTLE" },
  ],
  "SP01-071": [
    { event: "host-power-decreases", area: "BATTLE", subject: { causeSide: "opponent" } },
    { event: "activate-counter", area: "HAND" },
  ],
  "SP01-064": [
    { event: "activate", area: "FIELD" },
    { event: "opponent-turn-starts", area: "FIELD" },
  ],
  "SP01-026": [
    { event: "activate", area: "FIELD" },
    { event: "activate-counter", area: "HAND" },
  ],
  "SP01-009": [
    { event: "activate", area: "BATTLE" },
    { event: "would-be-attached", area: "BATTLE" },
  ],
  "SP01-002": { event: "would-be-attached", area: "BATTLE" },
  "SP01-065": [
    { event: "activate", area: "FIELD" },
    { event: "opponent-turn-starts", area: "FIELD" },
  ],
  "SP01-061": [
    { event: "activate", area: "HAND" },
    { event: "enters-field", area: "BATTLE" },
  ],
  "SP01-044": { event: "enters-field", area: "BATTLE" },
  "SP01-046": { event: "enters-field", area: "BATTLE" },
  "SP01-047": [
    { event: "activate", area: "HAND" },
    { event: "activate-counter", area: "BATTLE" },
  ],
  "SP01-063": [
    {
      event: "own-character-enters-field",
      area: "HAND",
      subject: { feature: "Web" },
    },
    { event: "enters-field", area: "FIELD" },
  ],
  "SP01-080": [
    { event: "enters-field-by-call", area: "BATTLE" },
    { event: "enters-field-by-call", area: "BASE" },
  ],
  "SP01-059": [
    { event: "activate", area: "HAND" },
    { event: "turn-ends", area: "BATTLE" },
  ],
  "SP01-068": [
    { event: "enters-retreat-by-losing-fight", area: "RETREAT" },
    { event: "this-card-attached", area: "BATTLE" },
  ],
  "SP01-040": { event: "activate", area: "HAND" },
  "SP01-049": { event: "activate", area: "BATTLE" },
  "SP01-070": [
    { event: "this-card-attached", area: "FIELD" },
    { event: "own-character-enters-void", area: "FIELD", subject: { feature: "Web" } },
  ],
  "SP01-074": [
    { event: "this-card-attached", area: "FIELD" },
    { event: "activate", area: "BATTLE" },
  ],
  "SP01-057": {
    event: "opponent-character-enters-field",
    area: "HAND",
    subject: { feature: "Human", level: 2 },
  },
  "SP01-069": { event: "activate-counter", area: "BASE" },
  "SP01-048": { event: "activate-counter", area: "BASE" },
  "SP01-043": { event: "activate-counter", area: "BACK" },
  "BP01-074": { event: "activate-counter", area: "BACK" },
  "BP01-087": { event: "activate-counter", area: "BATTLE" },
  "SP01-076": [
    { event: "activate", area: "RETREAT" },
    { event: "is-attacked", area: "BATTLE" },
  ],
  "SP01-078": { event: "activate", area: "BASE" },
  "BP01-062": { event: "activate-counter", area: "FIELD" },
  "BP01-098": { event: "enters-retreat-by-discard-effect", area: "RETREAT" },
  "SP01-077": { event: "activate-counter", area: "HAND" },
  "SP01-079": { event: "this-card-enters-void", area: "VOID" },
  "SP01-005": { event: "activate-counter", area: "HAND" },
  "SP01-007": { event: "activate-counter", area: "FIELD" },
  "SD01-002": { event: "activate-counter", area: "FIELD" },
  "SD02-002": {
    event: "own-character-enters-retreat-by-losing-fight",
    area: "BATTLE",
    subject: { feature: "Machine" },
  },
  "SP01-036": { event: "activate-counter", area: "FIELD" },
  "SP01-019": { event: "activate", area: "WING" },
  "SP01-072": { event: "activate", area: "BATTLE" },
  "SP01-075": { event: "activate", area: "BACK" },
  "SP01-011": { event: "activate", area: "BATTLE" },
  "SP01-058": { event: "activate", area: "FRONT" },
  "SP01-035": {
    event: "own-character-enters-retreat-by-losing-fight",
    area: "BATTLE",
    subject: { feature: "Human" },
  },
};

/** The kinds the interpreter refuses today (everything else runs, for the restrictions and abilities it records). */
const NOT_RUNNABLE_KINDS: readonly string[] = [];

function relocateAreas(op: EffectOp): string[] {
  switch (op.kind) {
    case "sequence":
      return op.steps.flatMap((s) => relocateAreas(s.op));
    case "conditional":
      return [
        ...relocateAreas(op.then),
        ...(op.otherwise ? relocateAreas(op.otherwise) : []),
      ];
    case "optional":
      return relocateAreas(op.op);
    case "relocate":
      return [op.to.area];
    default:
      return [];
  }
}

describe("trigger tags", () => {
  const entries = Object.entries(CARD_SCRIPTS);
  // One row per tagged clause: [key, clause index, clause].
  const tagged: [string, number, EffectIR][] = entries.flatMap(([key, script]) =>
    scriptClauses(script).flatMap((ir, i): [string, number, EffectIR][] =>
      ir.trigger !== undefined ? [[key, i, ir]] : [],
    ),
  );

  it("tags exactly the pinned scripts, with the pinned event and area", () => {
    const taggedKeys = [...new Set(tagged.map(([key]) => key))].sort();
    expect(taggedKeys).toEqual(Object.keys(TAGGED).sort());
    expect(tagged).toHaveLength(266);
    for (const [key, i, ir] of tagged) {
      const want = TAGGED[key];
      expect(ir.trigger).toEqual(Array.isArray(want) ? want[i] : want);
    }
  });

  it("tags only runnable scripts", () => {
    for (const [, , ir] of tagged) {
      const op = ir.op;
      for (const kind of kindsIn(op))
        expect(NOT_RUNNABLE_KINDS).not.toContain(kind);
      // A relocate to the FIELD or the BATTLE is run: the lane is the player's choice
      // (`EffectInvocation.placement`), so the destination no longer makes a script unrunnable.
      for (const area of relocateAreas(op))
        expect(EFFECT_DESTINATION_AREAS).toContain(area);
    }
  });

  it("uses an area of FIELD, BATTLE, FRONT, WING, BACK, BASE, HAND, RETREAT or VOID", () => {
    for (const [, , ir] of tagged) {
      expect([
        "FIELD",
        "BATTLE",
        "FRONT",
        "WING",
        "BACK",
        "BASE",
        "HAND",
        "RETREAT",
        "VOID",
      ]).toContain(ir.trigger?.area);
    }
  });
});

describe("oncePerTurn marker", () => {
  it("is set on EB01-007, BP01-009, BP01-016, EB01-010, SD03-009, SP01-016, SD02-005, SD02-008, SD04-007, SD04-011, BP01-019, EB01-008, SD03-005, SD04-006, BP01-023, BP01-035#0, BP01-045, BP01-047, BP01-069, BP01-073, BP01-105, SP01-006, SP01-023#1, SP01-043, SP01-062, SP01-042#0, SP01-042#1, SD03-008, SD01-003, SD01-016, BP01-096, BP01-108, BP01-113, BP01-091, BP01-048, BP01-070, BP01-067, SD04-004, PB01-011, SP01-012, SD01-001, SP01-021#0, SD03-017, SP01-020, SP01-038, SD02-009, SD02-011, SD03-006, SP01-008, SP01-010, SP01-055, SP01-056, SP01-060, SP01-049, SP01-069, SP01-078, BP01-062, SP01-007, SD01-002, SP01-036, SP01-019, SP01-072, SP01-075, SP01-011, SP01-058, BP01-101, SP01-066, SP01-029, SP01-064#0, SP01-064#1, SP01-065#0, SP01-065#1, SP01-047#1, SP01-026#0, SP01-009#0, SP01-002, SP01-048, BP01-074, BP01-087, SP01-034#1, BP01-010#1, BP01-104#1, SD02-006#1, SP01-030#1 and SP01-074#1 alone and absent (not undefined-valued) everywhere else", () => {
    for (const [baseNo, script] of Object.entries(CARD_SCRIPTS)) {
      const clauses = scriptClauses(script);
      // Keyed by cardNo for a one-clause card, `<cardNo>#<index>` for a multi-clause card.
      for (const [i, ir] of clauses.entries()) {
      const cardNo = clauses.length === 1 ? baseNo : `${baseNo}#${i}`;
      if (
        cardNo === "EB01-007" ||
        cardNo === "BP01-009" ||
        cardNo === "BP01-016" ||
        cardNo === "EB01-010" ||
        cardNo === "SD03-009" ||
        cardNo === "SP01-016" ||
        cardNo === "SD02-005" ||
        cardNo === "SD02-008" ||
        cardNo === "SD04-007" ||
        cardNo === "SD04-011" ||
        cardNo === "BP01-019" ||
        cardNo === "EB01-008" ||
        cardNo === "SD03-005" ||
        cardNo === "SD04-006" ||
        cardNo === "BP01-023" ||
        cardNo === "BP01-035#0" ||
        cardNo === "BP01-045" ||
        cardNo === "BP01-047" ||
        cardNo === "BP01-096" ||
        cardNo === "SD01-016" ||
        cardNo === "SD01-003" ||
        cardNo === "SP01-042#0" ||
        cardNo === "SP01-042#1" ||
        cardNo === "SD03-008" ||
        cardNo === "BP01-069" ||
        cardNo === "BP01-073" ||
        cardNo === "BP01-105" ||
        cardNo === "SP01-006" ||
        cardNo === "SP01-023#1" ||
        cardNo === "SP01-043" ||
        cardNo === "SP01-062" ||
        cardNo === "SP01-049" ||
        cardNo === "SP01-069" ||
        cardNo === "SP01-078" ||
        cardNo === "BP01-062" ||
        cardNo === "SP01-007" ||
        cardNo === "SD01-002" ||
        cardNo === "SP01-036" ||
        cardNo === "SP01-019" ||
        cardNo === "SP01-072" ||
        cardNo === "SP01-029" ||
        cardNo === "SP01-075" ||
        cardNo === "SP01-011" ||
        cardNo === "SP01-058" ||
        cardNo === "BP01-101" ||
        cardNo === "SP01-066" ||
        cardNo === "SP01-047#1" ||
        cardNo === "BP01-108" ||
        cardNo === "BP01-113" ||
        cardNo === "BP01-091" ||
        cardNo === "BP01-048" ||
        cardNo === "BP01-070" ||
        cardNo === "BP01-067" ||
        cardNo === "SD04-004" ||
        cardNo === "PB01-011" ||
        cardNo === "SP01-012" ||
        cardNo === "SD01-001" ||
        cardNo === "SP01-021#0" ||
        cardNo === "SD03-017" ||
        cardNo === "SP01-020" ||
        cardNo === "SP01-038" ||
        cardNo === "SD02-009" ||
        cardNo === "SD02-011" ||
        cardNo === "SD03-006" ||
        cardNo === "SP01-008" ||
        cardNo === "SP01-010" ||
        cardNo === "SP01-055" ||
        cardNo === "SP01-056" ||
        cardNo === "SP01-060" ||
        cardNo === "SP01-064#0" ||
        cardNo === "SP01-064#1" ||
        cardNo === "SP01-065#0" ||
        cardNo === "SP01-065#1" ||
        cardNo === "SP01-026#0" ||
        cardNo === "SP01-009#0" ||
        cardNo === "SP01-002" ||
        cardNo === "SP01-048" ||
        cardNo === "BP01-074" ||
        cardNo === "BP01-087" ||
        cardNo === "SP01-034#1" ||
        cardNo === "BP01-010#1" ||
        cardNo === "BP01-104#1" ||
        cardNo === "SD02-006#1" ||
        cardNo === "SP01-030#1" ||
        cardNo === "SP01-074#1"
      ) {
        expect(ir.oncePerTurn).toBe(true);
      } else {
        expect("oncePerTurn" in ir).toBe(false);
      }
      }
    }
  });
});

describe("the other per-turn limits", () => {
  const clausesWith = (key: "usesPerTurn" | "useSlot"): string[] =>
    Object.entries(CARD_SCRIPTS).flatMap(([cardNo, script]) =>
      scriptClauses(script).flatMap((ir, i) => (key in ir ? [`${cardNo}#${i} ${ir[key]}`] : [])),
    );

  it("sets TWICE PER TURN on SD03-008 alone, and a second limit on SP01-042 alone", () => {
    expect(clausesWith("usesPerTurn")).toEqual(["SD03-008#0 2"]);
    expect(clausesWith("useSlot")).toEqual(["SP01-042#1 second"]);
  });
});

describe("partial marker", () => {
  it("is set on no script, and absent rather than undefined-valued", () => {
    for (const [cardNo, script] of Object.entries(CARD_SCRIPTS)) {
      for (const ir of scriptClauses(script)) expect("partial" in ir, cardNo).toBe(false);
    }
  });
});

describe("SP01-041 and SP01-068 look for a Machine in the same places", () => {
  type Conditional = Extract<EffectOp, { kind: "conditional" }>;
  /** Every place the Machine check reads, in order, with what runs when it finds one. */
  function machineChecks(op: EffectOp | null | undefined): Conditional[] {
    if (op === null || op === undefined) return [];
    if (op.kind === "sequence") return op.steps.flatMap((s) => machineChecks(s.op));
    if (op.kind !== "conditional") return [];
    const own =
      op.condition.kind === "have" && op.condition.filter.feature === "Machine" ? [op] : [];
    return [...own, ...machineChecks(op.then), ...machineChecks(op.otherwise)];
  }
  const checksOf = (cardNo: string, clause: number): Conditional[] => {
    const script = Object.entries(CARD_SCRIPTS).find(([key]) => key === cardNo)?.[1];
    return script === undefined ? [] : machineChecks(scriptClauses(script)[clause]?.op);
  };
  const places = (checks: readonly Conditional[]): unknown[] =>
    checks.map(({ condition: c }) => (c.kind === "have" ? [c.side, c.area, c.min, c.max] : []));

  it.each([
    ["SP01-041", 0, "prune"],
    ["SP01-068", 1, "cover"],
  ])("%s reads both FIELDs, then the Attached Cards of both (301.25.k)", (cardNo, clause, kind) => {
    const checks = checksOf(cardNo, clause);
    expect(places(checks)).toEqual([
      ["self", "FIELD", 1, null],
      ["opponent", "FIELD", 1, null],
      ["self", "ATTACHED", 1, null],
      ["opponent", "ATTACHED", 1, null],
    ]);
    // One Machine in any of the places is enough, and with none nothing runs.
    expect(checks.map((op) => op.then.kind)).toEqual([kind, kind, kind, kind]);
    expect(checks.at(-1)?.otherwise).toBeNull();
  });

  it("only SP01-068 prints \"except this card\"", () => {
    const excepts = (cardNo: string, clause: number): boolean[] =>
      checksOf(cardNo, clause).map(({ condition: c }) => c.kind === "have" && c.filter.exceptSource === true);
    expect(excepts("SP01-041", 0)).toEqual([false, false, false, false]);
    expect(excepts("SP01-068", 1)).toEqual([true, true, true, true]);
  });
});
