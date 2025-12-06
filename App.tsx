
import React, { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Swords, Ban, RefreshCcw, Handshake, Trophy, Layers, Target } from 'lucide-react';

import { CardComponent } from './components/Card';
import { ClanArea } from './components/ClanArea';
import { Card, ClanColor, CardType, GameState, GameEvent } from './types';
import { CLANS, createDeck, isValidMove } from './utils/gameLogic';
import { playSound } from './utils/sound';

const INITIAL_HAND_SIZE = 5;
const EVENT_TRIGGER_COUNT = 5;

type CinematicEvent = {
  type: 'razzia' | 'blocus' | 'caravane' | 'pacte';
  title: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
} | null;

// Flying card animation state
type FlyingCardState = {
  active: boolean;
  targetPosition: 'top' | 'bottom' | 'left' | 'right';
  count: number;
} | null;

const App: React.FC = () => {
  const [showIntro, setShowIntro] = useState(true);
  const [cinematic, setCinematic] = useState<CinematicEvent>(null);
  const [invalidShake, setInvalidShake] = useState<string | null>(null);
  const [flyingCards, setFlyingCards] = useState<FlyingCardState>(null);
  
  // Wheel State
  const [showWheel, setShowWheel] = useState(false);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelResult, setWheelResult] = useState<GameEvent | null>(null);

  const [gameState, setGameState] = useState<GameState>({
    deck: [],
    discardPile: [],
    hands: {},
    currentTurnIndex: 0,
    direction: 1,
    winner: null,
    activeColor: ClanColor.Hashim, 
    isGameOver: false,
    message: "Le Conseil est réuni.",
    cardsPlayedCount: 0,
    activeEvent: GameEvent.None,
    eventTurnDuration: 0,
    lastEventMessage: "",
  });

  const [scores, setScores] = useState<Record<string, number>>({
    hashim: 0, umayya: 0, makhzum: 0, zuhra: 0
  });

  const [wildPickerOpen, setWildPickerOpen] = useState(false);
  const [pendingWildCard, setPendingWildCard] = useState<Card | null>(null);

  // Initialize Game
  const startNewRound = useCallback(() => {
    playSound('shuffle');
    const newDeck = createDeck();
    
    const newHands: Record<string, Card[]> = {};
    CLANS.forEach(clan => {
      newHands[clan.id] = newDeck.splice(0, INITIAL_HAND_SIZE);
    });

    let firstDiscard = newDeck.shift()!;
    while (firstDiscard.type === CardType.Pacte) {
      newDeck.push(firstDiscard);
      firstDiscard = newDeck.shift()!;
    }

    setGameState({
      deck: newDeck,
      discardPile: [firstDiscard],
      hands: newHands,
      currentTurnIndex: 0,
      direction: 1,
      winner: null,
      activeColor: firstDiscard.color,
      isGameOver: false,
      message: `Au tour de ${CLANS[0].name}`,
      cardsPlayedCount: 0,
      activeEvent: GameEvent.None,
      eventTurnDuration: 0,
      lastEventMessage: "",
    });
    setWildPickerOpen(false);
    setPendingWildCard(null);
  }, []);

  useEffect(() => {
    if (!showIntro && gameState.deck.length === 0) {
       startNewRound();
    }
  }, [showIntro, startNewRound]);

  const currentClan = CLANS[gameState.currentTurnIndex];
  const topCard = gameState.discardPile[gameState.discardPile.length - 1];

  const advanceTurn = (skip = false) => {
    setGameState(prev => {
      let nextIndex = prev.currentTurnIndex + (prev.direction * (skip ? 2 : 1));
      
      if (nextIndex >= 4) nextIndex = nextIndex % 4;
      if (nextIndex < 0) nextIndex = 4 + (nextIndex % 4);

      // Decrement event duration if Treve is active
      let nextEvent = prev.activeEvent;
      let nextDuration = prev.eventTurnDuration;
      let nextMsg = prev.lastEventMessage;

      if (prev.activeEvent === GameEvent.Treve) {
        if (prev.eventTurnDuration > 0) {
          nextDuration -= 1;
        } else {
          nextEvent = GameEvent.None;
          nextMsg = "La Trêve Sacrée est terminée.";
        }
      }

      return {
        ...prev,
        currentTurnIndex: nextIndex,
        message: `Au tour de ${CLANS[nextIndex].name}`,
        activeEvent: nextEvent,
        eventTurnDuration: nextDuration,
        lastEventMessage: nextMsg,
      };
    });
  };

  // --- EVENT MECHANICS ---

  const triggerWheel = () => {
    setShowWheel(true);
    setWheelSpinning(true);
    setWheelResult(null);
    playSound('shuffle');

    // Simulate Wheel Spin time
    setTimeout(() => {
      const events = [GameEvent.Treve, GameEvent.Famine, GameEvent.SummerCaravan];
      const result = events[Math.floor(Math.random() * events.length)];
      setWheelSpinning(false);
      setWheelResult(result);
      playSound('win'); // Sound effect for selection

      // Wait a bit to show result then apply
      setTimeout(() => {
        applyEventEffect(result);
        setShowWheel(false);
      }, 3000);
    }, 4000); // 4 seconds of spinning
  };

  const applyEventEffect = (event: GameEvent) => {
    setGameState(prev => {
      let newHands = { ...prev.hands };
      let message = "";
      let deck = [...prev.deck];
      let discardPile = [...prev.discardPile];

      if (event === GameEvent.Famine) {
        message = "FAMINE ! Les plus forts sont tombés.";
        // Discard highest value card for each clan
        CLANS.forEach(clan => {
           const hand = [...newHands[clan.id]];
           // Find highest number card
           let maxVal = -1;
           let maxIdx = -1;
           hand.forEach((c, idx) => {
             if (c.type === CardType.Number && (c.value || 0) > maxVal) {
               maxVal = c.value || 0;
               maxIdx = idx;
             }
           });
           
           if (maxIdx !== -1) {
             discardPile.push(hand[maxIdx]);
             hand.splice(maxIdx, 1);
             newHands[clan.id] = hand;
           }
        });
      } else if (event === GameEvent.SummerCaravan) {
        message = "CARAVANE D'ÉTÉ ! Échange général des mains.";
        // Rotate hands to the left (Counter Clockwise logic relative to array)
        // Hand 0 gets Hand 1, Hand 1 gets Hand 2...
        const hand0 = newHands[CLANS[0].id];
        const hand1 = newHands[CLANS[1].id];
        const hand2 = newHands[CLANS[2].id];
        const hand3 = newHands[CLANS[3].id];
        
        newHands[CLANS[0].id] = hand1;
        newHands[CLANS[1].id] = hand2;
        newHands[CLANS[2].id] = hand3;
        newHands[CLANS[3].id] = hand0;
      } else if (event === GameEvent.Treve) {
        message = "TRÊVE SACRÉE ! Aucune Razzia autorisée.";
      }

      return {
        ...prev,
        hands: newHands,
        deck,
        discardPile,
        activeEvent: event,
        eventTurnDuration: event === GameEvent.Treve ? 4 : 0, // Lasts 1 round (4 turns)
        lastEventMessage: message
      };
    });
  };

  // --- CARD PLAYING LOGIC ---

  const handleCardClick = (card: Card) => {
    if (gameState.winner || showIntro || cinematic || showWheel) return;
    
    // Check turn
    const isMyTurn = gameState.hands[currentClan.id].some(c => c.id === card.id);
    if (!isMyTurn) {
        shakeCard(card.id);
        return;
    }

    // Check validity
    if (!isValidMove(card, topCard, gameState.activeColor)) {
      shakeCard(card.id);
      return;
    }

    // Check Treve Event Restriction
    if (gameState.activeEvent === GameEvent.Treve && card.type === CardType.Razzia) {
       // Cannot play Razzia during Treve
       shakeCard(card.id);
       // Optional: Could trigger a toast saying "Trêve en cours !"
       return;
    }

    if (card.type === CardType.Pacte) {
      setPendingWildCard(card);
      setWildPickerOpen(true);
      return;
    }

    executePlay(card, card.color);
  };

  const shakeCard = (id: string) => {
    setInvalidShake(id);
    playSound('invalid');
    setTimeout(() => setInvalidShake(null), 500);
  };

  const executePlay = (card: Card, chosenColor: ClanColor) => {
    // Only play the standard 'valid' sound for Number cards.
    // Special cards will trigger their own unique sound in the triggerCinematic function.
    if (card.type === CardType.Number) {
        playSound('valid');
    }

    // Remove card from hand
    setGameState(prev => {
      const newHand = prev.hands[currentClan.id].filter(c => c.id !== card.id);
      
      // Check Win Condition
      if (newHand.length === 0) {
        playSound('win');
        confetti({
          particleCount: 200,
          spread: 100,
          origin: { y: 0.6 },
          colors: [
             currentClan.color === ClanColor.Hashim ? '#ef4444' : 
             currentClan.color === ClanColor.Umayya ? '#3b82f6' : 
             currentClan.color === ClanColor.Makhzum ? '#22c55e' : '#eab308'
          ]
        });
        setScores(s => ({ ...s, [currentClan.id]: s[currentClan.id] + 1 }));
        return {
          ...prev,
          hands: { ...prev.hands, [currentClan.id]: newHand },
          discardPile: [...prev.discardPile, card],
          activeColor: chosenColor,
          winner: currentClan.id,
          isGameOver: true,
          message: `🏆 VICTOIRE !`
        };
      }

      return {
        ...prev,
        hands: { ...prev.hands, [currentClan.id]: newHand },
        discardPile: [...prev.discardPile, card],
        activeColor: chosenColor,
        // Increment cards played for Wheel trigger
        cardsPlayedCount: prev.cardsPlayedCount + 1
      };
    });

    // Handle Post-Play logic (Cinematics, Turns, Wheel)
    if (!gameState.winner) {
      // Check for Wheel Trigger (Every 5 cards)
      const nextCount = gameState.cardsPlayedCount + 1;
      
      // Process Card Effect
      if ([CardType.Razzia, CardType.Blocus, CardType.Caravane, CardType.Pacte].includes(card.type)) {
          triggerCinematic(card, nextCount); // Pass count to trigger wheel after cinematic
      } else {
          // Normal card
          if (nextCount > 0 && nextCount % EVENT_TRIGGER_COUNT === 0) {
            triggerWheel();
          }
          advanceTurn(false);
      }
    }
  };

  const triggerCinematic = (card: Card, nextCount: number) => {
      let cineData: CinematicEvent = null;
      if (card.type === CardType.Razzia) cineData = { type: 'razzia', title: '⚔️ RAZZIA !', icon: Swords, color: 'text-red-500', bgColor: 'bg-red-950/90' };
      if (card.type === CardType.Blocus) cineData = { type: 'blocus', title: '🛑 BLOCUS', icon: Ban, color: 'text-orange-500', bgColor: 'bg-orange-950/90' };
      if (card.type === CardType.Caravane) cineData = { type: 'caravane', title: '📜 CARAVANE', icon: RefreshCcw, color: 'text-blue-400', bgColor: 'bg-blue-950/90' };
      if (card.type === CardType.Pacte) cineData = { type: 'pacte', title: '🤝 PACTE', icon: Handshake, color: 'text-purple-400', bgColor: 'bg-purple-950/90' };

      setCinematic(cineData);
      // Now only the specific sound plays for special cards
      playSound(cineData?.type || 'valid');

      setTimeout(() => {
          setCinematic(null);
          // Special Animation for Razzia
          if (card.type === CardType.Razzia) {
             startRazziaAnimation(nextCount);
          } else {
             finishCardEffect(card, nextCount);
          }
      }, 2000);
  };

  const startRazziaAnimation = (nextCount: number) => {
     // Determine victim
     let nextIdx = gameState.currentTurnIndex + gameState.direction;
     if (nextIdx >= 4) nextIdx %= 4;
     if (nextIdx < 0) nextIdx = 4 + (nextIdx % 4);
     const nextClan = CLANS[nextIdx];

     // Trigger flying cards
     setFlyingCards({
       active: true,
       targetPosition: nextClan.position,
       count: 2
     });
     playSound('razzia');

     // Wait for animation then apply state
     setTimeout(() => {
        setFlyingCards(null);
        finishCardEffect({ type: CardType.Razzia } as Card, nextCount);
     }, 1500);
  };

  const finishCardEffect = (card: Card, nextCount: number) => {
      applyCardLogic(card);
      // Check for Wheel trigger AFTER effect resolved
      if (nextCount > 0 && nextCount % EVENT_TRIGGER_COUNT === 0) {
         setTimeout(triggerWheel, 500);
      }
  };

  const applyCardLogic = (card: Card) => {
      switch (card.type) {
        case CardType.Blocus: 
          advanceTurn(true); 
          break;
        case CardType.Caravane:
          setGameState(prev => ({ ...prev, direction: prev.direction * -1 as 1 | -1 }));
          setTimeout(() => advanceTurn(false), 200);
          break;
        case CardType.Razzia:
          setGameState(prev => {
             let nextIdx = prev.currentTurnIndex + prev.direction;
             if (nextIdx >= 4) nextIdx %= 4;
             if (nextIdx < 0) nextIdx = 4 + (nextIdx % 4);
             const nextClanId = CLANS[nextIdx].id;
             
             const deck = [...prev.deck];
             const hand = [...prev.hands[nextClanId]];
             // Add 2 cards
             for(let i=0; i<2; i++) if(deck.length) hand.push(deck.shift()!);
             
             return {
                 ...prev,
                 deck,
                 hands: { ...prev.hands, [nextClanId]: hand }
             };
          });
          advanceTurn(true); 
          break;
        default:
          advanceTurn(false);
      }
  };

  const handleDrawCard = () => {
      if (gameState.winner) return;
      setGameState(prev => {
          const deck = [...prev.deck];
          if (deck.length === 0) return prev; 
          const card = deck.shift()!;
          return {
              ...prev,
              deck,
              hands: { ...prev.hands, [currentClan.id]: [...prev.hands[currentClan.id], card] }
          };
      });
      playSound('shuffle');
      setTimeout(() => advanceTurn(false), 500); 
  };

  const handleWildSelection = (color: ClanColor) => {
      setWildPickerOpen(false);
      if (pendingWildCard) executePlay(pendingWildCard, color);
      setPendingWildCard(null);
  };

  // Intro Flip Card
  const RuleCard = ({ title, icon: Icon, desc, color }: { title: string, icon: any, desc: string, color: string }) => (
    <div className="group w-40 h-56 md:w-48 md:h-64 cursor-pointer perspective-1000">
      <div className="relative w-full h-full duration-500 preserve-3d group-hover:rotate-y-180">
        <div className={`absolute w-full h-full backface-hidden rounded-xl border-4 ${color} bg-gray-900 flex flex-col items-center justify-center shadow-xl`}>
          <Icon size={48} className="mb-4" />
          <h3 className="text-xl font-bold font-serif">{title}</h3>
          <p className="text-xs mt-2 opacity-70">Survoler</p>
        </div>
        <div className={`absolute w-full h-full backface-hidden rounded-xl border-4 ${color} bg-black flex flex-col items-center justify-center text-center p-2 rotate-y-180 shadow-xl`}>
          <p className="font-bold text-sm md:text-base leading-tight">{desc}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-screen h-screen relative war-table overflow-hidden select-none">
      
      {/* INTRO SCREEN */}
      <AnimatePresence>
        {showIntro && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center text-center p-4 backdrop-blur-sm"
          >
             <h1 className="text-4xl md:text-6xl font-serif text-yellow-500 mb-2 tracking-widest border-b-2 border-yellow-700 pb-4">LES RÈGLES DU CONSEIL</h1>
             <p className="text-lg text-gray-300 mb-8 font-sans max-w-2xl">
                Objectif : Soyez le premier clan à <strong>vous débarrasser de toutes vos cartes</strong>.
             </p>
             
             {/* Special Cards Flip Section */}
             <div className="flex flex-wrap gap-4 md:gap-8 justify-center mb-10">
                <RuleCard title="RAZZIA" icon={Swords} desc="Attaque ! Le joueur suivant pioche 2 cartes et passe son tour." color="border-red-600 text-red-500" />
                <RuleCard title="BLOCUS" icon={Ban} desc="Interdit ! Le joueur suivant passe son tour." color="border-orange-600 text-orange-500" />
                <RuleCard title="PACTE" icon={Handshake} desc="Carte Joker. Choisissez la prochaine couleur à jouer." color="border-purple-600 text-purple-500" />
                <RuleCard title="CARAVANE" icon={RefreshCcw} desc="Inverse le sens du jeu." color="border-blue-600 text-blue-500" />
             </div>

             <button onClick={() => setShowIntro(false)} className="bg-yellow-600 hover:bg-yellow-500 text-black font-black py-4 px-12 rounded-full text-2xl shadow-[0_0_25px_rgba(234,179,8,0.6)] transition-all hover:scale-110 animate-pulse-slow">
                ENTRER DANS L'ARÈNE
             </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GAME BOARD */}
      <div className={`w-full h-full flex items-center justify-center transition-opacity duration-1000 ${showIntro ? 'opacity-0' : 'opacity-100'}`}>
        
        {/* CENTER TABLE */}
        <div className="relative z-0 flex items-center justify-center gap-8 md:gap-16 p-6 md:p-12 rounded-full bg-wood-900/80 border-8 border-wood-800 shadow-[inset_0_0_50px_rgba(0,0,0,0.8)] backdrop-blur-sm transform scale-90 md:scale-100">
            {/* Discard Pile */}
            <div className="relative w-28 h-40 md:w-36 md:h-52">
                {topCard ? (
                    <CardComponent card={topCard} size="lg" />
                ) : (
                    <div className="w-full h-full border-4 border-dashed border-white/20 rounded-xl" />
                )}
                <div className="absolute -bottom-6 w-full text-center font-bold text-gray-400 tracking-widest uppercase text-xs">Défausse</div>
            </div>

            {/* Draw Pile */}
            <div onClick={handleDrawCard} className="relative w-28 h-40 md:w-36 md:h-52 cursor-pointer group">
                {/* Simulated Stack */}
                <div className="absolute top-0 left-0 w-full h-full bg-wood-800 rounded-xl border-4 border-wood-lighter translate-x-2 translate-y-2" />
                <div className="absolute top-0 left-0 w-full h-full bg-wood-800 rounded-xl border-4 border-wood-lighter translate-x-1 translate-y-1" />
                
                <div className="relative w-full h-full bg-gradient-to-br from-wood-800 to-wood-900 rounded-xl border-4 border-wood-lighter shadow-2xl flex flex-col items-center justify-center group-hover:-translate-y-2 transition-transform">
                    <Layers size={40} className="text-wood-lighter opacity-50 mb-2" />
                    <span className="text-xl font-serif text-wood-lighter font-bold">PIOCHE</span>
                </div>
                <div className="absolute -bottom-6 w-full text-center font-bold text-gray-400 tracking-widest uppercase text-xs">Piocher</div>
            </div>

            {/* Active Color */}
            <div className={`absolute -top-8 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-sm md:text-base font-black uppercase tracking-widest bg-black border-2 border-white/20 shadow-xl whitespace-nowrap z-20
                ${gameState.activeColor === ClanColor.Hashim ? 'text-red-500 shadow-red-900/50' : 
                  gameState.activeColor === ClanColor.Umayya ? 'text-blue-500 shadow-blue-900/50' :
                  gameState.activeColor === ClanColor.Makhzum ? 'text-green-500 shadow-green-900/50' :
                  gameState.activeColor === ClanColor.Zuhra ? 'text-yellow-500 shadow-yellow-900/50' : 'text-white'
                }
            `}>
              Couleur Active
            </div>

            {/* Flying Cards Animation for Razzia */}
            <AnimatePresence>
               {flyingCards && flyingCards.active && (
                 <>
                   {[...Array(flyingCards.count)].map((_, i) => (
                     <motion.div
                        key={`fly-${i}`}
                        initial={{ opacity: 1, scale: 0.5, x: 50, y: 0 }} // Start near draw pile
                        animate={{ 
                           opacity: 0, 
                           scale: 0.8,
                           x: flyingCards.targetPosition === 'left' ? -400 : flyingCards.targetPosition === 'right' ? 400 : 0,
                           y: flyingCards.targetPosition === 'top' ? -300 : flyingCards.targetPosition === 'bottom' ? 300 : 0
                        }}
                        transition={{ duration: 1, delay: i * 0.2, ease: "easeInOut" }}
                        className="absolute z-50 w-24 h-36 bg-wood-800 border-2 border-wood-lighter rounded-lg shadow-2xl"
                     />
                   ))}
                 </>
               )}
            </AnimatePresence>
        </div>

        {/* CLANS */}
        {CLANS.map((clan) => (
          <ClanArea 
            key={clan.id}
            clan={{...clan, score: scores[clan.id]}}
            cards={gameState.hands[clan.id] || []}
            isActive={currentClan.id === clan.id}
            isHuman={true} 
            onCardPlay={handleCardClick}
            playableCards={new Set(gameState.hands[clan.id]?.map(c => c.id))} 
          />
        ))}

        {/* Global Notifications (e.g., Active Event) */}
        {gameState.activeEvent !== GameEvent.None && (
           <div className="absolute top-24 left-1/2 -translate-x-1/2 bg-red-900/80 border border-red-500 text-red-100 px-6 py-2 rounded-lg backdrop-blur-sm animate-pulse flex items-center gap-2">
              <span className="text-xl">⚠️</span>
              <span className="font-bold uppercase tracking-wider">{gameState.lastEventMessage}</span>
           </div>
        )}

        {/* Invalid Shake Overlay */}
        {invalidShake && (
            <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center"></div>
        )}
      </div>

      {/* WHEEL OF FATE OVERLAY */}
      <AnimatePresence>
         {showWheel && (
            <motion.div
               initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
               className="absolute inset-0 z-[80] bg-black/90 flex flex-col items-center justify-center"
            >
                <div className="mb-8 text-center px-4">
                   <h2 className="text-4xl font-serif text-yellow-500 mb-2">LA ROUE DU DESTIN</h2>
                   <p className="text-gray-400 italic">"L'Arabie était instable et les alliances changeaient vite."</p>
                </div>

                <div className="relative w-96 h-96">
                   {/* Pointer */}
                   <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 text-white filter drop-shadow-lg">
                      <div className="w-0 h-0 border-l-[20px] border-l-transparent border-r-[20px] border-r-transparent border-t-[40px] border-t-red-600"></div>
                   </div>

                   {/* Wheel */}
                   <motion.div 
                      animate={wheelSpinning ? { rotate: 3600 } : { rotate: 0 }}
                      transition={{ duration: 3.5, ease: "circOut" }}
                      className="w-full h-full rounded-full border-8 border-wood-lighter shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden relative bg-wood-900"
                      style={{ 
                         background: 'conic-gradient(#5d4037 0deg 120deg, #3e2723 120deg 240deg, #1a100c 240deg 360deg)'
                      }}
                   >
                      {/* Labels (approximate positioning for visual effect) */}
                      <div className="absolute inset-0 flex items-center justify-center">
                         <span className="absolute -top-8 text-white font-bold transform -translate-y-12 rotate-0">?</span>
                      </div>
                   </motion.div>
                </div>

                {/* Result Reveal */}
                {!wheelSpinning && wheelResult && (
                   <motion.div 
                      initial={{ scale: 0 }} animate={{ scale: 1 }}
                      className="mt-12 p-6 bg-wood-800 border-4 border-yellow-500 rounded-xl text-center max-w-lg shadow-2xl"
                   >
                      <h3 className="text-3xl font-black text-yellow-500 uppercase mb-2">
                         {wheelResult === GameEvent.Treve && "La Trêve Sacrée"}
                         {wheelResult === GameEvent.Famine && "La Famine"}
                         {wheelResult === GameEvent.SummerCaravan && "Caravane d'Été"}
                      </h3>
                      <p className="text-white text-lg">
                         {wheelResult === GameEvent.Treve && "Interdit d'attaquer ! Les Razzias sont bloquées."}
                         {wheelResult === GameEvent.Famine && "Chaque clan doit défausser sa carte la plus forte."}
                         {wheelResult === GameEvent.SummerCaravan && "Le vent tourne... Échangez vos mains avec votre voisin de gauche !"}
                      </p>
                   </motion.div>
                )}
            </motion.div>
         )}
      </AnimatePresence>

      {/* CINEMATIC OVERLAY */}
      <AnimatePresence>
        {cinematic && (
          <motion.div 
             initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
             className={`absolute inset-0 z-[60] flex flex-col items-center justify-center pointer-events-none ${cinematic.bgColor} backdrop-blur-md`}
          >
             <motion.div 
               initial={{ scale: 0.5, y: 50 }} animate={{ scale: 1.2, y: 0 }} exit={{ scale: 1.5, opacity: 0 }}
               className={`flex flex-col items-center ${cinematic.color}`}
             >
                <div className="p-8 rounded-full border-8 border-current mb-8 shadow-[0_0_100px_currentColor] bg-black/30">
                  <cinematic.icon size={180} strokeWidth={2} />
                </div>
                <h1 className="text-9xl font-black uppercase tracking-tighter italic animate-slam drop-shadow-[0_10px_10px_rgba(0,0,0,0.8)]">
                   {cinematic.title}
                </h1>
             </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VICTORY OVERLAY */}
      <AnimatePresence>
        {gameState.winner && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="absolute inset-0 z-[90] bg-black/90 flex flex-col items-center justify-center text-center"
          >
             <Trophy size={120} className="text-yellow-500 mb-6 animate-float drop-shadow-[0_0_50px_rgba(234,179,8,0.8)]" />
             <h1 className="text-6xl md:text-8xl font-serif text-white mb-4">
                {CLANS.find(c => c.id === gameState.winner)?.name}
             </h1>
             <h2 className="text-4xl text-yellow-500 font-bold mb-12 uppercase tracking-widest">Remporte la victoire !</h2>
             <button 
                onClick={startNewRound}
                className="bg-green-600 hover:bg-green-500 text-white font-bold py-6 px-16 rounded-full text-2xl shadow-lg flex items-center gap-4 hover:scale-105 transition-transform"
             >
               <RotateCcw size={32} /> MANCHE SUIVANTE
             </button>
          </motion.div>
        )}
      </AnimatePresence>

       {/* Wild Color Picker */}
       <AnimatePresence>
        {wildPickerOpen && (
          <motion.div 
             initial={{ opacity: 0 }} animate={{ opacity: 1 }}
             className="absolute inset-0 z-[70] bg-black/90 flex items-center justify-center"
          >
            <div className="bg-wood-800 p-12 rounded-3xl border-4 border-wood-lighter shadow-2xl text-center max-w-4xl">
              <h2 className="text-4xl font-serif text-white mb-12">Choisir la nouvelle couleur</h2>
              <div className="grid grid-cols-2 gap-8">
                {[ClanColor.Hashim, ClanColor.Umayya, ClanColor.Makhzum, ClanColor.Zuhra].map(color => (
                  <button
                    key={color}
                    onClick={() => handleWildSelection(color)}
                    className={`w-40 h-40 rounded-2xl border-8 shadow-2xl transform hover:scale-110 transition-all ${
                        color === ClanColor.Hashim ? 'bg-red-600 border-red-800 hover:shadow-red-500/50' :
                        color === ClanColor.Umayya ? 'bg-blue-600 border-blue-800 hover:shadow-blue-500/50' :
                        color === ClanColor.Makhzum ? 'bg-green-600 border-green-800 hover:shadow-green-500/50' :
                        'bg-yellow-500 border-yellow-700 hover:shadow-yellow-500/50'
                    }`}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default App;
