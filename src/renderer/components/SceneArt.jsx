import React from 'react'
function landscape(mode){
 let seed=341,rand=()=>((seed=seed*16807%2147483647)/2147483647),arc=mode===1
 const path=(d,c,more='')=>'<path d="'+d+'" fill="'+c+'" '+more+'/>'
 const line=(d,c,w=1,o=1)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" opacity="'+o+'"')
 const circle=(x,y,r,c,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" '+extra+'/>'
 if(mode===2){
 let s=''
 for(let i=0;i<60;i++){
 const r=9+i*9
 let d=''
 for(let j=0;j<=190;j++){
 const t=j*Math.PI/95,R=r*(1+.11*Math.cos(3*t+r/87)+.079*Math.sin(t*7)+.035*Math.sin(t*13+r/32))
 d+=(j?'L':'M')+(873+R*Math.cos(t)*1.62).toFixed(1)+' '+(72+R*Math.sin(t)).toFixed(1)
 }
 s+=line(d,'#68938a',i%5===0?1.3:.8,i%5===0?.52:.29)
 }
 s+=line('M480 145 Q560 87 634 117 T782 105 Q805 77 875 73','#155943',2)+'<g fill="#185947" stroke="#fff" stroke-width="3">'+circle(875,73,9,'#185947')+circle(670,126,5,'#185947')+'</g>'
 return s+line('M1060 45V112 M1033 78H1087 M1060 46L1051 85L1060 78L1069 85Z','#426a61')+circle(1060,78,21,'none','stroke="#426a61"')+'<text x="1055" y="38" fill="#426a61" font-size="12">С</text>'
 }
 const colors=arc?['#100f29','#382d79','#9660c6','#c891fa','#5a4698','#433380','#272050','#181338']:['#101d24','#6b6460','#efa666','#fff1bb','#916352','#5c4842','#26343a','#101d22']
 let s='<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+colors[0]+'"/><stop offset=".58" stop-color="'+colors[1]+'"/><stop offset="1" stop-color="'+colors[2]+'"/></linearGradient><radialGradient id="aura"><stop stop-color="'+colors[3]+'"/><stop offset="1" stop-color="'+colors[2]+'" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="180" fill="url(#sky)"/><ellipse cx="820" cy="106" rx="340" ry="176" fill="url(#aura)"/>'
 if(!arc){
 s+=circle(800,94,44,'#ffe0a2')
 for(let i=0;i<70;i++){
 let x=rand()*1150,y=25+rand()*95
 s+=path('M'+x+' '+y+'q38 -5 83 0l82 2z','#f8c995','opacity="'+(rand()*.16)+'"')
 }
 for(let i=0;i<9;i++)s+='<g transform="translate('+(670+rand()*110)+' '+(35+rand()*41)+') scale('+(rand()+.48)+')">'+path('M-7 -2Q-4 -3 0 1Q3 -3 7 -3L0 3Z','#29282d')+'</g>'
 }else{
 for(let i=0;i<360;i++)s+=circle(rand()*1200,rand()*175,rand()*1.25,'#eee4ff','opacity="'+rand()+'"')
 for(const r of [62,70,94,129])s+=circle(865,86,r,'none','stroke="#eadbff" opacity=".48" stroke-width=".8"')
 for(let i=0;i<72;i++)s+='<g transform="rotate('+i*5+' 865 86)">'+line('M865 17v'+(i%6?3:7),'#f4cbff',.8,.7)+'</g>'
 for(let i=0;i<8;i++)s+='<g transform="rotate('+i*45+' 865 86)">'+path('M865 7l4 9 -4 9 -4 -9Z','#ffdeee')+'</g>'
 s+=line('M568 52L635 32L684 88L737 57L819 79L865 31L939 76L1001 64L1073 17L1117 74','#cfcdfe',.8,.6)
 for(let [x,y] of [[568,52],[635,32],[684,88],[737,57],[1001,64],[1073,17],[1117,74]])s+='<g transform="translate('+x+' '+y+')">'+path('M0 -9L2 -2L8 0L2 2L0 9L-2 2L-8 0L-2 -2Z','#fff')+'</g>'
 }
 function ridge(layer){
 let d='M0 180',snow=''
 for(let x=0;x<=1200;x+=3){
 let y=110+layer*23+Math.sin(x*.017+layer*2)*16+Math.sin(x*.046+layer)*7+Math.cos(x*.117)*3+rand()*5-35*Math.abs(x-800)/390
 if(!arc)y-=Math.max(0,43-Math.abs(x-560-layer*37)*.66)+Math.max(0,38-Math.abs(x-1040-layer*34)*.6)
 d+='L'+x+' '+y.toFixed(1)
 if(rand()<.4)snow+=path('M'+x+' '+y+'l'+(rand()*10)+' 4 -29 '+(rand()*44)+'z','#ffdeae','opacity=".085"')
 }
 return path(d+'V180Z',colors[4+layer])+(!arc&&layer<2?snow:'')
 }
 s+=ridge(0)+ridge(1)
 if(!arc){
 let castle=path('M-94 141L-66 107L-51 96L-29 85L32 83L64 106L124 170Z','#1d252a')
 for(const [x,y,w] of [[-43,78,10],[34,64,13],[-23,48,13],[15,43,9],[-6,31,16],[-16,72,37],[51,88,9],[-61,95,9]]){
 castle+=path('M'+x+' '+y+'v'+(112-y)+'h'+w+'V'+y+'l2 -3h-'+(w+4)+'Z','#19232a')
 castle+=path('M'+(x-2)+' '+(y-3)+'l'+(w/2+2)+' -'+Math.min(w*1.65,26)+'l'+(w/2+2)+' '+Math.min(w*1.65,26)+'Z','#141c24')
 castle+=line('M'+(x+w/2)+' '+y+'v-'+(Math.min(w*1.65,26)+10),'#20242a')
 castle+=line('M'+x+' '+y+'v'+(106-y),'#bb8155',1,.8)
 for(let a=3;a<w-1;a+=5)for(let b=y+5;b<100;b+=9)if(rand()>.36)castle+=path('M'+(x+a)+' '+b+'h1.7v4h-1.7Z','#ffc47c')
 }
 s+='<g transform="translate(908 9)">'+castle+'</g>'
 }else{
 for(const [x,y,k,a] of [[865,86,1,7],[786,98,.39,-15],[939,70,.46,24],[969,114,.25,17]]){
 s+='<g transform="translate('+x+' '+y+') rotate('+a+') scale('+k+')" stroke="#e6c6ff" stroke-width="1">'+path('M0 -61L29 -9L0 58L-29 -9Z','#7736c9')+path('M0 -61L-12 -7L0 58L-29 -9Z','#bf85ff')+path('M0 -61L13 -10L0 58L-12 -7Z','#e7c7ff')+path('M-12 -7L13 -10L0 58Z','#8340e5')+path('M13 -10L29 -9L0 58Z','#452488')+'</g>'
 }
 }
 s+=ridge(2)
 if(!arc) for(let i=0;i<260;i++){
 let x=rand()*1200,h=(10+rand()*39)*(Math.min(1,Math.abs(x-800)/170)+.25),y=185-Math.min(63,Math.abs(x-800)/6)*rand()
 s+='<g transform="translate('+x+' '+y+') scale('+h/50+')">'+path('M0 -50l-5 18 3 -2 -7 15 4 -2 -7 21h24l-7 -21 4 2 -7 -15 3 2Z',colors[7])+'</g>'
 }
 return s
}
const images=[0,1,2].map(landscape)
export default React.memo(function Scene({mode}){return <svg aria-hidden="true" className="scene-art" viewBox="0 0 1200 180" preserveAspectRatio="xMaxYMid slice" dangerouslySetInnerHTML={{__html:images[mode]}}/>})
