/**
 * BP01-066, a HAND card that prunes itself to place a retreating Human character into the field.
 *
 * Printed text (official card):
 *
 *   TRIG【HAND】:When your character with Lv4 or below and 【Human】 in its feature enters RETREAT
 *   from BATTLE by losing the fight or your opponent's effect, you may prune this card in HAND.
 *   If you do, you place that character into your field.
 *
 * One clause, the same text and script as EB01-012:
 *
 *   0  TRIG HAND  (own-character-enters-retreat-by-fight-or-opponent-effect, HAND, a Human character
 *                  with Lv4 or below)
 *
 * Fires when such a character of the player goes from BATTLE to the RETREAT:
 *   - by losing the fight, Both Lose included (HEAD-JUDGE, reported as mhrdecklab RS-023);
 *   - by an effect of the opponent that retreats it;
 *   - at Power 0 from an effect of the opponent (301.16.a.1; HEAD-JUDGE, discussion 40). An earlier
 *     reduction by the opponent that is still in force counts too when the character's own bonus ends,
 *     at the end of a turn as well (USER-DECISION 2026-12-24).
 * An effect of a card attached to that character does not count, because the player controls that card
 * (301.4.a; HEAD-JUDGE, discussion 46 and mhrdecklab RS-031). The Lv is the printed Lv (USER-DECISION
 * via mhrdecklab, RS-087).
 *
 * The effect is optional (304.1.a). This card is pruned from the HAND and, only if that was done, the
 * character that fired it is placed face-up on the player's field, BATTLE or BASE (302.1.a, 301.12.a).
 * The text names no spot, so the player chooses a free lane or the BASE.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clause stays
 * provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { effect, ifDone, optional, prune, relocate, sequence, source, step, subject, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-066');

// 09: RESOLVED (rulebook 304.1 plus head-judge rulings).
// 10: ESCALATE-OPEN on the board; item 3 ("If you do") is Reading B by USER-DECISION
// 2026-11-04: the next step runs only if the earlier one was done in full (301.38.a).
export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('301.16.a.1'), reviewedHash: 'bff4b407369d' }, // Power 0 by an effect retreats
    { key: asRuleKey('301.4.a'), reviewedHash: '39d1a2aa68aa' }, // controller
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place face-up
    { key: asRuleKey('302.1.a'), reviewedHash: 'ea63c3694178' }, // FIELD area
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to greatest extent
    { key: asRuleKey('301.38.a'), reviewedHash: '35e8b25aa5b6' }, // [After doing so] needs the earlier text in full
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
        step(prune(source())),
        ifDone(relocate(subject(), { side: 'self', area: 'FIELD', faceDown: false })),
      ),
    ),
    trigger('own-character-enters-retreat-by-fight-or-opponent-effect', 'HAND', undefined, {
      feature: 'Human',
      levelAtMost: 4,
    }),
  );
}
