/**
 * BP01-034, a character that digs the DECK for a Machine when it is called.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD】:When this card enters the field by callling, you show the top 3 cards of your
 *   deck, add 1 of them with 【Machine】 in their features to your HAND and discard the rest.
 *
 * One clause:
 *
 *   0  TRIG FIELD  (enters-field-by-call, FIELD)
 *
 * Fires when this card is CALLED onto the BATTLE or the BASE (the FIELD, 302.1.a). A card an effect
 * places on the field was not called and does not fire it (HEAD-JUDGE via mhrdecklab FAQ F-09,
 * discussion 31). The text has no "may", so it is mandatory (304.1.b).
 *
 * The top three DECK cards are revealed (301.28.a) and one of them with the Machine feature goes to
 * the HAND; the player picks when there are several. The rest are discarded. With no Machine card
 * among them all three are discarded, and a shorter DECK reveals what it holds (304.1.d).
 * The printed text carries a typo ("callling") that the header keeps as printed.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { ANY_CARD, dig, effect, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-034');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger timing
    { key: asRuleKey('301.28.a'), reviewedHash: '07b2366e111b' }, // show top DECK cards
    { key: asRuleKey('301.15.a'), reviewedHash: '2148fe594165' }, // discard the rest
  ],
  rulings: [],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    dig('self', 3, { ...ANY_CARD, feature: 'Machine' }, 'discard'),
    trigger('enters-field-by-call', 'FIELD'),
  );
}
