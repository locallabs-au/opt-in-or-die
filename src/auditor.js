import * as THREE from 'three';
import { cellOpen } from './world.js';

export class Auditor {
  constructor(scene,cell,maze,player,camera){this.scene=scene;this.cell=cell;this.maze=maze;this.player=player;this.camera=camera;this.state='patrol';this.stateTime=0;this.lastSeen=null;this.searchTime=0;this.alerted=false;this.dialogueQueue=[];this.commentTimer=18;this.declinedOffers=0;this.acceptedOffers=0;this.pos={x:15*cell+cell/2,z:5*cell+cell/2};this.path=[];this.pathTime=0;this.patrolIndex=0;this.patrol=[[15,5],[13,7],[15,9],[13,11],[11,13],[15,15],[17,17],[5,17]];this.previousPlayer={x:player.x,z:player.z};this.makeBody();}
  makeBody(){
    this.group=new THREE.Group();this.group.position.set(this.pos.x,0,this.pos.z);this.scene.add(this.group);
    const suit=new THREE.MeshStandardMaterial({color:0x322c25,roughness:1,flatShading:true}),cookie=new THREE.MeshStandardMaterial({color:0x9c5e32,roughness:1}),chip=new THREE.MeshStandardMaterial({color:0x33221d,roughness:1}),cream=new THREE.MeshStandardMaterial({color:0xe4d4a6,roughness:1}),eye=new THREE.MeshBasicMaterial({color:0xc7e879});this.limbs=[];
    const torso=new THREE.Mesh(new THREE.ConeGeometry(.74,1.9,5),suit);torso.position.y=1.55;torso.scale.set(.9,1,.7);this.group.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.78,16,10),cookie);head.position.set(0,2.8,0);head.scale.set(1,1,.72);this.group.add(head);
    for(const [x,y,z,r] of [[-.34,3.1,-.49,.12],[.3,2.94,-.53,.1],[-.1,2.55,-.53,.13],[.42,2.62,-.38,.1],[-.48,2.72,-.38,.08]]){const spot=new THREE.Mesh(new THREE.SphereGeometry(r,5,4),chip);spot.position.set(x,y,z);this.group.add(spot);}
    for(const x of [-.23,.23]){const e=new THREE.Mesh(new THREE.SphereGeometry(.085,6,5),eye);e.position.set(x,2.92,-.59);this.group.add(e);}
    const smile=new THREE.Mesh(new THREE.TorusGeometry(.21,.035,4,8,Math.PI),chip);smile.position.set(0,2.66,-.55);smile.rotation.z=Math.PI;this.group.add(smile);
    const tie=new THREE.Mesh(new THREE.ConeGeometry(.12,.55,4),new THREE.MeshStandardMaterial({color:0xa74231,roughness:.8}));tie.position.set(0,1.75,-.53);tie.rotation.x=-.12;this.group.add(tie);
    for(const s of [-1,1]){const limb=new THREE.Mesh(new THREE.BoxGeometry(.2,1.5,.22),suit);limb.position.set(s*.76,1.55,0);limb.rotation.z=s*.2;this.group.add(limb);const hand=new THREE.Mesh(new THREE.SphereGeometry(.16,5,4),cream);hand.position.set(s*.82,.78,0);this.group.add(hand);const leg=new THREE.Mesh(new THREE.BoxGeometry(.27,1.05,.28),suit);leg.position.set(s*.34,.58,0);this.group.add(leg);this.limbs.push({limb,leg,side:s});}
    const badgeCanvas=document.createElement('canvas');badgeCanvas.width=256;badgeCanvas.height=64;const g=badgeCanvas.getContext('2d');g.fillStyle='#17130f';g.fillRect(0,0,256,64);g.fillStyle='#f2d37d';g.font='bold 23px monospace';g.fillText('COOKIECORP™',8,28);g.fillStyle='#b5cc79';g.font='12px monospace';g.fillText('COOKIECORP FIELD AUDIT',8,49);const badge=new THREE.Mesh(new THREE.PlaneGeometry(1.25,.32),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(badgeCanvas)}));badge.position.set(0,1.2,-.55);this.group.add(badge);
    const glow=new THREE.PointLight(0xc2dc66,1.5,8,2);glow.position.y=2.7;this.group.add(glow);
  }
  hasLineOfSight(){const dx=this.player.x-this.pos.x,dz=this.player.z-this.pos.z,d=Math.hypot(dx,dz),n=Math.ceil(d/.4);for(let i=1;i<n;i++){const t=i/n,x=this.pos.x+dx*t,z=this.pos.z+dz*t;if(!cellOpen(this.maze,Math.floor(x/this.cell),Math.floor(z/this.cell)))return false;}return true;}
  visible(lineClear=this.hasLineOfSight()){const dx=this.player.x-this.pos.x,dz=this.player.z-this.pos.z,d=Math.hypot(dx,dz);if(d>21)return false;
    const toFacing=Math.atan2(-dx,-dz),delta=Math.abs(Math.atan2(Math.sin(toFacing-this.group.rotation.y),Math.cos(toFacing-this.group.rotation.y)));if(delta>1.05&&d>3.4)return false;return lineClear;
  }
  setState(state){if(this.state!==state){this.state=state;this.stateTime=0;}}
  update(dt){this.sawPlayer=false;this.lineClear=this.hasLineOfSight();this.stateTime+=dt;this.pathTime-=dt;const d=Math.hypot(this.player.x-this.pos.x,this.player.z-this.pos.z);if(d<1.35){this.alerted=true;this.setState('caught');return;}const saw=this.visible(this.lineClear);
    if(saw){this.sawPlayer=true;const reacquired=this.alerted&&(this.state==='search'||this.state==='hunt');if(!this.alerted)this.dialogueQueue.push('Route assistance is available.');else if(reacquired)this.dialogueQueue.push('Your route has changed.');this.alerted=true;this.lastSeen={x:this.player.x,z:this.player.z};this.searchTime=4.5;if(d<1.12){this.setState('caught');return;}this.setState(d>7?'intercept':'pursuit');}
    else if(this.state==='pursuit'||this.state==='intercept'){this.setState('search');this.searchTime=4.5;}
    else if(this.state==='search'){this.searchTime-=dt;if(this.searchTime<=0&&this.alerted)this.setState('hunt');else if(this.searchTime<=0)this.setState('patrol');}
    if(this.alerted){this.commentTimer-=dt;if(this.commentTimer<=0){const lines=this.declinedOffers?['Your choice has been recorded.','This route is outside your usual pattern.','You are travelling away from your suggested destination.']:this.acceptedOffers?['Thank you. Your settings have been updated.','A recommended route is available.','Your preferences have been saved.']:['This route is outside your usual pattern.','A recommended route is available.','Your location is being checked.'];this.dialogueQueue.push(lines[Math.floor(Math.random()*lines.length)]);this.commentTimer=17+Math.random()*10;}}
    if(this.state==='caught')return;
    let dest;
    if(this.state==='pursuit')dest=[Math.floor(this.player.x/this.cell),Math.floor(this.player.z/this.cell)];
    else if(this.state==='intercept'){
      // Predict a short distance along the player's recent movement to cut across the route.
      const vx=(this.player.x-this.previousPlayer.x)/Math.max(dt,.001),vz=(this.player.z-this.previousPlayer.z)/Math.max(dt,.001);dest=[Math.floor((this.player.x+vx*1.15)/this.cell),Math.floor((this.player.z+vz*1.15)/this.cell)];
    }else if(this.state==='search')dest=[Math.floor((this.lastSeen?.x??this.player.x)/this.cell),Math.floor((this.lastSeen?.z??this.player.z)/this.cell)];
    else if(this.state==='hunt'){const focus=this.nearestOpen([Math.floor((this.lastSeen?.x??this.player.x)/this.cell),Math.floor((this.lastSeen?.z??this.player.z)/this.cell)]),sweep=[[1,0],[0,1],[-1,0],[0,-1]][Math.floor(this.stateTime/2)%4];dest=this.nearestOpen([focus[0]+sweep[0],focus[1]+sweep[1]]);if(Math.hypot(this.player.x-this.pos.x,this.player.z-this.pos.z)<19){const guess=[Math.floor(this.player.x/this.cell),Math.floor(this.player.z/this.cell)];if(this.navOpen(...guess))dest=guess;}}
    else {const p=this.patrol[this.patrolIndex%this.patrol.length];dest=p;const px=p[0]*this.cell+this.cell/2,pz=p[1]*this.cell+this.cell/2;if(Math.hypot(px-this.pos.x,pz-this.pos.z)<.65)this.patrolIndex++;}
    dest=this.nearestOpen(dest);if(this.pathTime<=0||!this.path.length){this.path=this.findPath([Math.floor(this.pos.x/this.cell),Math.floor(this.pos.z/this.cell)],dest);this.pathTime=.35;}
    if(this.path.length){const [cx,cz]=this.path[0],tx=cx*this.cell+this.cell/2,tz=cz*this.cell+this.cell/2;let dx=tx-this.pos.x,dz=tz-this.pos.z,len=Math.hypot(dx,dz);if(len<.3){this.path.shift();}else{const speed=this.state==='pursuit'?5.35:this.state==='intercept'?4.25:this.state==='search'?3.35:this.state==='hunt'?3.75:1.8,step=Math.min(len,speed*dt);this.pos.x+=dx/len*step;this.pos.z+=dz/len*step;this.group.rotation.y=Math.atan2(-dx,-dz);}}
    const gait=this.path.length?Math.sin(this.stateTime*(this.state==='pursuit'?10:7))*.42:Math.sin(this.stateTime*1.7)*.035;for(const {limb,leg,side} of this.limbs){limb.rotation.x=gait*side;leg.rotation.x=-gait*side;}
    this.group.position.set(this.pos.x,Math.abs(Math.sin(this.stateTime*5))*.08,this.pos.z);this.group.visible=true;this.previousPlayer={x:this.player.x,z:this.player.z};
  }
  navOpen(x,z){return cellOpen(this.maze,x,z);}
  nearestOpen(p){let [x,z]=p;x=Math.max(1,Math.min(this.maze[0].length-2,x));z=Math.max(1,Math.min(this.maze.length-2,z));if(this.navOpen(x,z))return [x,z];for(let r=1;r<5;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++)if(this.navOpen(x+dx,z+dz))return[x+dx,z+dz];return[15,5];}
  findPath(start,end){const key=p=>p[0]+','+p[1],q=[start],prev=new Map([[key(start),null]]);for(let i=0;i<q.length;i++){const p=q[i];if(p[0]===end[0]&&p[1]===end[1])break;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[p[0]+dx,p[1]+dz],k=key(n);if(this.navOpen(...n)&&!prev.has(k)){prev.set(k,p);q.push(n);}}}let k=key(end);if(!prev.has(k))return[];const out=[];let cur=end;while(cur&&key(cur)!==key(start)){out.unshift(cur);cur=prev.get(key(cur));}return out;}
  forceAlert(seconds=5){this.searchTime=seconds;this.lastSeen={x:this.player.x,z:this.player.z};this.setState('intercept');}
  recordChoice(choice){if(choice==='decline'){this.declinedOffers++;if(this.alerted)this.dialogueQueue.push('Your choice has been recorded.');}else if(choice==='accept'){this.acceptedOffers++;if(this.alerted)this.dialogueQueue.push('Your settings have been updated.');}else if(choice==='curious'&&this.alerted)this.dialogueQueue.push('This area is not maintained.');}
  hear(x,z){const now=performance.now();this.lastSeen={x,z};this.alerted=true;this.searchTime=6;this.setState('search');if(!this.lastNoise||now-this.lastNoise>1500)this.dialogueQueue.push('Location signal received.');this.lastNoise=now;}
}
