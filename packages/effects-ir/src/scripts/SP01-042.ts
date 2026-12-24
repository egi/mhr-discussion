/**
 * SP01-042, a character that prunes the top of its deck to draw and cross over to the opponent.
 *
 * Printed text (official card):
 *
 *   ACTI【BATTLE/ONCE PER TURN】:You prune the top 1 card of your deck. If you do, you draw 2
 *   cards and move this card from BATTLE to your opponent's BASE.
 *   TRIG【FIELD/ONCE PER TURN】:When your turn starts, if this card's owner is your opponent, you
 *   prune the bottom 3 cards of your deck.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  ACTI BATTLE  (activate, BATTLE), once per turn
 *   1  TRIG FIELD   (turn-starts, FIELD), once per turn, with its own limit (`useSlot: 'second'`)
 *
 * Clause 0. The top card is pruned first. Only if that was done do the two results run; they are
 * independent parts of one "If you do" (Reading B, nested shape with `always` inner steps), so a
 * draw with nothing left to draw does not stop the move to the opponent's BASE (304.1.d,
 * discussions 09 and 10; discussion 10 is ESCALATE-OPEN on the board, Reading B is USER-DECISION
 * 2026-11-04).
 *
 * Clause 1. Mandatory (304.1.b), at the start of the turn of the player whose FIELD this card stands
 * on (303.2.a.1.1). That player is "you", the controller (301.4.a). Only if the owner (301.3.a) is
 * their opponent do they prune the bottom 3 cards of their deck, or as many as there are (304.1.d).
 * After clause 0 that is the player the card crossed over to. No ruling covers the owner wording: it
 * is the engine reading `sp01-042-owner-controller` (UNRULED, read from the two definitions).
 *
 * Each clause prints its own ONCE PER TURN, so using one leaves the other usable.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  conditional,
  draw,
  effect,
  ifDone,
  mill,
  relocate,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-042');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect: printed Condition (ONCE PER TURN) is an additional Condition
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune places the card into VOID
    { key: asRuleKey('302.13.b'), reviewedHash: 'f4fd473858f6' }, // draw from DECK top
    { key: asRuleKey('302.6.a'), reviewedHash: 'a0baa15958d8' }, // BASE area
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('303.2.a.1.1'), reviewedHash: '48a62084a386' }, // triggers at the start of the turn
    { key: asRuleKey('301.3.a'), reviewedHash: 'ae32ae23bbd0' }, // card owner
    { key: asRuleKey('301.4.a'), reviewedHash: '39d1a2aa68aa' }, // card controller
  ],
  rulings: [
    { discussion: '09', rule: asRuleKey('304.1.d') },
    { discussion: '10', rule: asRuleKey('304.1.d') },
  ],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      sequence(
        step(mill('self', 'top', 1, 'prune')),
        ifDone(
          sequence(
            step(draw('self', 2), 'always'),
            step(relocate(source(), { side: 'opponent', area: 'BASE', faceDown: false }), 'always'),
          ),
        ),
      ),
      trigger('activate', 'BATTLE'),
      { oncePerTurn: true },
    ),
    effect(
      CARD_NO,
      conditional({ kind: 'owner-is-opponent' }, mill('self', 'bottom', 3, 'prune')),
      trigger('turn-starts', 'FIELD'),
      { oncePerTurn: true, useSlot: 'second' },
    ),
  ];
}
