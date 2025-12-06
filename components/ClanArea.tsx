
import React from 'react';
import { CardComponent } from './Card';
import { Card, Clan, ClanColor } from '../types';
import { Trophy } from 'lucide-react';
import clsx from 'clsx';
import { motion } from 'framer-motion';

interface ClanAreaProps {
  clan: Clan;
  cards: Card[];
  isActive: boolean;
  onCardPlay: (card: Card) => void;
  isHuman: boolean;
  playableCards: Set<string>;
}

export const ClanArea: React.FC<ClanAreaProps> = ({ clan, cards, isActive, onCardPlay, playableCards }) => {
  const layoutConfig = {
    top: {
      // Nord - Banu Hashim
      container: 'top-2 left-1/2 -translate-x-1/2 flex-col items-center', // Increased top margin slightly
      handLayout: 'flex-row justify-center -space-x-4',
      scale: 'scale-90', 
    },
    bottom: {
      // Sud - Banu Makhzum
      container: 'bottom-2 left-1/2 -translate-x-1/2 flex-col-reverse items-center',
      handLayout: 'flex-row justify-center -space-x-2',
      scale: 'scale-100',
    },
    left: {
      // Ouest - Banu Zuhra
      container: 'top-1/2 left-2 -translate-y-1/2 flex-col items-start', // Adjusted left margin
      handLayout: 'flex-row flex-wrap max-w-[150px] -space-x-12 -space-y-12 justify-start pl-4',
      scale: 'scale-90',
    },
    right: {
      // Est - Banu Umayya
      container: 'top-1/2 right-2 -translate-y-1/2 flex-col items-end', // Adjusted right margin
      handLayout: 'flex-row-reverse flex-wrap max-w-[150px] -space-x-12 -space-y-12 justify-start pr-4', 
      scale: 'scale-90',
    },
  };

  const config = layoutConfig[clan.position];

  // Halo colors for active player
  const haloStyle = isActive 
    ? {
        [ClanColor.Hashim]: 'drop-shadow-[0_0_35px_rgba(239,68,68,1)]',
        [ClanColor.Umayya]: 'drop-shadow-[0_0_35px_rgba(59,130,246,1)]',
        [ClanColor.Makhzum]: 'drop-shadow-[0_0_35px_rgba(34,197,94,1)]',
        [ClanColor.Zuhra]: 'drop-shadow-[0_0_35px_rgba(234,179,8,1)]',
      }[clan.color]
    : 'opacity-80 grayscale-[0.3]';

  const borderStyle = {
    [ClanColor.Hashim]: 'border-red-600 bg-red-950/90 text-red-100',
    [ClanColor.Umayya]: 'border-blue-600 bg-blue-950/90 text-blue-100',
    [ClanColor.Makhzum]: 'border-green-600 bg-green-950/90 text-green-100',
    [ClanColor.Zuhra]: 'border-yellow-600 bg-yellow-950/90 text-yellow-100',
  }[clan.color];

  return (
    <div className={`absolute flex ${config.container} transition-all duration-500 z-10 w-auto pointer-events-none`}>
      
      {/* Clan Header (Score & Name) */}
      <div 
        className={clsx(
          "relative mb-2 px-6 py-3 rounded-lg border-2 shadow-2xl flex items-center gap-4 transition-all duration-300 backdrop-blur-md pointer-events-auto",
          borderStyle,
          isActive ? "scale-110 z-30 ring-4 ring-white/20" : "scale-90 opacity-80",
          // Fix for Top Player Orientation: Force 180 flip if requested by user for readability
          clan.position === 'top' && 'rotate-180'
        )}
      >
        <span className="text-3xl filter drop-shadow-md">{clan.emoji}</span>
        <div className="flex flex-col">
          <span className="font-serif font-black text-xl leading-none uppercase tracking-widest">{clan.name}</span>
          <div className="flex items-center gap-2 text-sm opacity-90 mt-1 font-sans">
             <Trophy size={16} className="text-yellow-400 fill-current" />
             <span className="font-bold text-lg">{clan.score}</span>
          </div>
        </div>
        
        {isActive && (
           <motion.div 
             layoutId="active-indicator"
             className="absolute -inset-2 rounded-xl border-2 border-white/40 animate-pulse-slow" 
           />
        )}
      </div>

      {/* The Hand - FULLY VISIBLE FOR EVERYONE */}
      <div className={clsx("flex transition-all pointer-events-auto", config.handLayout, haloStyle)}>
        <motion.div className="flex relative" style={{ perspective: 1000 }}>
        {cards.map((card, index) => (
          <motion.div 
            key={card.id} 
            layoutId={card.id}
            initial={{ scale: 0, y: 50 }}
            animate={{ scale: 1, y: 0 }}
            className={clsx(
                "relative transition-all duration-300 hover:z-50",
                isActive ? "cursor-pointer hover:-translate-y-4 hover:scale-110" : "cursor-default"
            )}
            style={{ 
               zIndex: index,
               marginLeft: index === 0 ? 0 : '-35px', // Increased overlap for tight look
            }}
          >
             <CardComponent 
                card={card} 
                onClick={() => onCardPlay(card)}
                isPlayable={playableCards.has(card.id) && isActive}
                disabled={!isActive}
                size="md"
             />
          </motion.div>
        ))}
        </motion.div>
      </div>
    </div>
  );
};
