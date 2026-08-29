import * as THREE from "./three.module.min.js";

const canvas=document.getElementById("dice-canvas"), resultValue=document.getElementById("result-value"), resultLabel=document.getElementById("result-label"), hint=document.getElementById("roll-hint"), soundButton=document.getElementById("sound-toggle"), buttons=[...document.querySelectorAll("[data-sides]")];
let renderer;
try { renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance"}); }
catch(error){ resultLabel.textContent="WEBGL UNAVAILABLE";hint.textContent="This game needs WebGL enabled in your browser.";throw error; }
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;

const scene=new THREE.Scene(), camera=new THREE.OrthographicCamera(-4,4,3,-3,.1,30);
camera.position.set(0,0,12);camera.lookAt(0,0,0);
scene.add(new THREE.HemisphereLight(0xffead1,0x071a14,1.55));
const keyLight=new THREE.DirectionalLight(0xffddbd,5.2);keyLight.position.set(-4,-5,9);keyLight.castShadow=true;keyLight.shadow.mapSize.set(1024,1024);keyLight.shadow.camera.left=keyLight.shadow.camera.bottom=-5;keyLight.shadow.camera.right=keyLight.shadow.camera.top=5;scene.add(keyLight);
const rimLight=new THREE.DirectionalLight(0xb7e9ff,2.1);rimLight.position.set(5,3,7);scene.add(rimLight);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.ShadowMaterial({color:0x020806,opacity:.38}));floor.position.z=-1.42;floor.receiveShadow=true;scene.add(floor);
const resin=new THREE.MeshPhysicalMaterial({color:0xa82218,roughness:.24,metalness:.04,clearcoat:1,clearcoatRoughness:.16,sheen:.35,sheenColor:new THREE.Color(0xffb28d),specularIntensity:1});
const edgeMaterial=new THREE.LineBasicMaterial({color:0x4d0907,transparent:true,opacity:.7});

let sides=6,die,faceData=[],rolling=false,soundOn=true,audioContext,startedAt=0,tumbleDuration=0,revealReady=false,winningFace=0,travelAngle=0;
const revealDuration=760, angularVelocity=new THREE.Vector3(), revealFrom=new THREE.Quaternion(), revealTo=new THREE.Quaternion();

