/**
 * SD01-018, a character that trades its place in the RETREAT for a face-down BASE card.
 *
 * Printed text (official card):
 *
 *   TRIG【RETREAT】: When this card enters RETREAT from the field by calling, you may place the
 *   top card of your deck face down into your BASE. If you do, you move this card from RETREAT
 *   back to the bottom of your deck.
 *
 * One clause, the same text and script as BP01-026:
 *
 *   0  TRIG RETREAT  (enters-retreat-by-call, RETREAT)
 *
 * Fires when this card is retreated from the field to pay for a CALL (301.19.b). A retreat by a fight
 * or an effect does not fire it. The text says "may", so the player may decline, and then nothing
 * moves (304.1.a).
 *
 * The top DECK card is set face down into the BASE (301.13.a) and, if that was done, this card goes
 * from the RETREAT to the bottom of the DECK.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clause stays
 * provisional.
 *
 * OPEN-RULING (no discussion of its own yet): this card is attached to a character that is retreated
 * to pay for a CALL. Did it enter the RETREAT "by calling"? No ruling answers it for this card. The
 * engine says no: the attached card followed its host (301.25.c), it was not the card retreated for
 * the call. The nearest ruling points the same way but is about counting: attached cards do not count
 * toward BP01-001's X (HEAD-JUDGE, discussion 02).
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  effect,
  ifDone,
  optional,
  relocate,
  selectTop,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SD01-018');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger timing
    { key: asRuleKey('301.19.b'), reviewedHash: '4804fb75db07' }, // a CALL retreats characters from the FIELD
    { key: asRuleKey('301.25.c'), reviewedHash: 'f689fb13c049' }, // an attached card follows its host
    { key: asRuleKey('301.13.a'), reviewedHash: 'ece044bdbe4a' }, // SET puts card face-down
    { key: asRuleKey('302.6.a'), reviewedHash: 'a0baa15958d8' }, // BASE area
    { key: asRuleKey('302.11.a'), reviewedHash: 'a78d08c5ecfc' }, // Deck area
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to greatest extent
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
        step(
          relocate(selectTop('self', 1), {
            side: 'self',
            area: 'BASE',
            faceDown: true,
          }),
        ),
        ifDone(
          relocate(source(), {
            side: 'self',
            area: 'DECK-BOTTOM',
            faceDown: false,
          }),
        ),
      ),
    ),
    trigger('enters-retreat-by-call', 'RETREAT'),
  );
}
