/**
 * SP01-021, a UNIQUE card in the BASE that attaches a Web character from the HAND when another Web
 * card enters the field, and that comes back into the BASE when its player's effect prunes it.
 *
 * Printed text (official card):
 *
 *   UNIQUE
 *   TRIG【BASE/ONCE PER TURN】:When your card with 【Web】 in its feature enters the field, you may
 *   attach 1 of your characters with 【Web】 in their features from HAND to 1 of the characters on
 *   the field.
 *   TRIG【VOID】:When this card enters VOID by your effect, you may place this card from VOID into
 *   your BASE.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG BASE, once per turn  (own-card-enters-field, BASE, another Web card)
 *   1  TRIG VOID                 (this-card-enters-void, VOID, by an effect of its own side)
 *
 * Clause 0. The text says "your card", so a card attached from outside the FIELD counts as well as a
 * character placed or called; "your" is the player whose FIELD the card enters (301.4.a). This card
 * does not see its own arrival (USER-DECISION via mhrdecklab, RS-068). A move, or a swap of two cards
 * inside the FIELD, is not an arrival (301.18.d). The effect is optional (304.1.a): one own Web
 * character from the HAND is stacked under one of "the characters on the field" (301.25.a), in BATTLE
 * or BASE (302.1.a), of either player, this card included. Under an opposing host the attached card is
 * controlled by the opponent (301.4.a).
 *
 * OPEN-RULING 12 (item 2, ESCALATE-OPEN): attaching from outside the FIELD counts as entering the
 * field. That is a USER-DECISION via mhrdecklab (RS-060, RS-068); the head judge has not ruled.
 *
 * Clause 1. "By your effect" is an effect the player controls, a prune printed before "If you do"
 * included; an effect of the opponent, a cost or a game rule does not count (USER-DECISION via
 * mhrdecklab, RS-059). An attached card follows its host into VOID (301.25.c; discussion 32,
 * HEAD-JUDGE), so a host pruned by the player's effect counts too. Optional (304.1.a): this card goes
 * from VOID face-up into the player's BASE (301.12.a); with 6 cards there it stays (302.6.a).
 *
 * UNIQUE is a rule keyword, owned by the engine.
 *
 * Discussion 18 (HEAD-JUDGE, 304.1.k) lists this card. It is about triggers in the HAND, which this
 * card does not have, so it is linked for traceability only.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { attach, characters, effect, optional, relocate, select, selectEitherSide, source, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-021');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('301.25.c'), reviewedHash: 'f689fb13c049' }, // an attached card follows its host
    { key: asRuleKey('301.4.a'), reviewedHash: '39d1a2aa68aa' }, // controller
    { key: asRuleKey('302.1.a'), reviewedHash: 'ea63c3694178' }, // the FIELD is BATTLE and BASE
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place face-up
    { key: asRuleKey('302.6.a'), reviewedHash: 'a0baa15958d8' }, // the BASE holds 6 cards
    { key: asRuleKey('304.1.k'), reviewedHash: '1c37c93f925c' }, // trigger timing
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [
    { discussion: '18', rule: asRuleKey('304.1.k') },
    { discussion: '32', rule: asRuleKey('301.25.c') },
  ],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      optional(
        attach(select('self', 'HAND', characters({ feature: 'Web' })), selectEitherSide('FIELD', characters())),
      ),
      trigger('own-card-enters-field', 'BASE', undefined, { feature: 'Web', otherThanSource: true }),
      { oncePerTurn: true },
    ),
    effect(
      CARD_NO,
      optional(relocate(source(), { side: 'self', area: 'BASE', faceDown: false })),
      trigger('this-card-enters-void', 'VOID', undefined, { causeSide: 'own' }),
    ),
  ];
}
