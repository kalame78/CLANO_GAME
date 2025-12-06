
export enum ClanColor {
  Hashim = 'red',
  Umayya = 'blue',
  Makhzum = 'green',
  Zuhra = 'yellow',
  Wild = 'wild' // For wild cards before they are played
}

export enum CardType {
  Number = 'number',
  Razzia = 'razzia', // +2
  Blocus = 'blocus', // Skip
  Caravane = 'caravane', // Reverse
  Pacte = 'pacte', // Wild
}

export enum GameEvent {
  None = 'none',
  Treve = 'treve', // No Razzia allowed
  Famine = 'famine', // Discard highest card
  SummerCaravan = 'summer_caravan' // Swap hands
}

export interface Card {
  id: string;
  type: CardType;
  color: ClanColor;
  value?: number; // 0-9 for number cards
  icon?: string; // Icon name for display
}

export interface Clan {
  id: string;
  name: string;
  color: ClanColor;
  position: 'top' | 'right' | 'bottom' | 'left';
  score: number;
  emoji?: string;
}

export interface GameState {
  deck: Card[];
  discardPile: Card[];
  hands: { [clanId: string]: Card[] };
  currentTurnIndex: number; // 0-3
  direction: 1 | -1; // 1 = clockwise, -1 = counter-clockwise
  winner: string | null;
  activeColor: ClanColor; // The color currently in play (handles Wild logic)
  isGameOver: boolean;
  message: string | null;
  cardsPlayedCount: number; // Counter for the Wheel
  activeEvent: GameEvent; // Current active event effect
  eventTurnDuration: number; // How many turns the event lasts (for Treve)
  lastEventMessage?: string;
}
