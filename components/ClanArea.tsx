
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

  // Halo colors for active player (Glow effect on the hand)
  const haloStyle = isActive 
    ? {
        [ClanColor.Hashim]: 'drop-shadow-[0_0_35px_rgba(220,38,38,0.6)]',
        [ClanColor.Umayya]: 'drop-shadow-[0_0_35px_rgba(37,99,235,0.6)]',
        [ClanColor.Makhzum]: 'drop-shadow-[0_0_35px_rgba(22,163,74,0.6)]',
        [ClanColor.Zuhra]: 'drop-shadow-[0_0_35px_rgba(202,138,4,0.6)]',
      }[clan.color]
    : 'opacity-80 grayscale-[0.3]';

  // Premium Banner Styles
  // Uses a dark gradient base + Clan Color Tint + Metallic Gold Ring
  const bannerStyle = {
    [ClanColor.Hashim]: 'bg-gradient-to-b from-red-950 via-black to-red-950 border-red-900/50 text-red-50 ring-yellow-700/50',
    [ClanColor.Umayya]: 'bg-gradient-to-b from-blue-950 via-black to-blue-950 border-blue-900/50 text-blue-50 ring-yellow-700/50',
    [ClanColor.Makhzum]: 'bg-gradient-to-b from-green-950 via-black to-green-950 border-green-900/50 text-green-50 ring-yellow-700/50',
    [ClanColor.Zuhra]: 'bg-gradient-to-b from-yellow-950 via-black to-yellow-950 border-yellow-900/50 text-yellow-50 ring-yellow-700/50',
  }[clan.color];

  return (
    <div className={`absolute flex ${config.container} transition-all duration-500 z-10 w-auto pointer-events-none`}>
      
      {/* Clan Header (Score & Name) */}
      <motion.div 
        animate={{
          scale: isActive ? 1.15 : 0.85,
          opacity: isActive ? 1 : 0.8,
          y: isActive ? 0 : 0
        }}
        transition={{
          type: "spring",
          stiffness: 300,
          damping: 25
        }}
        className={clsx(
          "relative mb-2 px-6 py-3 rounded-xl border flex items-center gap-4 transition-all duration-300 backdrop-blur-md pointer-events-auto",
          "shadow-[0_10px_30px_rgba(0,0,0,0.5)] ring-1 ring-offset-2 ring-offset-black/50", // Metallic Ring Effect
          bannerStyle,
          isActive ? "z-30 shadow-[0_0_25px_rgba(234,179,8,0.2)]" : "z-10 grayscale-[0.4]",
          // Fix for Top Player Orientation: Force 180 flip if requested by user for readability
          clan.position === 'top' && 'rotate-180'
        )}
      >
        <div className="relative">
          <span className="text-3xl filter drop-shadow-lg">{clan.emoji}</span>
          {/* Subtle glow behind emoji */}
          <div className="absolute inset-0 bg-white/20 blur-xl rounded-full -z-10"></div>
        </div>

        {/* Divider Line */}
        <div className="h-10 w-px bg-gradient-to-b from-transparent via-white/30 to-transparent mx-1"></div>

        <div className="flex flex-col">
          <span className="font-serif font-black text-xl leading-none uppercase tracking-[0.15em] drop-shadow-md text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-white/70">
            {clan.name}
          </span>
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest opacity-80 mt-1 font-sans font-bold">
             <Trophy size={14} className="text-yellow-500 fill-current drop-shadow-sm" />
             <span className="text-yellow-500">{clan.score} Victoires</span>
          </div>
        </div>
        
        {/* Active Indicator Glow Border */}
        {isActive && (
           <motion.div 
             layoutId="active-indicator"
             className="absolute -inset-[3px] rounded-xl border border-yellow-500/50 shadow-[0_0_15px_rgba(234,179,8,0.4)]"
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             transition={{ duration: 0.6 }}
           />
        )}

        {/* Glossy Overlay for 'Glass' effect */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-white/5 to-transparent pointer-events-none"></div>
      </motion.div>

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
