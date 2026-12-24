/**
 * SP01-038, a BATTLE character that retreats itself to lower the Power of an opposing field
 * character, and draws a card when that retreats the character.
 *
 * Printed text (official card):
 *
 *   ACTI【BATTLE/ONCE PER TURN】:You retreat this card on BATTLE. If you do, 1 of your opponent's
 *   characters on the field gets Power-1000 this turn. If that character is retreated by this
 *   effect, you draw 1 card extra.
 *
 * One clause: activate, BATTLE, once per turn (201.10.f.2, the printed English text).
 *
 *   1. This card is retreated.
 *   2. Only if that was done, 1 opposing character on the field gets Power-1000 until the end of the
 *      turn. With no opposing character the retreat stands and nothing else happens (304.1.d).
 *   3. Only if step 2 retreated that character, the player draws 1 card.
 *
 * A character that the reduction takes to Power 0 retreats at once, inside this effect (301.16.a.1,
 * 301.16.b; HEAD-JUDGE, FAQ F-33, discussion 10 item 2), so "retreated by this effect" is checked
 * right away (USER-DECISION via mhrdecklab, RS-063). That the remaining step still runs after a
 * retreat at zero is the USER-DECISION of 2026-11-11; the head judge has not ruled it.
 *
 * OPEN-RULING 10: "If you do" is Reading B by USER-DECISION 2026-11-04 (discussion 10 item 3, still
 * ESCALATE-OPEN on the board): the earlier text must be done in full (301.38.a).
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  characters,
  conditional,
  draw,
  effect,
  ifDone,
  power,
  retreat,
  select,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-038');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect: printed Condition (ONCE PER TURN) is an additional Condition
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to greatest extent
    { key: asRuleKey('301.16.a.1'), reviewedHash: 'bff4b407369d' }, // zero Power retreats the character
    { key: asRuleKey('301.16.b'), reviewedHash: 'e91c00c1a4ce' }, // the retreat at zero is immediate
    { key: asRuleKey('301.38.a'), reviewedHash: '35e8b25aa5b6' }, // "if you do" needs the earlier text resolved in full
    { key: asRuleKey('302.13.b'), reviewedHash: 'f4fd473858f6' }, // draw
    { key: asRuleKey('303.2.a.6.1.2'), reviewedHash: '06effe272462' }, // this-turn effects end
  ],
  rulings: [
    { discussion: '09', rule: asRuleKey('304.1.d') },
    { discussion: '10', rule: asRuleKey('304.1.d') },
  ],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    sequence(
      step(retreat(source())),
      ifDone(power(select('opponent', 'FIELD', characters()), -1000)),
      ifDone(conditional({ kind: 'previous-step-retreated' }, draw('self', 1))),
    ),
    trigger('activate', 'BATTLE'),
    { oncePerTurn: true },
  );
}
