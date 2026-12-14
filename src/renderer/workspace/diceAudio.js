import roll1 from '../assets/roll-1.flac?inline';
import roll2 from '../assets/roll-2.flac?inline';
import groupRoll from '../assets/roll-3.flac?inline';
import roll4 from '../assets/roll-4.flac?inline';

const singles = [roll1, roll2, roll4];
const playing = new Set();
const decoded = new Map();
let previous = -1;
let context;
let output;
let level = 0;

export function setDiceVolume({volume, muted}) {
  level = muted ? 0 : Math.sqrt(volume / 100);
  if (output) output.gain.value = level;
  for (const player of playing) player.volume = level;
}

function pickClip(quantity) {
  if (quantity > 1) return groupRoll;
  const choices = singles.filter((_, i) => i !== previous);
  const clip = choices[Math.floor(Math.random() * choices.length)];
  previous = singles.indexOf(clip);
  return clip;
}

async function playBuffer(clip) {
  if (!context || context.state === 'closed') {
    context = new AudioContext();
    output = context.createGain();
    output.connect(context.destination);
    output.gain.value = level;
    decoded.clear();
  }
  await context.resume();
  if (!decoded.has(clip)) {
    const bytes = Uint8Array.from(atob(clip.split(',')[1]), c => c.charCodeAt(0));
    decoded.set(clip, await context.decodeAudioData(bytes.buffer));
  }
  if (!level) return;
  const source = context.createBufferSource();
  source.buffer = decoded.get(clip);
  source.connect(output);
  source.start();
}

// Prepare the local recording during the throw. Each throw has its own player.
export function dieSound(settings, quantity = 1) {
  if (settings.muted || !settings.volume) return;
  setDiceVolume(settings);
  const clip = pickClip(quantity);
  const player = new Audio(clip);
  player.preload = 'auto';
  const release = () => playing.delete(player);
  player.onended = release;
  player.onerror = release;
  return async () => {
    if (!level) return false;
    try {
      player.volume = level;
      playing.add(player);
      await player.play();
      return true;
    } catch (error) {
      release();
      try {
        await playBuffer(clip);
        return true;
      } catch (fallbackError) {
        console.warn('Dice audio unavailable', error, fallbackError);
        return false;
      }
    }
  };
}
