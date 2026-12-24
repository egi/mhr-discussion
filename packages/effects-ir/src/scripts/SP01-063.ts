/**
 * SP01-063, a character that joins a Web character from the HAND and slips a random opposing HAND
 * card face down into the opponent's BASE.
 *
 * Printed text (official card):
 *
 *   UNIQUE
 *   TRIG【HAND】:When your character with 【Web】 in its feature enters the field, you may place
 *   this card from HAND onto your field.
 *   TRIG【FIELD】:When this card enters the field, you place 1 of your opponent's cards from HAND
 *   face down into your opponent's BASE randomly.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG HAND   (own-character-enters-field, HAND, a Web character)
 *   1  TRIG FIELD  (enters-field, FIELD)
 *
 * UNIQUE is owned by the engine and is not scripted.
 *
 * Clause 0. The Web character may arrive face-up in BATTLE or BASE, because the FIELD is both
 * (302.1.a). A card that is attached is not a Character, so attaching one does not count (HEAD-JUDGE,
 * discussion 47). The effect is optional (304.1.a): this card is placed from the HAND onto the field
 * (301.12.a), on the free spot the player names, which sets off clause 1. A trigger in the HAND needs
 * no declaration (304.1.g.2), and a copy drawn while the effects of the same timing resolve counts
 * too (304.1.k; discussion 18, HEAD-JUDGE).
 *
 * Clause 1. The effect is mandatory (304.1.b). One card of the opponent's HAND, picked at random (the
 * pick is designated by the opponent and travels in the action, so a replay places the same card), is
 * placed face down into the opponent's BASE (301.21.a). This is a placement by effect, not a call
 * (discussion 31: "by calling" triggers do not fire on it). With an empty opposing HAND nothing is
 * placed and no error is raised (304.1.d); with a full BASE the engine places what it can (discussion
 * 24 principle). Discussion 29 (CONSENSUS) covers how it interacts with SP01-057 (Crowds of The Hand).
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { ANY_CARD, effect, optional, relocate, selectRandom, source, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR, EffectTarget } from '../ir';

export const CARD_NO = asCardNo('SP01-063');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('304.1.g.2'), reviewedHash: '107585942132' }, // HAND triggers need no declaration
    { key: asRuleKey('304.1.k'), reviewedHash: '1c37c93f925c' }, // a card now in HAND still triggers
    { key: asRuleKey('302.1.a'), reviewedHash: 'ea63c3694178' }, // the FIELD is BATTLE and BASE
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place face-up
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('201.10.d.2'), reviewedHash: 'bc5181d4de09' }, // trigger effect
    { key: asRuleKey('301.21.a'), reviewedHash: '73c1095ad66d' }, // becomes a Face-Down Card
    { key: asRuleKey('301.21.c'), reviewedHash: '5cbf8ef8a01a' }, // a Face-Down Card loses its effects
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [{ discussion: '18', rule: asRuleKey('304.1.k') }],
});

/** One random card of the opponent's HAND. */
const randomHandCard = (): EffectTarget =>
  selectRandom('opponent', 'HAND', ANY_CARD, 1);

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(
      CARD_NO,
      optional(relocate(source(), { side: 'self', area: 'FIELD', faceDown: false })),
      trigger('own-character-enters-field', 'HAND', undefined, { feature: 'Web' }),
    ),
    effect(
      CARD_NO,
      relocate(randomHandCard(), { side: 'opponent', area: 'BASE', faceDown: true }),
      trigger('enters-field', 'FIELD'),
    ),
  ];
}
