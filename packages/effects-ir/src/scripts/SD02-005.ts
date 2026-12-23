/**
 * SD02-005, a BASE ability that mills for a draw and then covers itself.
 *
 * Printed text (official card):
 *
 *   ACTI【BASE/ONCE PER TURN】：You discard the top 3 cards of your deck. If you do, you draw
 *   1 card, and cover this card.
 *
 * One clause:
 *
 *   0  ACTI BASE, ONCE PER TURN  (activate, BASE)
 *
 * Can be activated only while the DECK holds at least three cards: what comes before "If you do" must
 * be possible (USER-DECISION via mhrdecklab, RS-036). With fewer the activation is refused.
 *
 * The top three DECK cards are discarded. If that was done, the player draws one card and this card
 * is covered. Those two are independent parts of one "If you do", so a draw with no card left does
 * not stop the cover (304.1.d).
 *
 * "Cover" is not a rulebook term. It is read as turning the card face-down (301.14.a.1), a survey
 * reading that is still open.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clause stays
 * provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  conditional,
  cover,
  draw,
  effect,
  ifDone,
  mill,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SD02-005');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect: ONCE PER TURN is an additional Condition
    { key: asRuleKey('304.2.b'), reviewedHash: 'bc71dd561b8a' }, // activation needs resolvable content
    { key: asRuleKey('301.15.a.3'), reviewedHash: '9ac3aa7c9412' }, // discard from deck
    { key: asRuleKey('302.13.b'), reviewedHash: 'f4fd473858f6' }, // draw
    { key: asRuleKey('301.14.a'), reviewedHash: 'cc8979d0cba4' }, // turn a card face-down
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // greatest extent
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
      { kind: 'have', side: 'self', area: 'DECK', filter: ANY_CARD, min: 3, max: null },
      sequence(
        step(mill('self', 'top', 3, 'discard')),
        ifDone(sequence(step(draw('self', 1), 'always'), step(cover(source()), 'always'))),
      ),
    ),
    trigger('activate', 'BASE'),
    { oncePerTurn: true },
  );
}
