# A city's op

> **Status: 29 December 2026.** The spec of [#281](https://github.com/luismlorenzana/uma-farm/issues/281): the Farm's bigger
> mode, a city's op on two fronts. It builds on [the battle spec](rpg/definition.md) and [the night and the road](night.md),
> from the canon's `pages/combat.md` and `pages/index.md` (the bigger mode), `games/farm/power.md` (five a side, and fronts) and
> `games/farm/homes.md` (the op in a city's arc). The canon fixes only the two fronts and who's on the first; how they're
> linked is this page's, and it's meant to be cheap to change. The rules are in `packages/rules/battle/op.ts`, and the screen in
> `apps/web/src/battle/StoryBattle.tsx` (`Fronts`).

## The short answer

- **Two fights at once.** The city's five Leaders hold the first front, against the coven woman who holds the city's mirror.
  Your chosen team holds the second, against her hollowborn.
- **One lantern, and you choose where it stands.** You play the front the lantern is at. Carry it to the other whenever it's
  your move, for free.
- **One Light.** Both fronts burn the same lantern: whatever's spent on one is gone from the other, and if it goes out, both
  fronts fall back.
- **What falls on one front shows on the other.** A foe sent home on the second front takes a piece of her mask on the first.
  A mask cracked on the first knocks every foe on the second down.
- **The way through holds or it's cut.** While the second front stands, the first has your glass. If the second front falls,
  the route's cut: the Leaders fight on without glass until it's taken back.
- **The op is won** when she's freed on the first front.

## Where it comes

The op is the fourth chapter of a city's arc ([the road](night.md#a-citys-arc)): after its arrival and its two streets (`ARC` in
`apps/web/src/road/arc.ts`). Its scenes play as
any chapter's do. Its `road` fight is an ordinary one in the Hollow, and its `objective` is the op on two fronts.

## The two fronts

| | The first front | The second front |
|---|---|---|
| **Who** | The op chapter's cast: the city's five Leaders (`pages/combat.md`, who fights a lead foe) | Your chosen team: one of the city's teams that has played its Act I (the line and the arc open on it too, [#420](https://github.com/luismlorenzana/uma-farm/issues/420)), without anybody already on the first front. So four or five of them |
| **Against** | The chapter's named foe, a Herald with her three masks, and whoever's beside her (the battle spec, HR30) | Her hollowborn: an ordinary fight of three (the battle spec, "Which fight a chapter has"), coloured for your team |
| **Its own result** | Won when she's freed. Lost when everybody's out | Won when they're all sent home. Lost when everybody's out |

No fight seats more than five a side, and each front has its own five and its own result (`games/farm/power.md`).

**Which team.** Of the city's teams that have played their Act I, the one with the most women free of the first front holds
the second, the pack's first on a tie. In the M3 game that's usually your first team, without its Leader, so four of them. With
more than one, up to three hold it in turn, in the order you choose ([three teams](#the-second-front-held-by-three-teams)). **With nobody free,** the op is the first
front alone: the Leaders and her, as any chapter's named fight.

## How they link

| Link | What it does | Why |
|---|---|---|
| **One lantern** | The front you're playing is the one the lantern's at. **Carry the lantern** moves it to the other front at any of your moves. The front you've left waits exactly as it was | You choose where to stand (`games/farm/power.md`) |
| **One Light** | Both fronts start with the op's Light, 80, and 10 more for each of the city's stores kept up ([running the city](city.md#upkeep-power-lantern-fuel-and-the-budget)), and share it. A shine, a rekindle or a blow on the lantern spends it wherever you are | The packet's starting point |
| **Sent home there, cracked here** | Each foe sent home on the second front takes 15% of the first front's current mask | What falls on one shows on the other |
| **Cracked here, down there** | Each mask cracked on the first front knocks every standing foe on the second front down (Dazzled), ready for a Full Bloom | The same, the other way |
| **The route** | While the second front isn't lost, the first front has your glass. If it's lost, the first front fights without glass until you carry the lantern back and win it | The lantern's light carries along a route you hold open (`games/farm/power.md`) |

**Losing.** If the Light goes out on either front, or everybody on the first front is out, the op is lost: try it again from
the start, both fronts, or come back to it later, and the loss card says so. The second front lost by itself, with Light left,
only cuts the route: carry the lantern back, or try it again from its start, and the first front waits as it was. Since the
links change a front from outside it, an op isn't replayed to the mask you'd reached, as a lone boss is: its loss card never
offers it ([#462](https://github.com/luismlorenzana/uma-farm/issues/462); `Lost` in `apps/web/src/battle/Moments.tsx`).

**What it never costs** is what no fight costs: a day, a bond, a found thing or a Heroine (the battle spec, "Difficulty, and
losing").

## What it reports

To the chapter's scene, once she's freed: won, the Leaders and every team that stepped in on the second front as having
fought, and each one's Spark as for any fight (a boss's for the first front, an ordinary fight's for the second). A team whose
wave never came never fought, and Life hears nothing of it (HR28: Spark is spent on each fight she's in; `opTold` in
`packages/rules/battle/op.ts`). Life hears it once, when the op is put away.

## Built in M4

From [the pillars review](pillars.md)'s rounds. Each packet set its numbers here, in the same pull request as its code.

### Both fronts fight with their bonds lit

> **Built** in [#368](https://github.com/luismlorenzana/uma-farm/issues/368). The review found the op's two fronts started with
> no bonds: the module filled a fight's bonds from Life for a lone fight and a night, never for an op. Now `known` in
> `packages/rules/battle/module.ts` fills both fronts' too.

Every one of the ten on both fronts fights with her bond from Life, as in any other fight (the battle spec, "Bonds in a fight"):
her lit perks, a Friend's follow-up, a Trusted pass that counts twice, Dating's lift, and True Love's Duo Bloom with your lantern.
The Leaders' Spark is spent as a boss fight's, and the second front's as an ordinary fight's, as before. `op.test.ts` plays an op
with everybody at True Love: a friend follows up on both fronts, the Leaders strike a Duo Bloom, and a full Colour on the second
front could too.

### The second front, held by three teams

> **Built** in [#372](https://github.com/luismlorenzana/uma-farm/issues/372), from the canon's `games/farm/power.md` ("Five a side,
> and fronts": "three more teams holding the second") and `games/farm/homes.md` (the op). The rules are `beginOp`'s later waves and
> `stepIn` in `packages/rules/battle/op.ts`; the choosing is `TeamChooser` in `apps/web/src/battle/StoryBattle.tsx`.

| | The rule |
|---|---|
| **Who** | Up to three of the city's teams that have played their Act I, each without anybody already on the first front. You choose which and in what order before the op, from the most free first. With one team, it's one wave, as now |
| **Waves** | The second front is one wave of her hollowborn for each team: an ordinary fight of three, coloured for the team that meets it. Win a wave and the next team steps in against the next, with the lantern where it was |
| **Sent home there, cracked here** | Each foe sent home takes `0.15 ÷ waves` of the first front's mask, so three waves of three take off about what one wave does today |
| **The route** | Cut only while the wave you're on is lost. Winning it back, or the next team stepping in, opens it again. Once every team's wave is lost, the front is lost, as now |
| **Won** | Every wave won. Its teams fought; each one's Spark is spent as for an ordinary fight |

- **Choosing:** with more than one team free, a card before the op lists them, the most free first, with the first three already
  in order. Tap a team to take it out or put it back at the end; **Begin** starts the op. With one, there's no card.
- **On the screen:** the bar at the top right says which wave the second front is on (`2 of 3`), and names whoever's holding it
  now, in plain sight, since a phone shows no title.
- **Trying again:** a wave lost can be tried again on the Light that's left, as a lone second front always could; putting it away
  instead lets the next team step in. The whole op lost starts every wave again.
- **What Life hears:** every team that stepped in fought, each one's Spark spent as for an ordinary fight. A wave never reached
  isn't reported.

`op.test.ts` holds it: a wave a team, at most three; a foe sent home taking a third as much with three waves; the next team
stepping in on a won or a lost wave, with the way through open again; the lantern carried back after the last; and a careful player
who holds the second front first still winning at least eight ops in twelve with three teams.

## After the op: the city's node

> **Built** in [#433](https://github.com/luismlorenzana/uma-farm/issues/433). A city's op frees its mirror's Herald; Act IV's node is
> the city's last fight: its two Queens, one after the other (the battle spec's IV, `meetingsOf`), in the city's own mirror, on its
> trip once the city's pair is home ([the night](night.md#a-citys-arc)). It's fought by the chapter's five on one front: the
> two-front fights are the op's, a pair's stronghold's and the finale's ([after a city's base](story.md#after-a-citys-base)), the
> node and the stronghold in their city's mirror and the finale in the deep.

## Cheap to change

| To change | Where |
|---|---|
| How much a foe sent home takes off her mask | `NUMBERS.op.home` in `packages/rules/battle/numbers.ts`, shared out over the waves (`wavesOf`) |
| Whether a crack knocks the other front down | `NUMBERS.op.crack` |
| The op's Light | `NUMBERS.op.light` |
| What the second front faces | `NUMBERS.op.second`, an encounter's name |
| Whether a lost second front cuts the glass | `NUMBERS.op.cut` |

**The op's odds by the city's readiness** are the pillars' chart: a careful player frees about 70% of ops with no store kept up
(80 Light), 75% with one or two (90 or 100) and 83% with all three (110), on 40 seeded ops a level (`opOdds` in
`packages/rules/sim/bigger.ts`, held within 5 points by `bigger.test.ts`).

The tests in `packages/rules/battle/op.test.ts` say what has to stay true: both fronts share one Light, each link does what
this page says, and a careful player who holds the second front first wins at least two ops in three.

## On the screen

- **A bar at the top right,** clear of the turn line, names the two fronts, marks the one the lantern's at, says which is held or has fallen back, and
  whether the way between is cut. Its **Carry the lantern** button works at any of your moves.
- **Each front is the fight you know,** with its own five and foes. Carrying the lantern opens the other exactly as you left
  it.
- **Winning your team's front** carries the lantern back to the Leaders. **Losing it** offers to carry it back, or to try it
  again.
- **The phone playthrough** plays an op on both fronts in the sample town (`apps/web/scripts/check-play.mjs`).
