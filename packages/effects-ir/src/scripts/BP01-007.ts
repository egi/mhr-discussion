/**
 * BP01-007, a character that returns from the VOID by discarding two cards.
 *
 * Printed text (official card):
 *
 *   TRIG【VOID】:When this card enters VOID from RETREAT, you may discard 2 cards in HAND.
 *   If you do, you place this card from VOID into your field, and your opponent's character
 *   in FRONT gets Power-1000 in this turn.
 *
 * One clause: TRIG VOID (this-card-enters-void, VOID, from the RETREAT).
 *
 * Fires when this card goes from the RETREAT to VOID, whoever pruned it. It does not fire from any
 * other area. The effect is optional (304.1.a): two HAND cards are discarded and, only if that was done
 * in full, this card is placed face-up on the player's field, BATTLE or BASE (302.1.a), and the opposing
 * FRONT character gets Power-1000 until the end of the turn. Those two are independent parts of one
 * "If you do", so the Power is lowered also when the FIELD has no room (304.1.d). The text names no
 * spot, so the player chooses a free lane or the BASE.
 *
 * The discard is a cost that must be paid in full (USER-DECISION 2026-11-13, FAQ F-29), overriding
 * the "do as much as you can" default for counted discards. With fewer than 2 cards in the HAND
 * nothing is discarded, this card stays in VOID and the opposing Power is unchanged. The IR therefore
 * checks for 2 HAND cards before the discard.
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
  conditional,
  discard,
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

export const CARD_NO = asCardNo('BP01-007');

// 09: RESOLVED (rulebook 304.1 plus head-judge rulings).
// 10: ESCALATE-OPEN on the board; item 3 ("If you do") is Reading B by USER-DECISION
// 2026-11-04: the next step runs only if the earlier one was done in full (301.38.a).
export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('301.15.a'), reviewedHash: '2148fe594165' }, // discard places card in RETREAT
    { key: asRuleKey('302.1.a'), reviewedHash: 'ea63c3694178' }, // FIELD area
    { key: asRuleKey('301.40.a'), reviewedHash: 'a6bcd3ba3fa8' }, // Lv/R/Power +-X effects
    { key: asRuleKey('301.8.a'), reviewedHash: '7008a08eb9de' }, // power floor of zero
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
      conditional(
        { kind: 'have', side: 'self', area: 'HAND', filter: ANY_CARD, min: 2, max: null },
        sequence(
          step(discard(select('self', 'HAND', ANY_CARD, 2))),
          ifDone(
            sequence(
              step(relocate(source(), { side: 'self', area: 'FIELD', faceDown: false })),
              step(power(select('opponent', 'FRONT', characters()), -1000)),
            ),
          ),
        ),
        null,
      ),
    ),
    trigger('this-card-enters-void', 'VOID', undefined, { fromArea: 'RETREAT' }),
  );
}
