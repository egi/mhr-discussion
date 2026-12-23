/**
 * SD03-003, a blue Lv4 character that swaps itself for an Avengers HAND character after a BATTLE-BASE Move.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD】: When this card takes BATTLE-BASE Move, you may place 1 of your characters
 *   with 【Avengers】 in their features from HAND onto your BATTLE. If you do, you retreat
 *   this card.
 *
 * One clause:
 *
 *   0  TRIG FIELD  (base-move, FIELD)
 *
 * Fires when this card itself moves between a BATTLE area and the BASE, in either direction, by the
 * player's own move (301.24.a) or by an effect (301.24.b). The text says "may", so the player may
 * decline (304.1.a).
 *
 * One Avengers character goes from the HAND into an empty BATTLE area, which the player names when
 * more than one is empty, and, if that was done, this card is retreated. With no empty BATTLE area
 * nothing can be placed and this card stays: the area this card itself moved into is not empty, and
 * it is retreated only after the placement (USER-DECISION via mhrdecklab, RS-039).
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
  relocate,
  retreat,
  select,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SD03-003');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('301.24.a'), reviewedHash: '0cb9dd0e8eaa' }, // BATTLE-BASE move
    { key: asRuleKey('301.24.b'), reviewedHash: '5ebdfc22a919' }, // effect BATTLE-BASE move
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place face-up
    { key: asRuleKey('301.16.a.3'), reviewedHash: 'cdc114bcae3f' }, // retreat by effect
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
    optional(
      sequence(
        step(
          relocate(select('self', 'HAND', characters({ feature: 'Avengers' })), {
            side: 'self',
            area: 'BATTLE',
            faceDown: false,
          }),
        ),
        ifDone(retreat(source())),
      ),
    ),
    trigger('base-move', 'FIELD'),
  );
}
