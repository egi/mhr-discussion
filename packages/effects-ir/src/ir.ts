/**
 * The effect IR: what a scripted card effect is, as data.
 *
 * A script never mutates the board. It emits a value of the types in this file, and an
 * interpreter decides whether that value can run against a given state. Nothing here
 * has runtime behaviour beyond a handful of const tables, and the file imports no React,
 * DOM or store code, so the vocabulary stays usable from Node, a Worker or a build script.
 *
 * ## Why these kinds
 *
 * The first 19 kinds are read off the literal English text of a 47-card pilot (TRIG, ACTI and
 * COUNTER-ACTI clauses, no AUTO text) recorded in `pilot.test.ts`, not imagined. That
 * file lists the kinds with their semantics and asserts that each one is exercised by a
 * real card. The kinds after `optional` were added from a survey of every unfinished effect
 * text; each is appended, never inserted, so a stored tag keeps its meaning. A new verb is a deliberate change to that evidence and to this union, never
 * something a single card script can introduce on its own.
 *
 * ## Why closed
 *
 * `EffectOp` is a discriminated union on `kind`, and the interpreter's `switch` over it is
 * exhaustive, so a kind that is not handled is a compile error. No variant has a card-name
 * field or a free-text matcher: a target is a side, an area and a filter over the card
 * facts the rules actually use (colour, Lv, Power, feature, face-down). That makes
 * `if (card.name === ...)` unrepresentable rather than merely discouraged. A card whose
 * text needs a name match, or any other shape the vocabulary lacks, has no script; it
 * falls back to the manual path and stays fully playable.
 *
 * Every numeric change carries a `duration`, and the only duration is `this-turn`.
 * Anything that lasts longer or depends on a continuing condition is a continuous effect,
 * which this vocabulary deliberately does not model.
 *
 * ## `rulesVersion`
 *
 * An `EffectIR` records the rules revision its script was written against. The
 * interpreter compares it with the engine's current revision and refuses a mismatch as
 * stale instead of running a script that may no longer say what the rules say.
 */

import type { EditTarget, CardColor, CardNo, Ability } from '@mhr/core';

/** Which seat a selector or an effect refers to, relative to the effect's controller. */
export const EFFECT_SIDES = ['self', 'opponent'] as const;
export type EffectSide = (typeof EFFECT_SIDES)[number];

/**
 * The areas card text names, kept as the printed words rather than expanded into zones,
 * so a script reads like the card it implements. Resolving a word to board zones is the
 * interpreter's job.
 */
export const EFFECT_AREAS = [
  'FIELD',
  'BATTLE',
  'FRONT',
  'WING',
  'BACK',
  'BASE',
  'HAND',
  'DECK',
  'RETREAT',
  'VOID',
  'ATTACHED',
] as const;
export type EffectArea = (typeof EFFECT_AREAS)[number];

/**
 * The engine action outcomes a script can be tagged with. Append-only: a stored tag must
 * keep its meaning.
 * - `enters-field-by-call`: the card was CALLed onto the field (a structural `call` action;
 *   a COUNTER CALL is the same action).
 * - `enters-field`: the card entered the field; today the engine can only express that as a
 *   CALL, so it fires on CALL only.
 * - `attacks`: the card was the attacker of a structural `attack`. An optional `attacker`
 *   filter on the trigger narrows which attacker counts ("when your red character attacks").
 * - `base-move`: a structural `base-move` where exactly one end is a BATTLE lane and the
 *   other is the BASE (301.24.a); BASE-to-BASE rearrangement does not count.
 * - `activate`: a player-initiated Activated Effect (201.10.f.2).
 * - `activate-counter`: a COUNTER-Activated Effect (201.10.f.3).
 *
 * The appended events fall in three groups. "Self" events name the carrier itself ("when this card
 * enters RETREAT"). "Seat" events are seen by every face-up card of one seat standing in the tag's
 * area ("when your opponent's character enters the field"); the optional `subject` filter narrows
 * which character counts. Turn events (`turn-starts`, `opponent-turn-starts`, `turn-ends`) have no
 * event card. The Power-change family is read off the settled before/after difference of effective
 * Power and R, once per applied action: `power-increases` and `power-decreases` are seen by the card
 * whose Power changed ("this card"), `own-character-power-increases`/`-decreases` by every face-up
 * card of the seat that controls the changed character, `host-power-decreases` by the cards attached
 * to it, and `own-character-r-or-power-increases` also counts an R-only increase. The changed amount
 * is available to the effect as the `power-increase-value` scale source. `would-be-attached` is seen by
 * the host a card is attached to, at the ordinary after-attach moment (discussion 45), with the
 * attachment as the subject and the card whose effect attached it as the cause.
 *
 * What counts as entering the FIELD. The FIELD is BATTLE and BASE together (302.1.a), so a character
 * that arrives face up in BASE counts for `own-character-enters-field`,
 * `opponent-character-enters-field` and `opponent-character-enters-field-by-effect`. None of the
 * three ever counts an attached card, because an attached card is not a character (HEAD-JUDGE,
 * discussion 47). A text that says "your card" uses `own-card-enters-field`, which does count it.
 *
 * The last group:
 * - `any-turn-ends`: the end of every turn, whoever's it is, seen by the cards of both seats. A text
 *   that says "your turn" uses `turn-ends`, which is seen only by the seat whose turn ended.
 *   USER-DECISION following mhrdecklab RS-039.
 * - `own-card-enters-field`: any face-up card of the seat was placed onto the FIELD, a card attached
 *   from outside the FIELD included (301.25.a). USER-DECISION following mhrdecklab RS-060, RS-068.
 * - `own-character-wins-fight`: a character of the seat won a fight, by attacking or by defending;
 *   the subject is the winner. USER-DECISION following mhrdecklab RS-039.
 * - `own-character-enters-field-by-call`: a character of the seat entered the FIELD by CALL or
 *   COUNTER CALL (English card text).
 * - `own-character-enters-retreat-by-fight-or-opponent-effect`: a character of the seat went from
 *   BATTLE to RETREAT by a lost fight, by Both Lose, by an effect the opponent controls, or by a
 *   Power of 0 the opponent caused. HEAD-JUDGE, mhrdecklab RS-023 and RS-031.
 * - `own-base-count-increases`: the seat's BASE holds more cards than before, attached cards
 *   counted; at most once per applied action. USER-DECISION following mhrdecklab RS-110.
 */
