/**
 * EB01-008, a character that grows with the characters in the VOID when it moves.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD/ONCE PER TURN】:When this card takes BATTLE-BASE Move, this card gets
 *   Power+X000 in this turn. X is the number of your characters in VOID.
 *
 * One clause:
 *
 *   0  TRIG FIELD, ONCE PER TURN  (base-move, FIELD)
 *
 * Fires when this card itself moves between a BATTLE area and the BASE, in either direction, by the
 * player's own move (301.24.a) or by an effect (301.24.b). The text has no "may", so it is
 * mandatory (304.1.b). A second move in the same turn does not get the effect again (201.10.d.2).
 *
 * This card's Power goes up by 1000 for each character in the controller's VOID, counted when the
 * effect resolves, until the end of the turn. With none there the bonus is zero and nothing changes.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { effect, source, statMod, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('EB01-008');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('201.10.d.2'), reviewedHash: 'bc5181d4de09' }, // ONCE PER TURN is an additional Condition
    { key: asRuleKey('301.24.a'), reviewedHash: '0cb9dd0e8eaa' }, // BATTLE-BASE move
    { key: asRuleKey('301.24.b'), reviewedHash: '5ebdfc22a919' }, // effect BATTLE-BASE move
    { key: asRuleKey('303.2.a.6.1.2'), reviewedHash: '06effe272462' }, // this-turn effects end
  ],
  rulings: [],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    statMod(source(), 'power', 1000, 'characters-in-void'),
    trigger('base-move', 'FIELD'),
    { oncePerTurn: true },
  );
}
