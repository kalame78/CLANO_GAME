import { Card, CardType, ClanColor } from '../types';

export const CLANS = [
  { id: 'hashim', name: 'Banu Hashim', color: ClanColor.Hashim, position: 'top' as const, emoji: '🔴' },    // Nord
  { id: 'umayya', name: 'Banu Umayya', color: ClanColor.Umayya, position: 'right' as const, emoji: '🔵' },  // Est
  { id: 'makhzum', name: 'Banu Makhzum', color: ClanColor.Makhzum, position: 'bottom' as const, emoji: '🟢' }, // Sud
  { id: 'zuhra', name: 'Banu Zuhra', color: ClanColor.Zuhra, position: 'left' as const, emoji: '🟡' },     // Ouest
];

let cardIdCounter = 0;

export const createDeck = (): Card[] => {
  const deck: Card[] = [];
  const colors = [ClanColor.Hashim, ClanColor.Umayya, ClanColor.Makhzum, ClanColor.Zuhra];

  colors.forEach(color => {
    // Numbers 1-9 (Two of each to make deck bigger for 40 students/long game)
    for (let i = 1; i <= 9; i++) {
      deck.push({ id: `c-${cardIdCounter++}`, type: CardType.Number, color, value: i });
      deck.push({ id: `c-${cardIdCounter++}`, type: CardType.Number, color, value: i });
    }
    // Special cards: 2 of each per color
    for (let i = 0; i < 2; i++) {
      deck.push({ id: `c-${cardIdCounter++}`, type: CardType.Razzia, color });
      deck.push({ id: `c-${cardIdCounter++}`, type: CardType.Blocus, color });
      deck.push({ id: `c-${cardIdCounter++}`, type: CardType.Caravane, color });
    }
  });

  // Wild cards (Pacte): 4 in total
  for (let i = 0; i < 4; i++) {
    deck.push({ id: `c-${cardIdCounter++}`, type: CardType.Pacte, color: ClanColor.Wild });
  }

  return shuffleDeck(deck);
};

export const shuffleDeck = (deck: Card[]): Card[] => {
  return [...deck].sort(() => Math.random() - 0.5);
};

export const isValidMove = (card: Card, topCard: Card, activeColor: ClanColor): boolean => {
  // Wild card is always valid
  if (card.type === CardType.Pacte) return true;

  // If previous card was Wild, we must match the declared activeColor
  if (topCard.type === CardType.Pacte) {
    return card.color === activeColor;
  }

  // Same color
  if (card.color === activeColor) return true;

  // Same value (for numbers)
  if (card.type === CardType.Number && topCard.type === CardType.Number && card.value === topCard.value) return true;

  // Same type (for special cards, e.g. Razzia on Razzia)
  if (card.type !== CardType.Number && card.type === topCard.type) return true;

  return false;
};