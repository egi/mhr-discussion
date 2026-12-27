# 06 - BP01-033: does a retarget trigger "when your character attacks" again?

**Status: HEAD-JUDGE (principle from head judge FAQ entry F-18; not a ruling on this card by name)**

> Source note: L<n> citations refer to a private chat export and cannot be re-checked by readers. This text is a paraphrase, and people appear by role only.

## The question

BP01-033 (yellow, Lv4, in BACK) triggers when one of your Avengers characters attacks, and gives one opposing battle character a Power reduction for the turn. A member described a case where the defender counter-calls and the attacker retargets. Does the retarget fire the "attacks" trigger a second time?

## Positions

| Role | Date | Cite | Paraphrased position |
|---|---|---|---|
| member | 30 Sep | L13468-13478 | Asked the question; another member said the first reduction does not follow a retreated card, but an enemy still takes a reduction after a retarget. |
| member | 30 Sep | L13479-13480 | To that member's knowledge a retarget does not trigger it again; it triggers when the attack is declared. |
| member | 30 Sep | L13481-13482 | Countered: a retarget opens a new counter window, so if that is right the trigger should fire again. No reply. |

Two members, one each way, at the time. The "fires again" reading is superseded by the head judge's later answer below.

## What the head judge said

In the head judge's published FAQ (entry F-18), asked whether "when this card attacks" effects trigger again after a retarget, the answer is no: they trigger when the attack is declared, and a retarget only repeats choosing the target (CR 303.2.a.4.3.1.6), so they do not trigger again. The FAQ's own example is a different Character, one that gives -2000 when it attacks and does not give a second -2000 after retargeting.

The basis here is that principle. BP01-033 falls under it because it is also a "when this character attacks" trigger. This is not a ruling on BP01-033 by name.

Earlier related statements point the same way:

- 24 Sep (L9955-9961): an "attacks" trigger cannot be played after both players pass and the attack resolves, because the trigger runs when the attack is declared.
- 6 Oct (L17571-17572): not attacking means never declaring; failing to attack means declared but failed. An attack is declared once, and a failed one still counts as declared.

## Verdict

Authority tier: HEAD-JUDGE. Outcome: NO re-fire. A retarget returns the attacker to selecting an Attack Target (303.2.a.4.3.1.6, 303.2.a.4.3.2.2) and is not a new declaration, so BP01-033 does not trigger a second time for the same attack.

The reading "fires again" (triggers resolve in the Select Target Step, and a retarget returns to it) is superseded. A new Counter Step after the reselection does not by itself create a new declaration; discussion 05 covers the Counter Step.

## Rulebook check

- 303.2.a.4.3.1.1: in the Select Target Step a character attacks by choosing a target within its range.
- 303.2.a.4.3.1.2: effects triggered in that step resolve after the choice.
- 303.2.a.4.3.2.2: an invalid target sends the battle back to the Select Target Step.
- 303.2.a.4.4: each character has one attack opportunity per turn; 303.2.a.4.5: once an attack is declared, the battle process is locked in.
- 301.50: "Has Attacked" status.

## Scripts and engine

BP01-033 is scripted. The engine does not fire its "attacks" trigger again after a retarget, following the ruling above.
