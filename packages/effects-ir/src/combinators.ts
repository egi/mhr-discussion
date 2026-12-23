/**
 * Builders for the effect IR: one plain function per `EffectOp` kind.
 *
 * A card script is written by calling these. Each call returns a value; none reads or
 * writes a `GameState`, and none calls into the manual primitives. Turning a value into a
 * board change is the interpreter's job, one layer down, so a script can be type-checked,
 * serialised and inspected without ever running.
 *
 * Every function has an explicit return type of `EffectOp` (or the narrower value it
 * builds), so a drift between a builder and the frozen union is a compile error at the
 * builder, not a surprise at the interpreter.
 */

import type { CardColor, CardNo } from '@mhr/core';
import type {
  EffectArea,
  EffectCondition,
  EffectDeckEnd,
  EffectDestination,
  EffectDigRemainder,
  EffectFilter,
  EffectGrantableAbility,
  EffectIR,
  EffectMillDisposal,
  EffectOp,
  EffectPickName,
  ScaleCount,
  EffectRestriction,
  RestrictionLimit,
  EffectScaleSource,
  EffectSettableStat,
  EffectSide,
  EffectStat,
  EffectStep,
  AttackerFilter,
  EffectTrigger,
  EffectTriggerEvent,
  TriggerSubjectFilter,
  EffectStepGate,
  EffectTarget,
} from './ir';
import { EFFECT_RULES_VERSION } from './version';

// --- selectors -------------------------------------------------------------------------------

/** A filter that constrains nothing. Spread it and override the fields a card names. */
export const ANY_CARD: EffectFilter = {
  color: null,
  lvMin: null,
  lvMax: null,
  powerMin: null,
  powerMax: null,
  feature: null,
  characterOnly: false,
  faceDown: null,
  exceptSource: false,
};

/** A filter over characters only, optionally narrowed. */
export function characters(narrow: Partial<EffectFilter> = {}): EffectFilter {
  return { ...ANY_CARD, characterOnly: true, ...narrow };
}

/** A filter over characters of one colour. */
export function colored(color: CardColor, narrow: Partial<EffectFilter> = {}): EffectFilter {
  return characters({ color, ...narrow });
}

/** The card the script belongs to. */
export function source(): EffectTarget {
  return { kind: 'source' };
}

/** The card the trigger or an earlier step already pinned down. */
export function subject(): EffectTarget {
  return { kind: 'subject' };
}

/** Exactly `count` matching cards ("1 of your red characters in BATTLE"). */
export function select(
  side: EffectSide,
  area: EffectArea,
  filter: EffectFilter,
  count = 1,
): EffectTarget {
  return { kind: 'selected', side, area, count, upTo: false, filter };
}

/** `count` matching cards picked at random; the pick travels in the action. */
export function selectRandom(
  side: EffectSide,
  area: EffectArea,
  filter: EffectFilter,
  count = 1,
): Extract<EffectTarget, { readonly kind: 'selected' }> {
  return { kind: 'selected', side, area, count, upTo: false, filter, random: true };
}

/** The top `count` cards of the deck; the pool is exactly those cards, so nothing is chosen. */
export function selectTop(
  side: EffectSide,
  count = 1,
): Extract<EffectTarget, { readonly kind: 'selected' }> {
  return { kind: 'selected', side, area: 'DECK', count, upTo: false, filter: ANY_CARD, deckEnd: 'top' };
}

/** The bottom `count` cards of the deck; the pool is exactly those cards, so nothing is chosen. */
export function selectBottom(
  side: EffectSide,
  count = 1,
): Extract<EffectTarget, { readonly kind: 'selected' }> {
  return { kind: 'selected', side, area: 'DECK', count, upTo: false, filter: ANY_CARD, deckEnd: 'bottom' };
}

/**
 * `count` matching cards from the area or attached to the cards in it: a host and its attachment
 * are two cards when both are picked.
 */
export function selectWithAttached(
  side: EffectSide,
  area: EffectArea,
  filter: EffectFilter,
  count = 1,
): EffectTarget {
  return { kind: 'selected', side, area, count, upTo: false, filter, includeAttached: true };
}

/**
 * `count` matching cards from the area on either seat ("any Human character on the field",
 * either player's). The own seat's cards are listed first.
 */
