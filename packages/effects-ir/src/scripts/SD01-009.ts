/**
 * SD01-009, a Hulk Buster that discards another HAND card to attach itself to a field character.
 *
 * Printed text (official card):
 *
 *   ACTI【HAND】:You discard 1 of your cards in HAND except this card. If you do, you attach this
 *   card from HAND to 1 of your characters in the field.
 *   TRIG【RETREAT】:When this card enters RETREAT from the field, you show 1 of your set cards in
 *   BASE. If you do, you place 2 of your characters with the same Lv as that set card face down
 *   from RETREAT into your BASE.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  ACTI HAND     (activate, HAND)
 *   1  TRIG RETREAT  (enters-retreat-from-field, RETREAT)
 *
 * Clause 0. The player discards 1 other card of the HAND (301.15.a.2; this card is excluded) and,
 * only if that was done, attaches this card to 1 of their field characters (301.25.a). With no other
 * HAND card nothing is discarded and nothing is attached; with no field character the discard is
 * done and the attach is not.
 *
 * Clause 1. Mandatory (304.1.b). The player shows 1 own set (face-down, 301.13.a) card in the BASE
 * (301.28.a); it stays there, face-down. Only if one was shown are 2 characters of the RETREAT with
 * the Lv of that card set into the BASE, face-down. This card is in the RETREAT by then and may be
 * one of them. With only one such character, or room for only one in the BASE, that one is placed:
 * as many as possible (304.1.d; discussion 24, HEAD-JUDGE for the principle; USER-DECISION via
 * mhrdecklab, RS-004, which also allows this card). The player does not choose to place fewer.
 *
 * Open reading (UNRULED, engine reading `effective-power-lv-basis`): both Lv are the printed Lv.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clauses that print it
 * stay provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  attach,
  characters,
  discard,
  effect,
  ifDone,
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

export const CARD_NO = asCardNo('SD01-009');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('301.15.a.2'), reviewedHash: '7ff4da381ca1' }, // discard from HAND
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('301.13.a'), reviewedHash: 'ece044bdbe4a' }, // a set card is a face-down card in the BASE
    { key: asRuleKey('301.28.a'), reviewedHash: '07b2366e111b' }, // show reveals the front face
    { key: asRuleKey('302.6.a'), reviewedHash: 'a0baa15958d8' }, // BASE holds 6 cards
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [
    { discussion: '09', rule: asRuleKey('304.1.d') },
    { discussion: '10', rule: asRuleKey('304.1.d') },
    { discussion: '24', rule: asRuleKey('304.1.d') },
  ],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      sequence(
        step(discard(select('self', 'HAND', { ...ANY_CARD, exceptSource: true }, 1))),
        ifDone(attach(source(), select('self', 'FIELD', characters()))),
      ),
      trigger('activate', 'HAND'),
    ),
    effect(
      CARD_NO,
      sequence(
        step(show(select('self', 'BASE', { ...ANY_CARD, faceDown: true }))),
        ifDone(
          relocate(select('self', 'RETREAT', characters({ lvSameAsRevealed: true }), 2), {
            side: 'self',
            area: 'BASE',
            faceDown: true,
          }),
        ),
      ),
      trigger('enters-retreat-from-field', 'RETREAT'),
    ),
  ];
}
