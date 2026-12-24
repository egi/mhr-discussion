/**
 * BP01-028, a character that is placed into the opponent's BASE from the HAND.
 *
 * Printed text (official card):
 *
 *   ACTI【HAND】:If your opponent has the characters in BASE, you place this card in from HAND
 *   into your opponent's BASE.
 *   TRIG【FIELD】:When this card enters the field, you retreat 1 of your characters with Lv3 or
 *   below in BASE, which is chosen by your opponent.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  ACTI HAND   (activate, HAND)
 *   1  TRIG FIELD  (enters-field, FIELD)
 *
 * Clause 0. If the opponent has a character in BASE, this card moves from the HAND into the
 * opponent's BASE.
 *
 * Clause 1. Mandatory (304.1.b), however the card entered the field. "You" is the controller, the
 * player whose FIELD this card stands on (301.4.a), and their opponent makes the pick: after clause 0
 * that is the player who placed the card (USER-DECISION via mhrdecklab, RS-041). One of the
 * controller's Lv3 or below BASE characters is retreated, to its owner's RETREAT (301.3.e).
 *
 * This card can be picked itself, and is when no other character qualifies: the text does not
 * exclude it (USER-DECISION 2026-12-23, following the English text). The mhrdecklab simulator never
 * offers it, and this script differs from it on purpose.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { characters, conditional, effect, relocate, retreat, source, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-028');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('302.6.a'), reviewedHash: 'a0baa15958d8' }, // BASE area
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('301.4.a'), reviewedHash: '39d1a2aa68aa' }, // the controller is the player of the FIELD
    { key: asRuleKey('301.3.e'), reviewedHash: '0d63d3573246' }, // a retreated card goes to its owner's RETREAT
    { key: asRuleKey('301.16.a.3'), reviewedHash: 'cdc114bcae3f' }, // retreat by an effect
  ],
  rulings: [],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      conditional(
        { kind: 'have', side: 'opponent', area: 'BASE', filter: characters(), min: 1, max: null },
        relocate(source(), { side: 'opponent', area: 'BASE', faceDown: false }),
      ),
      trigger('activate', 'HAND'),
    ),
    effect(
      CARD_NO,
      retreat({
        kind: 'selected',
        side: 'self',
        area: 'BASE',
        count: 1,
        upTo: false,
        filter: characters({ lvMax: 3 }),
        chosenBy: 'opponent',
      }),
      trigger('enters-field', 'FIELD'),
    ),
  ];
}
