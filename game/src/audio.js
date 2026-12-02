export class GardenAudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = true;
    this.userMuted = false;
  }

  setMuted(muted) {
    this.muted = muted;
    this.userMuted = muted;
    if (!muted && !this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended' && !muted) {
      this.ctx.resume().catch(() => {});
    }
  }

  unlockOnGesture() {
    if (this.userMuted || !this.muted) return false;
    this.setMuted(false);
    return true;
  }

  tone(freq, duration, type = 'sine', gainPeak = 0.08, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPlant() {
    this.tone(240, 0.09, 'triangle', 0.07, 0);
    this.tone(330, 0.08, 'sine', 0.05, 0.05);
  }

  playWaterPour() {
    this.tone(420, 0.08, 'sine', 0.05, 0);
    this.tone(550, 0.09, 'sine', 0.05, 0.06);
    this.tone(680, 0.11, 'sine', 0.04, 0.12);
  }

  playPollinate() {
    this.tone(740, 0.09, 'sine', 0.06, 0);
    this.tone(987.77, 0.14, 'triangle', 0.06, 0.06);
  }

  playBagRustle() {
    this.tone(310, 0.06, 'triangle', 0.06, 0);
    this.tone(415, 0.07, 'triangle', 0.05, 0.04);
  }

  playTendPluck() {
    this.tone(460, 0.07, 'sine', 0.06, 0);
    this.tone(610, 0.09, 'sine', 0.05, 0.05);
  }

  playSpray() {
    this.tone(210, 0.14, 'sawtooth', 0.04, 0);
  }

  playHarvestChime() {
    this.tone(523.25, 0.14, 'triangle', 0.08, 0);
    this.tone(659.25, 0.14, 'triangle', 0.08, 0.07);
    this.tone(783.99, 0.22, 'triangle', 0.09, 0.14);
  }

  playMarketRegister() {
    this.tone(880, 0.07, 'sine', 0.06, 0);
    this.tone(1174.66, 0.08, 'sine', 0.06, 0.05);
    this.tone(1567.98, 0.16, 'sine', 0.07, 0.1);
  }

  playCoinClink() {
    this.tone(987.77, 0.08, 'sine', 0.06, 0);
    this.tone(1318.51, 0.14, 'sine', 0.06, 0.05);
  }

  playNightBell() {
    this.tone(392, 0.28, 'sine', 0.07, 0);
    this.tone(293.66, 0.36, 'sine', 0.06, 0.14);
  }

  playFairFanfare() {
    this.tone(523.25, 0.12, 'triangle', 0.08, 0);
    this.tone(659.25, 0.12, 'triangle', 0.08, 0.09);
    this.tone(783.99, 0.12, 'triangle', 0.08, 0.18);
    this.tone(1046.5, 0.28, 'triangle', 0.09, 0.27);
  }

  playFineAlarm() {
    this.tone(246.94, 0.18, 'sawtooth', 0.05, 0);
    this.tone(185, 0.28, 'sawtooth', 0.05, 0.14);
  }
}
