// Synthesized WebAudio: engine hum that follows speed, drift hiss,
// petal chimes, item jingles, countdown beeps and a finish fanfare.
// No audio files; everything is oscillators and filtered noise.

let ctx=null, engine=null, engineGain=null, master=null, muted=false;

export function ensureAudio(){
  if (ctx) { if (ctx.state==='suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = .5; master.connect(ctx.destination);
    engine = ctx.createOscillator(); engine.type='sawtooth'; engine.frequency.value=70;
    const filt = ctx.createBiquadFilter(); filt.type='lowpass'; filt.frequency.value=620;
    engineGain = ctx.createGain(); engineGain.gain.value=0;
    engine.connect(filt).connect(engineGain).connect(master); engine.start();
  } catch(e){ ctx=null; }
}
export function engineSound(speedRatio, drifting, racing){
  if (!ctx || !engine) return;
  const t=ctx.currentTime;
  engine.frequency.setTargetAtTime(65 + speedRatio*185 + (drifting?26:0), t, .06);
  engineGain.gain.setTargetAtTime(muted||!racing?0:.045+speedRatio*.05, t, .09);
}
function tone(freq, dur=.14, type='sine', vol=.16, when=0, slide=0){
  if (!ctx || muted) return;
  const t=ctx.currentTime+when, o=ctx.createOscillator(), g=ctx.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40,freq+slide), t+dur);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g).connect(master); o.start(t); o.stop(t+dur+.02);
}
export const sfx = {
  count(final){ tone(final?880:440, final?.42:.16,'square',.12); },
  petal(chain){ tone(660+chain*90,.12,'sine',.12); tone(990+chain*90,.16,'sine',.08,.05); },
  gate(chain){ [523,659,784].forEach((f,i)=>tone(f+chain*40,.14,'triangle',.13,i*.06)); },
  item(){ [784,988,1175].forEach((f,i)=>tone(f,.12,'triangle',.12,i*.07)); },
  use(){ tone(520,.2,'sawtooth',.07,0,420); },
  bump(){ tone(120,.16,'square',.14,0,-50); },
  bank(n){ [659,784,988,1319].forEach((f,i)=>tone(f,.18,'triangle',.13,i*.08)); },
  lap(){ tone(784,.16,'square',.1); tone(1047,.22,'square',.1,.14); },
  finish(win){ (win?[523,659,784,1047,1319]:[392,440,523,659])
    .forEach((f,i)=>tone(f,.3,'triangle',.15,i*.16)); },
  click(){ tone(700,.06,'sine',.08); },
};
export function toggleMute(){ muted=!muted; return muted; }
