# Social Deduction

A browser-based social deduction game for 9–18 players, set in a corporate startup. Think Mafia or Werewolf, but with role powers, a three-faction dynamic, and an optional AI narrator ("Gengar") voiced via ElevenLabs.

## Overview

Players are secretly assigned roles across three factions:

- **Founding Team** — the majority faction. They want to identify and neutralize threats before the company is taken over.
- **Vultures** — hostile infiltrators. They want to outnumber the Founding Team.
- **Vanilla Models** — a neutral third faction. They win by engineering a deadlock between the other two.

The game runs up to 6 rounds. Each round players discuss openly, cast **Threat votes** to label someone High Risk, and secretly use their **role powers**. When enough players are High Risk, a Final Vote determines the winner.

## Win Conditions

| Winner | Condition |
|---|---|
| Founding Team | Founding players outnumber all hostile players combined |
| Vultures | Hostile players (Vultures + Vanilla Models) outnumber Founding Team |
| Vanilla Models | Founding count equals Vulture count, with at least one Vanilla Model still active |

## Round Structure

1. **Reveal** — each player privately views their role card on the shared device
2. **Discussion** — 8-minute open table discussion
3. **Call** — players simultaneously cast Threat votes and submit role power targets (secretly, per-device or passed around)
4. **Resolution** — the player with majority Threat votes becomes High Risk; powers resolve; Gengar announces results
5. **Round Results** — public summary before the next round begins

High Risk players lose their role power but retain one final Threat vote they can use in future rounds.

## Factions & Roles

### Founding Team
| Role | Power |
|---|---|
| Minority Co-Founder | Once: permanently protect one player from Threat-based High Risk |
| EA Who Is In Love | Each round: learn whether a chosen player was targeted by any power |
| IT Guy | Each round: block a chosen player's power entirely |
| CFO | Each round: learn whether at least one of two chosen players is hostile |
| Chief of Staff | Each round: learn whether two chosen players share the same faction |
| Head HR | Each round: make one player require +1 extra Threat vote to go High Risk |
| Lawyer | Each round: shield one player from hostile powers |
| Manager | Each round: make one player's Threat vote count as 2 |
| Peon | Each round: learn next round whether a chosen player used their power (and on whom) |
| Guard | Once: restore a High Risk player to full active status |
| Intern | Passive: shown a false role at reveal; your actions do nothing |

### Vultures
| Role | Power |
|---|---|
| Friendly Competitor | Each round: immediately label one player High Risk, bypassing Threat vote threshold |
| Media | Each round: add +1 Threat to a chosen player after votes are counted |
| Loan Shark | Each round: if your target goes High Risk this round, they also lose their final Threat vote |
| Consultant | Passive: registers as Founding Team on the first information check, then true faction afterward |
| Jealous Chief of Staff | Passive: inherits the role power of any Vulture who goes High Risk |

### Vanilla Models
| Role | Power |
|---|---|
| Zaltman | Each round: reduce one player's Threat count by 1 (min 0) |
| Suckerberg | Twice per game: swap the power targets of two chosen players |

Zaltman and Suckerberg know each other's identities at game start.

## Setup

```bash
npm install
npm run dev
```

An ElevenLabs API key and voice ID can be configured in-game for Gengar narration. Without it, the game runs silently.

## Player Count

Supported: **9–18 players**. The role set scales with player count — additional roles are added as players increase, with a public roster board showing which roles are in play (plus a few decoys).
