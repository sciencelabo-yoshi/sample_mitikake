const names=['太陽','地球','月','金星'],codes=['1001011100101100','1110000110110100','1011001001011110','1101100011100011']
function black(i,x,y){return !x||!y||x===5||y===5||codes[i][4*y+x-5]==='1'}
function detect(data,w,h){
 const mask=new Uint8Array(w*h),queue=new Int32Array(w*h),found={}
 let lo=255,hi=0
 for(let p=0;p<w*h;p+=7){let v=data[p*4+1];lo=Math.min(lo,v);hi=Math.max(hi,v)}
 if(hi-lo<50)return found
 for(let p=0;p<w*h;p++)mask[p]=data[4*p+1]<(lo+hi)*.5?1:0
 for(let s=w;s<w*(h-1);s++){
 if(mask[s]!==1)continue
 let n=1;queue[0]=s;mask[s]=2
 for(let j=0;j<n;j++){
 let p=queue[j];for(let q of [p-1,p+1,p-w,p+w])if(mask[q]===1){queue[n++]=q;mask[q]=2}
 }
 if(n<350||n>w*h*.45)continue
 function extreme(score){let best=-Infinity,r
 for(let j=0;j<n;j++){let x=queue[j]%w,y=Math.floor(queue[j]/w),v=score(x,y);if(v>best){best=v;r=[x,y]}}return r}
 const far=([a,b])=>extreme((x,y)=>(x-a)**2+(y-b)**2)
 let A=far([s%w,Math.floor(s/w)]),C=far(A),cross=(x,y)=>(x-A[0])*(C[1]-A[1])-(y-A[1])*(C[0]-A[0]),B=extreme(cross),D=extreme((x,y)=>-cross(x,y))
 let area=(cross(...B)-cross(...D))/2
 if(area<520||n/area<.48||n/area>1.12)continue
 let [a,b]=A,[c,d]=B,[e,f]=C,[g,k]=D
 let X=a-c+e-g,Y=b-d+f-k,det=(c-e)*(k-f)-(g-e)*(d-f)
 if(!det)continue
 let u=(X*(k-f)-Y*(g-e))/det,v=((c-e)*Y-(d-f)*X)/det
 function at(x,y){let z=1+x*u+y*v;return [(a+x*(c-a+c*u)+y*(g-a+g*v))/z,(b+x*(d-b+d*u)+y*(k-b+k*v))/z]}
 let bits=[],bad=0
 for(let j=0;j<6;j++)for(let i=0;i<6;i++){
 let [x,y]=at((i+.5)/6,(j+.5)/6),t=+!!mask[Math.round(y)*w+Math.round(x)]
 if(i*j&&i<5&&j<5)bits.push(t);else bad+=1-t}
 if(bad>1)continue
 for(let r=0;r<4;r++){
 let id=codes.indexOf(bits.join(''))
 if(id>=0&&(!found[id]||found[id].area<area)){let [x,y]=at(.5,.5);found[id]={x,y,area}}
 bits=bits.map((_,i)=>bits[12-4*(i%4)+(i>>2)])}
 }
 return found
}
