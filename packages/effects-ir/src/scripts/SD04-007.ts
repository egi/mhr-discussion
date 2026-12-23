/**
 * SD04-007, a green Lv2 character that makes a field character take a BATTLE-BASE Move.
 *
 * Printed text (official card):
 *
 *   ACTI【FIELD/ONCE PER TURN】: 1 of your characters in the field takes BATTLE-BASE Move
 *   once.
 *
 * One clause:
 *
 *   0  ACTI FIELD, ONCE PER TURN  (activate, FIELD)
 *
 * One character of the controller's field, this card included, takes a BATTLE-BASE Move (301.24.b): a
 * character in the BASE goes to an empty BATTLE area, which the player names when more than one is
 * empty, and a character in a BATTLE area goes to the BASE.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  battleMove,
  characters,
  effect,
  select,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SD04-007');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect: ONCE PER TURN is an additional Condition
    { key: asRuleKey('304.2.b'), reviewedHash: 'bc71dd561b8a' }, // activation needs resolvable content
    { key: asRuleKey('301.24.b'), reviewedHash: '5ebdfc22a919' }, // effect BATTLE-BASE move
  ],
  rulings: [],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    battleMove(select('self', 'FIELD', characters())),
    trigger('activate', 'FIELD'),
    { oncePerTurn: true },
  );
}
