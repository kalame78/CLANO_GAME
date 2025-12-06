import React from 'react';
import { Card as CardType, ClanColor, CardType as CType } from '../types';
import { Swords, Ban, RefreshCcw, Handshake } from 'lucide-react';

interface CardProps {
  card: CardType;
  onClick?: () => void;
  isPlayable?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  disabled?: boolean;
  className?: string;
}

const colorMap = {
  [ClanColor.Hashim]: 'bg-red-600 border-red-800 text-white',
  [ClanColor.Umayya]: 'bg-blue-600 border-blue-800 text-white',
  [ClanColor.Makhzum]: 'bg-green-600 border-green-800 text-white',
  [ClanColor.Zuhra]: 'bg-yellow-500 border-yellow-700 text-black',
  [ClanColor.Wild]: 'bg-slate-800 border-slate-600 text-white bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-purple-900 via-slate-900 to-black',
};

const iconMap = {
  [CType.Razzia]: Swords,
  [CType.Blocus]: Ban,
  [CType.Caravane]: RefreshCcw,
  [CType.Pacte]: Handshake,
  [CType.Number]: null,
};

export const CardComponent: React.FC<CardProps> = ({ card, onClick, isPlayable, size = 'md', disabled, className = '' }) => {
  const Icon = iconMap[card.type];
  
  const sizeClasses = {
    sm: 'w-16 h-24 text-xs border-2 rounded-md',
    md: 'w-24 h-36 text-2xl border-4 rounded-xl shadow-lg', 
    lg: 'w-32 h-48 text-3xl border-4 rounded-xl shadow-xl',
    xl: 'w-40 h-56 text-4xl border-8 rounded-2xl shadow-2xl',
  };

  const baseClasses = `relative flex flex-col items-center justify-center font-bold select-none ${colorMap[card.color]} ${sizeClasses[size]} ${className}`;
  
  return (
    <div
      className={`${baseClasses} transition-transform`}
      onClick={!disabled ? onClick : undefined}
    >
      {/* Top Left Corner */}
      <div className="absolute top-2 left-2 text-[0.6em] leading-none">
         {Icon ? <Icon size="1em" /> : card.value}
      </div>

      {/* Center Content */}
      <div className="flex flex-col items-center">
        {Icon ? (
           <Icon size="2.5em" strokeWidth={2.5} />
        ) : (
          // Increased font size significantly for better visibility
          <span className="text-[4.5rem] md:text-[5rem] font-black leading-none drop-shadow-md">{card.value}</span>
        )}
      </div>

      {/* Bottom Right Corner (Inverted) */}
      <div className="absolute bottom-2 right-2 text-[0.6em] leading-none rotate-180">
        {Icon ? <Icon size="1em" /> : card.value}
      </div>
      
      {/* Texture overlay for "cardboard" feel */}
      <div className="absolute inset-0 bg-black opacity-10 pointer-events-none rounded-[inherit]" />
      
      {/* Inner Bevel Highlight */}
      <div className="absolute inset-0 border border-white/20 rounded-[inherit] pointer-events-none" />
    </div>
  );
};