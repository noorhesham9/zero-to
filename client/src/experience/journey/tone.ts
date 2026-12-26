// The quiet ambient chord behind the sound button. Created on the first press only.
export function createTone() {
  const context = new AudioContext();
  const bus = context.createGain();
  bus.gain.value = 0.014;
  bus.connect(context.destination);
  for (const frequency of [55, 82.41, 110.14, 164.81, 220]) {
    const voice = context.createOscillator();
    voice.frequency.value = frequency;
    voice.connect(bus);
    voice.start();
  }
  let on = false;
  return {
    async toggle() {
      on = !on;
      await (on ? context.resume() : context.suspend());
      return on;
    },
    pause() {
      on = false;
      void context.suspend();
    },
    close() {
      void context.close();
    },
  };
}
