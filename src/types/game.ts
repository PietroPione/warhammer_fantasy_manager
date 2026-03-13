export type SpellType = 'noDuration' | 'untilNextTurn' | 'remainsInPlay';

export interface Spell {
  id: string;
  name: string;
  type: SpellType;
  castInTurn: number;
  isRemainsInPlayActive?: boolean;
  isUntilNextTurnActive?: boolean;
  target?: string;
  castingValue?: string;
  description?: string;
  category?: string;
}

export interface Wizard {
  id: string;
  name: string;
  level: 1 | 2 | 3 | 4 | 5;
  spheres: string[];
  sphereId?: string;
  loreId?: string;
  isSapiente?: boolean;
  spells: Spell[];
  hasDispelScroll: boolean;
  isDispelScrollUsed: boolean;
}

export interface MagicPhaseData {
  turn: number;
  powerDice: number;
  dispelDice: number;
}

export interface Player {
  id: string;
  name: string;
  army: string;
  reRolls: number;
  maxReRolls: number;
  lastMagicPhaseTurn?: number;
  completedMagicPhaseTurn?: number;
  currentMagicPhase?: MagicPhaseData;
  wizards: Wizard[];
}

export interface GameSession {
  id: string;
  date: string;
  turn: number;
  players: Player[];
}
