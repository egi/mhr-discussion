/**
 * SD04-011, a green Lv4 character that sets a BATTLE character's R to 2.
 *
 * Printed text (official card):
 *
 *   ACTI【BATTLE/ONCE PER TURN】:The R of 1 of your characters in BATTLE changes to 2 in this
 *   turn.
 *
 * One clause:
 *
 *   0  ACTI BATTLE, ONCE PER TURN  (activate, BATTLE)
 *
 * The R of one character of the controller's BATTLE, this card included, changes to 2 until the end
 * of the turn. A change ends the earlier increases and decreases of that R that came from triggered
 * or activated effects (301.41.a). A later one applies on top of it.
 *
 * Discussion 10 is still listed ESCALATE-OPEN (its item 1 asks in which order AUTO effects that begin
 * at the same moment change a value), so the clause stays provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  characters,
  effect,
  select,
  statSet,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SD04-011');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect: ONCE PER TURN is an additional Condition
    { key: asRuleKey('301.41.a'), reviewedHash: '8283945e3cc4' }, // change ends earlier modifier
    { key: asRuleKey('303.2.a.6.1.2'), reviewedHash: '06effe272462' }, // this-turn effects end
  ],
  rulings: [
    { discussion: '09', rule: asRuleKey('301.41.a') },
    { discussion: '10', rule: asRuleKey('301.41.a') },
  ],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    statSet(select('self', 'BATTLE', characters()), 'r', 2),
    trigger('activate', 'BATTLE'),
    { oncePerTurn: true },
  );
}
