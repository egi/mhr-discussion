/**
 * SD02-008, a BASE ability that raises a BATTLE character's R and then covers itself.
 *
 * Printed text (official card):
 *
 *   ACTI【BASE/ONCE PER TURN】:1 of your characters in BATTLE gets R+1 in this turn. If you
 *   do, cover this card.
 *
 * One clause:
 *
 *   0  ACTI BASE, ONCE PER TURN  (activate, BASE)
 *
 * One character of the controller's BATTLE gets R+1 until the end of the turn and, if that was done,
 * this card is covered. With no character in BATTLE there is nothing to resolve and the activation
 * is refused (304.2.b).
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
  characters,
  cover,
  effect,
  ifDone,
  select,
  sequence,
  source,
  statMod,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SD02-008');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect: ONCE PER TURN is an additional Condition
    { key: asRuleKey('304.2.b'), reviewedHash: 'bc71dd561b8a' }, // activation needs resolvable content
    { key: asRuleKey('301.14.a'), reviewedHash: 'cc8979d0cba4' }, // turn a card face-down
    { key: asRuleKey('303.2.a.6.1.2'), reviewedHash: '06effe272462' }, // this-turn effects end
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
      step(statMod(select('self', 'BATTLE', characters()), 'r', 1)),
      ifDone(cover(source())),
    ),
    trigger('activate', 'BASE'),
    { oncePerTurn: true },
  );
}
