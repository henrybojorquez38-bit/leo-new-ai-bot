/**
 * Procedurally synthesizes a 12-second stereo WAV entrance theme ("Echoes of the Archive")
 * combining warm analog pads, deep sub-bass, subtle vintage vinyl texture, and a
 * crystalline holographic arpeggio. Never loops (plays >= 10s once on platform entry).
 */
export function createEntrySongWavUrl(durationSeconds = 12): string {
  const sampleRate = 44100;
  const numChannels = 2;
  const numSamples = Math.floor(sampleRate * durationSeconds);

  const left = new Float32Array(numSamples);
  const right = new Float32Array(numSamples);

  // Atmospheric progression in D Dorian / Minor (4 chords x 3 seconds = 12s)
  const chords = [
    [146.83, 220.0, 261.63, 329.63, 440.0], // Dm9
    [116.54, 174.61, 220.0, 293.66, 349.23], // Bbmaj7
    [98.0, 146.83, 174.61, 233.08, 293.66],  // Gm7
    [110.0, 164.81, 220.0, 277.18, 329.63],  // A7/maj resolve
  ];

  // Arpeggio shimmer frequencies
  const arpNotes = [
    587.33, 659.25, 880.0, 1046.5, 880.0, 659.25,
    466.16, 587.33, 698.46, 880.0, 698.46, 587.33,
    392.0, 466.16, 587.33, 783.99, 587.33, 466.16,
    440.0, 554.37, 659.25, 880.0, 659.25, 554.37,
  ];

  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;

    // Master fade-in (1.2s) and fade-out (2.2s)
    const fadeIn = Math.min(1, t / 1.2);
    const fadeOut = Math.min(1, Math.max(0, (durationSeconds - t) / 2.2));
    const masterEnv = fadeIn * fadeOut * 0.55;

    const chordIdx = Math.min(chords.length - 1, Math.floor(t / 3.0));
    const chordLocalT = t - chordIdx * 3.0;
    const chordEnv =
      Math.min(1, chordLocalT / 0.45) *
      Math.min(1, Math.max(0, (3.05 - chordLocalT) / 0.5));

    const chord = chords[chordIdx];

    // 1. Warm analog pad + sub-bass
    let padL = 0;
    let padR = 0;
    for (let n = 0; n < chord.length; n++) {
      const freq = chord[n];
      const detune = 1 + (n % 2 === 0 ? 0.0028 : -0.0028);
      const weight = n === 0 ? 0.34 : 0.14;
      const osc1 = Math.sin(2 * Math.PI * freq * t);
      const osc2 = Math.sin(2 * Math.PI * freq * detune * t + n * 0.7);
      // Soft second harmonic for analog warmth
      const harmonic = 0.22 * Math.sin(4 * Math.PI * freq * t);
      padL += weight * (osc1 + 0.6 * osc2 + harmonic);
      padR += weight * (osc2 + 0.6 * osc1 + harmonic);
    }

    // 2. Holographic crystalline arpeggio (every 0.5s)
    const stepDuration = 0.5;
    const stepIdx = Math.floor(t / stepDuration);
    const stepLocalT = t - stepIdx * stepDuration;
    const arpFreq = arpNotes[stepIdx % arpNotes.length];
    const arpEnv = Math.exp(-stepLocalT * 4.5) * Math.min(1, stepLocalT / 0.012);
    const bellMod = Math.sin(2 * Math.PI * arpFreq * 2.0 * t) * 0.35 * Math.exp(-stepLocalT * 8);
    const arpSignal = Math.sin(2 * Math.PI * arpFreq * t + bellMod) * arpEnv * 0.16;

    // Gentle stereo pan on arpeggio
    const pan = 0.5 + 0.35 * Math.sin(t * 0.8);
    const arpL = arpSignal * (1 - pan * 0.5);
    const arpR = arpSignal * (0.5 + pan * 0.5);

    // 3. Subtle dusty vintage vinyl crackle & tape hiss
    const hiss = (nextRand() * 2 - 1) * 0.006;
    const crackle = nextRand() > 0.9985 ? (nextRand() * 2 - 1) * 0.08 : 0;

    left[i] = Math.max(-0.98, Math.min(0.98, (padL * chordEnv + arpL + hiss + crackle) * masterEnv));
    right[i] = Math.max(-0.98, Math.min(0.98, (padR * chordEnv + arpR + hiss + crackle) * masterEnv));
  }

  // Encode stereo 16-bit PCM WAV
  const buffer = new ArrayBuffer(44 + numSamples * numChannels * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * numChannels * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true); // BitsPerSample
  writeString(36, 'data');
  view.setUint32(40, numSamples * numChannels * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const lSample = Math.max(-1, Math.min(1, left[i]));
    const rSample = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, lSample < 0 ? lSample * 0x8000 : lSample * 0x7fff, true);
    view.setInt16(offset + 2, rSample < 0 ? rSample * 0x8000 : rSample * 0x7fff, true);
    offset += 4;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}
