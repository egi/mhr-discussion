/**
 * PB01-010, a Lv4 Human that can be placed into the opponent's BATTLE from the HAND.
 *
 * Printed text (official card):
 *
 *   ACTI【HAND】:If the number of your set cards in BASE is more than your opponent's, you place
 *   this card from HAND into your opponent's BATTLE.
 *   TRIG【BATTLE】:When this card enters the field, you retreat 1 of your characters with Power
 *   4500 or lower in BATTLE.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  ACTI HAND    (activate, HAND)
 *   1  TRIG BATTLE  (enters-field, BATTLE)
 *
 * Clause 0. When the player has strictly more set (face-down) cards in the BASE than the opponent,
 * this card is placed face up into the opponent's BATTLE, the lane being the placement choice. With
 * equal or fewer set cards nothing happens.
 *
 * Clause 1. Mandatory (304.1.b), however the card entered the field. "You" is the controller, the
 * player whose FIELD this card stands on (301.4.a): after clause 0 that is the opponent of the player
 * who placed it. That player retreats 1 of their BATTLE characters with Power 4500 or lower. This card
 * may be the one, because the text does not exclude it (in line with the mhrdecklab simulator). The
 * retreated card goes to its owner's RETREAT (301.3.e).
 *
 * PROVISIONAL, engine reading `current-power-filter`: the Power is the current one, as changed by
 * effects (USER-DECISION 2026-12-23, the head judge has not ruled; it rests on the unruled reading
 * `effective-power-lv-basis`). 301.6.a uses "Original" for printed values, and this text does not
 * say it.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { characters, conditional, effect, relocate, retreat, select, source, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('PB01-010');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place face-up
    { key: asRuleKey('302.2.a'), reviewedHash: '34c5cf52cc7d' }, // BATTLE area
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('301.4.a'), reviewedHash: '39d1a2aa68aa' }, // the controller is the player of the FIELD
    { key: asRuleKey('301.3.e'), reviewedHash: '0d63d3573246' }, // a retreated card goes to its owner's RETREAT
    { key: asRuleKey('301.16.a.3'), reviewedHash: 'cdc114bcae3f' }, // retreat by an effect
    { key: asRuleKey('301.6.a'), reviewedHash: 'fe95be3f5640' }, // "Original" is the printed information
  ],
  rulings: [],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      conditional(
        { kind: 'more-set-cards-than-opponent' },
        relocate(source(), { side: 'opponent', area: 'BATTLE', faceDown: false }),
      ),
      trigger('activate', 'HAND'),
    ),
    effect(
      CARD_NO,
      retreat(select('self', 'BATTLE', characters({ powerMax: 4500, currentPower: true }))),
      trigger('enters-field', 'BATTLE'),
    ),
  ];
}
