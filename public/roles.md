# Founder Is Offline — Complete Game Reference

---

## Setting & Theme

A private gathering. The Founder is offline. The midnight decision proceeds as planned.
Gengar is your host. The people left standing at midnight decide what happens next.

---

## Factions

There are three hidden factions. Players know the factions exist, but not who belongs to which one.

| Faction | Goal |
|---------|------|
| **Founding Team** | Retain majority among active players at the final state |
| **Vultures** | Achieve Vultures + Vanilla majority over the Founding Team at the final state |
| **Vanilla Models** | Force a perfect deadlock between Founding Team and Vultures |

Vultures and Vanilla Models are collectively referred to as **hostile** for information-role purposes. They do **not** cooperate, share starting knowledge, or share a win condition.

### Faction Knowledge at Game Start

| Role | Starting knowledge |
|------|--------------------|
| **Friendly Competitor** | Knows every Vulture in the game |
| **Zaltman** | Knows who Suckerberg is |
| **Suckerberg** | Knows who Zaltman is |
| All others | Know only themselves |

---

## Game Flow

Each round:
1. **Discussion** (8 minutes) — talk freely; ScoreBoard visible to all
2. **Call Phase** — Gengar calls each active player one by one in random order
   - Each player publicly declares a **Threat target** (or No one)
   - Each player privately selects a **Power target** (never shown)
3. **HR Final Vote** (Round 2+) — any High Risk player may cast one final anonymous Threat vote
4. **Resolution** — backend resolves all powers and votes
5. **Results** — Gengar announces High Risk outcome, delayed messages, and status

The game ends at the **Final State**: either when active players fall to the configured threshold, or when Round 6 ends. Only **active** players count in the Final Vote.

---

## High Risk Status

A player becomes **High Risk** by:
- Receiving the highest unique Threat count above majority threshold, OR
- Being targeted by Friendly Competitor (bypasses Minority Co-Founder protection)

High Risk players:
- **Lose** their role power for the rest of the game
- **Lose** normal voting rights
- **Gain** exactly one final anonymous Threat vote (used any round from Round 2 onward)
- **Remain** socially active (still in the room, still count toward active player count unless the Guard restores them)

Note: High Risk players do **not** count toward the Final Vote active player totals. They are effectively removed from influence.

---

## Win Conditions

### Founding Team wins
Founding Team is the majority among living active players at the final state.

### Vultures win
Vultures + Vanilla Models together outnumber Founding Team among living active players, unless Vanilla Models satisfy their own win condition.

### Vanilla Models win
At the final state:
- At least 1 Vanilla Model is alive
- Founding Team count **equals** Vulture count

Deadlock examples:
- 3-player final: 1 Founding / 1 Vulture / 1 Vanilla → **Vanilla wins**
- 5-player final: 2 Founding / 2 Vultures / 1 Vanilla → **Vanilla wins**

---

## Player Counts & Faction Splits

| Players | Founding | Vultures | Vanilla | Final Threshold |
|---------|----------|----------|---------|-----------------|
| 9 | 6 | 2 | 1 | 3 |
| 10 | 6 | 3 | 1 | 3 |
| 11 | 7 | 3 | 1 | 3 |
| 12 | 8 | 3 | 1 | 3 |
| 13 | 8 | 3 | 2 | 5 |
| 14 | 9 | 3 | 2 | 5 |
| 15 | 10 | 4 | 1 | 5 |
| 16 | 11 | 4 | 1 | 5 |
| 17 | 11 | 4 | 2 | 5 |
| 18 | 11 | 5 | 2 | 5 |

---

## Majority Threshold

`floor(active_players / 2) + 1`

| Active | Majority |
|--------|---------|
| 10 | 6 |
| 9 | 5 |
| 8 | 5 |
| 7 | 4 |
| 6 | 4 |
| 5 | 3 |
| 4 | 3 |
| 3 | 2 |

---

## All Roles

### Founding Team

---

#### Minority Co-Founder
**Strength:** Strong · **Frequency:** Once per game

*You built this company too.*

**Power:** Choose 1 other player. That player can never be labelled High Risk through Threat votes for the rest of the game. Does **not** stop Friendly Competitor.

---

#### EA Who Is In Love
**Strength:** Medium · **Frequency:** Every round

*You notice everything.*

**Power:** Choose 1 player. At the start of the next round, learn whether that player was targeted by any power this round. Result announced publicly by Gengar.

---

#### IT Guy
**Strength:** Strong · **Frequency:** Every round

*Nothing works unless you allow it to.*

**Power:** Choose 1 player. Their role power fails completely this round. Special: if you block Suckerberg, Suckerberg's swap is cancelled entirely.

---

#### CFO
**Strength:** Strong · **Frequency:** Every round

*You know what the numbers are hiding.*

**Power:** Choose 2 players. You immediately learn privately: is at least one of them hostile? (Vulture or Vanilla Model counts as hostile.) Answer: **Yes** or **No**.

---

#### Peon
**Strength:** Weak-Medium · **Frequency:** Every round

*You watch who everyone else pretends not to be watching.*

**Power:** Choose 1 player. Next round, learn: did they use their power? If yes, Gengar announces who they used it on.

---

#### Intern
**Strength:** Weak · **Frequency:** Passive

*You were shown a role at the start of the evening. It was not your real role.*

**Power:** Passive. Your actions do nothing. Any information you receive may be false.

---

#### Head HR
**Strength:** Medium · **Frequency:** Every round

*You have always been very good at making people feel safe.*

