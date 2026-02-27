export type SpellType = 'untilNextTurn' | 'remainsInPlay';

export interface Spell {
  id: string;
  name: string;
  type: SpellType;
  castInTurn: number;
}

export interface Wizard {
  id: string;
  name: string;
  level: 1 | 2 | 3 | 4 | 5;
  spheres: string[];
  spells: Spell[];
  hasDispelScroll: boolean;
  isDispelScrollUsed: boolean;
}

export interface Player {
  id: string;
  name: string;
  army: string;
  reRolls: number;
  maxReRolls: number;
  wizards: Wizard[];
}

export interface GameSession {
  id: string;
  date: string;
  turn: number;
  players: Player[];
}
