/**
 * SP01-022, a Human Web character that swaps itself in from the HAND after a Web character wins.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD】:When you attach this card to a character on the field, that character gets the
 *   ability 【Double Attack】 this turn.
 *   TRIG【HAND】:When your character with 【Web】 in its feature wins the fight by attacking, you
 *   may swap this card in HAND and that character. If you do, this card gets the ability
 *   【Double Attack】this turn.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG FIELD  (this-card-attached, FIELD)
 *   1  TRIG HAND   (wins-fight-by-attacking, HAND, a Web character)
 *
 * Clause 0. Mandatory (304.1.b). The character this card is attached to, on the BATTLE or in the BASE,
 * gets DOUBLE ATTACK for the turn.
 *
 * Clause 1. It starts from the HAND when one of the controller's Web characters wins a fight as the
 * attacker; a defender that wins does not start it. "That character" is the winner, not the loser
 * the event names as its subject. The swap is optional (304.1.a); a HAND card swapped with a field
 * card is placed and the field card moves (301.18.f), and the swap is refused while an effect keeps
 * the winner from moving (301.18.h). Only if the swap was done does this card, now standing where
 * the winner stood, get DOUBLE ATTACK for the turn (an "If you do" step, so a declined swap grants
 * nothing).
 *
 * Readings settled by USER-DECISION; the head judge has not ruled:
 * - A swap with a card from another area counts as a re-attach for the cards the winner carried, so
 *   their attach triggers fire again (discussion 20).
 * - A HAND card swapped onto the FIELD is placed there, so "enters the field" effects start
 *   (301.18.f, following mhrdecklab RS-062). Swapping a character with its own attached card is a
 *   move, and the card that becomes attached counts as attached (following mhrdecklab RS-061), so
 *   clause 0 starts when this card is swapped under the card that was attached to it.
 *
 * Provisional reading, not settled:
 * - DOUBLE ATTACK is read literally (305.3.a: a second attack opportunity); discussion 13 items
 *   2-3 (ESCALATE-OPEN) leave its interplay with a retargeted or re-fired attack open.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  effect,
  grantAbility,
  hostOfSource,
  ifDone,
  optional,
  sequence,
  source,
  step,
  swap,
  trigger,
  winningCharacter,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-022');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('301.18.f'), reviewedHash: '1dfd38a20178' }, // swap with a HAND card
    { key: asRuleKey('301.18.c'), reviewedHash: 'ecf7cbe1e937' }, // swapped cards exchange attached cards
    { key: asRuleKey('301.18.h'), reviewedHash: 'bce92f4d4890' }, // movement prevention blocks swap
    { key: asRuleKey('303.2.a.4.3.2.2'), reviewedHash: '16c82563f537' }, // invalid target returns to selection
    { key: asRuleKey('305.3.a'), reviewedHash: '50e7a5497ebc' }, // DOUBLE ATTACK
    { key: asRuleKey('303.2.a.6.1.2'), reviewedHash: '06effe272462' }, // this-turn effects end
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [
    { discussion: '04', rule: asRuleKey('301.18.h') },
    { discussion: '09', rule: asRuleKey('304.1.d') },
    { discussion: '10', rule: asRuleKey('304.1.d') },
    // 13: ESCALATE-OPEN. DOUBLE ATTACK read literally; re-fire and retarget are not settled.
    { discussion: '13', rule: asRuleKey('303.2.a.4.3.2.2') },
    // 20: USER-DECISION. A swap counts as a re-attach.
    { discussion: '20', rule: asRuleKey('301.18.c') },
  ],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(CARD_NO, grantAbility(hostOfSource(), 'DOUBLE ATTACK'), trigger('this-card-attached', 'FIELD')),
    effect(
      CARD_NO,
      optional(
        sequence(step(swap(source(), winningCharacter())), ifDone(grantAbility(source(), 'DOUBLE ATTACK'))),
      ),
      trigger('wins-fight-by-attacking', 'HAND', undefined, { feature: 'Web' }),
    ),
  ];
}
