/**
 * SP01-025, an attachment that prunes the top card of its owner's deck whenever its host attacks.
 *
 * Printed text (official card):
 *
 *   TRIG【BATTLE】:When the character this card is attached to attacks, you prune the top 1 card
 *   of your deck.
 *   TRIG【FIELD】:When this card enters the field by calling, you reveal the top 3 cards of your
 *   deck, add 1 of them with 【Web】 in their features to your HAND and prune the rest.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG BATTLE  (host-attacks, BATTLE)
 *   1  TRIG FIELD   (enters-field-by-call, FIELD)
 *
 * Clause 0. Mandatory: the top card of the deck goes to the VOID. An empty deck prunes nothing and
 * is not done.
 *
 * Clause 1. Mandatory (304.1.b). Fires only when this card is CALLED onto the BATTLE or the BASE
 * (302.1.a); placed or attached by an effect it does not fire (English card text; USER-DECISION via
 * mhrdecklab, FAQ TD-12). The top three DECK cards are revealed (301.28.a) and one of them with Web
 * in its features goes to the HAND; the player picks when there are several. The rest are pruned.
 * With no Web card among them all are pruned, and a shorter DECK reveals what it holds (304.1.d).
 *
 * Ruling note: discussion 18 (HEAD-JUDGE, 304.1.k RESOLVED, on the vendor board) lists this
 * card; it concerns HAND triggers and drawn cards, which these clauses are not, so it is linked for
 * traceability only and changes nothing in the script.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { ANY_CARD, dig, effect, mill, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SP01-025');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.b'), reviewedHash: '8c3ab46e7230' }, // mandatory trigger
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune places the card in VOID
    { key: asRuleKey('301.28.a'), reviewedHash: '07b2366e111b' }, // show top DECK cards
    { key: asRuleKey('302.1.a'), reviewedHash: 'ea63c3694178' }, // FIELD area
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
    { key: asRuleKey('304.1.k'), reviewedHash: '1c37c93f925c' }, // trigger timing
  ],
  rulings: [{ discussion: '18', rule: asRuleKey('304.1.k') }],
});

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(CARD_NO, mill('self', 'top', 1, 'prune'), trigger('host-attacks', 'BATTLE')),
    effect(
      CARD_NO,
      dig('self', 3, { ...ANY_CARD, feature: 'Web' }, 'prune'),
      trigger('enters-field-by-call', 'FIELD'),
    ),
  ];
}
