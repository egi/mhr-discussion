/**
 * SP01-068, a card that attaches itself to an opposing BATTLE character after losing a fight.
 *
 * Printed text (official card):
 *
 *   TRIG【RETREAT】:When this card enters RETREAT from BATTLE by losing the fight, you attach this
 *   card from RETREAT to 1 of your opponent's characters on BATTLE.
 *   TRIG【BATTLE】:When you attach this card to a character on BATTLE, if that character is with
 *   Power4000 or lower, that character takes BATTLE-BASE Move once. If they do and there is a
 *   card with 【Machine】 in its feature on the field except this card, you cover that character.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG RETREAT  (enters-retreat-by-losing-fight, RETREAT)
 *   1  TRIG BATTLE   (this-card-attached, BATTLE)
 *
 * Clause 0. This card is stacked from the RETREAT under one opposing BATTLE character (301.25.a); the
 * attached card sits on the host's seat. With no opposing BATTLE character the effect is not done and
 * the card stays in the RETREAT.
 *
 * Clause 1. Mandatory (304.1.b), on a BATTLE host only. If the host has Power 4000 or lower it takes a
 * BATTLE-BASE Move (301.24.b), which from the BATTLE goes to the BASE. Only if it moved ("If they do")
 * is the field checked: a card with Machine in its feature, other than this one, covers the host
 * (USER-DECISION via mhrdecklab, RS-063). With a full BASE the host does not move and is not covered.
 * "On the field" is either player's BATTLE or BASE (302.1.a), the same reading as SP01-041. The text
 * says "card", so an Attached Card counts, because it is in the area of the card it is attached to
 * (301.25.k), and so does the host when it is itself a Machine. A face-down card has no feature to
 * read. To cover is to turn the card face-down (301.14). The host is then no longer a Character, so
 * the rules put its Attached Cards, this one included, into the RETREAT (301.25.l); that is not part
 * of this effect.
 *
 * PROVISIONAL, engine reading `current-power-filter`: the Power is the current one, as changed by
 * effects (USER-DECISION 2026-12-23, the head judge has not ruled; it rests on the unruled reading
 * `effective-power-lv-basis`). 301.6.a uses "Original" for printed values, and this text does not
 * say it.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  ANY_CARD,
  attach,
  battleMove,
  characters,
  conditional,
  cover,
  effect,
  hostOfSource,
  hostOfSourceMatches,
  ifDone,
  select,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectArea, EffectIR, EffectOp, EffectSide } from '../ir';

export const CARD_NO = asCardNo('SP01-068');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('201.10.d.2'), reviewedHash: 'bc5181d4de09' }, // trigger effect
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('301.24.b'), reviewedHash: '5ebdfc22a919' }, // a move by an effect is a BATTLE-BASE MOVE
    { key: asRuleKey('302.1.a'), reviewedHash: 'ea63c3694178' }, // FIELD area
    { key: asRuleKey('301.25.k'), reviewedHash: '203c0528727d' }, // an Attached Card is in the area of its host
    { key: asRuleKey('301.25.l'), reviewedHash: '95fb0dbd1a2a' }, // the host is no longer a Character
    { key: asRuleKey('301.6.a'), reviewedHash: 'fe95be3f5640' }, // "Original" is the printed information
  ],
  rulings: [],
});

/** The two places a card on the field can be: standing in an area, or attached to a card there. */
const PLACES: readonly (readonly [EffectSide, EffectArea])[] = [
  ['self', 'FIELD'],
  ['opponent', 'FIELD'],
  ['self', 'ATTACHED'],
  ['opponent', 'ATTACHED'],
];

/** Runs `op` when another Machine card is on the field, whoever's it is. */
function ifAnotherMachine(op: EffectOp): EffectOp {
  const filter = { ...ANY_CARD, feature: 'Machine', exceptSource: true };
  return PLACES.reduceRight<EffectOp | undefined>(
    (otherwise, [side, area]) => conditional({ kind: 'have', side, area, filter, min: 1, max: null }, op, otherwise),
    undefined,
  )!;
}

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      attach(source(), select('opponent', 'BATTLE', characters())),
      trigger('enters-retreat-by-losing-fight', 'RETREAT'),
    ),
    effect(
      CARD_NO,
      conditional(
        hostOfSourceMatches(characters({ powerMax: 4000, currentPower: true })),
        sequence(step(battleMove(hostOfSource())), ifDone(ifAnotherMachine(cover(hostOfSource())))),
      ),
      trigger('this-card-attached', 'BATTLE'),
    ),
  ];
}