export const EFFECT_TRIGGER_EVENTS = [
  'enters-field-by-call',
  'enters-field',
  'attacks',
  'base-move',
  'activate',
  'activate-counter',
  // Appended after the first six; a stored tag keeps its meaning, so none of these is reordered.
  'attacks-weakness-successfully',
  'both-lose',
  'card-moved-to-deck-bottom',
  'enters-field-by-effect',
  'enters-field-from-retreat',
  'enters-retreat-by-call',
  'enters-retreat-by-discard-effect',
  'enters-retreat-by-losing-fight',
  'enters-retreat-from-field',
  'enters-retreat-from-field-by-effect',
  'follows-host-to-retreat',
  'host-attacks',
  'is-attacked',
  'opponent-base-move',
  'opponent-character-attacks',
  'opponent-character-enters-field',
  'opponent-character-enters-field-by-effect',
  'opponent-set-card-in-base-increases',
  'opponent-turn-starts',
  'own-character-attacked',
  'own-character-enters-field',
  'own-character-enters-retreat',
  'own-character-enters-retreat-by-losing-fight',
  'own-character-enters-void',
  'own-character-loses-fight',
  'own-weakness-attacked',
  'power-decreases',
  'power-increases',
  'this-card-attached',
  'this-card-enters-void',
  'turn-ends',
  'turn-starts',
  'wins-fight',
  'wins-fight-by-attacking',
  'would-be-attached',
  // Power-change family, appended last (a stored tag keeps its meaning).
  'host-power-decreases',
  'own-character-power-decreases',
  'own-character-power-increases',
  'own-character-r-or-power-increases',
  // Turn-end, placement, fight and BASE-count events, appended last (a stored tag keeps its meaning).
  'any-turn-ends',
  'own-card-enters-field',
  'own-character-wins-fight',
  'own-character-enters-field-by-call',
  'own-character-enters-retreat-by-fight-or-opponent-effect',
  'own-base-count-increases',
] as const;
export type EffectTriggerEvent = (typeof EFFECT_TRIGGER_EVENTS)[number];

/**
 * When a script fires on its own: the event, and the Effect Location the card must stand in
 * when the event happens (201.10.d.2).
 */
export type EffectTrigger = {
  readonly event: EffectTriggerEvent;
  readonly area: EffectArea;
  /**
   * Narrows which attacker fires an `attacks` trigger. Append-only: left out when the text
   * does not ask for it, so a tag written before this field existed reads and hashes the
   * same. Valid only on the `attacks` event.
   */
  readonly attacker?: AttackerFilter | undefined;
  /**
   * Narrows which character an appended seat event counts ("your blue character", "an opponent
   * character with Lv4 or above"). Append-only and optional, so a tag written before it existed
   * reads and hashes the same. Not valid on `attacks` (which has `attacker`) or the two
   * activation events.
   */
  readonly subject?: TriggerSubjectFilter | undefined;
};

/**
 * Which character a seat event counts. Every present key must hold of the event's character;
 * colour, Lv and feature are the printed values, `lane` is where it stands when the event happens.
 */
export type TriggerSubjectFilter = {
  readonly color?: CardColor | undefined;
  readonly feature?: string | undefined;
  /** Printed Lv equal to this. */
  readonly level?: number | undefined;
  readonly levelAtLeast?: number | undefined;
  readonly levelAtMost?: number | undefined;
  /**
   * Effective Lv (the printed Lv as changed by effects) equal to this, read at the event. Unlike
   * `level` this is not the printed value. User decision 2026-11-20, discussion 56 (the rulebook is
   * silent on an effective Lv). Append-only: left out when unused.
   */
  readonly effectiveLevel?: number | undefined;
  /**
   * `level`, `levelAtLeast` and `levelAtMost` compare the subject's current Lv at the event (the
   * printed Lv as changed by effects) instead of the printed Lv. USER-DECISION 2027-01-01,
   * provisional: plain "Lv" means the current Lv, the printed Lv only where the text says
   * "original" (CR 301.6.a). `effectiveLevel` keeps its meaning. Append-only: left out when unused.
   */
  readonly currentLevel?: true | undefined;
  readonly lane?: 'FRONT' | 'WING' | 'BACK' | undefined;
  /**
   * Fires only while the card carrying the script belongs to the active player (`'own'`) or to
   * the other player (`'opponent'`), read when the event happens. Append-only: left out when unused.
   */
  readonly turn?: 'own' | 'opponent' | undefined;
  /**
   * For a power-change event: fires only when the effect that caused the change is controlled by
   * the seat of the card carrying the script (`'own'`) or by the other seat (`'opponent'`), read
   * when the event happens. An event with no determinable cause never passes; a battle result is
   * not an effect and gives no cause (user decision D-12, 2026-11-13). Append-only: left out when unused.
   *
   * Also valid on `this-card-enters-void` ("enters VOID by your effect"), where the cause is the
   * effect that moved the card; a cost or a game rule is not an effect and never passes
   * (USER-DECISION following mhrdecklab RS-059).
   */
  readonly causeSide?: 'own' | 'opponent' | undefined;
  /**
   * For a self event that puts the card into VOID: the area the card left ("enters VOID from
   * RETREAT", English card text). Append-only: left out when unused.
   */
  readonly fromArea?: EffectArea | undefined;
  /**
   * Leaves out the card carrying the script, so a card does not count itself ("another of your
   * characters"). USER-DECISION following mhrdecklab RS-039 and RS-068. Append-only: left out when
   * unused.
   */
  readonly otherThanSource?: true | undefined;
};

