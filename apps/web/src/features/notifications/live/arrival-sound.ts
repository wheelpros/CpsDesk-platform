/** Two soft rising notes, made in the browser so there is no file to load. */
const NOTES = [
  { frequency: 880, at: 0 },
  { frequency: 1320, at: 0.12 },
];
const NOTE_SECONDS = 0.22;
const VOLUME = 0.08;

let context: AudioContext | null = null;

/**
 * Plays the arrival chime. Browsers only allow sound once the person has
 * used the page, so before that it stays silent rather than failing.
 */
export function playArrivalSound(): void {
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume().catch(() => undefined);
  const start = context.currentTime;
  for (const note of NOTES) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = note.frequency;
    gain.gain.setValueAtTime(0, start + note.at);
    gain.gain.linearRampToValueAtTime(VOLUME, start + note.at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + note.at + NOTE_SECONDS);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start + note.at);
    oscillator.stop(start + note.at + NOTE_SECONDS);
  }
}
