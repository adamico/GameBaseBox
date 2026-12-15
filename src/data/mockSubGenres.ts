/**
 * The sub-genres of each GB64 (C64) genre, from a real GameBase 64 import.
 * Browser dev mode offers these alongside the mock games' own sub-genres, so
 * the filter bar can be exercised with full-size lists (Arcade has 29, Sports 28).
 */
export const mockSubGenres: Record<string, string[]> = {
  Adventure: [
    'AdventureWriter/Quill', 'Arcade 2D', 'Arcade 3D', 'Click and Type', 'Comic', 'Construction Kit', 'GAC',
    'Graphic(Charset)/Text', 'Graphic(Hi-Res)/Text', 'Joystick only', 'Miscellaneous', 'Move and Type', 'RPG 2D',
    'RPG 3D', 'RPG Text', 'Selectable Answers', 'Text only',
  ],
  Arcade: [
    'Amidar', 'Avoid it', "Beat'em Up", 'Bomberman', 'Boulder Dash', 'Breakout/Pong', 'Catch it', "Collect'em Up",
    "Collect'em Up (Racing)", 'Construction Kit', 'Frogger', 'Joust', 'Labyrinth/Maze', 'Lander', 'Logical Game',
    'Miscellaneous', 'Multi-Genre', 'Pac Man', 'Pengo', 'Pinball', 'Platformer (3D)', 'Platformer (Multi Screen)',
    'Platformer (Scrolling Screen)', 'Platformer (Single Screen)', 'Qix', 'SEUCK', 'Tetris', 'Tron', 'Worm/Snake',
  ],
  'Board Game': ['Backgammon', 'Chess', 'Draughts/Checkers', 'Kalaha', 'Miscellaneous', 'Monopoly', 'Othello'],
  Brain: [
    '4 Wins', 'Arcade', 'Crossword', 'Hangman', 'Logical Game', 'Mastermind', 'Memory', 'Minesweeper', 'Miscellaneous',
    'Puzzle', 'Solitaire', 'Tic Tac Toe', 'Tile Removal', 'Towers of Hanoi', 'Word Search',
  ],
  Cards: ['Baccarat', 'Blackjack', 'Bridge', 'Miscellaneous', 'Poker', 'Skat', 'Solitaire'],
  Educational: ['Geography', 'Grammar/Spelling', 'Maths', 'Miscellaneous', 'Quiz', 'Typing', 'Vocabulary/Language'],
  Gambling: ['Battleships', 'Casino', 'Dice', 'Miscellaneous', 'Quiz', 'Racing', 'Slot Machine', 'Yahtzee'],
  Miscellaneous: ['Demo', 'Multi-Genre', 'Pseudoscience', 'Undefinable', 'Weird!'],
  Racing: ['Cars', 'Formula One', 'Miscellaneous', 'Motorcycle', 'Overhead', 'Stay on Track'],
  "Shoot'em Up": [
    '3D', 'Bomber', 'Centipede', 'Crosshair', 'D-Scrolling', 'Defender', 'Duel', 'Gauntlet', 'H-Scrolling',
    'Miscellaneous', 'Missile Command', 'Multi-Scrolling', 'Platformer', 'SEUCK', 'Scramble', 'Space Invaders',
    'Uridium', 'V-Scrolling',
  ],
  Simulation: ['Flight (Civil)', 'Flight (Military)', 'Life', 'Marine', 'Miscellaneous', 'Space', 'Tank', 'Train'],
  Sports: [
    'American Football', 'Athletics', 'Baseball', 'Basketball', 'Bowling', 'Boxing', 'Cricket', 'Cycling', 'Darts',
    'Fighting', 'Football/Soccer (Arcade)', 'Football/Soccer (Manager)', 'Golf', 'Ice Hockey', 'Miscellaneous',
    'Multi-Event', 'Riding', 'Rugby', 'Shooting', 'Skating', 'Skiing', 'Snooker/Pool', 'Squash', 'Table Tennis',
    'Tennis', 'Volleyball', 'Watersports', 'Wrestling',
  ],
  Strategy: ['Company', 'Detective', 'Miscellaneous', 'Politics', 'Trading', 'Wallstreet', 'War'],
};