/**
 * Which attacker counts for an `attacks` trigger. `controller: 'self'` means the attacker
 * belongs to the same player as the card carrying the script; `color` is matched against the
 * attacker's printed colour. `feature`, when present, must equal one of the attacker's printed
 * traits (the feature field split on "/"); append-only, so absent means no feature requirement
 * and earlier tags read and hash as before.
 */
export type AttackerFilter = {
  readonly controller: 'self';
  readonly color?: CardColor | undefined;
  readonly feature?: string | undefined;
};

/** Where a relocated card can end up. The deck is addressed by end, as the text does. */
export const EFFECT_DESTINATION_AREAS = [
  'FIELD',
  'BATTLE',
  'FRONT',
  'WING',
  'BACK',
  'BASE',
  'HAND',
  'DECK-TOP',
  'DECK-BOTTOM',
  'RETREAT',
  'VOID',
] as const;
export type EffectDestinationArea = (typeof EFFECT_DESTINATION_AREAS)[number];

/** The three numbers an effect can change: Power, R and Lv. */
export const EFFECT_STATS = ['power', 'r', 'lv'] as const;
export type EffectStat = (typeof EFFECT_STATS)[number];

/** The stats a "changes to N" effect sets outright. Power is only ever modified. */
export const EFFECT_SETTABLE_STATS = ['r', 'lv'] as const satisfies readonly EffectStat[];
export type EffectSettableStat = (typeof EFFECT_SETTABLE_STATS)[number];

/**
 * What an "X is ..." clause counts, as a closed set. `none` means the delta is used as
 * written; any other source multiplies `delta` by the counted quantity, so "Power+X000"
 * is `delta: 1000` scaled by the source and "Power-X" is `delta: -1`.
 */
export const EFFECT_SCALE_SOURCES = [
  'none',
  'self-power',
  'characters-in-void',
  'opponent-characters-in-battle',
  'discarded-lv-total',
  // Appended after the first five; a stored tag keeps its meaning.
  'abilities-on-opponent-battle',
  'attached-cards-of-source',
  'cards-in-hand',
  'non-attacking-own-characters',
  'opponent-characters-on-wing',
  'opponent-front-power-per-3000',
  'original-r-of-host',
  'own-characters-in-battle-matching',
  'own-characters-in-field-matching',
  'own-characters-in-retreat-matching',
  'own-characters-with-original-power-500-in-battle',
  'power-increase-value',
  'power-of-selected-card',
  'pruned-lv-total',
  'retreated-card-count',
  'retreated-lv-total',
  'set-cards-in-base',
  'source-lv',
  'target-attached-cards-matching',
  'total-power-own-battle',
  /** Counts the cards matching `stat-mod.scaleCount` (side, area, filter, except this card). */
  'filtered-count',
  /** The effective Power of the card the source is attached to. */
  'host-power',
  /**
   * The current Power of the effect's own card, as changed by effects; `self-power` stays the printed
   * one. USER-DECISION, provisional on the unruled engine reading `effective-power-lv-basis`
   * (301.6.a says "Original" where the printed value is meant). Append-only.
   */
  'self-current-power',
] as const;
export type EffectScaleSource = (typeof EFFECT_SCALE_SOURCES)[number];

/** The cards a `filtered-count` scale counts. */
export type ScaleCount = {
  readonly side: EffectSide;
  readonly area: EffectArea;
  readonly filter: EffectFilter;
  /** Leaves out the card the script belongs to ("other than this card"). */
  readonly exceptSource: boolean;
};

/**
 * The names a pick can be bound to inside one effect ("pick A", "pick B"). Append-only: a
 * stored name keeps its meaning.
 */
export const EFFECT_PICK_NAMES = ['A', 'B'] as const;
export type EffectPickName = (typeof EFFECT_PICK_NAMES)[number];

/** What a restriction forbids for the rest of the turn. */
export const EFFECT_RESTRICTIONS = [
  'move',
  'attack',
  // Appended: the prevention-shaped restrictions a card can carry.
  /** The card cannot be affected by the effect of a character at or under `limit.lv`. */
  'affected-by-effects',
  /** The host can attack only the lane or Lv named by `limit`. */
  'attack-target',
  /** The card is not retreated by Both Lose. */
  'retreat-by-both-lose',
  /**
   * The player cannot retreat the character to pay a CALL cost (301.19.b). Without a `limit` it
   * names the one card the `target` resolves to; with a `limit` it names the controller's
   * characters by operand (the `target` is `source` and is not used to pick cards), and the entry
   * applies to characters on the field now and to those that enter later this turn.
   */
  'retreat-to-call',
] as const;
export type EffectRestriction = (typeof EFFECT_RESTRICTIONS)[number];

/** The lanes an `attack-target` restriction can name. */
export const EFFECT_RESTRICTION_LANES = ['FRONT', 'WING', 'BACK'] as const;
export type EffectRestrictionLane = (typeof EFFECT_RESTRICTION_LANES)[number];

/** How a `retreat-to-call` operand compares a character's Lv with `limit.lv`. */
export const EFFECT_RESTRICTION_DIRECTIONS = ['at-least', 'at-most', 'exact'] as const;
export type EffectRestrictionDirection = (typeof EFFECT_RESTRICTION_DIRECTIONS)[number];

/**
 * The operand of a restriction that needs one: a Lv bound ("Lv6 only", "Lv4 or below") and/or a
 * lane ("FRONT only"). `null` means the restriction does not name that part.
 */
export type RestrictionLimit = {
  readonly lv: number | null;
  readonly lane: EffectRestrictionLane | null;
  /**
   * For `retreat-to-call`: whether the characters named are those at or above `lv`, at or below
   * it, or exactly at it; the Lv is the effective Lv. Absent for every other restriction, where
   * `lv` keeps its meaning (append-only).
   */
  readonly direction?: EffectRestrictionDirection | undefined;
};

