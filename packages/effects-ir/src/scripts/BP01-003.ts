/**
 * BP01-003, a red Lv6 character with a power-scaled end-of-turn effect.
 *
 * Printed text (official card):
 *
 *   TRIG【WING】:When your turn ends, if this card did not attack in this turn, 1 of your
 *   opponent's characters in BATTLE gets Power-X in this turn. X is the Power of this card.
 *
 * One clause: TRIG WING (turn-ends, WING). It fires on entering the End Phase of its controller's
 * turn only (303.2.a.6.1.1), before the effects of the turn end (303.2.a.6.1.2), so "did not attack"
 * reads the attacks of this turn and the Power change is gone when the next turn begins. When this
 * card did not attack, the player picks one opposing BATTLE character, which gets Power-X. The effect
 * is mandatory (304.1.b).
 *
 * X is the CURRENT Power of this card, its printed Power as changed by effects. USER-DECISION
 * 2026-12-23, provisional: 301.6.a says "Original" for the values printed on a card and this text does
 * not. It rests on the UNRULED engine reading `effective-power-lv-basis`; the head judge has not ruled.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { characters, conditional, effect, select, statMod, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-003');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger timing
    { key: asRuleKey('303.2.a.6.1.1'), reviewedHash: 'bd4b199e9ed5' }, // end-of-turn triggers
    { key: asRuleKey('303.2.a.6.1.2'), reviewedHash: '06effe272462' }, // this-turn effects end
    { key: asRuleKey('301.6.a'), reviewedHash: 'fe95be3f5640' }, // "Original" means the printed value
  ],
  rulings: [],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    conditional(
      { kind: 'source-did-not-attack' },
      statMod(select('opponent', 'BATTLE', characters()), 'power', -1, 'self-current-power'),
    ),
    trigger('turn-ends', 'WING'),
  );
}
