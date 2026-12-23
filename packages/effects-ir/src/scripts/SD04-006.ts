/**
 * SD04-006, a green Lv1 character that bounces an Avengers character to draw.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD/ONCE PER TURN】:When this card takes BATTLE-BASE Move, you move 1 of your
 *   characters with 【Avengers】 in their features from the field back to your HAND. If you
 *   do, you draw 1 card.
 *
 * One clause:
 *
 *   0  TRIG FIELD, ONCE PER TURN  (base-move, FIELD)
 *
 * Fires when this card itself moves between a BATTLE area and the BASE, in either direction, by the
 * player's own move (301.24.a) or by an effect (301.24.b). The text has no "may", so it is
 * mandatory (304.1.b). A second move in the same turn does not get the effect again (201.10.d.2).
 *
 * One Avengers character of the player's field, BATTLE or BASE (302.1.a), goes back to their HAND
 * and, if that was done, the player draws one card. This card is not an Avengers character, so it
 * cannot be the one that returns.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clause stays
 * provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  characters,
  draw,
  effect,
  ifDone,
  relocate,
  select,
  sequence,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SD04-006');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('201.10.d.2'), reviewedHash: 'bc5181d4de09' }, // ONCE PER TURN is an additional Condition
    { key: asRuleKey('301.24.a'), reviewedHash: '0cb9dd0e8eaa' }, // BATTLE-BASE move
    { key: asRuleKey('301.24.b'), reviewedHash: '5ebdfc22a919' }, // effect BATTLE-BASE move
    { key: asRuleKey('301.3.b'), reviewedHash: '5c8f12e6e820' }, // return to owner HAND
    { key: asRuleKey('302.13.b'), reviewedHash: 'f4fd473858f6' }, // draw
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
    sequence(
      step(
        relocate(select('self', 'FIELD', characters({ feature: 'Avengers' })), {
          side: 'self',
          area: 'HAND',
          faceDown: false,
        }),
      ),
      ifDone(draw('self', 1)),
    ),
    trigger('base-move', 'FIELD'),
    { oncePerTurn: true },
  );
}