/** The named abilities an effect can hand out. Drawn from Rule 305, never extended here. */
export const EFFECT_GRANTABLE_ABILITIES = [
  'BLOCK',
  'DOUBLE ATTACK',
  'ASSAULT',
  'AIR-ATTACK',
] as const satisfies readonly Ability[];
export type EffectGrantableAbility = (typeof EFFECT_GRANTABLE_ABILITIES)[number];

/** Which end of a deck an effect works on. */
export const EFFECT_DECK_ENDS = ['top', 'bottom'] as const;
export type EffectDeckEnd = (typeof EFFECT_DECK_ENDS)[number];

/** What happens to milled cards: `discard` sends them to RETREAT, `prune` to VOID. */
export const EFFECT_MILL_DISPOSALS = ['discard', 'prune'] as const;
export type EffectMillDisposal = (typeof EFFECT_MILL_DISPOSALS)[number];

/** What happens to the cards a `dig` did not pick. */
export const EFFECT_DIG_REMAINDERS = ['discard', 'prune', 'bottom'] as const;
export type EffectDigRemainder = (typeof EFFECT_DIG_REMAINDERS)[number];

/** Whether a sequence step runs unconditionally or only if the previous step was done. */
export const EFFECT_STEP_GATES = ['always', 'if-done'] as const;
export type EffectStepGate = (typeof EFFECT_STEP_GATES)[number];

/**
 * A resolved board address, exactly what the manual primitives accept. An effect's
 * relative selectors are turned into these by the interpreter once it knows who controls
 * the effect and which cards are on the board. `EditTarget` stays the source of truth
 * for the shape.
 */
export type ResolvedTarget = EditTarget;

/**
 * Which cards a selector may pick, over the facts the rules use. Every field is required
 * and `null` means "no constraint", so a filter is always one flat literal and a missing
 * field is a type error rather than a silent wildcard. There is deliberately no name
 * field. `feature` is a trait such as `Human`, taken from the card's features.
 */
export type EffectFilter = {
  readonly color: CardColor | null;
  readonly lvMin: number | null;
  readonly lvMax: number | null;
  readonly powerMin: number | null;
  readonly powerMax: number | null;
  readonly feature: string | null;
  /** `true` restricts to characters, `false` allows any card ("cards" rather than "characters"). */
  readonly characterOnly: boolean;
  /** `true` only face-down ("set") cards, `false` only face-up, `null` either. */
  readonly faceDown: boolean | null;
  /** Excludes the effect's own card ("except this card"). */
  readonly exceptSource: boolean;
  /**
   * Keeps cards whose name contains this text, ignoring case ("characters with Ultron in their
   * names"). A character's name is all the text in it (201.7.b). Left out when the text does not
   * ask for a name, so a filter written before this field existed reads and hashes the same.
   */
  readonly nameIncludes?: string | undefined;
  /**
   * Drops cards whose name contains this text, ignoring case ("without Wasp in its name").
   * Append-only, like `nameIncludes`.
   */
  readonly nameExcludes?: string | undefined;
  /**
   * Requires a name different from the effect's own card (`source`) or from the cards picked
   * earlier in the same effect (`selected`). Append-only.
   */
  readonly differentNameFrom?: 'source' | 'selected' | undefined;
  /** Requires the same name as a card picked earlier in the same effect. Append-only. */
  readonly sameNameAsSelected?: boolean | undefined;
  /** Which bound pick `sameNameAsSelected` and `lvOffsetFromSelected` read; pick A when left out. Append-only. */
  readonly ref?: EffectPickName | undefined;
  /** Requires the same Lv as a card shown earlier in the same effect. Append-only. */
  readonly lvSameAsRevealed?: boolean | undefined;
  /** Requires Lv equal to the Lv of a card picked earlier plus this offset ("Lv X+1"). Append-only. */
  readonly lvOffsetFromSelected?: number | undefined;
  /** One card per side with the same Lv ("1 of each player's characters with the same Lv"). Append-only. */
  readonly equalLvAcrossSides?: boolean | undefined;
  /** Keeps only the candidates with the highest or lowest value of a stat. Append-only. */
  readonly extreme?: { readonly stat: 'lv' | 'power'; readonly which: 'highest' | 'lowest' } | undefined;
  /** Lv ceiling (`max`) or exact Lv (`exact`) equal to a counted quantity X. Append-only. */
  readonly lvBy?: { readonly mode: 'max' | 'exact'; readonly source: EffectScaleSource } | undefined;
  /** Keeps only characters with no effects (vanilla). Append-only. */
  readonly noEffects?: boolean | undefined;
  /** Lv, Power and R bounds read the printed (original) value. Append-only. */
  readonly original?: boolean | undefined;
  /** Keeps only cards that have an AUTO effect in their text. Append-only. */
  readonly hasAutoEffect?: boolean | undefined;
  /** Keeps only cards that did not attack this turn (a declared attack counts as attacked). Append-only. */
  readonly notAttackedThisTurn?: boolean | undefined;
  /** Keeps only cards whose R is at least this, read the way `lvMin` reads Lv. Append-only; absent means no constraint. */
  readonly rMin?: number | undefined;
  /**
   * The card must also match at least one of these filters. Each member is a full filter, so
   * every facet is available inside it. An empty list matches nothing. Append-only.
   */
  readonly anyOf?: readonly EffectFilter[] | undefined;
  /**
   * `powerMin` and `powerMax` read the current Power, as changed by effects. USER-DECISION,
   * provisional on the unruled engine reading `effective-power-lv-basis` (301.6.a says "Original"
   * where the printed value is meant). Append-only: left out when unused.
   */
  readonly currentPower?: true | undefined;
  /**
   * `lvMin`, `lvMax`, `lvBy` and `lvSameAsRevealed` compare the candidate's current Lv, as changed
   * by effects, instead of the printed Lv. USER-DECISION 2027-01-01, provisional: plain "Lv" means
   * the current Lv, the printed Lv only where the text says "original" (CR 301.6.a); cards that
   * print "original" keep the printed Lv. `equalLvAcrossSides` also compares the current Lvs on
   * both sides. `lvOffsetFromSelected` is not affected: it already reads the current Lv.
   * Append-only: left out when unused.
   */
  readonly currentLevel?: true | undefined;
};

