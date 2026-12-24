/**
 * SP01-059, a card that attaches itself from the HAND to a Human character on the field and gives
 * that character Power+1000.
 *
 * Printed text (official card):
 *
 *   ACTI【HAND】:You attach this card from HAND to 1 of the characters with 【Human】 in their
 *   features on the field. If you do, that character gets Power+1000 this turn.
 *   TRIG【BATTLE】:When your turn ends, if the character this card is attached to did not attack
 *   this turn, you prune that character.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  ACTI HAND    (activate, HAND)
 *   1  TRIG BATTLE  (turn-ends, BATTLE)
 *
 * Clause 0. This card is stacked under one Human character (301.25.a) and, only if that was done,
 * the host gets Power+1000 this turn. The text has no "your", so the host is any Human character
 * on the field, own or opposing (selectEitherSide); the attached card then sits on the host's
 * seat. With no legal host the activation is not done and the card stays in the HAND.
 *
 * Clause 1. Fires on entering the End Phase (303.2.a.6.1.1), while the attacks of the turn are still
 * known. An attached card is in the area of its host (301.25.k), so it fires under a BATTLE host and
 * not under a BASE host. "Your turn" is the turn of this card's controller, the player whose FIELD
 * holds it (301.4.a): attached to an opposing character, that is the opponent's turn. If the host
 * did not attack, it is pruned; this is mandatory (304.1.b). This card follows it into VOID (301.25.c;
 * discussion 32, HEAD-JUDGE), each card to its owner's (301.3.f). A copy that is not attached has no
 * such character, so nothing happens.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  attach,
  characters,
  conditional,
  effect,
  hostOfSource,
  ifDone,
  power,
  prune,
  selectEitherSide,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-059');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('301.25.k'), reviewedHash: '203c0528727d' }, // attached card is in its host's area
    { key: asRuleKey('301.4.a'), reviewedHash: '39d1a2aa68aa' }, // controller
    { key: asRuleKey('303.2.a.6.1.1'), reviewedHash: 'bd4b199e9ed5' }, // end-of-turn triggers
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      sequence(
        step(attach(source(), selectEitherSide('FIELD', characters({ feature: 'Human' })))),
        ifDone(power(hostOfSource(), 1000)),
      ),
      trigger('activate', 'HAND'),
    ),
    effect(
      CARD_NO,
      conditional({ kind: 'host-did-not-attack' }, prune(hostOfSource())),
      trigger('turn-ends', 'BATTLE'),
    ),
  ];
}
