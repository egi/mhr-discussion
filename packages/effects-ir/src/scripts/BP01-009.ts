/**
 * BP01-009, a red character with a once-per-turn ACTI effect.
 *
 * Printed text (official card):
 *
 *   ACTI【BATTLE/ONCE PER TURN】:If you have no cards in BASE, you prune 1 of your red
 *   characters with Lv5 or above in RETREAT. If you do, 1 of your opponent's characters in
 *   BATTLE gets Power-1000 in this turn.
 *
 * One clause:
 *
 *   0  ACTI BATTLE, ONCE PER TURN  (activate, BATTLE)
 *
 * Can be activated only while the controller's BASE is empty; otherwise there is nothing to resolve
 * and the activation is refused (304.2.b).
 *
 * One red Lv5 or higher character of the controller's RETREAT is pruned and, if that was done, one
 * opposing BATTLE character gets Power-1000 until the end of the turn.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clause stays
 * provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  characters,
  colored,
  conditional,
  effect,
  ifDone,
  power,
  prune,
  select,
  sequence,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-009');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect: ONCE PER TURN is an additional Condition
    { key: asRuleKey('304.2.b'), reviewedHash: 'bc71dd561b8a' }, // activation needs resolvable content
    { key: asRuleKey('304.2.c'), reviewedHash: 'af8ff211a42d' }, // activation needs resolvable content
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune places card in VOID
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to greatest extent
    { key: asRuleKey('303.2.a.6.1.2'), reviewedHash: '06effe272462' }, // this-turn effects end
  ],
  rulings: [
    // 09: RESOLVED (rulebook 304.1 plus head-judge rulings).
    { discussion: '09', rule: asRuleKey('304.1.d') },
    // 10: ESCALATE-OPEN on the board; item 3 ("If you do") is Reading B by USER-DECISION
    // 2026-11-04: the next step runs only if the earlier one was done in full (301.38.a).
    { discussion: '10', rule: asRuleKey('304.1.d') },
  ],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    conditional(
      { kind: 'have', side: 'self', area: 'BASE', filter: ANY_CARD, min: 0, max: 0 },
      sequence(
        step(prune(select('self', 'RETREAT', colored('red', { lvMin: 5 })))),
        ifDone(power(select('opponent', 'BATTLE', characters()), -1000)),
      ),
    ),
    trigger('activate', 'BATTLE'),
    { oncePerTurn: true },
  );
}