export function selectEitherSide(area: EffectArea, filter: EffectFilter, count = 1): EffectTarget {
  return { kind: 'selected', side: 'self', area, count, upTo: false, filter, eitherSide: true };
}

/** Up to `count` matching cards ("up to 2 ..."). */
export function selectUpTo(
  side: EffectSide,
  area: EffectArea,
  filter: EffectFilter,
  count: number,
): EffectTarget {
  return { kind: 'selected', side, area, count, upTo: true, filter };
}

/** Every matching card ("all of your ..."). */
export function selectAll(side: EffectSide, area: EffectArea, filter: EffectFilter): EffectTarget {
  return { kind: 'selected', side, area, count: null, upTo: false, filter };
}

// --- ops -------------------------------------------------------------------------------------

/** Change a stat by `delta` for this turn, optionally scaled by a counted quantity. */
export function statMod(
  target: EffectTarget,
  stat: EffectStat,
  delta: number,
  scaleBy: EffectScaleSource = 'none',
): EffectOp {
  return { kind: 'stat-mod', target, stat, delta, scaleBy, duration: 'this-turn' };
}

/** The card an earlier pick bound to `name` ("pick A"). */
export function named(name: EffectPickName): EffectTarget {
  return { kind: 'named', name };
}

/** Binds a `selected` target's pick to `name` so later steps can refer to it. */
export function bind(target: EffectTarget, name: EffectPickName): EffectTarget {
  if (target.kind !== 'selected') {
    throw new Error(`bind needs a selected target, got ${target.kind}`);
  }
  return { ...target, bind: name };
}

/** Stat change scaled by a stat of a bound pick ("Power+X where X is that card's Power"). */
export function scaleFrom(
  target: EffectTarget,
  stat: EffectStat,
  delta: number,
  name: EffectPickName,
  fromStat: 'power' | 'lv' | 'r',
): EffectOp {
  return {
    kind: 'stat-mod',
    target,
    stat,
    delta,
    scaleBy: 'none',
    scaleFrom: { name, stat: fromStat },
    duration: 'this-turn',
  };
}

/** Stat change scaled by the number of cards matching `count` ("+500 for each ..."). */
export function scaleCount(target: EffectTarget, stat: EffectStat, delta: number, count: ScaleCount): EffectOp {
  return { kind: 'stat-mod', target, stat, delta, scaleBy: 'filtered-count', scaleCount: count, duration: 'this-turn' };
}

/** Narrows an `attacks` trigger to the controller's own attackers of a colour or feature. */
export function attackerFilter(narrow: { color?: CardColor; feature?: string } = {}): AttackerFilter {
  return {
    controller: 'self',
    ...(narrow.color === undefined ? {} : { color: narrow.color }),
    ...(narrow.feature === undefined ? {} : { feature: narrow.feature }),
  };
}

/** Shorthand for `statMod(target, 'power', delta)`: "gets Power+3000 in this turn". */
export function power(target: EffectTarget, delta: number): EffectOp {
  return statMod(target, 'power', delta);
}

/** Set R or Lv outright for this turn. */
export function statSet(target: EffectTarget, stat: EffectSettableStat, value: number): EffectOp {
  return { kind: 'stat-set', target, stat, value, duration: 'this-turn' };
}

/** Draw `count` cards. */
export function draw(side: EffectSide, count: number): EffectOp {
  return { kind: 'draw', side, count };
}

/** Discard the target from the HAND or DECK into the RETREAT. */
export function discard(target: EffectTarget): EffectOp {
  return { kind: 'discard', target };
}

/** Send cards from one end of a deck to the RETREAT or the VOID. */
export function mill(
  side: EffectSide,
  end: EffectDeckEnd,
  count: number,
  disposal: EffectMillDisposal,
): EffectOp {
  return { kind: 'mill', side, end, count, disposal };
}

/** Place the target into the VOID. */
export function prune(target: EffectTarget): EffectOp {
  return { kind: 'prune', target };
}

/** Retreat the target from the FIELD into the RETREAT. */
export function retreat(target: EffectTarget): EffectOp {
  return { kind: 'retreat', target };
}

/** Move the target to another area. */
export function relocate(target: EffectTarget, to: EffectDestination): EffectOp {
  return { kind: 'relocate', target, to };
}

/** Stack `card` underneath `host`. */
export function attach(card: EffectTarget, host: EffectTarget): EffectOp {
  return { kind: 'attach', card, host };
}

