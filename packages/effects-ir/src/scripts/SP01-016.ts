/**
 * SP01-016, a red Lv6 character that raises its own R and weakens an opposing field character.
 *
 * Printed text (official card):
 *
 *   TRIG【BATTLE/ONCE PER TURN】:When the number of your cards in BASE increases, this card
 *   gets R+1 this turn and 1 of your opponent's characters on the field gets Power-500 this
 *   turn.
 *
 * One clause: TRIG BATTLE, once per turn (own-base-count-increases, BATTLE).
 *
 * Fires when the player's BASE holds more cards after an action than before it, face-down cards
 * included, and at most once for one action. A card attached to one of the player's cards in BASE is in
 * the BASE too (301.25.k), so attaching it counts (USER-DECISION via mhrdecklab, RS-110).
 *
 * Mandatory (304.1.b). This card gets R+1 and one opposing field character, BATTLE or BASE, gets
 * Power-500, both until the end of the turn (303.2.a.6.1.2). Neither depends on the other: with no
 * opposing field character this card still gets R+1 (304.1.d).
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  characters,
  effect,
  power,
  select,
  sequence,
  source,
  statMod,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-016');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
    { key: asRuleKey('301.25.k'), reviewedHash: '203c0528727d' }, // attached card is in its host's area
    { key: asRuleKey('301.8.a'), reviewedHash: '7008a08eb9de' }, // power floor of zero
    { key: asRuleKey('301.16.a.1'), reviewedHash: 'bff4b407369d' }, // zero power retreats
    { key: asRuleKey('303.2.a.6.1.2'), reviewedHash: '06effe272462' }, // this-turn effects end
  ],
  rulings: [  ],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    sequence(
      step(statMod(source(), 'r', 1)),
      step(power(select('opponent', 'FIELD', characters()), -500)),
    ),
    trigger('own-base-count-increases', 'BATTLE'),
    { oncePerTurn: true },
  );
}
