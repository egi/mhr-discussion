/**
 * SP01-047 Knull, a Symbiote that comes out of the HAND by attaching Symbiotes from the RETREAT
 * and, once per turn, borrows the effects of one card attached to it.
 *
 * Printed text (official card):
 *
 *   UNIQUE
 *   AUTO【FIELD】:This card gets R+X and Power+X000. X is the number of this card's attached
 *   cards.
 *   ACTI【HAND】:If you have 4 or more characters with 【Symbiote】 in their features in RETREAT,
 *   you place this card from HAND onto your BATTLE. If you do, you attach any of your characters
 *   with different names and 【Symbiote】 in their features from RETREAT to this card.
 *   COUNTER·ACTI【BATTLE/ONCE PER TURN】:This card gets the effects of 1 of its attached cards
 *   this turn.
 *
 * Two clauses are scripted here, in printed order (element 0 is the ACTI, element 1 the COUNTER
 * ACTI). The AUTO clause is a continuous change modelled in the AUTO registry, not here.
 *
 * Element 0 is gated by the `have` condition (4 or more Symbiote characters in the controller's
 * RETREAT), places the card itself from the HAND onto BATTLE (the lane comes from the invocation's
 * placement, the engine never picks one) and, only if that was done, attaches Symbiote characters
 * from the RETREAT whose names differ from each other. The attach is "any", so it is an up-to pick
 * that may take zero; the number is the player's choice (CONSENSUS, member tier, discussion 60
 * section 2). The up-to count is a cap of 6, the size of the BASE, which no legal pool of
 * different-named cards in the deck is expected to exceed in one resolution.
 *
 * Element 1 copies the effects of one attached card (the pick is the target) onto this card for
 * the turn. No rule defines copying; the reading is a USER-DECISION (discussions 38 and 60) and
 * is carried by the engine as a provisional reading, so this script declares no ruling. ONCE PER
 * TURN is the `oncePerTurn` marker on the IR, enforced by the engine.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  attach,
  characters,
  copyAttachedEffects,
  effect,
  ifDone,
  relocate,
  selectAttachedTo,
  selectUpTo,
  sequence,
  source,
  step,
  conditional,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-047');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect: ONCE PER TURN is an additional Condition
  ],
  rulings: [],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      conditional(
        {
          kind: 'have',
          side: 'self',
          area: 'RETREAT',
          filter: characters({ feature: 'Symbiote' }),
          min: 4,
          max: null,
        },
        sequence(
          step(relocate(source(), { side: 'self', area: 'BATTLE', faceDown: false })),
          ifDone(
            attach(
              selectUpTo(
                'self',
                'RETREAT',
                characters({ feature: 'Symbiote', differentNameFrom: 'selected' }),
                6,
              ),
              source(),
            ),
          ),
        ),
      ),
      trigger('activate', 'HAND'),
    ),
    effect(
      CARD_NO,
      copyAttachedEffects(selectAttachedTo('source', 'self', ANY_CARD)),
      trigger('activate-counter', 'BATTLE'),
      { oncePerTurn: true },
    ),
  ];
}