**Power:** Choose 1 player. They require +1 extra Threat vote beyond the normal majority threshold to be labelled High Risk this round.

---

#### Lawyer
**Strength:** Medium-Strong · **Frequency:** Every round

*You have read the terms and conditions. All of them.*

**Power:** Choose 1 player (or yourself). That player cannot be targeted by any hostile power (Vulture or Vanilla Model) this round.

---

#### Chief of Staff
**Strength:** Strong · **Frequency:** Every round

*You have always known who belongs here and who does not.*

**Power:** Choose 2 players. You immediately learn privately: are they on the **Same** faction or **Different** factions? Exact faction names are never revealed.

---

#### Manager
**Strength:** Medium · **Frequency:** Every round

*When you tell people their voice matters, it does.*

**Power:** Choose 1 active player (or yourself). If they cast a valid Threat vote this round, it counts as 2 votes instead of 1.

---

#### Guard
**Strength:** Strong · **Frequency:** Once per game

*You have the only key that opens that door.*

**Power:** Choose 1 High Risk player. They are restored to full active status: they regain their role power and normal voting rights. Spent once-per-game charges and a spent final Threat vote are **not** restored.

---

### Vultures

---

#### Loan Shark
**Strength:** Medium-Strong · **Frequency:** Every round

*Debts are collected at the worst possible moments.*

**Power:** Choose 1 player. If that player becomes High Risk this round (by any means), they also lose their one final Threat vote.

---

#### Friendly Competitor
**Strength:** Strong · **Frequency:** Every round

*You know exactly who is in the room with you.*

**Power:** Choose 1 player. They are immediately labelled High Risk this round, regardless of Threat count. Their submitted power for this round still resolves. Bypasses Minority Co-Founder protection. Blocked by Lawyer.

**Special:** Friendly Competitor knows all other Vultures at game start.

---

#### Consultant
**Strength:** Medium · **Frequency:** Once per game (passive)

*You have always been very good at appearing to belong.*

**Power:** Passive. The **first time** any information role (CFO or Chief of Staff) checks you, you register as Founding Team. After that, you appear as your true faction.

---

#### Media
**Strength:** Strong · **Frequency:** Every round

*The narrative is yours.*

**Power:** Choose 1 player. After all Threat votes are counted, add +1 Threat to that player's total. Fails if you are blocked or if the target is Lawyer-shielded.

---

#### Jealous Chief of Staff
**Strength:** Medium-Strong · **Frequency:** Passive / Triggered

*You have been watching. You have been waiting.*

**Power:** Passive. Whenever any Vulture becomes High Risk, you inherit their role power from the next round onward. If Friendly Competitor is ever lost, you become the new Friendly Competitor regardless of any previously inherited role.

---

### Vanilla Models

---

#### Zaltman
**Strength:** Strong · **Frequency:** Every round

*You prefer that things remain unresolved.*

**Power:** Choose 1 player. If they receive any Threat votes this round, reduce their final Threat count by 1 (minimum 0).

**Special:** Zaltman knows who Suckerberg is at game start.

---

#### Suckerberg
**Strength:** Strong · **Frequency:** Twice per game

*You find that the most elegant solution is usually the most chaotic one.*

**Power:** Choose 2 players. Their power targets are swapped this round. If one has no valid target, only the valid portion applies. Fails completely if blocked by IT Guy.

**Special:** Suckerberg knows who Zaltman is at game start.

---

## Backend Resolution Order

1. Collect all Threat votes, power targets, and HR final Threat votes
2. Validate all actions (null out invalid/spent powers)
3. Count active players; compute majority threshold
4. **IT Guy vs Suckerberg** — if IT Guy blocked Suckerberg, Suckerberg fails entirely
5. **Suckerberg** — if valid and unblocked, swap the power targets of 2 chosen players
6. **IT Guy** — null out the remaining blocked player's power
7. **Lawyer** — mark shielded player; hostile powers respect this shield
8. **Non-hostile Founding modifiers** — Minority Co-Founder, Head HR, Manager, Guard
9. **Information roles** — CFO (immediate result), Chief of Staff (immediate result), EA (store for next round), Peon (store for next round)
10. **Initialize Threat counts** — sum valid Threat votes + HR final votes
11. **Threat modifiers** — Manager ×2, then Media +1, then Zaltman −1
12. **Threat-based High Risk** — highest unique above threshold (ties = no one)
13. **Friendly Competitor** — forced High Risk if valid, unblocked, unshielded
14. **Loan Shark** — strip final vote if target went High Risk
15. **Jealous CoS inheritance** — inherit Vulture role if any Vulture went HR
16. **Apply state changes** — mark new High Risk; apply Guard restore
17. **Store delayed messages** — EA and Peon outgoing for next round
18. **Prepare public output** — only announce what the room sees

---

## Targeting Rules Summary

| Role | Can target | Can target self | Can target HR |
|------|-----------|-----------------|---------------|
| Most Founding roles | Any active non-HR (not self) | No | No |
| Lawyer | Any active non-HR + self | **Yes** | No |
| Manager | Any active non-HR + self | **Yes** | No |
| CFO | 2 active non-HR (not self) | No | No |
| Chief of Staff | 2 active non-HR (not self) | No | No |
| Guard | HR players only | No | **Yes** |
| Suckerberg | 2 active non-HR (not self) | No | No |
| Intern | — | — | — |
| Jealous Chief of Staff (passive) | — | — | — |
| Consultant (passive) | — | — | — |
