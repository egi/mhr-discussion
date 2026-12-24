/**
 * SD03-018, a character that trades a RETREAT character for a BATTLE-BASE Move.
 *
 * Printed text (official card):
 *
 *   TRIG【FIELD】：When the turn ends, you may prune 1 of your characters in RETREAT. If you do, 1
 *   of your characters in the field takes BATTLE-BASE Move once.
 *
 * One clause: TRIG FIELD (any-turn-ends, FIELD). The text says "the turn ends", not "your turn
 * ends", so it fires at the end of BOTH players' turns (USER-DECISION via mhrdecklab, RS-039). The
 * Indonesian text says "your turn"; the English text ranks above it. It fires on entering the End
 * Phase, before the effects of the turn end (303.2.a.6.1.1, 303.2.a.6.1.2).
 *
 * The player may prune one of their RETREAT characters and, only if that happened, moves one of their
 * field characters, this card included, between BATTLE and BASE. A card in the BASE moves to a lane
 * the player names, and a card in a lane moves to the BASE; without a lane choice the interpreter
 * answers EFFECT_UNEXECUTABLE and changes nothing.
 *
 * OPEN-RULING 10, tier: ESCALATE-OPEN. "If you do" needs the earlier text done in full: Reading B,
 * USER-DECISION 2026-11-04 (discussion 10 item 3), on the inference that the phrase is [After doing
 * so] (301.38.a). The head judge has not ruled the phrase.
 * It has the same text and the same script as BP01-085.
 */

import { asCardNo, asRuleKey } from '@mhr/core';
import { battleMove, characters, effect, ifDone, optional, prune, select, sequence, step, trigger } from '../combinators';
import { declareRules } from '../declaration';
import type { EffectIR } from '../ir';

export const CARD_NO = asCardNo('SD03-018');

// 09: RESOLVED (rulebook 304.1 plus head-judge rulings).
// 10: ESCALATE-OPEN, "If you do" as Reading B (user decision, see the header).
export const RULE_DECLARATION = declareRules({
  rules: [
    { key: asRuleKey('304.1.a'), reviewedHash: 'd1cde41a6928' }, // optional trigger
    { key: asRuleKey('303.2.a.6.1.1'), reviewedHash: 'bd4b199e9ed5' }, // end-of-turn triggers
    { key: asRuleKey('301.17.a'), reviewedHash: '3200ad9250ee' }, // prune
    { key: asRuleKey('301.24.b'), reviewedHash: '5ebdfc22a919' }, // effect BATTLE-BASE move
    { key: asRuleKey('304.1.d'), reviewedHash: '7986869359ce' }, // greatest extent
  ],
  rulings: [
    { discussion: '09', rule: asRuleKey('304.1.d') },
    { discussion: '10', rule: asRuleKey('304.1.d') },
  ],
});

/** The effect's IR. */
export function script(): EffectIR {
  return effect(
    CARD_NO,
    optional(
      sequence(
        step(prune(select('self', 'RETREAT', characters()))),
        ifDone(battleMove(select('self', 'FIELD', characters()))),
      ),
    ),
    trigger('any-turn-ends', 'FIELD'),
  );
}