/**
 * What an op acts on.
 *
 * `source` is the card the script belongs to. `subject` is the card the effect's trigger
 * or an earlier step already pinned down ("that character", "its target"). `selected`
 * picks cards by side, area and filter; `count: null` means every match ("all"), and
 * `upTo` allows fewer than `count` ("up to 3").
 */
export type EffectTarget =
  | { readonly kind: 'source' }
  | { readonly kind: 'subject' }
  | {
      readonly kind: 'selected';
      readonly side: EffectSide;
      readonly area: EffectArea;
      readonly count: number | null;
      readonly upTo: boolean;
      readonly filter: EffectFilter;
      /**
       * The card is picked at random; the pick travels in the action so a replay is the same.
       * Append-only: left out for a chosen pick.
       */
      readonly random?: boolean | undefined;
      /**
       * Binds the picked card to a name so a later `named` target, reference facet or
       * `scaleFrom` can refer to it. Append-only: left out for an unnamed pick.
       */
      readonly bind?: EffectPickName | undefined;
      /**
       * The cards attached to the cards in `area` (at any depth) are pickable too, each as a card
       * of its own ("2 of your cards in BASE", where a BASE host may be declared with its
       * attachment). Append-only: left out when only the area's own cards are pickable.
       */
      readonly includeAttached?: boolean | undefined;
      /**
       * The pool is the union of both seats' matching cards ("any Human character on the field",
       * either player's). `side` stays the nominal seat and only decides the order: that seat's
       * cards come first. Append-only: left out when only one seat's cards are pickable.
       */
      readonly eitherSide?: boolean | undefined;
      /**
       * The pool is the union of these areas on the target's side, in list order, in addition to
       * `area`, which stays the nominal first area ("1 of your characters in WING or BACK").
       * Append-only: left out when only `area` is pickable.
       */
      readonly areas?: readonly EffectArea[] | undefined;
      /**
       * The resolved count is `count` multiplied by the value of this scale source (the same
       * convention as `stat-mod.delta` times a scale), so `count` is the per-unit multiplier,
       * normally 1. Invalid with `count: null`. Append-only: left out for the literal count.
       */
      readonly countScale?: EffectScaleSource | undefined;
      /**
       * Narrows an `ATTACHED` pool by the card each candidate hangs directly under: `'source'` keeps
       * the cards attached to this card, `'not-source'` drops them (rule 301.25.b: an Attached
       * Card cannot attach to the card it is attached to). Append-only: left out for the whole
       * pool; used only with `area: 'ATTACHED'`.
       */
      readonly attachedTo?: 'source' | 'not-source' | undefined;
      /**
       * The pool is the first (`'top'`) or last (`'bottom'`) `count` cards of the DECK, so the
       * player is never asked to choose among them. Valid only with `area: 'DECK'`, a numeric
       * `count` and `upTo: false`. Append-only: left out when unused, so earlier IR reads and
       * hashes the same.
       */
      readonly deckEnd?: EffectDeckEnd | undefined;
      /**
       * The opponent of the effect's controller makes the pick ("chosen by your opponent"). The
       * controller is the player whose FIELD the card stands on, not its owner (301.3, 301.4).
       * USER-DECISION following mhrdecklab RS-041. Append-only: left out when unused, i.e. when the
       * controller picks.
       */
      readonly chosenBy?: 'opponent' | undefined;
    }
  /** The character the source card is attached to ("the character this card is attached to"). */
  | { readonly kind: 'host-of-source' }
  /** The card an earlier `selected` target bound to `name`. Append-only. */
  | { readonly kind: 'named'; readonly name: EffectPickName }
  /** The character whose attack fired the effect ("that your character"). Append-only. */
  | { readonly kind: 'attacker' }
  /** The character that won the fight that retreated the subject ("the winner"). Append-only. */
  | { readonly kind: 'winner' }
  /**
   * The characters (and empty lanes, each a Weakness) the attacker in progress may legally attack,
   * other than the current Attack Target; one is chosen. Read from the attack in progress when the
   * step resolves. Append-only. Rule 303.2.a.4.3.1.1.
   */
  | { readonly kind: 'retarget-candidate' };

/** Where a relocated card goes, and whether it lands face down. */
export type EffectDestination = {
  readonly side: EffectSide;
  readonly area: EffectDestinationArea;
  readonly faceDown: boolean;
};

