# The One Ring Dice Roller

## Goal

Implement a dice roller for The One Ring RPG.

## Base Dice Mechanics

TOR uses `d12s` and `d6s`, respectively named **Feat Dice** and **Success Dice**. The Feat Die has 10 numbered sides (1-10), and two symbols, the *Eye of Sauron* (`11`) and the *Gandalf Rune* (`12`). Any given roll made by the player will use at least **one Feat Die**, and zero or more **Success Dice**.

A player-hero in TOR has three base attributes, Strength, Heart, and Wits. These attributes are used to generate a Target Number (TN) for each, by subtracting from `20` (or `18` for an easier gameplay). Each of these attributes also serve as a category for 18 skills, equally divided for each attribute. Each skill can be marked favoured, and has six boxes, representing 0 to 6 ratings.

If a roll is *favoured*, the player rolls **two** Feat Dice, and takes the higher result, otherwise, if the roll is **ill-favoured**, they must use the lower result.

The player rolls a number of `d6s` equivalent to their rating for that skill.

If the sum of all dice **meets or exceeds** the TN, it succeeds.

### Special Cases

There are two game conditions that influence dice rolls: Miserable and Weary.

#### Weary

When the player-hero's Endurance drops to a level equal to or lower than their total Load, they become Weary. When a Weary Player-­hero is making a roll, all the Success Dice that come up showing a result in an out-lined number (1, 2, or 3) are considered to have given a result of zero instead.

#### Miserable

When the player-hero's Shadow rating matches or exceeds their current Hope score, they become Miserable. When a Miserable Player-­hero is making a roll, if the Feat die result shows the icon, the action fails, regardless of the total result obtained by the roll.

## App Requirements

- A simple JavaScript application, stand alone
- Stacked layout, even in big screens
- Basic UX: tap to select the dice to be used, click `Roll` to see the result
- Top row, two `d12`s
- Next row, three `d6`s
- Next row, three `d6`s
- Next row, two checkboxes: Weary, Miserable
- Next row, conditional, if more than one Feat Die is selected: toggle: Favoured/Ill-Favoured
- Next row, `Roll` button
- Bottom row, result
- Top-right corner, a `history` icon, that opens a modal (almost full screen in mobile, form-sized in desktop), with a scrollable history of rolls
- Roll history should use `localStorage`

## Dice Visuals

See [[dice set.jpg]] for a visual reference of the official dice set.
