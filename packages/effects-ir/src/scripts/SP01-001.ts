/**
 * SP01-001, a UNIQUE character that comes back from the RETREAT onto a low-Lv Human.
 *
 * Printed text (official card):
 *
 *   UNIQUE
 *   TRIG【RETREAT】:When this card enters RETREAT from the field, you may discard 1 of your
 *   cards in HAND. If you do, you attach this card from RETREAT to 1 of your characters with
 *   original Lv5 or below and 【Human】 in their features on the field.
 *   TRIG【BATTLE】:When you attach this card to a charcater on BATTLE, 1 of your opponent's
 *   characters with the lowest Power on BATTLE gets Power-2000 this turn.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG RETREAT  (enters-retreat-from-field, RETREAT)
 *   1  TRIG BATTLE   (this-card-attached, BATTLE)
 *
 * UNIQUE is a rule keyword, not an effect.
 *
 * Clause 0. An optional discard of one HAND card and, only if that was done, this card is attached
 * from the RETREAT to one own Human on the field whose original (printed) Lv is 5 or below (the
 * `original` facet, so a buff or debuff does not move a Human across the limit). With no such Human
 * the discard stays and the effect resolves (discussion 25). Attaching by effect is not a swap, so
 * discussion 20 does not apply to it.
 *
 * Clause 1. An attached card stands where its host does (301.25.k), so the BATTLE tag is the
 * "character on BATTLE" of the text: a host in the BASE does not start it. Mandatory (304.1.b). The
 * opposing BATTLE character with the lowest Power gets Power-2000 for the turn. Tied characters are
 * all candidates and the player picks one. A swap that gives this card a new host counts as an
 * attach (discussion 20, USER-DECISION; the head judge has not ruled).
 *
 * Open reading (UNRULED, engine reading `effective-power-lv-basis`): the lowest Power is the current
 * Power, as changed by effects.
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
  optional,
  power,
  select,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-001');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger timing
    { key: asRuleKey('301.15.a.2'), reviewedHash: '7ff4da381ca1' }, // discard from HAND
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('303.2.a.6.1.2'), reviewedHash: '06effe272462' }, // this-turn effects end
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [
    { discussion: '09', rule: asRuleKey('304.1.d') },
    { discussion: '10', rule: asRuleKey('304.1.d') },
  ],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      optional(
        sequence(
          step(discard(select('self', 'HAND', ANY_CARD))),
          ifDone(
            attach(
              source(),
              select('self', 'FIELD', characters({ feature: 'Human', lvMax: 5, original: true })),
            ),
          ),
        ),
      ),
      trigger('enters-retreat-from-field', 'RETREAT'),
    ),
    effect(
      CARD_NO,
      power(select('opponent', 'BATTLE', characters({ extreme: { stat: 'power', which: 'lowest' } })), -2000),
      trigger('this-card-attached', 'BATTLE'),
    ),
  ];
}
