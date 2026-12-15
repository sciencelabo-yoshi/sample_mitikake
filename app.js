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
let V=false,F=false,AR=true,markers=false,front=false,stream,token=0,cards={},drag=-1,points,screen=[],last=0
function reset(){angles=[90,300];pan=null;origin=yaw;points=[[0,205],[0,-100],[-160,-10]];$('angle').value=angles[+V];$('tilt').value=30;draw()}
let preview=true,pan=null,panStart=0,dragOrigin=0,angles=[90,300]
let orbitView=null,active=null
function draw(){
 const tracking=AR&&markers
 showCompass()
 $('effects').hidden=true
 $('stamp').hidden=!AR
 if(!F)angles[+V]=+$('angle').value
 $('choices').style.display=V?'none':'flex'
 for(let i=0;i<5;i++)$('p'+i).setAttribute('aria-pressed',angles[0]%360===[0,36,90,180,270][i])
 $('center').textContent=preview?'南に戻す':'今の向きを南に'
 $('stamp').textContent=clockText(observationHour())+'　'+daylight(observationHour()).label
 $('observer').hidden=!AR
 $('free').hidden=$('orbit').hidden=AR
 $('miniPanel').hidden=!AR
 if(AR)drawMini()
 orbitView=null
 $('times').hidden=true
 $('autoLight').hidden=$('calibrate').hidden=!AR
 const t=+$('angle').value*rad,h=F||tracking?0:+$('tilt').value*rad,C=Math.cos(h),B=Math.sin(h),id=V?3:2,ids=F?[0,1,id]:[V?0:1]
 for(let [k,v] of Object.entries({moon:!V,venus:V,free:F,orbit:!F,preview:preview,normal:!AR,ar:AR&&!preview&&!markers,tracked:tracking}))$(k).setAttribute('aria-pressed',v)
 $('angles').style.display=F?'none':'';$('tilts').style.display=F||AR?'none':'';$('flip').hidden=!AR||preview
 $('td').value=$('tilt').value+'°'
 $('hint').textContent=tracking?'「'+ids.map(i=>names[i]).join('・')+'」カードを映します。':(F?'天体をドラッグして、位置を変えよう。':'光の輪が付いた天体をドラッグしよう。軌道をタップしても動きます。')
 if(AR)$('hint').textContent=(tracking?$('hint').textContent:'')+(preview?'空を左右にドラッグして方角を変えます。':'端末を持って右を向くと西、左を向くと東です。ドラッグでも見渡せます。')
 ctx.fillStyle='#081324';ctx.fillRect(0,0,900,600)
 for(let i=1;i<170;i++){ctx.fillStyle='#aacbee66';ctx.fillRect(i*377%900,i*i*17%599,i%3?1:2,2)}
 eye.clearRect(0,0,300,300);$('result').textContent='観察待ち';$('note').textContent=''
 let ox=450,oy=300,scale=1
 if(!AR)paintSky()
 if(AR){
 if(preview){$('status').textContent='';paintTime(true);drawObserver();return}
 if(!stream||!video.videoWidth)return
 ctx.drawImage(scan,0,0,900,600);paintTime(false)
 if(!tracking)$('status').textContent=(front?'イン':'アウト')+' ・ 地上から観察（カード不要）'
 else {
 let missing=ids.filter(i=>!cards[i])
 if(missing.length){$('status').textContent='未検出・追跡停止 ｜ '+missing.map(i=>names[i]).join('・')+'の黒枠全体を映してください。';return}
 $('status').textContent=(front?'イン':'アウト')+'カメラで追跡中'
 }
 drawObserver()
 return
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
 stop();preview=false;pan=null;AR=true;selfie=front;byHour=true;enableSensor();draw();let key=token
 $('status').textContent='カメラの許可を待っています。使用を許可してください。'
 if(!navigator.mediaDevices?.getUserMedia)return fail('カメラが利用できません。HTTPSで開いてください。')
 try{
 let s=await navigator.mediaDevices.getUserMedia({video:typeof device==="string"?{deviceId:{exact:device}}:{facingMode:{ideal:front?'user':'environment'}},audio:false})
 if(key!==token){s.getTracks().forEach(t=>t.stop());return}
 stream=s;video.srcObject=s;await video.play();if(key!==token)return
 origin=yaw;pan=null
 let track=s.getVideoTracks()[0],actual=track.getSettings().facingMode
 if(actual&&selfie!==(actual==="user")){selfie=!selfie;correction=null}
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
function selectBody(v){V=v;$('angle').value=angles[+V];draw()}
$('moon').onclick=()=>selectBody(false);$('venus').onclick=()=>selectBody(true)
$('free').onclick=()=>{F=true;draw()};$('orbit').onclick=()=>{F=false;draw()}
$('preview').onclick=()=>{stop();AR=true;preview=true;markers=false;F=false;pan=null;draw()}
$('normal').onclick=()=>{stop();preview=false;AR=false;draw()};$('ar').onclick=()=>cameraMode(false);$('tracked').onclick=()=>cameraMode(true);$('flip').onclick=()=>{front=!front;start()}
$('angle').onchange=()=>{$('angle').value=Math.max(0,Math.min(360,Math.round(+$('angle').value)));draw()}
$('tilt').oninput=draw;$('reset').onclick=reset
function cameraMode(useCards){
 F=false;markers=useCards;cards={};pan=null;origin=yaw;preview=false
 if(AR&&stream){draw();return}
 start()
}
function pointer(e){let r=$('sky').getBoundingClientRect();return [(e.clientX-r.left)*900/r.width,(e.clientY-r.top)*600/r.height]}
const sky=$('sky')
function hit(p){
 if(AR)return 3
 if(F)return AR&&markers?-1:screen.findIndex(q=>len(sub(q,p))<45)
 if(!orbitView)return -1
 const {ox,oy,C,r}=orbitView
 return len(sub(screen[2],p))<45||Math.abs(Math.hypot(p[0]-ox,(p[1]-oy)/C)-r)<24?2:-1
}
function move(p){
 let [x,y]=p
 if(AR){pan=panStart+(dragOrigin-x)*.14;draw();return}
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
 if(AR){panStart=pan??0;dragOrigin=p[0];return}
 if(!F&&len(sub(screen[2],p))>30)move(p)
}
sky.onpointermove=e=>{
 if(active===null){sky.style.cursor=hit(pointer(e))>=0?'grab':'default';return}
 if(e.pointerId===active)move(pointer(e))
}
sky.onpointerup=sky.onpointercancel=sky.onlostpointercapture=e=>{
 if(e.pointerId===active){active=null;drag=-1;sky.style.cursor='default'}
}
window.addEventListener('pagehide',()=>{stop();AR=preview;draw()})
$('center').onclick=()=>{origin=yaw;pan=null;draw()}
$('follow').onclick=()=>{pan=null;draw()}

for(let i=0;i<5;i++)$('p'+i).onclick=()=>{$('angle').value=[0,36,90,180,270][i];pan=null;draw()}
const mini=$('mini')
function positionBody(e){
 const box=mini.getBoundingClientRect(),x=(e.clientX-box.left)*600/box.width-300,y=((e.clientY-box.top)*400/box.height-(V?177:244))/.866
 if(Math.hypot(x,y)<24)return
 $('angle').value=(Math.round(Math.atan2(-y,x)/rad)+(V?450:270))%360
 draw()
}
mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);positionBody(e)}
mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))positionBody(e)}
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
 if(!F&&!AR){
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

function viewHeading(){
 return (((yaw===null?180:yaw-origin+180)+(pan??0))%360+360)%360
}
function observationHour(){
 const q=skyTime(...model(V,angles[+V]*rad))
 return V?(q.offset>=0?18.5:5.5):q.high
}
function horizontal(hour,high){
 const H=(hour-high)*15*rad,lat=35*rad
 return {az:(Math.atan2(-Math.sin(H),-Math.sin(lat)*Math.cos(H))/rad+360)%360,
 alt:Math.asin(Math.cos(lat)*Math.cos(H))/rad}
}
function drawObserver(){
 const hour=observationHour(),center=viewHeading()
 $('hourText').value=clockText(hour)
 const bodies=[false,true].map((v,i)=>{
 const coords=model(v,angles[i]*rad),q=phase(...coords)
 return {...horizontal(hour,skyTime(...coords).high),...q,coords,name:v?'金星':'月',ratio:v?Math.asin(.00004045/q.d)/Math.asin(.00004045/.277):1,color:v?[255,220,163]:[225,233,247]}
 })
 const sun={...horizontal(hour,12),name:'太陽'}
 const list=[sun,bodies[+V]],visible=[]
 for(const body of list){
 const delta=(body.az-center+540)%360-180
 if(body.alt<-.0001||Math.abs(delta)>64)continue
 if(body===bodies[1]&&(sun.alt> -3||body.alt<3))continue
 if(body===bodies[0]&&body.k<.02)continue
 const x=450+delta*7,y=535-body.alt*7
 visible.push(body.name)
 if(body===sun){
 ctx.save();ctx.shadowColor='#ffbf46';ctx.shadowBlur=26;ctx.fillStyle='#ffdb73';ctx.beginPath();ctx.arc(x,y,31,0,2*pi);ctx.fill();ctx.restore()
 }else{
 const da=(sun.az-body.az)*rad,s=sun.alt*rad,b=body.alt*rad
 const dx=Math.cos(s)*Math.sin(da),dy=Math.sin(s)*Math.cos(b)-Math.cos(s)*Math.sin(b)*Math.cos(da)
 const f=Math.abs(body.light[0])/(Math.hypot(dx,dy)||1)
 disc(ctx,x,y,(body===bodies[0]?46:40*body.ratio),[dx*f,dy*f,body.light[2]],body.color)
 }
 }
 const selected=bodies[+V]
 disc(eye,150,150,132*selected.ratio,selected.light,selected.color)
 $('result').innerHTML=selected.name+'の明るい面積 <b>'+(100*selected.k).toFixed(1)+'%</b>'+(V?'<br>見かけの直径（最接近時比） '+(100*selected.ratio).toFixed(1)+'%':'')
 drawTime(...selected.coords)
 const gap=(selected.az-center+540)%360-180
 const target=compassText(selected.az)
 const hidden=V?(sun.alt> -3||selected.alt<3):selected.k<.02
 const guide=hidden?(V?'太陽に近く、この時間には見えにくい位置です。':'新月のころは太陽と同じ方向にあり、月はほぼ見えません。'):Math.abs(gap)>64?(gap>0?'右':'左')+'を向くと'+selected.name+'が見えます。':selected.name+'は'+target+'、高度'+Math.round(selected.alt)+'°です。'
 $('scene').textContent=V?(hour>12?'日没後の空':'日の出前の空'):'月が南の空で最も高くなるころ'
 $('where').textContent=guide
 $('note').textContent=(V?'金星の位置に合わせて明け方か夕方を表示します。':'月の位置から南中時刻を自動で決めています。')+' 太陽は'+(sun.alt<-.01?'地平線の下です。':compassText(sun.az)+'、高度'+Math.round(sun.alt)+'°です。')
 if(!visible.length){
 ctx.save();ctx.font='bold 23px sans-serif';ctx.textAlign='center';ctx.fillStyle='#07172ddd';ctx.fillRect(72,255,756,68);ctx.fillStyle='white';ctx.fillText(guide,450,298,720);ctx.restore()
 }
}

function drawMini(){
 const c=$('mini').getContext('2d'),t=angles[+V]*rad
 const S=[300,V?177:36],E=[300,V?353:244],r=V?147:144,center=V?S:E
 const P=[300+(V?1:-1)*r*Math.sin(t),center[1]+(V?1:-1)*.866*r*Math.cos(t)]
 const real=model(V,t).map(([x,y])=>[y,-x])
 c.fillStyle='#081324';c.fillRect(0,0,600,400)
 c.strokeStyle='#65809c';c.lineWidth=2;c.setLineDash([7,6]);c.beginPath()
 c.ellipse(...center,r,r*.866,0,0,2*pi);c.stroke();c.setLineDash([])
 c.strokeStyle='#ffdd8866';c.beginPath();c.moveTo(...S);c.lineTo(...P);c.lineTo(...E);c.stroke()
 c.fillStyle='#ffcc65';c.beginPath();c.arc(...S,26,0,2*pi);c.fill()
 for(let i of [1,2]){
 const [a,b]=unit(sub(real[0],real[i]))
 disc(c,...(i===1?E:P),i===1?22:17,[a,b*.866,-b*.5],i===1?[79,180,255]:V?[255,220,163]:[223,232,245])
 }
 c.font='bold 25px sans-serif';c.fillStyle='#eef6ff';c.textAlign='left'
 c.fillText('太陽',S[0]+38,S[1]+8);c.fillText('地球',E[0]+34,E[1]+8)
 c.textAlign=P[0]>=300?'left':'right';c.fillText(V?'金星':'月',P[0]+(P[0]>=300?28:-28),P[1]+8)
}