/** The closed set of conditions an effect can test. */
export type EffectCondition =
  /**
   * The side has between `min` and `max` matching cards in the area (`max: null` is no upper bound).
   * With `differentNameFrom: 'selected'` in the filter the cards are counted by name: cards with the
   * same name count once ("3 characters with different name").
   */
  | {
      readonly kind: 'have';
      readonly side: EffectSide;
      readonly area: EffectArea;
      readonly filter: EffectFilter;
      readonly min: number;
      readonly max: number | null;
    }
  /** The controller has fewer matching cards in the area than the opponent. */
  | {
      readonly kind: 'fewer-than-opponent';
      readonly area: EffectArea;
      readonly filter: EffectFilter;
    }
  /** The effect's own card did not attack this turn. */
  | { readonly kind: 'source-did-not-attack' }
  /** The subject card matches the filter. */
  | { readonly kind: 'subject-matches'; readonly filter: EffectFilter }
  // Appended below: each is named in the survey with the cards that print it.
  /** The attack target matches the filter, optionally with more Power than the source. */
  | {
      readonly kind: 'attack-target-matches';
      readonly filter: EffectFilter;
      readonly powerAboveSource: boolean;
    }
  /** The controller has any Weakness. */
  | { readonly kind: 'have-weakness' }
  /** The character the source is attached to did not attack this turn. */
  | { readonly kind: 'host-did-not-attack' }
  /** The controller has more set (face-down) cards in BASE than the opponent. */
  | { readonly kind: 'more-set-cards-than-opponent' }
  /** The controller did not call a character this turn. */
  | { readonly kind: 'no-call-this-turn' }
  /** The source card's owner is the opponent (a card the opponent took control of). */
  | { readonly kind: 'owner-is-opponent' }
  /** The previous step retreated its target. */
  | { readonly kind: 'previous-step-retreated' }
  /** The controller's set cards in BASE equal their characters in BASE. */
  | { readonly kind: 'set-equals-character-count-in-base' }
  /** The attack target was attacked earlier this turn. */
  | { readonly kind: 'target-attacked-before' }
  /** The card whose effect caused the event (a card entering VOID by effect) matches the filter. */
  | { readonly kind: 'cause-matches'; readonly filter: EffectFilter }
  /** The card just shown from the top of the deck matches the filter. */
  | { readonly kind: 'top-card-matches'; readonly filter: EffectFilter }
  /** The total Lv of the controller's BATTLE characters is lower than the opponent's. */
  | { readonly kind: 'total-lv-lower-than-opponent' }
  /**
   * The previous step was a retreat that moved at least one card, and every card it moved is face up
   * and satisfies the filter. A face-down card never satisfies it.
   */
  | { readonly kind: 'retreated-cards-match'; readonly filter: EffectFilter }
  /**
   * The character the source card is attached to satisfies the filter (its features as printed).
   * Unexecutable when the source card is not attached.
   */
  | { readonly kind: 'host-of-source-matches'; readonly filter: EffectFilter }
  /**
   * `name` only finds the card (by iid) an earlier step bound; the condition then reads that card's
   * effective Lv where it now stands, live when the condition is evaluated: not a pick-time snapshot
   * and not the printed Lv. Unexecutable when the name is unbound; false (not met) when the card
   * cannot be located or its Lv cannot be determined (user decision D-31). The `subject` binding is
   * not rebound (D-21). `null` means no bound on that side.
   */
  | {
      readonly kind: 'named-pick-lv';
      readonly name: EffectPickName;
      readonly lvMin: number | null;
      readonly lvMax: number | null;
    }
  /**
   * The character that won the fight (the invocation's `winner`) still stands on the FIELD and
   * satisfies the filter, read live when the condition is evaluated. Not met when there is no
   * winner or it has left the FIELD. The `subject` binding is not rebound.
   */
  | { readonly kind: 'winner-matches'; readonly filter: EffectFilter }
  /**
   * The attacking character (the invocation's `attacker`) satisfies the filter, read live when the
   * condition is evaluated. Lv, Power and feature in the filter are printed values (rule 301.6.a).
   * The defender is read by `subject-matches`, which is unchanged. The `subject` binding is not
   * rebound.
   */
  | { readonly kind: 'attacker-matches'; readonly filter: EffectFilter }
  /**
   * This card's effective Lv, read live when the condition is evaluated, equals the printed Lv of
   * the revealed card. Not met when this card is not on BATTLE or nothing is revealed. The
   * `subject` binding is not rebound.
   */
  | { readonly kind: 'source-lv-equals-revealed' }
  /**
   * The effect that caused the event is this card's own effect (the invocation's `cause` is this
   * card). Not met when the event has no card cause (a call, a rule action) or another card caused
   * it. `cause-matches` filters printed characteristics and cannot name this card. The `subject`
   * binding is not rebound.
   */
  | { readonly kind: 'cause-is-source' };

/** One step of a sequence. */
export type EffectStep = {
  readonly gate: EffectStepGate;
  readonly op: EffectOp;
};

/**
 * The closed verb vocabulary. Every variant is a flat object literal discriminated only
 * on `kind`; none carries a card name or free text.
 */
