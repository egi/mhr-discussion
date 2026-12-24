/**
 * BP01-040, a card that places itself from the HAND by pruning three differently named Machines.
 *
 * Printed text (official card):
 *
 *   ACTI【HAND】: You prune 3 of your characters with different name and 【Machine】 in their
 *   features in RETREAT. If you do, you place this card from HAND into your field.
 *
 * One clause:
 *
 *   0  ACTI HAND  (activate, HAND)
 *
 * The three Machines are one pick of three characters from the controller's RETREAT, with pairwise
 * different names: two characters with the same name are not accepted together. If all three were
 * pruned, this card is placed from the HAND into the field, BATTLE or BASE (302.1.a). The player
 * names the area.
 *
 * Can be activated only with at least three such Machines of different names in the RETREAT: what
 * comes before "If you do" must be possible (USER-DECISION via mhrdecklab, RS-036). With fewer the
 * activation is refused and nothing is pruned. A name is all the text in it (201.7.b), so two
 * characters that share a name but not a title have different names.
 *
 * "If you do" needs the earlier text done in full: Reading B, USER-DECISION 2026-11-04 (discussion
 * 10 item 3), on the inference that the phrase is [After doing so] (301.38.a). The head judge has
 * not ruled the phrase, and discussion 10 is still listed ESCALATE-OPEN, so the clause stays
 * provisional.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import {
  characters,
  conditional,
  effect,
  ifDone,
  prune,
  relocate,
  select,
  sequence,
  source,
  step,
  trigger,
} from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('BP01-040');

export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.2.a'), reviewedHash: '27e81bd820cf' }, // activated effect resolves immediately
    { key: asRuleKey('304.2.b'), reviewedHash: 'bc71dd561b8a' }, // activation needs resolvable content
    { key: asRuleKey('201.7.b'), reviewedHash: '80e9cf329e21' }, // a name is all the text in it
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune places the card into VOID
    { key: asRuleKey('301.12.a'), reviewedHash: 'dadfa25956d9' }, // place face-up into field
    { key: asRuleKey('302.1.a'), reviewedHash: 'ea63c3694178' }, // FIELD area
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // resolve to greatest extent
  ],
  rulings: [
    // 09: RESOLVED (rulebook 304.1 plus head-judge rulings).
    { discussion: '09', rule: asRuleKey('304.1.d') },
    // 10: ESCALATE-OPEN on the board; item 3 ("If you do") is Reading B by USER-DECISION
    // 2026-11-04: the next step runs only if the earlier one was done in full (301.38.a).
    { discussion: '10', rule: asRuleKey('304.1.d') },
  ],
});

/** The Machines to prune: characters with pairwise different names. */
const MACHINES = characters({ feature: 'Machine', differentNameFrom: 'selected' });

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    conditional(
      { kind: 'have', side: 'self', area: 'RETREAT', filter: MACHINES, min: 3, max: null },
      sequence(
        step(prune(select('self', 'RETREAT', MACHINES, 3))),
        ifDone(relocate(source(), { side: 'self', area: 'FIELD', faceDown: false })),
      ),
    ),
    trigger('activate', 'HAND'),
  );
}
