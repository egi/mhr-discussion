/**
 * BP01-032, a Black Panther that comes out of the HAND to weaken an opposing BATTLE character.
 *
 * Printed text (official card):
 *
 *   UNIQUE(AUTO【FIELD】:You cannot have another card with the same name as this card on the
 *   field. This effect cannot be lost.)
 *   TRIG【HAND】:When your yellow character is in Both Lose, you may place this card from HAND
 *   into your BATTLE. If you do, 1 of your opponent's characters in BATTLE gets Power-1000 in
 *   this turn.
 *
 * One effect clause (UNIQUE is a rule keyword, not an effect):
 *
 *   0  TRIG HAND  (both-lose, HAND, your yellow character)
 *
 * Fires from the HAND when a fight ends in BOTH LOSE and the controller's character in it is yellow,
 * whether that character attacked or defended. The text says "may", so the player may decline
 * (304.1.a).
 *
 * Both characters retreat first (303.2.a.4.3.3.1.3), then the effect is offered and resolves, so a
 * full BATTLE does not stop it: this card can take the area the retreated character left. That is
 * the Sandbox order of mhrdecklab RS-075, which the site labels "Official rules". The player names
 * the BATTLE area when more than one is empty. If this card was placed, one opposing BATTLE
 * character gets Power-1000 until the end of the turn.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clause stays
 * provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  characters,
  effect,
  ifDone,
  optional,
  power,
  relocate,
  select,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-032');

// 09: RESOLVED (rulebook 304.1 plus head-judge rulings).
// 10: ESCALATE-OPEN on the board; item 3 ("If you do") is Reading B by USER-DECISION
// 2026-11-04: the next step runs only if the earlier one was done in full (301.38.a).
export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('303.2.a.4.3.3.1.3'), reviewedHash: '3839388471c6' }, // BOTH LOSE retreats both characters
    { key: asRuleKey('302.2.a'), reviewedHash: '34c5cf52cc7d' }, // BATTLE area
    { key: asRuleKey('301.40.a'), reviewedHash: 'a6bcd3ba3fa8' }, // Lv/R/Power +-X effects
    { key: asRuleKey('301.8.a'), reviewedHash: '7008a08eb9de' }, // power floor of zero
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to greatest extent
  ],
  rulings: [
    { discussion: '09', rule: asRuleKey('304.1.d') },
    { discussion: '10', rule: asRuleKey('304.1.d') },
  ],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    optional(
      sequence(
        step(relocate(source(), { side: 'self', area: 'BATTLE', faceDown: false })),
        ifDone(power(select('opponent', 'BATTLE', characters()), -1000)),
      ),
    ),
    trigger('both-lose', 'HAND', undefined, { color: 'yellow' }),
  );
}
