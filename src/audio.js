const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));

export class AudioBed {
  constructor(){this.ctx=null;this.master=null;this.ambientBus=null;this.effectsBus=null;this.tensionBus=null;this.nextClank=8;this.nextStep=0;this.nextScan=0;this.nextThreatMix=0;this.nextCloseDetail=0;this.enabled=true;this.threat=0;}
  start(){
    if(!this.enabled)return;
    if(this.ctx){this.ctx.resume();return;}
    const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;
    this.ctx=new Ctx();this.master=this.ctx.createGain();this.master.gain.value=.24;this.master.connect(this.ctx.destination);
    this.ambientBus=this.ctx.createGain();this.ambientBus.gain.value=.78;this.ambientBus.connect(this.master);
    this.effectsBus=this.ctx.createGain();this.effectsBus.gain.value=.82;this.effectsBus.connect(this.master);
    this.tensionBus=this.ctx.createGain();this.tensionBus.gain.value=1;this.tensionBus.connect(this.master);

    const hum=this.ctx.createOscillator(),humGain=this.ctx.createGain();hum.type='sawtooth';hum.frequency.value=47;humGain.gain.value=.018;hum.connect(humGain).connect(this.ambientBus);hum.start();
    const drone=this.ctx.createOscillator(),droneGain=this.ctx.createGain(),lfo=this.ctx.createOscillator(),lfoGain=this.ctx.createGain();drone.type='sine';drone.frequency.value=63;droneGain.gain.value=.026;lfo.frequency.value=.13;lfoGain.gain.value=9;lfo.connect(lfoGain).connect(drone.frequency);drone.connect(droneGain).connect(this.ambientBus);lfo.start();drone.start();

    this.threatGain=this.ctx.createGain();this.threatGain.gain.value=.001;this.threatGain.connect(this.tensionBus);
    this.threatOsc=this.ctx.createOscillator();this.threatOsc.type='triangle';this.threatOsc.frequency.value=43;this.threatOsc.connect(this.threatGain);this.threatOsc.start();
    const threatPulse=this.ctx.createOscillator(),threatPulseGain=this.ctx.createGain();threatPulse.type='sine';threatPulse.frequency.value=.16;threatPulseGain.gain.value=1.8;threatPulse.connect(threatPulseGain).connect(this.threatOsc.frequency);threatPulse.start();

    this.noiseBuffer=this.ctx.createBuffer(1,Math.floor(this.ctx.sampleRate*.16),this.ctx.sampleRate);
    const samples=this.noiseBuffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(.7+Math.random()*.3);
  }
  tone(freq,duration=.09,wave='triangle',volume=.07){if(!this.ctx||!this.enabled)return;const now=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=wave;o.frequency.setValueAtTime(freq,now);o.frequency.exponentialRampToValueAtTime(Math.max(30,freq*.55),now+duration);g.gain.setValueAtTime(volume,now);g.gain.exponentialRampToValueAtTime(.001,now+duration);o.connect(g).connect(this.effectsBus);o.onended=()=>{o.disconnect();g.disconnect()};o.start(now);o.stop(now+duration+.01);}
  footstep(x,z){if(Number.isFinite(x)&&Number.isFinite(z)){this.enemyStep(x,z,.38,false);return;}this.tone(90+Math.random()*45,.055,'square',.024)}
  smash(stage){this.tone(175-stage*20,.13,'sawtooth',.055);this.tone(620,.035,'square',.025)}
  pannerAt(x,z,occluded=false){
    const panner=this.ctx.createPanner();panner.panningModel='HRTF';panner.distanceModel='inverse';panner.refDistance=2;panner.maxDistance=24;panner.rolloffFactor=1.15;
    if(panner.positionX){panner.positionX.value=x;panner.positionY.value=.6;panner.positionZ.value=z;}else panner.setPosition(x,.6,z);
    panner.connect(this.effectsBus);const filter=this.ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=occluded?390:1500;filter.Q.value=.7;return {panner,filter};
  }
  releaseSpatial(panner,filter,gain,sources,after=.55){setTimeout(()=>{for(const source of sources)source.disconnect();filter.disconnect();gain.disconnect();panner.disconnect();},after*1000)}
  enemyStep(x,z,strength=1,occluded=false){
    if(!this.ctx||!this.enabled)return;
    const now=this.ctx.currentTime,{panner,filter}=this.pannerAt(x,z,occluded),gain=this.ctx.createGain();gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.045*strength,now+.012);gain.gain.exponentialRampToValueAtTime(.001,now+.13);filter.connect(gain).connect(panner);
    const grit=this.ctx.createBufferSource();grit.buffer=this.noiseBuffer;grit.connect(filter);grit.start(now);grit.stop(now+.11);
    const thud=this.ctx.createOscillator();thud.type='sine';thud.frequency.setValueAtTime(82,now);thud.frequency.exponentialRampToValueAtTime(43,now+.11);thud.connect(filter);thud.start(now);thud.stop(now+.12);this.releaseSpatial(panner,filter,gain,[grit,thud]);
  }
  scanTick(x,z,occluded=false){
    if(!this.ctx||!this.enabled)return;
    const now=this.ctx.currentTime,{panner,filter}=this.pannerAt(x,z,occluded),gain=this.ctx.createGain(),ping=this.ctx.createOscillator();ping.type='sine';ping.frequency.setValueAtTime(590,now);ping.frequency.exponentialRampToValueAtTime(430,now+.16);gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.022,now+.018);gain.gain.exponentialRampToValueAtTime(.001,now+.19);filter.connect(gain).connect(panner);ping.connect(filter);ping.start(now);ping.stop(now+.2);this.releaseSpatial(panner,filter,gain,[ping]);
  }
  closeDetail(x,z,occluded=false){
    if(!this.ctx||!this.enabled)return;
    const now=this.ctx.currentTime,{panner,filter}=this.pannerAt(x,z,occluded),gain=this.ctx.createGain(),crackle=this.ctx.createBufferSource();
    filter.type=occluded?'lowpass':'highpass';filter.frequency.value=occluded?620:780;
    gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.018,now+.02);gain.gain.exponentialRampToValueAtTime(.001,now+.24);
    filter.connect(gain).connect(panner);crackle.buffer=this.noiseBuffer;crackle.connect(filter);crackle.start(now);crackle.stop(now+.22);this.releaseSpatial(panner,filter,gain,[crackle]);
  }
  spotted(x,z,occluded=false){
    if(!this.ctx||!this.enabled){this.tone(72,.45,'sawtooth',.07);return;}
    this.scanTick(x,z,occluded);const now=this.ctx.currentTime,{panner,filter}=this.pannerAt(x,z,occluded),gain=this.ctx.createGain(),note=this.ctx.createOscillator();note.type='triangle';note.frequency.setValueAtTime(112,now);note.frequency.exponentialRampToValueAtTime(64,now+.44);gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.055,now+.035);gain.gain.exponentialRampToValueAtTime(.001,now+.48);filter.connect(gain).connect(panner);note.connect(filter);note.start(now);note.stop(now+.5);this.releaseSpatial(panner,filter,gain,[note]);
  }
  captured(x,z){
    if(!this.ctx||!this.enabled)return;
    this.spotted(x,z,false);const now=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='square';o.frequency.setValueAtTime(190,now);o.frequency.exponentialRampToValueAtTime(54,now+.36);g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(.065,now+.015);g.gain.exponentialRampToValueAtTime(.001,now+.4);o.connect(g).connect(this.effectsBus);o.onended=()=>{o.disconnect();g.disconnect()};o.start(now);o.stop(now+.42);
  }
  update(t,player,auditor){
    if(!this.ctx||!this.enabled)return;
    const now=this.ctx.currentTime;
    if(player){
      const listener=this.ctx.listener;
      if(listener.positionX){listener.positionX.setTargetAtTime(player.x,now,.04);listener.positionY.setTargetAtTime(1.67,now,.04);listener.positionZ.setTargetAtTime(player.z,now,.04);}
      else listener.setPosition(player.x,1.67,player.z);
      const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
      if(listener.forwardX){listener.forwardX.setTargetAtTime(fx,now,.04);listener.forwardY.setTargetAtTime(0,now,.04);listener.forwardZ.setTargetAtTime(fz,now,.04);listener.upX.setValueAtTime(0,now);listener.upY.setValueAtTime(1,now);listener.upZ.setValueAtTime(0,now);}
      else listener.setOrientation(fx,0,fz,0,1,0);
    }
    if(auditor){
      const dx=auditor.x-player.x,dz=auditor.z-player.z,distance=Math.hypot(dx,dz),occluded=auditor.occluded;
      const closeness=clamp(1-distance/22),weights={patrol:.08,search:.25,hunt:.36,intercept:.68,pursuit:.86,caught:1};
      const desired=(weights[auditor.state]??.1)*(.25+.75*closeness);this.threat+=(desired-this.threat)*.035;
      if(t>=this.nextThreatMix){this.threatGain.gain.setTargetAtTime(.001+this.threat*.075,now,.28);this.threatOsc.frequency.setTargetAtTime(39+this.threat*23,now,.5);this.nextThreatMix=t+.12;}
      if(distance<19&&t>=this.nextStep){
        const intervals={patrol:1.8,search:1.22,hunt:.95,intercept:.62,pursuit:.48,caught:1.5};
        const strength=clamp((1-distance/23)*(.5+this.threat),.15,1.25)*(occluded?.6:1);
        this.enemyStep(auditor.x,auditor.z,strength,occluded);this.nextStep=t+(intervals[auditor.state]??1.8)*(0.82+Math.random()*.38);
      }
      if((auditor.state==='search'||auditor.state==='hunt')&&distance<16&&t>=this.nextScan){this.scanTick(auditor.x,auditor.z,occluded);this.nextScan=t+2.7+Math.random()*2.2;}
      if(distance<4.5&&t>=this.nextCloseDetail){this.closeDetail(auditor.x,auditor.z,occluded);this.nextCloseDetail=t+5+Math.random()*3;}
    }
    if(t>this.nextClank){this.tone(68+Math.random()*30,.65,'sawtooth',.035);this.nextClank=t+16+Math.random()*20;}
  }
}