/** Cover the target. */
export function cover(target: EffectTarget): EffectOp {
  return { kind: 'cover', target };
}

/**
 * Swap the positions of two cards. With `hostSwap` one side is attached to the other and the two
 * trade places (OPEN-RULING 20, decided by user decision 2026-11-17; the head judge has not
 * ruled); without it the call builds the plain swap literal.
 */
export function swap(a: EffectTarget, b: EffectTarget, hostSwap?: true): EffectOp {
  return hostSwap === true ? { kind: 'swap', a, b, hostSwap } : { kind: 'swap', a, b };
}

/** Look at the top `count` cards, take those matching `pick`, send the rest to `rest`. */
export function dig(
  side: EffectSide,
  count: number,
  pick: EffectFilter,
  rest: EffectDigRemainder,
): EffectOp {
  return { kind: 'dig', side, count, pick, rest };
}

/** Reveal the target. */
export function show(target: EffectTarget): EffectOp {
  return { kind: 'show', target };
}

/** Move the target between BATTLE and BASE. */
export function battleMove(target: EffectTarget): EffectOp {
  return { kind: 'battle-move', target };
}

/**
 * Forbid the target from moving, attacking and the like for the rest of the turn. `limit` is the
 * operand of the restrictions that name a Lv or a lane.
 */
export function restrict(
  target: EffectTarget,
  restriction: EffectRestriction,
  limit?: RestrictionLimit,
): EffectOp {
  return limit === undefined
    ? { kind: 'restrict', target, restriction, duration: 'this-turn' }
    : { kind: 'restrict', target, restriction, duration: 'this-turn', limit };
}

/** Give the target a named ability for the rest of the turn. */
export function grantAbility(target: EffectTarget, ability: EffectGrantableAbility): EffectOp {
  return { kind: 'grant-ability', target, ability, duration: 'this-turn' };
}

/** One step of a sequence. */
export function step(op: EffectOp, gate: EffectStepGate = 'always'): EffectStep {
  return { gate, op };
}

/** A step that runs only if the previous step did something ("If you do, ..."). */
export function ifDone(op: EffectOp): EffectStep {
  return { gate: 'if-done', op };
}

/** Run steps in order. */
export function sequence(...steps: readonly EffectStep[]): EffectOp {
  return { kind: 'sequence', steps };
}

/** Run `then` when the condition holds, otherwise `otherwise` (or nothing). */
export function conditional(
  condition: EffectCondition,
  then: EffectOp,
  otherwise: EffectOp | null = null,
): EffectOp {
  return { kind: 'conditional', condition, then, otherwise };
}

/** The controller chooses one of the alternatives (two to four) and only it runs. */
export function chooseOne(...options: readonly EffectOp[]): EffectOp {
  return { kind: 'choose-one', options };
}

/** The character the source card is attached to satisfies the filter. */
export function hostOfSourceMatches(filter: EffectFilter): EffectCondition {
  return { kind: 'host-of-source-matches', filter };
}

/** The card bound to `name` is, where it now stands, within the effective-Lv bounds (`null`: unbounded). */
export function namedPickLv(
  name: EffectPickName,
  lvMin: number | null,
  lvMax: number | null = null,
): EffectCondition {
  return { kind: 'named-pick-lv', name, lvMin, lvMax };
}

/** The fight winner still on the FIELD satisfies the filter. */
export function winnerMatches(filter: EffectFilter): EffectCondition {
  return { kind: 'winner-matches', filter };
}

/** The attacker satisfies the filter (printed values). */
export function attackerMatches(filter: EffectFilter): EffectCondition {
  return { kind: 'attacker-matches', filter };
}

/** This card's effective Lv equals the revealed card's printed Lv. */
export function sourceLvEqualsRevealed(): EffectCondition {
  return { kind: 'source-lv-equals-revealed' };
}

/** The effect that caused the event is this card's own effect. */
export function causeIsSource(): EffectCondition {
  return { kind: 'cause-is-source' };
}

/** `count` cards from the ATTACHED area, kept (`'source'`) or excluded (`'not-source'`) by being attached to this card. */
export function selectAttachedTo(
  attachedTo: 'source' | 'not-source',
  side: EffectSide,
  filter: EffectFilter,
  count = 1,
): EffectTarget {
  return { kind: 'selected', side, area: 'ATTACHED', count, upTo: false, filter, attachedTo };
}

