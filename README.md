# Stolen Daylight

**Play now, free, in your browser: https://dev-paladin-x.github.io/stolen-daylight/**

A turn-based cyberpunk role-playing game for one to four players. Nothing to install and no account.

It has been night in Veyra Low for sixty-one years. The Helion Concord owns a mirror in orbit and sells the sun by the hour. You are Halo Nine, their best incursion team. Tonight's orders are to clear a relay station of "insurgents" and leave nobody. Somewhere in the dark building, a music box is playing.

- Eight areas, eleven quests and three endings
- Five classes: Vanguard, Mender, Weaver, Ghost and Marksman. Make your own hero, male or female, or take a ready-made one
- Plays on computers, tablets and phones, held upright or sideways
- Blades, pistols, rifles, hacking, voltage, heat and nanites, with wounds, cover of darkness and stealth
- Up to four players online, each with their own view and free to go their own way

## Playing together

1. One person chooses **Host a game**, picks a difficulty and a hero, and gets an eight-character code and a link.
2. The others open the link, or choose **Join a game** and type the code. They appear next to the host.

- The game runs on the host's device and is saved there. If the host closes the window, or their phone goes to sleep, it stops for everyone. **Continue the last party** brings it back with the same code.
- Friends can join late, drop out and come back. Somebody new can take a free place.
- Turns are only taken in order in or near a fight, and fights grow with the number and level of the heroes in them.
- Click a fallen companion to help them up. Right-click a companion next to you to hand things over.
- The computers talk to each other directly where they can, encrypted (WebRTC). A free public service (PeerJS) introduces them and Google's public STUN server helps them find each other. Some strict office, school or phone networks may block this.

| Input | Action |
|---|---|
| Click | walk, attack, talk, open, use a skill on a target |
| WASD / arrows / numpad | step |
| 1-0 | skills and items on the bar |
| Space | wait a turn |
| R | rest (not while enemies are near) |
| F | search for traps and hidden doors |
| I C K J M O | inventory, character, skills, journal, map, settings |
| Click an item | see its card, and how it compares with what you wear |
| Right click / Esc | cancel |
| Mouse wheel | zoom |
| F5 | save (the game also saves on every area change) |

**On a phone** there is no menu bar. Tap where you want to go, and tap people, doors and enemies. Tap your hero, or the face in the corner, for the menu. When an enemy is near, attack and skill buttons appear by your thumbs. In a party, tap a companion's portrait to hand things over.

## Your own heroes

**My heroes** keeps up to five heroes in your browser. They keep their level and gear, alone or in a party. The host's level is the limit: a higher hero joins as they were at that level, and the higher version stays safe.

## About

Story, characters, art, sound and music are original to this game. All pictures and sounds are made by code while you play.

Hero creation and encounter difficulty follow the free fifth edition rules. This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

**Code:** plain JavaScript with no build step; open `index.html` and it runs. The rules (`js/*.js`, `js/data/`) also run in Node without a screen:

```
node tools/check.js            # every map is connected and complete
node tools/refs.js             # every item, enemy and conversation that is named exists
node tools/story.js            # plays the whole story (add "ghost fight" for the violent route)
node tools/balance.js 6        # simulated campaigns with all five classes
node tools/party.js 4 normal   # four simulated players over the real online protocol
```
