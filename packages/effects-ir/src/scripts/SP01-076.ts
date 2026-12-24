/**
 * SP01-076, a Lv3 Human that returns from the RETREAT onto the BATTLE by retreating a Human card.
 *
 * Printed text (official card):
 *
 *   ACTI【RETREAT】:You retreat 1 of your cards with 【Human】 in their features on BATTLE. If you
 *   do, you place this card from RETREAT onto your BATTLE.
 *   TRIG【BATTLE】:When this card is attacked, your opponent's attacking character gets the
 *   ability 【ASSAULT】 this turn.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  ACTI RETREAT  (activate, RETREAT)
 *   1  TRIG BATTLE   (is-attacked, BATTLE)
 *
 * Clause 0 (201.10.f.2). One of the player's Human cards on the BATTLE is retreated (the cost), and
 * only if that was done is this card placed from the RETREAT onto the BATTLE (placement by effect).
 * The text says "cards", so a Human card attached to a character on the BATTLE counts too: it is in
 * the area of its host (301.25.k), whatever that host is, and the host stays. This follows the reading
 * of the same wording on BP01-061 (discussion 37, HEAD-JUDGE); no ruling names this card. With no such
 * card nothing is done and this card stays in the RETREAT; a card that is not Human is not a legal
 * choice. If the BATTLE cannot take the card the effect does as much as it can (304.1.d; discussion
 * 24). With no target the activation is still usable by the cost (discussion 25, HEAD-JUDGE,
 * provisional: applied by principle, the discussion names other cards).
 *
 * Clause 1. Mandatory (304.1.b). The attacking character is the subject of the event. It gets
 * ASSAULT for the turn, so if it wins this fight, or a later one this turn, by attacking, it counts
 * as having successfully attacked a Weakness (305.4.a).
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  effect,
  grantAbility,
  ifDone,
  relocate,
  retreat,
  selectWithAttached,
  sequence,
  source,
  step,
  subject,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-076');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect
    { key: asRuleKey('301.25.k'), reviewedHash: '203c0528727d' }, // attached card is in its host's area
    { key: asRuleKey('302.2.a'), reviewedHash: '34c5cf52cc7d' }, // BATTLE area
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('305.4.a'), reviewedHash: 'c1de4889c0ff' }, // ASSAULT
    { key: asRuleKey('303.2.a.6.1.2'), reviewedHash: '06effe272462' }, // this-turn effects end
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [
    { discussion: '24', rule: asRuleKey('304.1.d') },
    { discussion: '25', rule: asRuleKey('201.10.f.2') },
  ],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      sequence(
        step(retreat(selectWithAttached('self', 'BATTLE', { ...ANY_CARD, feature: 'Human' }))),
        ifDone(relocate(source(), { side: 'self', area: 'BATTLE', faceDown: false })),
      ),
      trigger('activate', 'RETREAT'),
    ),
    effect(CARD_NO, grantAbility(subject(), 'ASSAULT'), trigger('is-attacked', 'BATTLE')),
  ];
}
