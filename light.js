// Camera optical axis projected onto the horizontal plane (Z-X'-Y'' rotation).
function bearing(a,b,g,selfie){
 if(![a,b,g].every(Number.isFinite))return null
 const r=Math.PI/180,A=a*r,B=b*r,G=g*r
 const east=-Math.cos(A)*Math.sin(G)-Math.sin(A)*Math.sin(B)*Math.cos(G)
 const north=-Math.sin(A)*Math.sin(G)+Math.cos(A)*Math.sin(B)*Math.cos(G)
 if(Math.hypot(east,north)<.16)return null
 return (Math.atan2(east,north)/r+(selfie?540:360))%360
}
function shade(deg){
 const day=-Math.cos(deg*Math.PI/180)
 return {dark:.39*(1-day),warm:.26*Math.pow(1-day*day,3)}
}
let yaw=null,origin=null,relativeSource=null,byHour=true
let listening=false,automatic=false,heading=null,absolute=false,correction=null,selfie=false,manual=null,warning='',watch=0
function clearSensor(){
 yaw=origin=relativeSource=null
 listening=false;automatic=false;heading=null;absolute=false;correction=null;warning=''
 clearTimeout(watch)
 window.removeEventListener('deviceorientationabsolute',sense)
 window.removeEventListener('deviceorientation',sense)
}
function sense(e){
 const fixed=e.absolute===true||e.type==='deviceorientationabsolute'
 if(!listening||!Number.isFinite(e.alpha))return
 if(relativeSource===false&&fixed)return
 const previous=yaw===null?180:(yaw-origin+540)%360
 const projected=bearing(e.alpha,e.beta,e.gamma,false)
 yaw=projected??(360-e.alpha)%360
 if(origin===null||relativeSource!==fixed)origin=yaw+180-previous
 relativeSource=fixed
 absolute=fixed
 heading=yaw
 clearTimeout(watch);warning=''
}
async function enableSensor(){
 clearSensor();listening=true;automatic=true;manual=null;warning='方位を確認中…'
 try{
 const api=window.DeviceOrientationEvent
 if(api?.requestPermission&&await api.requestPermission()!=='granted')throw Error()
 if(!listening)return
 window.addEventListener('deviceorientationabsolute',sense)
 window.addEventListener('deviceorientation',sense)
 watch=setTimeout(()=>{warning='方位を取得できません。下の時刻を選んでください。'},3500)
 }catch{warning='方位の利用が許可されていません。時刻を選んでください。'}
}
function paintSky(){
 const direct=automatic&&heading!==null
 const deg=AR&&byHour?+$("hour").value*15:direct?(viewHeading()+(correction??0)+360)%360:manual
 const i=deg===null?-1:Math.round(deg/90)%4
 const label=['真夜中','明け方','正午','夕方'][i]
 $('lightInfo').textContent=AR&&byHour?'観察時刻に連動':(automatic&&warning)||(direct?(correction===null?'方位 ':'基準から換算 ')+Math.round(deg)%360+'° ・ '+label:manual===null?'背景の明暗はオフです。':'手動 ・ '+label)
 $('calibrate').disabled=byHour||!automatic||heading===null
 $('autoLight').setAttribute('aria-pressed',automatic&&!byHour)
 for(let j=0;j<4;j++)$('time'+j).setAttribute('aria-pressed',!automatic&&i===j)
 if(i<0)return
 const {dark,warm}=shade(deg)
 ctx.fillStyle='rgba(4,12,38,'+dark+')';ctx.fillRect(0,0,900,600)
 ctx.fillStyle='rgba(255,139,55,'+warm+')';ctx.fillRect(0,0,900,600)
 if(!AR){ctx.fillStyle='rgba(85,169,228,'+(.66*(1-dark/.78))+')';ctx.fillRect(0,0,900,600)}
}
function setupLight(){
 $('autoLight').onclick=()=>{byHour=false;automatic=true;correction=null;draw()}
 $('calibrate').onclick=()=>{if(heading!==null){correction=180-viewHeading();warning='';draw()}}
 for(let i=0;i<4;i++)$('time'+i).onclick=()=>{byHour=false;automatic=false;manual=i*90;draw()}
 $('offLight').onclick=()=>{byHour=false;automatic=false;manual=null;draw()}
}

function compassText(angle){
 const d=Math.round(angle+360)%360
 return ['北','北東','東','南東','南','南西','西','北西'][Math.round(d/45)%8]+' '+d+'°'
}
function showCompass(){
 $('compass').hidden=!AR||(!preview&&!stream)
 if(!AR||(!preview&&!stream))return
 const facing=viewHeading()
 $('northArrow').style.display='inline-block'
 $('northArrow').style.transform='rotate('+(-facing)+'deg)'
 $('compassTitle').textContent=pan!==null||yaw===null?'模型の方位（手動）':'模型の方位（回転に連動）'
 $('direction').textContent=compassText(facing)
 $('opposite').textContent=yaw===null?'左右にドラッグ':pan!==null?'「回転に戻す」で連動':'開始時の正面が南'
}

function daylight(h){
 const distance=Math.abs(h-12)
 const u=Math.max(0,Math.min(1,(distance-3)/4.5))
 const night=u*u*(3-2*u)
 const warm=Math.exp(-((distance-6)**2)/1.5)
 const label=h<1||h>=23?'真夜中':h<5||h>=20?'夜':h<7?'明け方':h<11?'朝':h<13?'正午ごろ':h<16?'昼':h<18?'夕方':'日暮れ'
 return {night,warm,label}
}
function paintTime(simulated){
 const {night,warm}=daylight(+$('hour').value)
 if(simulated){
 ctx.fillStyle='rgba(82,169,232,'+(1-night)+')';ctx.fillRect(0,0,900,600)
 }else{
 ctx.fillStyle='rgba(5,12,38,'+(.83*night)+')';ctx.fillRect(0,0,900,600)
 }
 ctx.fillStyle='rgba(255,134,62,'+(.38*warm)+')';ctx.fillRect(0,0,900,600)
}
