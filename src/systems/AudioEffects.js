
const sharedPreference = { enabled: true };

const CUES = Object.freeze({
  attack: [[220, 0.075, 'triangle']],
  hurt: [[120, 0.12, 'triangle']],
  clash: [
    [220, 0.065, 'triangle'],
    [125, 0.09, 'triangle']
  ],
  equip: [[440, 0.08, 'sine']],
  potion: [
    [440, 0.08, 'sine'],
    [660, 0.10, 'sine']
  ],
  loot: [
    [523.25, 0.07, 'sine'],
    [783.99, 0.12, 'sine']
  ],
  level: [
    [392, 0.09, 'triangle'],
    [523.25, 0.09, 'triangle'],
    [659.25, 0.15, 'triangle']
  ],
  victory: [
    [392, 0.12, 'triangle'],
    [523.25, 0.12, 'triangle'],
    [659.25, 0.12, 'triangle'],
    [783.99, 0.24, 'triangle']
  ],
  death: [
    [220, 0.12, 'sine'],
    [164.81, 0.15, 'sine'],
    [110, 0.22, 'sine']
  ]
});

function browserContext() {
  const Audio = globalThis.window?.AudioContext
    ?? globalThis.window?.webkitAudioContext;

  return Audio ? new Audio() : null;
}

function safelyClose(context) {
  try {
    Promise.resolve(context?.close()).catch(() => {});
  } catch {
    // Audio must never interrupt gameplay.
  }
}

export function chooseCombatCue(result) {
  if (!result) return null;

  if (result.progression?.levelsGained > 0) {
    return 'level';
  }

  const events = result.combatEvents ?? [];

  const dealt = events.some(
    hit => hit.attackerId === 'player'
  );

  const taken = events.some(
    hit => hit.defenderId === 'player'
  );

  if (dealt && taken) return 'clash';
  if (dealt) return 'attack';
  if (taken) return 'hurt';

  return null;
}

export default class AudioEffects {
  #context = null;
  #master = null;
  #disposed = false;
  #generation = 0;
  #active = new Set();
  #factory;
  #preference;

  constructor({
    contextFactory = browserContext,
    preference = sharedPreference
  } = {}) {
    this.#factory = contextFactory;
    this.#preference = preference;
  }

  get enabled() {
    return this.#preference.enabled === true;
  }

  toggle() {
    if (this.#disposed) return this.enabled;

    this.#preference.enabled = !this.enabled;
    this.#generation++;

    if (this.#master) {
      this.#master.gain.value =
        this.enabled ? 0.14 : 0;
    }

    // Cancel scheduled notes when muting.
    // Unmuting must not resume an old sound cue.
    if (!this.enabled) {
      for (const oscillator of this.#active) {
        try {
          oscillator.stop(this.#context.currentTime);
        } catch {
          // The oscillator may already have ended.
        }
      }
    }

    return this.enabled;
  }

  #ensureContext() {
    if (this.#context) return this.#context;

    let context = null;

    try {
      context = this.#factory();

      if (!context) return null;

      const master = context.createGain();

      master.gain.value = this.enabled ? 0.14 : 0;
      master.connect(context.destination);

      this.#context = context;
      this.#master = master;

      return context;
    } catch {
      safelyClose(context);
      return null;
    }
  }

  play(name) {
    if (this.#disposed ||
        !this.enabled ||
        !Object.hasOwn(CUES, name)) {
      return false;
    }

    const context = this.#ensureContext();

    if (!context || context.state === 'closed') {
      return false;
    }

    const generation = this.#generation;

    try {
      if (context.state === 'suspended' ||
          context.state === 'interrupted') {
        Promise.resolve(context.resume())
          .then(() => {
            if (!this.#disposed &&
                this.enabled &&
                generation === this.#generation) {
              this.#schedule(CUES[name]);
            }
          })
          .catch(() => {});

        return true;
      }

      return this.#schedule(CUES[name]);
    } catch {
      return false;
    }
  }

  #schedule(notes) {
    if (this.#disposed ||
        !this.enabled ||
        this.#context?.state !== 'running' ||
        this.#active.size + notes.length > 24) {
      return false;
    }

    const context = this.#context;
    let start = context.currentTime + 0.005;

    try {
      for (const [frequency, duration, type] of notes) {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();

        oscillator.type = type;
        oscillator.frequency.value = frequency;

        envelope.gain.setValueAtTime(0.0001, start);

        envelope.gain.exponentialRampToValueAtTime(
          0.65, start + 0.008
        );

        envelope.gain.exponentialRampToValueAtTime(
          0.0001, start + duration
        );

        oscillator.connect(envelope);
        envelope.connect(this.#master);

        this.#active.add(oscillator);

        oscillator.onended = () => {
          this.#active.delete(oscillator);

          try {
            oscillator.disconnect();
            envelope.disconnect();
          } catch {
            // Already disposed.
          }
        };

        oscillator.start(start);
        oscillator.stop(start + duration + 0.01);

        start += duration + 0.02;
      }

      return true;
    } catch {
      return false;
    }
  }

  dispose() {
    if (this.#disposed) return;

    this.#disposed = true;
    this.#generation++;

    for (const oscillator of this.#active) {
      try {
        oscillator.stop();
      } catch {
        // Oscillator already stopped.
      }
    }

    this.#active.clear();

    try {
      this.#master?.disconnect();
    } catch {
      // Context may already be closed.
    }

    safelyClose(this.#context);

    this.#context = null;
    this.#master = null;
  }
}
