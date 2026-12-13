# GameBase Box

A desktop front end for browsing and launching retro games from imported GameBase databases, one **Platform** at a time.

## Library

**Platform**:
A retro machine (C64, VIC-20, Atari 2600…) whose GameBase database has been imported.
_Avoid_: System, machine, console

**Library**:
All games of the active **Platform**, browsed in **Grid view** or **List view**.
_Avoid_: Collection, catalogue

**Library size**:
How many games of the active **Platform**'s **Library** the content filter lets the user see, regardless of any **Filter**.
_Avoid_: Game count, total

**Filter**:
A constraint that narrows the **Library**: genre, sub-genre or search text.
_Avoid_: Category, facet

**Filter button**:
The control that sets the genre or sub-genre **Filter** and shows its current value, for example "Genre: Arcade".
_Avoid_: Dropdown, genre chip

**Filter tag**:
The removable marker for an active search-text **Filter**.
_Avoid_: Chip, pill

**Letter jump**:
Navigation that scrolls the **Library** to the first game starting with a chosen letter. It is not a **Filter**: it never changes the **Result count**.
_Avoid_: Letter filter, alphabet filter

**Result count**:
How many games match the active **Filters**, shown against the **Library size** ("92 of 30,000 games").
_Avoid_: Game count, hits

## Modes and screens

**Windowed mode**:
The desktop presentation of GBBox, driven mainly by mouse and keyboard.
_Avoid_: Desktop mode, normal mode

**BigBox mode**:
The full-screen, TV-style presentation of GBBox, driven mainly by a controller.
_Avoid_: TV mode, couch mode

**Theme**:
A complete visual identity for GBBox: Arcade Void, Cyberpunk CRT or C64 Edition.
_Avoid_: Skin, style

**Detail page**:
The screen for a single game: media, play actions, files, information and credits.
_Avoid_: Game view, game page

**Hint bar**:
The strip at the bottom of a screen listing what each controller button does there.
_Avoid_: Footer, legend

**Launch splash**:
The full-screen title card shown while GBBox starts.
_Avoid_: Intro, loading screen

## Interaction

**Focus**:
The one control that keyboard and controller input currently acts on, marked by the focus ring. The mouse pointer never moves it.
_Avoid_: Selection, highlight, active item

**Hover**:
The purely visual response of a control under the mouse pointer; it ends when the pointer leaves.
_Avoid_: Focus

## Playing

**Play in GBBox**:
Running a game inside GBBox with its built-in emulator.
_Avoid_: Play embedded, web play

**External launch**:
Starting a game in an emulator installed outside GBBox, such as VICE or RetroArch.
_Avoid_: Launch emulator, desktop launch

**Emulation override**:
A per-game emulation setting that replaces the value from the global settings or the GameBase database, for **External launch** only.
_Avoid_: Game settings, custom settings
