/**
 * BP01-042, a character that brings a small yellow character back from the RETREAT.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD】:When this card enters the field by calling, you place 1 of your yellow
 *   characters with Lv2 or below from RETREAT into your BATTLE.
 *
 * One clause:
 *
 *   0  TRIG FIELD  (enters-field-by-call, FIELD)
 *
 * Fires when this card is CALLED onto the BATTLE or the BASE (the FIELD, 302.1.a). A card an effect
 * places on the field was not called and does not fire it (HEAD-JUDGE via mhrdecklab FAQ F-09,
 * discussion 31). The text has no "may", so it is mandatory (304.1.b).
 *
 * One own yellow character with Lv2 or below goes from the RETREAT face up into an empty BATTLE lane
 * (301.12.a). The player picks the character and the lane; with one empty lane there is nothing to
 * ask. With no such character, or no empty lane, nothing happens. The placed character was not
 * called, so its own "by calling" trigger does not fire.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { colored, effect, relocate, select, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-042');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger timing
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place card face-up
  ],
  rulings: [],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    relocate(select('self', 'RETREAT', colored('yellow', { lvMax: 2 })), {
      side: 'self',
      area: 'BATTLE',
      faceDown: false,
    }),
    trigger('enters-field-by-call', 'FIELD'),
  );
}
