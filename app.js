const $=id=>document.getElementById(id),ctx=$('sky').getContext('2d'),eye=$('eye').getContext('2d'),video=document.querySelector('video'),scan=document.createElement('canvas'),cam=scan.getContext('2d',{willReadFrequently:true})
const pi=Math.PI,rad=pi/180,sub=(a,b)=>a.map((v,i)=>v-b[i]),len=a=>Math.hypot(...a),unit=a=>a.map(v=>v/len(a)),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
function phase(S,E,P){
 const l=unit(sub(S,P)),o=unit(sub(E,P)),z=Math.max(-1,Math.min(1,dot(l,o)))
 return {k:(1+z)/2,light:[l[1]*o[0]-l[0]*o[1],0,z],d:len(sub(E,P))}
}
function model(v,t){
 let r=v?.723:.00257,a=r*Math.cos(t),b=r*Math.sin(t)
 return [[0,0],[1,0],v?[a,b]:[1-a,-b]]
}
function disc(c,x,y,R,L,color){
 let r=Math.round(R),im=c.createImageData(2*r,2*r)
 for(let j=0;j<2*r;j++)for(let i=0;i<2*r;i++){
 let a=(i+.5-r)/r,b=(r-j-.5)/r,z=1-a*a-b*b
 if(z<0)continue
 let f=a*L[0]+b*L[1]+Math.sqrt(z)*L[2],m=f>0?.57+.43*Math.sqrt(f):.105
 let p=4*(j*2*r+i);for(let k=0;k<3;k++)im.data[p+k]=color[k]*m+(f<=0?9:0)
 im.data[p+3]=255}
 let tmp=document.createElement('canvas');tmp.width=tmp.height=2*r;tmp.getContext('2d').putImageData(im,0,0);c.drawImage(tmp,x-r,y-r)
 c.beginPath();c.arc(x,y,r,0,2*pi);c.strokeStyle='#c6daff66';c.stroke()
}
let V=false,F=false,AR=false,markers=false,front=false,stream,token=0,cards={},drag=-1,points,screen=[],last=0
function reset(){points=[[0,205],[0,-100],[-160,-10]];$('angle').value=60;$('tilt').value=30;draw()}
let orbitView=null,active=null
function draw(){
 const tracking=AR&&markers
 showCompass()
 orbitView=null
 $('times').hidden=true
 $('autoLight').hidden=$('calibrate').hidden=!AR
 const t=+$('angle').value*rad,h=F||tracking?0:+$('tilt').value*rad,C=Math.cos(h),B=Math.sin(h),id=V?3:2,ids=F?[0,1,id]:[V?0:1]
 for(let [k,v] of Object.entries({moon:!V,venus:V,free:F,orbit:!F,normal:!AR,ar:AR&&!markers,tracked:tracking}))$(k).setAttribute('aria-pressed',v)
 $('angles').style.display=F?'none':'';$('tilts').style.display=F||tracking?'none':'';$('flip').hidden=!AR
 $('td').value=$('tilt').value+'°'
 $('hint').textContent=tracking?'「'+ids.map(i=>names[i]).join('・')+'」カードを映します。':(F?'天体をドラッグして、位置を変えよう。':'光の輪が付いた天体をドラッグしよう。軌道をタップしても動きます。')
 if(tracking&&!F)$('hint').textContent+=names[id]+'を画面上でドラッグして公転させよう。'
 ctx.fillStyle='#081324';ctx.fillRect(0,0,900,600)
 for(let i=1;i<170;i++){ctx.fillStyle='#aacbee66';ctx.fillRect(i*377%900,i*i*17%599,i%3?1:2,2)}
 eye.clearRect(0,0,300,300);$('result').textContent='観察待ち';$('note').textContent=''
 let ox=450,oy=300,scale=1
 if(!AR)paintSky()
 if(AR){
 if(!stream||!video.videoWidth)return
 ctx.drawImage(scan,0,0,900,600);paintSky()
 if(!tracking)$('status').textContent=(front?'イン':'アウト')+'カメラ背景 ・ カード不要'
 else {
 let missing=ids.filter(i=>!cards[i])
 if(missing.length){$('status').textContent='未検出・追跡停止 ｜ '+missing.map(i=>names[i]).join('・')+'の黒枠全体を映してください。';return}
 $('status').textContent=(front?'イン':'アウト')+'カメラで追跡中'
 let m=cards[ids[0]];ox=m.x*1.5;oy=m.y*1.5;scale=Math.min(1,Math.max(.38,Math.sqrt(m.area)/125))
 if(!F){scale=V?Math.min(scale,(ox-90)/255,(810-ox)/255,(oy-28)/255,(535-oy)/255):Math.min(scale,(ox-76)/180,(824-ox)/180,(oy-40)/310,(565-oy)/180)
 if(scale<.23){$('status').textContent='カードを画面中央に移動してください';return}}
 }
 }else $('status').textContent=''
 let real=model(V,t)
 real=real.map(([x,y])=>[y,-x])
 let pos=V?real.map(p=>p.map(a=>a*255)):[[0,310],[0,0],[-180*Math.sin(t),180*Math.cos(t)]]
 if(!tracking&&!F)oy=V?272:365
 if(F){pos=tracking?ids.map(i=>[cards[i].x*1.5-ox,oy-cards[i].y*1.5]):points;real=pos}
 screen=pos.map(([x,y])=>[ox+x*scale,oy-y*C*scale])
 if(!F)orbitView={ox,oy,C,r:(V?255*.723:180)*scale}
 let [S,E,P]=real
 if(!F){
 ctx.strokeStyle='#95bbdf88';ctx.setLineDash([6,6])
 for(let r of V?[255,255*.723]:[180]){ctx.beginPath();ctx.ellipse(ox,oy,r*scale,r*C*scale,0,0,2*pi);ctx.stroke()}ctx.setLineDash([])}
 ctx.beginPath();ctx.moveTo(...screen[0]);ctx.lineTo(...screen[2]);ctx.lineTo(...screen[1]);ctx.strokeStyle='#ffdc9980';ctx.stroke()
 let clash=F&&pos.some((p,i)=>pos.slice(i+1).some(q=>len(sub(p,q))<58))
 for(let i of [0,1,2].sort((i,j)=>pos[j][1]-pos[i][1])){
 let [x,y]=screen[i],r=[35,25,19][i]*(F?1:Math.sqrt(scale))
 if(!i){ctx.shadowColor='#ffad39';ctx.shadowBlur=28;ctx.fillStyle='#ffcc65';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.shadowBlur=0}
 else{let [a,b]=unit(sub(S,real[i]));disc(ctx,x,y,r,[a,b*C,-b*B],i===1?[79,180,255]:V?[255,220,163]:[223,232,245])}
 ctx.font='bold 19px sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#091426';ctx.fillStyle='white';let label=names[i===2?id:i];let tx=x,ty=y+r+22
 if(!F&&i===1){ty=y+6;ctx.font='bold 16px sans-serif'}
 if(!F&&!V&&i===0){tx=x+65;ty=y+6}
 if(!F&&i===2){tx=x+Math.sign(x-ox||1)*53;ty=y+6}
 ctx.strokeText(label,tx,ty);ctx.fillText(label,tx,ty);ctx.lineWidth=1}
 if(!F){
 ctx.beginPath();ctx.arc(...screen[2],27*Math.sqrt(scale),0,2*pi)
 ctx.strokeStyle='#8de7dc';ctx.lineWidth=2;ctx.stroke();ctx.lineWidth=1
 }
 if(clash){$('result').textContent='天体を離してください';return}
 drawTime(S,E,P)
 let {k,d,light}=phase(S,E,P),ratio=V&&!F?Math.asin(.00004045/d)/Math.asin(.00004045/.277):1
 disc(eye,150,150,132*ratio,light,V?[255,220,163]:[223,232,245])
 $('result').innerHTML='明るく見える面積の割合<br><b>'+(100*k).toFixed(1)+' %</b>'+(V&&!F?'<p>見かけの直径（最接近時比）<br><b>'+(ratio*100).toFixed(1)+' %</b></p>地球から '+d.toFixed(3)+' AU':'')
 $('note').textContent=F?'自由配置では距離の尺度が決まらないため、直径を固定しています。':V?'地球に近いときと遠いとき、明るい部分と直径はどう変わる？':'新月は 0°、満月は 180°。上弦と下弦で光る側を比べよう。'
}
function stop(){
 clearSensor()
 $('lens').hidden=true;token++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;cards={}
}
function fail(msg){stop();AR=false;draw();$('status').textContent=msg+' 通常3Dで続けられます。'}
async function start(device){
 stop();AR=true;selfie=front;enableSensor();draw();let key=token
 $('status').textContent='カメラの許可を待っています。使用を許可してください。'
 if(!navigator.mediaDevices?.getUserMedia)return fail('カメラが利用できません。HTTPSで開いてください。')
 try{
 let s=await navigator.mediaDevices.getUserMedia({video:typeof device==="string"?{deviceId:{exact:device}}:{facingMode:{ideal:front?'user':'environment'}},audio:false})
 if(key!==token){s.getTracks().forEach(t=>t.stop());return}
 stream=s;video.srcObject=s;await video.play();if(key!==token)return
 let track=s.getVideoTracks()[0],actual=track.getSettings().facingMode
 if(actual&&selfie!==(actual==="user")){selfie=!selfie;if(heading!==null)heading=(heading+180)%360;correction=null}
 navigator.mediaDevices.enumerateDevices?.().then(list=>{
 if(key!==token)return
 let options=list.filter(d=>d.kind==='videoinput')
 $('lens').replaceChildren(...options.map((d,i)=>new Option(d.label||'カメラ '+(i+1),d.deviceId,false,d.deviceId===track.getSettings().deviceId)))
 $('lens').hidden=options.length<2
 }).catch(()=>{})
 track.onended=()=>{if(key===token)fail('カメラが停止しました。')}
 scan.width=600;scan.height=400
 function frame(now){
 if(key!==token)return
 if(now-last>95){
 last=now;let w=video.videoWidth,h=video.videoHeight,z=Math.max(600/w,400/h)
 cam.drawImage(video,(600-w*z)/2,(400-h*z)/2,w*z,h*z)
 cards=markers?detect(cam.getImageData(0,0,600,400).data,600,400):{};draw()
 $('status').textContent=$('status').textContent.replace(/^(イン|アウト)カメラ/,actual==='user'?'インカメラ':actual==='environment'?'アウトカメラ':'カメラ')
 if(typeof device!=="string"&&actual!==(front?'user':'environment'))$('status').textContent+='（'+(front?'イン':'アウト')+'を希望・切替未確認）'
 }requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
 }catch(e){if(key===token)fail(e.name==='NotAllowedError'?'カメラが許可されていません。サイトの設定で許可してから再試行してください。':'カメラを開始できません。他のアプリの使用状況を確認してください。')}
}
$('lens').onchange=e=>start(e.target.value)
$('moon').onclick=()=>{V=false;draw()};$('venus').onclick=()=>{V=true;draw()}
$('free').onclick=()=>{F=true;draw()};$('orbit').onclick=()=>{F=false;draw()}
$('normal').onclick=()=>{stop();AR=false;draw()};$('ar').onclick=()=>cameraMode(false);$('tracked').onclick=()=>cameraMode(true);$('flip').onclick=()=>{front=!front;start()}
$('angle').onchange=()=>{$('angle').value=Math.max(0,Math.min(360,Math.round(+$('angle').value)));draw()}
$('tilt').oninput=draw;$('reset').onclick=reset
function cameraMode(useCards){
 markers=useCards;cards={}
 if(AR&&stream){draw();return}
 start()
}
function pointer(e){let r=$('sky').getBoundingClientRect();return [(e.clientX-r.left)*900/r.width,(e.clientY-r.top)*600/r.height]}
const sky=$('sky')
function hit(p){
 if(F)return AR&&markers?-1:screen.findIndex(q=>len(sub(q,p))<45)
 if(!orbitView)return -1
 const {ox,oy,C,r}=orbitView
 return len(sub(screen[2],p))<45||Math.abs(Math.hypot(p[0]-ox,(p[1]-oy)/C)-r)<24?2:-1
}
function move(p){
 let [x,y]=p
 if(F){
 if(AR&&markers)return
 points[drag]=[Math.max(-400,Math.min(400,x-450)),Math.max(-230,Math.min(250,300-y))]
 }else{
 if(!orbitView)return
 const {ox,oy,C}=orbitView
 if(Math.hypot(x-ox,y-oy)<12)return
 $('angle').value=(Math.round(Math.atan2((oy-y)/C,x-ox)/rad)+(V?450:270))%360
 }
 draw()
}
sky.onpointerdown=e=>{
 if(active!==null||e.button!==0)return
 const p=pointer(e);drag=hit(p)
 if(drag<0)return
 active=e.pointerId;sky.setPointerCapture(active);sky.style.cursor='grabbing'
 if(!F&&len(sub(screen[2],p))>30)move(p)
}
sky.onpointermove=e=>{
 if(active===null){sky.style.cursor=hit(pointer(e))>=0?'grab':'default';return}
 if(e.pointerId===active)move(pointer(e))
}
sky.onpointerup=sky.onpointercancel=sky.onlostpointercapture=e=>{
 if(e.pointerId===active){active=null;drag=-1;sky.style.cursor='default'}
}
window.addEventListener('pagehide',()=>{stop();AR=false;draw()})
setupLight()
reset()

function skyTime(S,E,P){
 const [x,y]=unit(sub(S,E)),[u,v]=unit(sub(P,E))
 const offset=Math.atan2(x*v-y*u,x*u+y*v)*12/pi
 return {offset,high:(12+offset+24)%24}
}
function clockText(t){
 const m=Math.round((t+24)*60)%1440
 return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}
function drawTime(S,E,P){
 const {offset,high}=skyTime(S,E,P)
 $('times').hidden=false
 if(!F){
 const [x,y]=screen[1], [px,py]=screen[2]
 const labels=['正午','夕方','真夜中','明け方']
 const times=[12,18,0,6]
 ctx.save();ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
 ;[[0,-44],[-73,0],[0,46],[73,0]].forEach(([u,v],i)=>{
 let X=x+u,Y=y+v
 if(Math.abs(px-X)<59&&Math.abs(py-Y)<40){if(u===0)X+=px>=x?-70:70;else Y+=py>=y?-42:42}
 const active=V&&Math.abs(offset)>.03&&Math.abs(offset)<6?times[i]===(offset>0?18:6):Math.abs((times[i]-high+36)%24-12)<3
 ctx.lineWidth=6;ctx.strokeStyle='#081324';ctx.fillStyle=active?'#ffda77':'#dbeaff'
 ctx.strokeText(labels[i],X,Y);ctx.fillText(labels[i],X,Y)
 })
 ctx.restore()
 }
 $('hours').textContent='昇る '+clockText(high-6)+'　南中 '+clockText(high)+'　沈む '+clockText(high+6)
 $('when').textContent=Math.abs(offset)<.03?(V?'金星':'月')+'は太陽と同じ方向にあり、見えにくい位置です。':V&&Math.abs(offset)<6?(offset>0?'宵の明星 ｜ 日没後、西の空に残ります。':'明けの明星 ｜ 日の出前、東の空に昇ります。'):V?'':'月が最も高くなるのは、'+['真夜中','明け方','正午','夕方'][Math.round(high/6)%4]+'ごろです。'
}
