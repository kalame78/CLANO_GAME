
// A simple synthesizer for game sounds to ensure standalone functionality
const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

export const playSound = (type: 'valid' | 'invalid' | 'win' | 'shuffle' | 'razzia' | 'pacte' | 'tick' | 'blocus' | 'caravane') => {
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  const now = audioCtx.currentTime;

  switch (type) {
    case 'valid':
      // Gentle chirp for normal cards
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(600, now);
      oscillator.frequency.exponentialRampToValueAtTime(1200, now + 0.1);
      gainNode.gain.setValueAtTime(0.2, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      oscillator.start(now);
      oscillator.stop(now + 0.15);
      break;

    case 'invalid':
      // Harsh buzzer
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(150, now);
      oscillator.frequency.linearRampToValueAtTime(100, now + 0.3);
      gainNode.gain.setValueAtTime(0.5, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      oscillator.start(now);
      oscillator.stop(now + 0.3);
      break;
    
    case 'razzia':
      // Aggressive Sword/Impact sound
      // Uses a fast pitch drop sawtooth to simulate a strike
      oscillator.type = 'sawtooth';
      oscillator.frequency.setValueAtTime(800, now);
      oscillator.frequency.exponentialRampToValueAtTime(100, now + 0.25);
      
      gainNode.gain.setValueAtTime(0.4, now);
      gainNode.gain.linearRampToValueAtTime(0.01, now + 0.25);
      
      oscillator.start(now);
      oscillator.stop(now + 0.25);
      
      // Secondary noise layer for "clash" texture
      createNoiseBurst(now, 0.2);
      break;

    case 'blocus':
      // Heavy "Thud" / "Stop" sound
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(120, now);
      oscillator.frequency.exponentialRampToValueAtTime(40, now + 0.2);
      gainNode.gain.setValueAtTime(0.5, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
      oscillator.start(now);
      oscillator.stop(now + 0.2);
      break;

    case 'caravane':
      // "Rewind" / "Swoosh" sound (Up and Down sweep)
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(300, now);
      oscillator.frequency.linearRampToValueAtTime(800, now + 0.15);
      oscillator.frequency.linearRampToValueAtTime(300, now + 0.3);
      gainNode.gain.setValueAtTime(0.3, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      oscillator.start(now);
      oscillator.stop(now + 0.3);
      break;

    case 'pacte':
      // Magical Arpeggio / Chord
      playNote(523.25, now, 0.4, 'sine'); // C5
      playNote(659.25, now + 0.1, 0.4, 'sine'); // E5
      playNote(783.99, now + 0.2, 0.6, 'sine'); // G5
      playNote(1046.50, now + 0.3, 0.8, 'triangle'); // C6
      return;

    case 'win':
      // Victory Fanfare
      playNote(523.25, now, 0.2, 'triangle');
      playNote(523.25, now + 0.2, 0.2, 'triangle');
      playNote(523.25, now + 0.4, 0.2, 'triangle');
      playNote(659.25, now + 0.6, 0.8, 'square');
      return;

    case 'shuffle':
      // Card shuffle noise
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(200, now);
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.linearRampToValueAtTime(0, now + 0.1);
      oscillator.start(now);
      oscillator.stop(now + 0.1);
      break;
      
    case 'tick':
      // Mechanical click for the wheel
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(800, now);
      oscillator.frequency.exponentialRampToValueAtTime(100, now + 0.05);
      gainNode.gain.setValueAtTime(0.1, now);
      gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
      oscillator.start(now);
      oscillator.stop(now + 0.05);
      break;
  }
};

const playNote = (freq: number, time: number, duration: number, type: OscillatorType = 'sine') => {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  gain.gain.setValueAtTime(0.2, time);
  gain.gain.exponentialRampToValueAtTime(0.01, time + duration);
  osc.start(time);
  osc.stop(time + duration);
};

// Helper for white noise bursts
const createNoiseBurst = (time: number, duration: number) => {
  const bufferSize = audioCtx.sampleRate * duration;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  
  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;
  
  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(0.1, time);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, time + duration);
  
  noise.connect(noiseGain);
  noiseGain.connect(audioCtx.destination);
  
  noise.start(time);
};
