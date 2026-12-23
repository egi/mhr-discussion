/**
 * SP01-062, a UNIQUE card that prunes a Human from the HAND to draw and place a vanilla character.
 *
 * Printed text (official card):
 *
 *   UNIQUE
 *   ACTI【BASE/ONCE PER TURN】:You prune 1 of your characters with 【Human】 in their features in
 *   HAND. If you do, you draw 1 card and you may place 1 of your characters with LvX and no
 *   effects from HAND onto your BATTLE. X is the Lv value of the character pruned by this effect.
 *
 * One effect clause (UNIQUE is a rule keyword, not an effect):
 *
 *   0  ACTI BASE, ONCE PER TURN  (activate, BASE)
 *
 * One Human character of the HAND is pruned. If that was done, the player draws one card and may
 * place one character with LvX and no effects from the HAND onto the BATTLE. Those two are
 * independent parts of one "If you do", so an empty DECK does not stop the placement (304.1.d). The
 * card just drawn can be the one that is placed. The player names the BATTLE area when more than one
 * is empty. With no such character in the HAND the prune and the draw still stand.
 *
 * "No effects" is a printed text fact (`noEffects`). X is matched exactly (`pruned-lv-total`).
 *
 * OPEN-RULING 34, tier: ESCALATE-OPEN: does X read the Lv the character had when it was pruned, or
 * its printed Lv? The engine reads the Lv it had when pruned.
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
  optional,
  prune,
  relocate,
  select,
  sequence,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-062');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect: printed Condition (ONCE PER TURN) is an additional Condition
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune places the card into VOID
    { key: asRuleKey('302.13.b'), reviewedHash: 'f4fd473858f6' }, // draw from DECK top
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place face-up
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional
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
    sequence(
      step(prune(select('self', 'HAND', characters({ feature: 'Human' })))),
      ifDone(
        sequence(
          step(draw('self', 1)),
          step(
            optional(
              relocate(
                select(
                  'self',
                  'HAND',
                  characters({ noEffects: true, lvBy: { mode: 'exact', source: 'pruned-lv-total' } }),
                ),
                { side: 'self', area: 'BATTLE', faceDown: false },
              ),
            ),
          ),
        ),
      ),
    ),
    trigger('activate', 'BASE'),
    { oncePerTurn: true },
  );
}