export type EffectOp =
  | {
      readonly kind: 'stat-mod';
      readonly target: EffectTarget;
      readonly stat: EffectStat;
      readonly delta: number;
      readonly scaleBy: EffectScaleSource;
      /**
       * Scales `delta` by a stat of a bound pick ("Power+X where X is the pruned card's
       * Power"). Used together with `scaleBy: 'none'`. Append-only.
       */
      readonly scaleFrom?: { readonly name: EffectPickName; readonly stat: 'power' | 'lv' | 'r' } | undefined;
      /**
       * What `scaleBy: 'filtered-count'` counts: the cards of `side` in `area` matching `filter`,
       * leaving out the source card when `exceptSource` is set. Required with that source and
       * meaningless with any other. Append-only.
       */
      readonly scaleCount?: ScaleCount | undefined;
      readonly duration: 'this-turn';
    }
  | {
      readonly kind: 'stat-set';
      readonly target: EffectTarget;
      readonly stat: EffectSettableStat;
      readonly value: number;
      readonly duration: 'this-turn';
    }
  | { readonly kind: 'draw'; readonly side: EffectSide; readonly count: number }
  | { readonly kind: 'discard'; readonly target: EffectTarget }
  | {
      readonly kind: 'mill';
      readonly side: EffectSide;
      readonly end: EffectDeckEnd;
      readonly count: number;
      /**
       * The number of cards milled is `count` multiplied by the value of this scale source.
       * Append-only: left out for the literal count.
       */
      readonly countScale?: EffectScaleSource | undefined;
      readonly disposal: EffectMillDisposal;
    }
  | { readonly kind: 'prune'; readonly target: EffectTarget }
  | { readonly kind: 'retreat'; readonly target: EffectTarget }
  | {
      readonly kind: 'relocate';
      readonly target: EffectTarget;
      readonly to: EffectDestination;
    }
  | { readonly kind: 'attach'; readonly card: EffectTarget; readonly host: EffectTarget }
  | { readonly kind: 'cover'; readonly target: EffectTarget }
  | {
      readonly kind: 'swap';
      readonly a: EffectTarget;
      readonly b: EffectTarget;
      /**
       * When set, one side is a card attached to the card on the other side and the swap trades
       * their places: the attached card becomes the character and the former host becomes an
       * attached card. A swap counts as a re-attach and is not a hit-field event (OPEN-RULING 20,
       * decided: user decision 2026-11-17, discussion 20 closed; the head judge has not ruled).
       * Append-only: absent for every existing swap.
       */
      readonly hostSwap?: true | undefined;
    }
  | {
      readonly kind: 'dig';
      readonly side: EffectSide;
      readonly count: number;
      readonly pick: EffectFilter;
      readonly rest: EffectDigRemainder;
    }
  | { readonly kind: 'show'; readonly target: EffectTarget }
  | { readonly kind: 'battle-move'; readonly target: EffectTarget }
  | {
      readonly kind: 'restrict';
      readonly target: EffectTarget;
      readonly restriction: EffectRestriction;
      readonly duration: 'this-turn';
      /** Operand of `affected-by-effects` and `attack-target`. Append-only: left out when unused. */
      readonly limit?: RestrictionLimit | undefined;
    }
  | {
      readonly kind: 'grant-ability';
      readonly target: EffectTarget;
      readonly ability: EffectGrantableAbility;
      readonly duration: 'this-turn';
    }
  | { readonly kind: 'sequence'; readonly steps: readonly EffectStep[] }
  | {
      readonly kind: 'conditional';
      readonly condition: EffectCondition;
      readonly then: EffectOp;
      readonly otherwise: EffectOp | null;
    }
  | { readonly kind: 'optional'; readonly op: EffectOp }
  // Appended below, in survey order. Existing kinds above keep their position.
  /** Retreat all (or one) of the cards attached to `host`, optionally except the source. */
  | {
      readonly kind: 'retreat-attached-of-host';
      readonly host: EffectTarget;
      readonly scope: 'all' | 'one';
      readonly exceptSource: boolean;
    }
  /** Show the top `count` cards, put some back on top in the chosen order and the rest at the bottom. */
  | { readonly kind: 'rearrange-deck-top'; readonly side: EffectSide; readonly count: number }
  /** The player with fewer characters in BATTLE draws `count`. */
  | { readonly kind: 'draw-by-board-comparison'; readonly count: number }
  /** Flip face-down or face-up cards in BASE. */
  | { readonly kind: 'flip'; readonly target: EffectTarget; readonly faceDown: boolean }
  /**
   * "Flip" every card of the target in BASE: the target is read once, the face-up Characters in it
   * are turned face-down (301.14.a.2), then the cards that were face-down when the read happened
   * are flipped face-up (301.22.c.2), in that order (301.2.a.2). A Character turned face-down by
   * this op is not flipped back up, and a Face-Down Card that [UNIQUE] forbids face-up stays
   * face-down (301.22.d; the reveal is not modelled, as for `flip`). Chosen by user decision K8,
   * answer A (17.5.2.1-CHECKPOINTS.md). `flip` is unchanged.
   */
  | { readonly kind: 'flip-toggle'; readonly target: EffectTarget }
  /** Change the target of the attack in progress. */
  | { readonly kind: 'retarget-attack'; readonly target: EffectTarget }
  /** Skip the controller's Battle Phase this turn. */
  | { readonly kind: 'skip-phase'; readonly phase: 'battle'; readonly duration: 'this-turn' }
  /** Give the target the second chance to attack (not a named ability of rule 305). */
  | {
      readonly kind: 'grant-second-chance-attack';
      readonly target: EffectTarget;
      readonly duration: 'this-turn';
    }
  /**
   * The host card carrying this op gets the effects of one of its attached cards this turn
   * ("This card gets the effects of 1 of its attached cards"). `target` is the CHOSEN ATTACHED
   * CARD (a `selected` target built by `selectAttachedTo('source', 'self', ANY_CARD)`); the
   * recipient is always the host card, never `target`.
   */
  | {
      readonly kind: 'copy-attached-effects';
      readonly target: EffectTarget;
      readonly duration: 'this-turn';
    }
  /**
   * The controller chooses one of two to four alternatives and only that one runs. The answer is
   * the index of the chosen alternative, carried outside the pick list.
   */
  | { readonly kind: 'choose-one'; readonly options: readonly EffectOp[] };

/** Every op kind, in vocabulary order. A kind missing from this list is a compile error. */
export const EFFECT_OP_KINDS = [
  'stat-mod',
  'stat-set',
  'draw',
  'discard',
  'mill',
  'prune',
  'retreat',
  'relocate',
  'attach',
  'cover',
  'swap',
  'dig',
  'show',
  'battle-move',
  'restrict',
  'grant-ability',
  'sequence',
  'conditional',
  'optional',
  'retreat-attached-of-host',
  'rearrange-deck-top',
  'draw-by-board-comparison',
  'flip',
  'flip-toggle',
  'retarget-attack',
  'skip-phase',
  'grant-second-chance-attack',
  'copy-attached-effects',
  'choose-one',
] as const satisfies readonly EffectOp['kind'][];

const everyKindListed: [Exclude<EffectOp['kind'], (typeof EFFECT_OP_KINDS)[number]>] extends [never]
  ? true
  : never = true;
void everyKindListed;

