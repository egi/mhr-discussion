/**
 * SP01-004, an Elektra that jumps from the HAND onto the BATTLE when a small Human opponent arrives.
 *
 * Printed text (official card):
 *
 *   TRIG【HAND】:When your opponent's character with Lv3 or below and 【Human】 in its features
 *   enters the field, you may place this card from HAND onto your BATTLE. If you do and you have
 *   the characters with 【Daredevil】 in their names on the field, you prune that opponent's
 *   character.
 *   TRIG【RETREAT】:When this card enters RETREAT from the field by an effect, 1 of your characters
 *   on the field gets R+1 this turn.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG HAND     (opponent-character-enters-field, HAND, a Human character with Lv3 or below)
 *   1  TRIG RETREAT  (enters-retreat-from-field-by-effect, RETREAT)
 *
 * Clause 0. The entrant may arrive face-up in BATTLE or BASE, because the FIELD is both (302.1.a;
 * USER-DECISION, in line with mhrdecklab RS-038). A card that is attached is not a Character, so
 * attaching one does not fire it (HEAD-JUDGE, discussion 47). The effect is optional (304.1.a): this
 * card is placed from the HAND onto the player's BATTLE (301.12.a); only if it was placed, and only if
 * the player has a field character with Daredevil in its name, the entrant is pruned (301.17.a). With
 * no Daredevil this card is placed and nothing is pruned.
 *
 * Clause 1. An effect that retreats this card counts, and so does Power 0 from an effect (301.16.a.1).
 * Paying for a CALL and losing the fight do not (USER-DECISION via mhrdecklab, RS-063). Mandatory
 * (304.1.b): one of the player's characters on the field, BATTLE or BASE, gets R+1 this turn.
 *
 * Open reading (UNRULED, engine reading `effective-power-lv-basis`): the entrant's Lv is its printed
 * Lv. "If you do" is Reading B, USER-DECISION 2026-11-04 (discussion 10 item 3, ESCALATE-OPEN on the
 * board).
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  characters,
  conditional,
  effect,
  ifDone,
  optional,
  prune,
  relocate,
  select,
  sequence,
  source,
  statMod,
  step,
  subject,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-004');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('302.1.a'), reviewedHash: 'ea63c3694178' }, // FIELD area
    { key: asRuleKey('301.16.a.1'), reviewedHash: 'bff4b407369d' }, // Power 0 by an effect retreats
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place face-up
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune
    { key: asRuleKey('301.38.a'), reviewedHash: '35e8b25aa5b6' }, // [After doing so] needs the earlier text in full
  ],
  rulings: [],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      optional(
        sequence(
          step(relocate(source(), { side: 'self', area: 'BATTLE', faceDown: false })),
          ifDone(
            conditional(
              {
                kind: 'have',
                side: 'self',
                area: 'FIELD',
                filter: characters({ nameIncludes: 'Daredevil' }),
                min: 1,
                max: null,
              },
              prune(subject()),
            ),
          ),
        ),
      ),
      trigger('opponent-character-enters-field', 'HAND', undefined, { feature: 'Human', levelAtMost: 3 }),
    ),
    effect(
      CARD_NO,
      statMod(select('self', 'FIELD', characters()), 'r', 1),
      trigger('enters-retreat-from-field-by-effect', 'RETREAT'),
    ),
  ];
}
