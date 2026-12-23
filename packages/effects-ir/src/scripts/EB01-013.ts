/**
 * EB01-013, a red character with a TRIG【HAND】 effect.
 *
 * Printed text (official card):
 *
 *   TRIG【HAND】:When your red character attacks, you may discard this card in HAND. If you
 *   do, 1 of your red characters in BATTLE gets Power+3000 in this turn.
 *
 * One clause, the same text and script as BP01-005:
 *
 *   0  TRIG HAND  (attacks, HAND, your red attacker)
 *
 * Fires from the HAND when a red character of the same player is declared as the attacker. The text
 * says "may", so the player may decline (304.1.a).
 *
 * This card is discarded and, if that was done, one of the player's red characters in BATTLE gets
 * Power+3000 until the end of the turn. The player picks it, and it need not be the attacker.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clause stays
 * provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  colored,
  discard,
  effect,
  ifDone,
  optional,
  power,
  select,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('EB01-013');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger timing
    { key: asRuleKey('301.15.a'), reviewedHash: '2148fe594165' }, // discard places card in RETREAT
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
    optional(
      sequence(
        step(discard(source())),
        ifDone(power(select('self', 'BATTLE', colored('red')), 3000)),
      ),
    ),
    trigger('attacks', 'HAND', { controller: 'self', color: 'red' }),
  );
}
