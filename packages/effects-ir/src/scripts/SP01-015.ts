/**
 * SP01-015, a UNIQUE card that may prune the top card of both decks when its host attacks, and the top 3
 * when a Web character's effect puts it onto the field.
 *
 * Printed text (official card):
 *
 *   UNIQUE
 *   TRIG【BATTLE】:When the character this card is attached to attacks, you may prune the top 1
 *   card of each player's deck.
 *   TRIG【BATTLE】:When this card enters the field by the effect of a character with 【Web】 in
 *   its feature, you may prune the top 3 cards of each player's deck.
 *
 * Two clauses in printed order (a multi-clause script, read through `scriptClauses`):
 *
 *   0  TRIG BATTLE  (host-attacks, BATTLE)
 *   1  TRIG BATTLE  (enters-field-by-effect, BATTLE)
 *
 * Both are optional (304.1.a) and go through the player's own deck first and the opponent's second;
 * a pruned card goes to its owner's VOID (301.17.a, 301.3.f). A deck with fewer cards gives what it
 * has (304.1.d; discussion 24, HEAD-JUDGE).
 *
 * Clause 1. The card whose effect put this card onto the field must be a character card with Web in
 * its features. The cause is read from the trigger event (`cause-matches`); after a CALL, or an
 * effect of any other card, nothing is asked and nothing happens. An attached card is in the area of
 * its host (301.25.k), so this clause works under a BATTLE host and not under a BASE host.
 *
 * OPEN-RULING 12 (item 2, ESCALATE-OPEN): attaching this card from outside the FIELD counts as
 * entering the field. That is a USER-DECISION via mhrdecklab (RS-060, RS-068), next to 301.25.a; the
 * head judge has not ruled.
 *
 * Open reading (no ruling): a Web card that is itself attached when its effect puts this card onto
 * the field counts as "a character with Web", because its card type is read. An attached card is not
 * a Character on the field (HEAD-JUDGE, discussion 47), so an official answer could differ.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { characters, conditional, effect, mill, optional, sequence, step, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR, EffectOp } from '../ir';

export const CARD_NO = asCardNo('SP01-015');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('301.25.a'), reviewedHash: 'c2f486b7c72e' }, // attached card
    { key: asRuleKey('301.25.k'), reviewedHash: '203c0528727d' }, // attached card is in its host's area
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune places the card in VOID
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to the greatest extent
  ],
  rulings: [],
});

/** The top `count` cards of each player's deck go to the VOID, if the player wants. */
const pruneBothDecks = (count: number): EffectOp =>
  optional(sequence(step(mill('self', 'top', count, 'prune')), step(mill('opponent', 'top', count, 'prune'))));

/** The two clauses' IR, in printed order. */
export function script(): readonly [EffectIR, EffectIR] {
  return [
    effect(CARD_NO, pruneBothDecks(1), trigger('host-attacks', 'BATTLE')),
    effect(
      CARD_NO,
      conditional({ kind: 'cause-matches', filter: characters({ feature: 'Web' }) }, pruneBothDecks(3)),
      trigger('enters-field-by-effect', 'BATTLE'),
    ),
  ];
}
