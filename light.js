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
let listening=false,automatic=false,heading=null,absolute=false,correction=null,selfie=false,manual=null,warning='',watch=0
function clearSensor(){
 listening=false;automatic=false;heading=null;absolute=false;correction=null;warning=''
 clearTimeout(watch)
 window.removeEventListener('deviceorientationabsolute',sense)
 window.removeEventListener('deviceorientation',sense)
}
function sense(e){
 const fixed=e.absolute===true||e.type==='deviceorientationabsolute'
 if(!listening||absolute&&!fixed||!Number.isFinite(e.alpha))return
 if(fixed!==absolute)correction=null
 absolute=fixed
 heading=bearing(e.alpha,e.beta,e.gamma,selfie)
 clearTimeout(watch)
 warning=heading===null?'画面を立て、レンズを正面の壁に向けてください。':!fixed&&correction===null?'教室の正面を向いて「ここを正午に」を押してください。':''
}
async function enableSensor(){
 clearSensor();listening=true;automatic=true;manual=null;warning='方位を確認中…'
 try{
 const api=window.DeviceOrientationEvent
 if(api?.requestPermission&&await api.requestPermission(true)!=='granted')throw Error()
 if(!listening)return
 window.addEventListener('deviceorientationabsolute',sense)
 window.addEventListener('deviceorientation',sense)
 watch=setTimeout(()=>{warning='方位を取得できません。下の時刻を選んでください。'},3500)
 }catch{warning='方位の利用が許可されていません。時刻を選んでください。'}
}
function paintSky(){
 const direct=automatic&&heading!==null&&(absolute||correction!==null)
 const deg=direct?(heading+(correction??0)+360)%360:manual
 const i=deg===null?-1:Math.round(deg/90)%4
 const label=['真夜中','明け方','正午','夕方'][i]
 $('lightInfo').textContent=(automatic&&warning)||(direct?(correction===null?'方位 ':'基準から換算 ')+Math.round(deg)%360+'° ・ '+label:manual===null?'背景の明暗はオフです。':'手動 ・ '+label)
 $('calibrate').disabled=!automatic||heading===null
 $('autoLight').setAttribute('aria-pressed',automatic)
 for(let j=0;j<4;j++)$('time'+j).setAttribute('aria-pressed',!automatic&&i===j)
 if(i<0)return
 const {dark,warm}=shade(deg)
 ctx.fillStyle='rgba(4,12,38,'+dark+')';ctx.fillRect(0,0,900,600)
 ctx.fillStyle='rgba(255,139,55,'+warm+')';ctx.fillRect(0,0,900,600)
 if(!AR){ctx.fillStyle='rgba(85,169,228,'+(.66*(1-dark/.78))+')';ctx.fillRect(0,0,900,600)}
}
function setupLight(){
 $('autoLight').onclick=()=>enableSensor()
 $('calibrate').onclick=()=>{if(heading!==null){correction=180-heading;warning='';draw()}}
 for(let i=0;i<4;i++)$('time'+i).onclick=()=>{automatic=false;manual=i*90;draw()}
 $('offLight').onclick=()=>{automatic=false;manual=null;draw()}
}

function compassText(angle){
 const d=Math.round(angle+360)%360
 return ['北','北東','東','南東','南','南西','西','北西'][Math.round(d/45)%8]+' '+d+'°'
}
function showCompass(){
 $('compass').hidden=!AR||!stream
 if(!AR||!stream)return
 const valid=absolute&&heading!==null
 $('northArrow').style.display=valid?'inline-block':'none'
 $('opposite').textContent=''
 if(!valid){
 $('compassTitle').textContent='方位'
 $('direction').textContent=heading!==null?'相対角のみ':warning.includes('画面を立て')?'画面を立ててください':warning.includes('確認中')?'確認中…':'取得できません'
 return
 }
 // A person facing the display looks along the rear camera direction.
 const facing=(heading+(selfie?180:0))%360
 $('compassTitle').textContent='自分の正面（推定）'
 $('northArrow').style.transform='rotate('+(-facing)+'deg)'
 $('direction').textContent=compassText(facing)
 if(selfie)$('opposite').textContent='インカメラは'+compassText(heading)
}