/** "You may": the player chose to run the wrapped op by taking the action. */
export function optional(op: EffectOp): EffectOp {
  return { kind: 'optional', op };
}

/** The character the source card is attached to. */
export function hostOfSource(): EffectTarget {
  return { kind: 'host-of-source' };
}

/** The character whose attack fired the effect. */
export function attackingCharacter(): EffectTarget {
  return { kind: 'attacker' };
}

/** The character that won the fight that retreated the subject. */
export function winningCharacter(): EffectTarget {
  return { kind: 'winner' };
}

/**
 * The other targets the attack in progress may legally take, one of them chosen (empty lanes
 * included, each a Weakness: 303.2.a.4.3.1.1). Use as the target of `retargetAttack`.
 */
export function retargetCandidate(): EffectTarget {
  return { kind: 'retarget-candidate' };
}

/** Retreat all (or one) of the cards attached to `host`, optionally except the source card. */
export function retreatAttachedOfHost(
  host: EffectTarget,
  scope: 'all' | 'one' = 'all',
  exceptSource = false,
): EffectOp {
  return { kind: 'retreat-attached-of-host', host, scope, exceptSource };
}

/** Show the top `count` cards; put some back on top in a chosen order and the rest at the bottom. */
export function rearrangeDeckTop(side: EffectSide, count: number): EffectOp {
  return { kind: 'rearrange-deck-top', side, count };
}

/** The player with fewer characters in BATTLE draws `count`. */
export function drawByBoardComparison(count: number): EffectOp {
  return { kind: 'draw-by-board-comparison', count };
}

/** Flip cards in BASE face-down or face-up. */
export function flip(target: EffectTarget, faceDown: boolean): EffectOp {
  return { kind: 'flip', target, faceDown };
}

/** Flip every card of the target in BASE: Characters face-down, then Face-Down Cards face-up (301.2.a.2). */
export function flipToggle(target: EffectTarget): EffectOp {
  return { kind: 'flip-toggle', target };
}

/** Change the target of the attack in progress. */
export function retargetAttack(target: EffectTarget): EffectOp {
  return { kind: 'retarget-attack', target };
}

/** Skip the controller's Battle Phase this turn. */
export function skipBattlePhase(): EffectOp {
  return { kind: 'skip-phase', phase: 'battle', duration: 'this-turn' };
}

/** Give the target the second chance to attack for this turn. */
export function grantSecondChanceAttack(target: EffectTarget): EffectOp {
  return { kind: 'grant-second-chance-attack', target, duration: 'this-turn' };
}

/**
 * The host card carrying this op gets the effects of one of its attached cards this turn. `target`
 * is the chosen attached card; the recipient is always the host.
 */
export function copyAttachedEffects(target: EffectTarget): EffectOp {
  return { kind: 'copy-attached-effects', target, duration: 'this-turn' };
}

// --- the script envelope ---------------------------------------------------------------------

/** Wrap an op as the IR of one card's effect, stamped with the current rules revision. */
export function effect(
  cardNo: CardNo,
  op: EffectOp,
  trigger?: EffectTrigger,
  options?: {
    readonly oncePerTurn?: true;
    readonly partial?: true;
    readonly usesPerTurn?: 2;
    readonly useSlot?: 'second';
  },
): EffectIR {
  return {
    cardNo,
    rulesVersion: EFFECT_RULES_VERSION,
    op,
    ...(trigger === undefined ? {} : { trigger }),
    ...(options?.oncePerTurn === true ? { oncePerTurn: true as const } : {}),
    ...(options?.partial === true ? { partial: true as const } : {}),
    ...(options?.usesPerTurn === undefined ? {} : { usesPerTurn: options.usesPerTurn }),
    ...(options?.useSlot === undefined ? {} : { useSlot: options.useSlot }),
  };
}

/** Tag a script with the action outcome it fires on and the area its card must stand in. */
export function trigger(
  event: EffectTriggerEvent,
  area: EffectArea,
  attacker?: AttackerFilter,
  subject?: TriggerSubjectFilter,
): EffectTrigger {
  return {
    event,
    area,
    ...(attacker === undefined ? {} : { attacker }),
    ...(subject === undefined ? {} : { subject }),
  };
}
