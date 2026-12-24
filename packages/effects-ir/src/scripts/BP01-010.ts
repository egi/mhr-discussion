/**
 * BP01-010, a card that attaches itself to a Machine character and returns a set Lv1 Machine.
 *
 * Printed text (official card):
 *
 *   ACTI【HAND】:You attach this card from HAND to 1 of your characters with Lv4 or above and
 *   【Machine】 in their features in the field.
 *   ACTI【BACK/ONCE PER TURN】:You show 1 of your set cards in BASE. If you do and that set
 *   card is with Lv1 and 【Machine】 in its feature, you move that set card back to your HAND.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  ACTI HAND  (activate, HAND)
 *   1  ACTI BACK  (activate, BACK), once per turn
 *
 * Clause 0 keeps its position, so an address recorded for it still names it. This card is attached
 * from the HAND to one of the player's field characters of Lv4 or above with Machine in its
 * features.
 *
 * Clause 1. The player shows 1 own set (face-down, 301.13.a) card in the BASE (301.28.a). Only if
 * that shown card has Lv1 and Machine in its features is that same card moved to the HAND; any
 * other card stays where it is, face-down, and the use is spent. With no set card in the BASE there
 * is nothing to show.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion 10
 * item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has not
 * ruled the phrase.
 *
 * Open reading (UNRULED, engine reading `effective-power-lv-basis`): the Lv is the printed Lv.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  attach,
  bind,
  characters,
  conditional,
  effect,
  ifDone,
  named,
  relocate,
  select,
  sequence,
  show,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-010');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect; ONCE PER TURN is an additional Condition
    { key: asRuleKey('301.13.a'), reviewedHash: 'ece044bdbe4a' }, // a set card is a face-down card in the BASE
    { key: asRuleKey('301.28.a'), reviewedHash: '07b2366e111b' }, // show reveals the front face
    { key: asRuleKey('301.38.a'), reviewedHash: '35e8b25aa5b6' }, // "if you do" needs the earlier text resolved in full
  ],
  rulings: [],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      attach(source(), select('self', 'FIELD', characters({ lvMin: 4, feature: 'Machine' }))),
      trigger('activate', 'HAND'),
    ),
    effect(
      CARD_NO,
      sequence(
        step(show(bind(select('self', 'BASE', { ...ANY_CARD, faceDown: true }), 'A'))),
        ifDone(
          conditional(
            { kind: 'top-card-matches', filter: { ...ANY_CARD, lvMin: 1, lvMax: 1, feature: 'Machine' } },
            relocate(named('A'), { side: 'self', area: 'HAND', faceDown: false }),
          ),
        ),
      ),
      trigger('activate', 'BACK'),
      { oncePerTurn: true },
    ),
  ];
}
