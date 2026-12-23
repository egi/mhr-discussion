/**
 * BP01-019, a character that trades a DECK card for Power when it attacks.
 *
 * Printed text (official card):
 *
 *   TRIG【BATTLE/ONCE PER TURN】:When this card attacks, you may discard the top card of
 *   your deck. If you do, this card gets Power+2000 in this turn.
 *
 * One clause:
 *
 *   0  TRIG BATTLE, ONCE PER TURN  (attacks, BATTLE)
 *
 * Fires when this card is declared as the attacker, not when another card attacks. The text says
 * "may", so the player may decline, and declining does not spend the use (304.1.a). A second attack
 * in the same turn does not get the effect again once it was used (201.10.d.2).
 *
 * The top DECK card is discarded and, if that was done, this card gets Power+2000 until the end of
 * the turn.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clause stays
 * provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  effect,
  ifDone,
  mill,
  optional,
  power,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-019');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger timing
    { key: asRuleKey('201.10.d.2'), reviewedHash: 'bc5181d4de09' }, // ONCE PER TURN is an additional Condition
    { key: asRuleKey('301.15.a'), reviewedHash: '2148fe594165' }, // discard top DECK card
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
    optional(sequence(step(mill('self', 'top', 1, 'discard')), ifDone(power(source(), 2000)))),
    trigger('attacks', 'BATTLE'),
    { oncePerTurn: true },
  );
}
