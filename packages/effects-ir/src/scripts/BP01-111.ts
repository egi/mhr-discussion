/**
 * BP01-111, a character that prunes itself from the RETREAT to move a field character.
 *
 * Printed text (official card):
 *
 *   TRIG【RETREAT】: When this card enters RETREAT from the field, you prune this card in RETREAT.
 *   If you do, 1 of your characters in the field takes BATTLE-BASE Move once.
 *
 * One clause, the same text and script as SD04-015:
 *
 *   0  TRIG RETREAT  (enters-retreat-from-field, RETREAT)
 *
 * Fires when this card goes from the field to the RETREAT, whatever sent it there: a lost fight, a
 * CALL it paid for or an effect. A discard from the HAND does not fire it. The text has no "may", so
 * it is mandatory (304.1.b).
 *
 * This card is pruned from the RETREAT and, if that was done, one of the player's characters on the
 * field, BATTLE or BASE (302.1.a), moves between BATTLE and BASE (301.24.b). The player picks the
 * character, and the lane when it moves into the BATTLE. With no character to move, the prune stays.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clause stays
 * provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { battleMove, characters, effect, ifDone, prune, select, sequence, source, step, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-111');

// 09: RESOLVED (rulebook 304.1 plus head-judge rulings).
// 10: ESCALATE-OPEN on the board; item 3 ("If you do") is Reading B by USER-DECISION
// 2026-11-04: the next step runs only if the earlier one was done in full (301.38.a).
export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune
    { key: asRuleKey('301.24.b'), reviewedHash: '5ebdfc22a919' }, // effect BATTLE-BASE move
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // greatest extent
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
    sequence(
      step(prune(source())),
      ifDone(battleMove(select('self', 'FIELD', characters()))),
    ),
    trigger('enters-retreat-from-field', 'RETREAT'),
  );
}