function d10Geometry(){
  const vertices=[];for(let i=0;i<5;i++){const a=i*Math.PI*2/5;vertices.push(Math.cos(a),Math.sin(a),0);}vertices.push(0,0,1.25,0,0,-1.25);
  const indices=[];for(let i=0;i<5;i++){const next=(i+1)%5;indices.push(5,i,next,6,next,i);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}
function geometryFor(type){
  if(type===4)return new THREE.TetrahedronGeometry(1.28);
  if(type===6)return new THREE.BoxGeometry(1.88,1.88,1.88,3,3,3);
  if(type===8)return new THREE.OctahedronGeometry(1.28);
  if(type===10||type===100)return d10Geometry();
  if(type===12)return new THREE.DodecahedronGeometry(1.28);
  return new THREE.IcosahedronGeometry(1.28);
}
function flatFaces(geometry,type){
  if(type===6)return [[[1,0,0],[.951,0,0]],[[-1,0,0],[-.951,0,0]],[[0,1,0],[0,.951,0]],[[0,-1,0],[0,-.951,0]],[[0,0,1],[0,0,.951]],[[0,0,-1],[0,0,-.951]]].map(([n,c])=>({normal:new THREE.Vector3(...n),center:new THREE.Vector3(...c)}));
  const source=geometry.index?geometry.toNonIndexed():geometry.clone(),position=source.getAttribute("position"),groups=[];
  for(let i=0;i<position.count;i+=3){
    const a=new THREE.Vector3().fromBufferAttribute(position,i),b=new THREE.Vector3().fromBufferAttribute(position,i+1),c=new THREE.Vector3().fromBufferAttribute(position,i+2);
    const normal=new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(c,a)).normalize(),center=a.clone().add(b).add(c).divideScalar(3);if(normal.dot(center)<0)normal.negate();const distance=normal.dot(center);
    let group=groups.find(item=>item.normal.dot(normal)>.999&&Math.abs(item.distance-distance)<.006);if(!group){group={normal:normal.clone(),distance,points:[]};groups.push(group);}group.points.push(a,b,c);
  }
  source.dispose();return groups.map(group=>({normal:group.normal,center:group.points.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).divideScalar(group.points.length)}));
}
function faceLabel(index,type){return type===100?String(((index+1)%10)*10).padStart(2,"0"):String(index+1);}
function engravedTexture(text){
  const surface=document.createElement("canvas");surface.width=surface.height=512;const c=surface.getContext("2d");c.textAlign="center";c.textBaseline="middle";c.font=`bold ${text.length>1?238:284}px "Palatino Linotype", Palatino, Georgia, serif`;c.lineJoin="round";
  c.strokeStyle="rgba(255,178,137,.55)";c.lineWidth=24;c.strokeText(text,248,246);c.shadowColor="rgba(25,0,0,.95)";c.shadowBlur=18;c.shadowOffsetX=10;c.shadowOffsetY=13;c.fillStyle="#3d0705";c.fillText(text,256,256);c.shadowColor="transparent";c.strokeStyle="rgba(17,0,0,.78)";c.lineWidth=7;c.strokeText(text,256,256);
  const texture=new THREE.CanvasTexture(surface);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return texture;
}
function addNumeral(group,face,index,type){
  const texture=engravedTexture(faceLabel(index,type)),material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),size=type>=12 ? .47 : (type===4||type===8 ? .56 : .62);
  const numeral=new THREE.Mesh(new THREE.PlaneGeometry(size*(type===100?1.14:1),size),material);numeral.position.copy(face.center).addScaledVector(face.normal,.018);numeral.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),face.normal);numeral.renderOrder=2;group.add(numeral);
}
function disposeDie(){if(!die)return;die.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==resin&&o.material!==edgeMaterial){if(o.material.map)o.material.map.dispose();o.material.dispose();}});scene.remove(die);}
function buildDie(type){
  disposeDie();const geometry=geometryFor(type);faceData=flatFaces(geometry,type).slice(0,type===100?10:type);die=new THREE.Group();
  const body=new THREE.Mesh(geometry,resin);body.castShadow=true;body.receiveShadow=true;die.add(body);const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geometry,22),edgeMaterial);edges.scale.setScalar(1.002);die.add(edges);faceData.forEach((face,index)=>addNumeral(die,face,index,type));die.rotation.set(-.42,.58,-.12);die.scale.setScalar(1.08);scene.add(die);
}
function render(){renderer.render(scene,camera);canvas.dataset.drawCalls=String(renderer.info.render.calls);canvas.dataset.triangles=String(renderer.info.render.triangles);}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);const v=3.25,x=v*w/Math.max(h,1);camera.left=-x;camera.right=x;camera.top=v;camera.bottom=-v;camera.updateProjectionMatrix();render();}
function prepareReveal(){
  const up=new THREE.Vector3(0,0,1);let best=-Infinity;faceData.forEach((face,index)=>{const score=face.normal.clone().applyQuaternion(die.quaternion).z;if(score>best){best=score;winningFace=index;}});revealFrom.copy(die.quaternion);const worldNormal=faceData[winningFace].normal.clone().applyQuaternion(revealFrom),correction=new THREE.Quaternion().setFromUnitVectors(worldNormal,up);revealTo.copy(correction).multiply(revealFrom);revealReady=true;
}
function animate(now){
  if(!rolling)return;const elapsed=now-startedAt;
  if(elapsed<tumbleDuration){const p=elapsed/tumbleDuration,drag=1-p*.72;die.rotation.x+=angularVelocity.x*drag;die.rotation.y+=angularVelocity.y*drag;die.rotation.z+=angularVelocity.z*drag;const distance=1.65*(1-p*.68)*Math.sin(p*Math.PI*3);die.position.x=Math.cos(travelAngle)*distance;die.position.y=Math.sin(travelAngle)*distance*.62;die.position.z=.2+Math.abs(Math.sin(p*Math.PI*5))*.7*(1-p);die.scale.setScalar(.55);}
  else {if(!revealReady)prepareReveal();const p=Math.min(1,(elapsed-tumbleDuration)/revealDuration),e=1-Math.pow(1-p,3);die.quaternion.slerpQuaternions(revealFrom,revealTo,e);die.position.x*=1-e;die.position.y=die.position.y*(1-e)-.18*e;die.position.z=.15+Math.sin(e*Math.PI/2)*.86;die.scale.setScalar(.55+e*.68);}
  render();if(elapsed<tumbleDuration+revealDuration)requestAnimationFrame(animate);else finishRoll();
}
function sound(frequency){if(!soundOn)return;audioContext||=new(window.AudioContext||window.webkitAudioContext)();const o=audioContext.createOscillator(),g=audioContext.createGain();o.type="triangle";o.frequency.setValueAtTime(frequency,audioContext.currentTime);g.gain.setValueAtTime(.045,audioContext.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+.1);o.connect(g).connect(audioContext.destination);o.start();o.stop(audioContext.currentTime+.11);}
function roll(){if(rolling||!die)return;rolling=true;revealReady=false;startedAt=performance.now();tumbleDuration=1450+Math.random()*500;travelAngle=Math.random()*Math.PI*2;angularVelocity.set(.085+Math.random()*.05,.09+Math.random()*.055,(Math.random()-.5)*.075);resultLabel.textContent="ROLLING";resultValue.textContent="…";hint.textContent="Let it roll…";sound(150);requestAnimationFrame(animate);}
function finishRoll(){rolling=false;resultLabel.textContent="TOP FACE";resultValue.textContent=faceLabel(winningFace,sides);hint.textContent="Click to roll again";sound(82);render();}
function selectDie(button){if(rolling)return;sides=Number(button.dataset.sides);buttons.forEach(item=>{const selected=item===button;item.classList.toggle("selected",selected);item.setAttribute("aria-checked",String(selected));});buildDie(sides);resultLabel.textContent="READY";resultValue.textContent="—";hint.textContent="Click the die or press space to roll";render();}
canvas.addEventListener("pointerup",roll);canvas.addEventListener("keydown",event=>{if(event.code==="Space"||event.code==="Enter"){event.preventDefault();roll();}});buttons.forEach(button=>button.addEventListener("click",()=>selectDie(button)));soundButton.addEventListener("click",()=>{soundOn=!soundOn;soundButton.textContent=soundOn?"sound on":"sound off";soundButton.setAttribute("aria-pressed",String(soundOn));if(soundOn)sound(180);});window.addEventListener("resize",resize);
buildDie(sides);resize();
