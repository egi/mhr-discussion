/**
 * SD02-006, a Lv4 yellow Human that gathers two small Machines from the RETREAT onto itself when
 * it is called.
 *
 * Printed text (official card):
 *
 *   TRIG【BATTLE】:When this card enters the field by calling, you may attach 2 of your
 *   characters with Lv1 and 【Machine】 in their features from RETREAT to this card.
 *   ACTI【BATTLE/ONCE PER TURN】：You remove 1 attaching card with Lv1 from this card to your
 *   BASE.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG BATTLE  (enters-field-by-call, BATTLE)
 *   1  ACTI BATTLE  (activate, BATTLE), once per turn
 *
 * Clause 0 keeps its position, so an address recorded for it still names it. The player may attach
 * 2 of their Lv1 Machine RETREAT characters to this card. An attach moves one card, so the script is
 * two attach steps in a row, the second only if the first was done. With a single legal character
 * the engine attaches that one (resolve to the greatest extent possible, 304.1.d); with none nothing
 * happens; declining leaves the state unchanged.
 *
 * Clause 1: the player moves 1 Lv1 card attached to this card to their BASE, face-up. A card
 * attached to another character is not offered. The card was on the field already, so this is a move
 * and not an entry: "when this card enters the field" does not start (USER-DECISION via mhrdecklab,
 * RS-060; an attached card is on the FIELD, 301.25.a). With no attached Lv1 card, or a full BASE,
 * there is nothing to do.
 *
 * Open reading (UNRULED, engine reading `effective-power-lv-basis`): the Lv is the printed Lv. No
 * community ruling is specific to this card.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  attach,
  characters,
  effect,
  ifDone,
  optional,
  relocate,
  select,
  selectAttachedTo,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SD02-006');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('201.10.f.2'), reviewedHash: 'cd3f45d43dbb' }, // activated effect; ONCE PER TURN is an additional Condition
  ],
  rulings: [],
});

/** The characters the card gathers: Lv1 with Machine in the features. */
const machine = characters({ lvMin: 1, lvMax: 1, feature: 'Machine' });

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      optional(
        sequence(
          step(attach(select('self', 'RETREAT', machine), source())),
          ifDone(attach(select('self', 'RETREAT', machine), source())),
        ),
      ),
      trigger('enters-field-by-call', 'BATTLE'),
    ),
    effect(
      CARD_NO,
      relocate(selectAttachedTo('source', 'self', { ...ANY_CARD, lvMin: 1, lvMax: 1 }), {
        side: 'self',
        area: 'BASE',
        faceDown: false,
      }),
      trigger('activate', 'BATTLE'),
      { oncePerTurn: true },
    ),
  ];
}
