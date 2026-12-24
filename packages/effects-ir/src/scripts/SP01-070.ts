/**
 * SP01-070, an attachment that discards the top 3 cards of its owner's deck when it is attached, and
 * that can be pruned to bring back a Web character from VOID.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD】:When you attach this card to a character on the field, you discard the top 3
 *   cards of your deck.
 *   TRIG【FIELD】:When your character with 【Web】 in its feature enters VOID, you may prune this
 *   card on the field. If you do, you place that character onto your BATTLE. If that character is
 *   with Lv4 or above, you discard 1 of your cards in HAND extra.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG FIELD  (this-card-attached, FIELD)
 *   1  TRIG FIELD  (own-character-enters-void, FIELD, a Web character)
 *
 * Clause 0. The top 3 cards of the player's own deck are discarded when this card is attached to a
 * character on the field. With fewer than 3 cards in the deck the effect does as much as it can
 * (304.1.d; discussion 24, HEAD-JUDGE).
 *
 * Clause 1. Fires when a Web character of the player enters VOID, from any area (USER-DECISION via
 * mhrdecklab, RS-059). Optional (304.1.a): the player may prune this card, whether it is a character
 * or an attached card on the FIELD. If that was done, "that character" is placed onto the BATTLE, in
 * the area the player names. If it has Lv4 or above the player also discards 1 HAND card.
 *
 * The effect is not offered when the BATTLE has no area for that character as it enters VOID, unless
 * this card itself stands in that BATTLE, because pruning it frees its area (USER-DECISION, provisional:
 * read from the mhrdecklab Sandbox, no ruling). If the BATTLE fills up while the effect waits, using it
 * places nothing. The discard has no "If you do" of its own, so it is done then too, and the placement
 * is done also when the HAND is empty (304.1.d). The Lv is asked first in the script, with the same
 * answer: the printed Lv does not change when the character is placed.
 *
 * Several Web characters entering VOID together give one offer each; the effect can be used once,
 * because using it prunes this card (USER-DECISION via mhrdecklab, RS-090).
 *
 * Open reading (UNRULED, engine reading `effective-power-lv-basis`): the Lv is the printed Lv.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase.
 *
 * OPEN-RULING 17, tier: HEAD-JUDGE for the result, ESCALATE-OPEN for the grouping mechanism: which
 * triggers of one event form one unit is not settled, and nothing is generalised here. It touches
 * both clauses. Discussion 16 (HEAD-JUDGE) is about where a derived trigger resolves.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  characters,
  conditional,
  discard,
  effect,
  ifDone,
  mill,
  optional,
  prune,
  relocate,
  select,
  sequence,
  source,
  step,
  subject,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-070');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('201.10.d.2'), reviewedHash: 'bc5181d4de09' }, // trigger effect
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune places the card into VOID
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place face-up
    { key: asRuleKey('302.2.a'), reviewedHash: '34c5cf52cc7d' }, // BATTLE area
    { key: asRuleKey('301.15.a.2'), reviewedHash: '7ff4da381ca1' }, // discard from HAND
    { key: asRuleKey('304.1'), reviewedHash: 'd566cc2d7ec3' }, // triggered effects
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [
    // 17: ESCALATE-OPEN for the grouping mechanism.
    { discussion: '17', rule: asRuleKey('304.1') },
  ],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  const place = relocate(subject(), { side: 'self', area: 'BATTLE', faceDown: false });
  return [
    effect(CARD_NO, mill('self', 'top', 3, 'discard'), trigger('this-card-attached', 'FIELD')),
    effect(
      CARD_NO,
      optional(
        sequence(
          step(prune(source())),
          ifDone(
            conditional(
              { kind: 'subject-matches', filter: characters({ lvMin: 4 }) },
              sequence(step(place), step(discard(select('self', 'HAND', ANY_CARD)))),
              place,
            ),
          ),
        ),
      ),
      trigger('own-character-enters-void', 'FIELD', undefined, { feature: 'Web' }),
    ),
  ];
}
