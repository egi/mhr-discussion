/**
 * BP01-013, a character that pushes an opposing Human back to the BASE and covers it.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD】:When this card enters the field by calling, you move 1 of your opponent's
 *   characters with 【Human】 in their features and Power 5000 or higher from BATTLE to your
 *   opponent's BASE. If you do, you cover that character.
 *
 * Event tag: enters-field-by-call, FIELD. Mandatory (304.1.b): the text has no "may".
 *
 * One opposing Human character with Power 5000 or more is chosen as pick A and moved from BATTLE to
 * the opponent's BASE (301.24.b). Only if that was done is pick A covered. "If you do" is Reading B,
 * USER-DECISION 2026-11-04 (discussion 10 item 3, ESCALATE-OPEN on the board). To cover is to turn
 * the card face-down (301.14; "cover" is not a rulebook term, a reading taken from the card survey).
 * With a full BASE the character does not move and is not covered.
 *
 * PROVISIONAL, engine reading `current-power-filter`: the Power is the current one, as changed by
 * effects (USER-DECISION 2026-12-23, the head judge has not ruled; it rests on the unruled reading
 * `effective-power-lv-basis`). 301.6.a uses "Original" for printed values, and this text does not
 * say it.
 *
 * If the moved character was attacking, what the attack does next is a re-selection question and rests
 * on discussion 13 (ESCALATE-OPEN).
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  bind,
  characters,
  cover,
  effect,
  ifDone,
  named,
  relocate,
  select,
  sequence,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-013');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('301.6.a'), reviewedHash: 'fe95be3f5640' }, // "Original" is the printed information
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger timing
    { key: asRuleKey('301.24.b'), reviewedHash: '5ebdfc22a919' }, // effect move BATTLE to BASE
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to greatest extent
    { key: asRuleKey('303.2.a.4.3.2.2'), reviewedHash: '16c82563f537' }, // attacker leaves: back to selecting a target
  ],
  rulings: [
    { discussion: '09', rule: asRuleKey('304.1.d') },
    { discussion: '10', rule: asRuleKey('304.1.d') },
    // 13: ESCALATE-OPEN. If the moved opposing character is mid-attack, what the attack does
    // next rests on the provisional re-selection defaults (discussion 13, items 1 to 3).
    { discussion: '13', rule: asRuleKey('303.2.a.4.3.2.2') },
  ],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    sequence(
      step(
        relocate(
          bind(select('opponent', 'BATTLE', characters({ feature: 'Human', powerMin: 5000, currentPower: true })), 'A'),
          { side: 'opponent', area: 'BASE', faceDown: false },
        ),
      ),
      ifDone(cover(named('A'))),
    ),
    trigger('enters-field-by-call', 'FIELD'),
  );
}
