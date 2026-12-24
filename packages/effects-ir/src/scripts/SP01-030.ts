/**
 * SP01-030, an attachment that can prune itself and a Web character from the RETREAT for two cards.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD】:When you attach this card to a character on the field, you may prune this card
 *   on the field and 1 of your characters with 【Web】 in their features in RETREAT. If you do,
 *   you draw 2 cards.
 *   ACTI【BATTLE/ONCE PER TURN】:You prune 1 of your characters with 【Web】 in their features in
 *   HAND. If you do, you draw 1 card.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG FIELD   (this-card-attached, FIELD)
 *   1  ACTI BATTLE  (activate, BATTLE), once per turn
 *
 * Clause 0 keeps its position, so an address recorded for it still names it. The player may prune
 * one own Web character from the RETREAT and this card from the field, and only if that was done
 * draws 2. The Web character is chosen first, so with none in the RETREAT nothing is pruned and
 * nothing is drawn.
 *
 * Clause 1: the player prunes 1 own Web character from the HAND (301.17.a) and, only if that was
 * done, draws 1. An attached card keeps its effects (HEAD-JUDGE, discussion 47), so it can also start
 * this while attached to a character in BATTLE.
 *
 * OPEN-RULING 10: "If you do" is Reading B by USER-DECISION 2026-11-04 (discussion 10 item 3, still
 * ESCALATE-OPEN on the board): the earlier text must be done in full (301.38.a). Resolving to the
 * greatest extent is 304.1.d (discussion 09, RESOLVED).
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  characters,
  draw,
  effect,
  ifDone,
  optional,
  prune,
  select,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-030');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune places the card in VOID
    { key: asRuleKey('302.13.b'), reviewedHash: 'f4fd473858f6' }, // draw
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect; ONCE PER TURN is an additional Condition
    { key: asRuleKey('301.38.a'), reviewedHash: '35e8b25aa5b6' }, // "if you do" needs the earlier text resolved in full
  ],
  rulings: [
    { discussion: '09', rule: asRuleKey('304.1.d') },
    { discussion: '10', rule: asRuleKey('304.1.d') },
  ],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      optional(
        sequence(
          step(prune(select('self', 'RETREAT', characters({ feature: 'Web' })))),
          ifDone(prune(source())),
          ifDone(draw('self', 2)),
        ),
      ),
      trigger('this-card-attached', 'FIELD'),
    ),
    effect(
      CARD_NO,
      sequence(step(prune(select('self', 'HAND', characters({ feature: 'Web' })))), ifDone(draw('self', 1))),
      trigger('activate', 'BATTLE'),
      { oncePerTurn: true },
    ),
  ];
}
