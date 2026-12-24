/**
 * SP01-014, an attachment that brings a small Web character back into the BASE when it follows
 * its host into the RETREAT.
 *
 * Printed text (official card):
 *
 *   TRIG【RETREAT】:When this card follows the character this card is attached to and enters
 *   RETREAT from the field, you place 1 of your characters with Lv3 or below and 【Web】 in their
 *   features from RETREAT or VOID into your BASE.
 *   ACTI【HAND】:You discard this card in HAND. If you do, you move 1 of your set cards from BASE
 *   back to your HAND.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG RETREAT  (follows-host-to-retreat, RETREAT)
 *   1  ACTI HAND     (activate, HAND)
 *
 * Clause 0 keeps its position, so an address recorded for it still names it. It starts only when
 * this card follows its host into the RETREAT, not when it is retreated alone. The text has no
 * "may", so the placement is mandatory (304.1.b): one own Web character of Lv3 or below goes face-up
 * into the BASE. The player picks it from the RETREAT and the VOID together (`areas`). With none in
 * either area nothing is placed (304.1.d).
 *
 * Clause 1: this card is discarded from the HAND (301.15.a) and, only if that was done, the player
 * moves 1 own set (face-down, 301.13.a) card from the BASE to the HAND. No limit is printed. With no
 * set card in the BASE the discard stands.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion 10
 * item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has not
 * ruled the phrase.
 *
 * Open reading (UNRULED, engine reading `effective-power-lv-basis`): the Lv is the printed Lv. No
 * community ruling is specific to this card.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  characters,
  discard,
  effect,
  ifDone,
  relocate,
  select,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-014');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect
    { key: asRuleKey('301.15.a'), reviewedHash: '2148fe594165' }, // discard places the card in RETREAT
    { key: asRuleKey('301.13.a'), reviewedHash: 'ece044bdbe4a' }, // a set card is a face-down card in the BASE
    { key: asRuleKey('301.38.a'), reviewedHash: '35e8b25aa5b6' }, // "if you do" needs the earlier text resolved in full
  ],
  rulings: [],
});

/** The characters placed: Lv3 or below with Web in the features. */
const smallWeb = characters({ feature: 'Web', lvMax: 3 });

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  const fromRetreatOrVoid = {
    ...select('self', 'RETREAT', smallWeb),
    areas: ['RETREAT', 'VOID'],
  } as ReturnType<typeof select>;
  return [
    effect(
      CARD_NO,
      relocate(fromRetreatOrVoid, { side: 'self', area: 'BASE', faceDown: false }),
      trigger('follows-host-to-retreat', 'RETREAT'),
    ),
    effect(
      CARD_NO,
      sequence(
        step(discard(source())),
        ifDone(
          relocate(select('self', 'BASE', { ...ANY_CARD, faceDown: true }), {
            side: 'self',
            area: 'HAND',
            faceDown: false,
          }),
        ),
      ),
      trigger('activate', 'HAND'),
    ),
  ];
}
