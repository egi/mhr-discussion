/**
 * SP01-080, a character that, when it is called, moves a low-Lv opposing character between the BATTLE
 * and the BASE.
 *
 * Printed text (official card):
 *
 *   TRIG【BATTLE】:When this card enters the field by calling, you may move 1 of your opponent's
 *   characters with Lv3 or below from BATTLE to your opponent's BASE.
 *   TRIG【BASE】:When this card enters the field by calling, you may move 1 of your opponent's
 *   characters with Lv3 or below from BASE to your opponent's BATTLE.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG BATTLE  (enters-field-by-call, BATTLE)
 *   1  TRIG BASE    (enters-field-by-call, BASE)
 *
 * The clause of the area this card was CALLED into fires; the other does not. Neither fires when it
 * was placed by an effect (discussion 31, HEAD-JUDGE via F-09). The move is optional (304.1.a). It is
 * a same-player BATTLE-BASE move of the opponent's character (301.24.b), written as `relocate` to
 * the opponent's area and not as the acting player's own `battle-move`: the character stays on the
 * opponent's side, nothing crosses sides.
 *
 * Clause 0 moves from the BATTLE to the BASE. A full BASE follows discussion 24 (principle HEAD-JUDGE
 * F-29, cases CONSENSUS): the move is not done and raises no error.
 *
 * Clause 1 moves from the BASE to an empty BATTLE area of the opponent, which the player of this card
 * names, because the text gives the move to that player. A set card is not a character and is not
 * offered. With no empty area the move is not done.
 *
 * The Lv bound reads the printed Lv; `effective-power-lv-basis` is UNRULED, so the printed
 * reading is a flagged choice.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { characters, effect, optional, relocate, select, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-080');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('201.10.d.2'), reviewedHash: 'bc5181d4de09' }, // trigger effect
    { key: asRuleKey('301.24.b'), reviewedHash: '5ebdfc22a919' }, // effect BATTLE-BASE move
    { key: asRuleKey('302.2.a'), reviewedHash: '34c5cf52cc7d' }, // BATTLE area
    { key: asRuleKey('302.6.a'), reviewedHash: 'a0baa15958d8' }, // BASE area
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [{ discussion: '24', rule: asRuleKey('304.1.d') }],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      optional(
        relocate(select('opponent', 'BATTLE', characters({ lvMax: 3 })), {
          side: 'opponent',
          area: 'BASE',
          faceDown: false,
        }),
      ),
      trigger('enters-field-by-call', 'BATTLE'),
    ),
    effect(
      CARD_NO,
      optional(
        relocate(select('opponent', 'BASE', characters({ lvMax: 3 })), {
          side: 'opponent',
          area: 'BATTLE',
          faceDown: false,
        }),
      ),
      trigger('enters-field-by-call', 'BASE'),
    ),
  ];
}