/** Every condition kind, in vocabulary order. A kind missing from this list is a compile error. */
export const EFFECT_CONDITION_KINDS = [
  'have',
  'fewer-than-opponent',
  'source-did-not-attack',
  'subject-matches',
  'attack-target-matches',
  'have-weakness',
  'host-did-not-attack',
  'more-set-cards-than-opponent',
  'no-call-this-turn',
  'owner-is-opponent',
  'previous-step-retreated',
  'set-equals-character-count-in-base',
  'target-attacked-before',
  'cause-matches',
  'top-card-matches',
  'total-lv-lower-than-opponent',
  'retreated-cards-match',
  'host-of-source-matches',
  'named-pick-lv',
  'winner-matches',
  'attacker-matches',
  'source-lv-equals-revealed',
  'cause-is-source',
] as const satisfies readonly EffectCondition['kind'][];

const everyConditionListed: [
  Exclude<EffectCondition['kind'], (typeof EFFECT_CONDITION_KINDS)[number]>,
] extends [never]
  ? true
  : never = true;
void everyConditionListed;

/** Every target kind, in vocabulary order. */
export const EFFECT_TARGET_KINDS = [
  'source',
  'subject',
  'selected',
  'host-of-source',
  'named',
  'attacker',
  'winner',
  'retarget-candidate',
] as const satisfies readonly EffectTarget['kind'][];

const everyTargetListed: [Exclude<EffectTarget['kind'], (typeof EFFECT_TARGET_KINDS)[number]>] extends [
  never,
]
  ? true
  : never = true;
void everyTargetListed;

/**
 * The optional facets of an `EffectFilter`, in the order they were added. The nine required
 * fields are not listed: they cannot be left out. A facet missing from this list is a compile
 * error.
 */
export const EFFECT_FILTER_FACETS = [
  'nameIncludes',
  'nameExcludes',
  'differentNameFrom',
  'sameNameAsSelected',
  'lvSameAsRevealed',
  'lvOffsetFromSelected',
  'equalLvAcrossSides',
  'extreme',
  'lvBy',
  'noEffects',
  'original',
  'hasAutoEffect',
  'ref',
  'notAttackedThisTurn',
  'rMin',
  'anyOf',
  'currentPower',
  'currentLevel',
] as const satisfies readonly (keyof EffectFilter)[];

const everyFacetListed: [
  Exclude<
    keyof EffectFilter,
    | (typeof EFFECT_FILTER_FACETS)[number]
    | 'color'
    | 'lvMin'
    | 'lvMax'
    | 'powerMin'
    | 'powerMax'
    | 'feature'
    | 'characterOnly'
    | 'faceDown'
    | 'exceptSource'
  >,
] extends [never]
  ? true
  : never = true;
void everyFacetListed;

/**
 * A scripted effect: the card it belongs to, the rules revision it was written against,
 * and the op it runs.
 */
export type EffectIR = {
  readonly cardNo: CardNo;
  readonly rulesVersion: string;
  readonly op: EffectOp;
  /**
   * ABSENT means the timing is not modelled and the effect is manual only. Event values are
   * append-only.
   */
  readonly trigger?: EffectTrigger | undefined;
  /**
   * Set by the script when the printed text says ONCE PER TURN; the engine refuses a second
   * start in the same turn on the declared path. Absent otherwise.
   *
   * Precondition: the use record is kept by the settle-step prune only while the source card is
   * on the FIELD (FIELD zones plus Characters attached under a FIELD card; BACK counts as FIELD),
   * so once-per-turn is enforced only for a source that sits on the FIELD when started. A flagged
   * IR started from HAND does not keep its record.
   */
  readonly oncePerTurn?: true | undefined;
  /**
   * Set by the script when the printed clause is only partly modelled (an omitted sub-clause or
   * a narrowed choice). The interpreter ignores it; the coverage badge reads it. Absent otherwise.
   */
  readonly partial?: true | undefined;
  /**
   * The effect may be used twice in a turn (printed TWICE PER TURN). Needs `oncePerTurn: true`,
   * which keeps marking the effect as limited. Append-only: left out when unused.
   */
  readonly usesPerTurn?: 2 | undefined;
  /**
   * The effect has its own per-turn limit, apart from the card's first limited effect, for a card
   * that prints two limited effects. Needs `oncePerTurn: true`. Append-only: left out when unused.
   */
  readonly useSlot?: 'second' | undefined;
};

/** An authored card script: a pure function producing the card's effect IR. */
export type CardScript = () => EffectIR;

/**
 * A card with several printed effect lines: element N is the Nth printed effect line (keywords
 * excluded; AUTO lines are numbered separately in `auto.ts`). The list is append-only, never
 * reordered or removed, with one exception: a missing TRIG clause may be inserted at its printed
 * place. That is safe because a TRIG clause has no copy address: a recorded copy address numbers
 * only the offered activate, COUNTER and untagged clauses, in that order. The coverage badge matches
 * the clauses to the printed lines by position, so the inserted clause has to sit where it is
 * printed. The facet is additive, so a `() => EffectIR` script keeps its exact IR
 * JSON and hash.
 */
export type MultiClauseScript = () => readonly [EffectIR, EffectIR, ...EffectIR[]];

/** Any authored card script: one clause or several. */
export type AnyCardScript = CardScript | MultiClauseScript;

/** The clauses a script produces, in printed order; a one-clause script yields one element. */
export function scriptClauses(script: AnyCardScript): readonly EffectIR[] {
  const out: EffectIR | readonly EffectIR[] = script();
  return isClauseList(out) ? out : [out];
}

/**
 * A one-clause script as the plain `CardScript`; `undefined` for no script or a multi-clause one.
 * For readers that handle a single clause only.
 */
export function soleScript(script: AnyCardScript | undefined): CardScript | undefined {
  if (script === undefined) return undefined;
  const clauses = scriptClauses(script);
  const only = clauses[0];
  return clauses.length === 1 && only !== undefined ? () => only : undefined;
}

function isClauseList(v: EffectIR | readonly EffectIR[]): v is readonly EffectIR[] {
  return Array.isArray(v);
}
