# Submission notes: Cloud9 x JetBrains, Sky's The Limit 2026

Deadline: 12 January 2027, 11:00 Pacific. That is 13 January, 00:30 in India.

**Category 3, Event Mini Game.** The entry point for judges is booth mode, `#/booth`.

## Before submitting

- [ ] Use a JetBrains tool for real work on this project. It is a pass/fail requirement, and "how thoroughly and skilfully does the project use JetBrains tools" is one of five equal criteria. **None has been used so far.** See ideas below.
- [ ] Commit the `.idea`, `.junie` or `.air` folder as evidence.
- [ ] Make the repository public. The MIT licence is already at the root.
- [ ] Deploy, and add the link to the README and to the repository's About box.
- [ ] Record a video under 3 minutes, public on YouTube. No third-party trademarks or music. Avoid saying or showing the names of the original games on screen, or check that you may.
- [ ] Join the hackathon on Devpost and fill in the form.
- [ ] Optional bonus: a write-up of your JetBrains workflow, for example `AI_SHOWCASE.md`.

### Useful work to do in WebStorm, Junie or Air

- Add a sixth game with Junie. `BaseGame` plus one entry in `src/data/games.ts` is all it needs. Mancala or pachisi would suit the theme.
- Tune the pars after watching people play, using the test runner and debugger.
- Profile a run and record before and after.
- Add a Cloud9-specific booth touch, such as a prize threshold on the result screen.

## Text description (draft)

ARCADIA turns any laptop into a self-running event machine. A visitor walks up, enters three initials and plays five short games from five places: Queensland, Hội An, Copenhagen, Tokyo and California. Under five minutes later they have one score out of 5,000 and a place on the booth's board. Then the machine resets itself for the next person.

Outside the booth it is a full arcade, with longer modes, challenges, badges and a passport that tells the true story behind each game.

JetBrains tools used: _fill in what you used and what each one did._

## Methodology (draft)

**Problem.** Booth games have to explain themselves, finish quickly, keep a queue moving and be fair to compare. One game suits one kind of player, and mixed games are hard to rank together.

**Approach.** Five games that most visitors already half know, capped at 45 seconds each. Every score is converted to the same 1,000-point scale, where par is 500 and gains shrink above it, so a visitor who is good at one thing cannot win on that alone. The machine runs without staff: attract loop, initials, play, result, and a reset after 25 idle seconds on the result or 45 anywhere else.

**Evidence that it works.** Bots play complete games in the test suite, and clear all twelve Nordic Fury scenes. Carrom boards are checked on every step so that no coin is lost or duplicated.

**Not yet known.** It has not been tried with a real queue. Pars were set from bot runs and judgement.

## Video outline

1. 0:00 Attract screen, someone presses a key, types initials.
2. 0:20 One strong moment from each game, ten seconds each.
3. 1:15 The map between legs, the final score, the board updating, the reset.
4. 1:50 Why the rating is fair, on one screen.
5. 2:10 JetBrains workflow, on screen.
6. 2:40 The passport, and a closing line.
