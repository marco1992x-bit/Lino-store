/* Lino Story — original coloring mega-pack (124 pages, 8 sections).
   Ported feature set from the main Lino store coloring pack: detailed
   story-inspired line scenes (not photo traces, not bare geometric shapes),
   touch coloring in the studio, save as image/PDF, and download one page,
   a whole section, or the full pack as print-ready A4 PDF.
   All art is hand-authored vector line work generated locally — no network,
   no tracking, no child data, no API keys. */
(function () {
  'use strict';
  var INK = '#17121f';
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function P(d,w){return '<path d="'+d+'" fill="#fff" stroke="'+INK+'" stroke-width="'+(w||7)+'" stroke-linejoin="round" stroke-linecap="round"/>';}
  function L(d,w){return '<path d="'+d+'" fill="none" stroke="'+INK+'" stroke-width="'+(w||6)+'" stroke-linejoin="round" stroke-linecap="round"/>';}
  function C(cx,cy,r,w){return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#fff" stroke="'+INK+'" stroke-width="'+(w||7)+'"/>';}
  function E(cx,cy,rx,ry,w){return '<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="#fff" stroke="'+INK+'" stroke-width="'+(w||7)+'"/>';}
  function R(x,y,w,h,r,sw){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(r||18)+'" fill="#fff" stroke="'+INK+'" stroke-width="'+(sw||7)+'"/>';}
  function T(x,y,txt,size,anchor,fill){return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="900" text-anchor="'+(anchor||'middle')+'" fill="'+(fill||INK)+'" font-family="Arial, sans-serif">'+esc(txt)+'</text>';}
  function star(cx,cy,r){var d='';for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,rad=i%2?r*.45:r;d+=(i?'L':'M')+(cx+Math.cos(a)*rad).toFixed(1)+' '+(cy+Math.sin(a)*rad).toFixed(1);}return P(d+'Z',6);}
  function heart(cx,cy,s){return P('M'+cx+' '+(cy+s*.85)+'C'+(cx-s*1.15)+' '+(cy+s*.1)+' '+(cx-s*.95)+' '+(cy-s*.95)+' '+(cx-s*.42)+' '+(cy-s*.95)+'C'+(cx-s*.12)+' '+(cy-s*.95)+' '+cx+' '+(cy-s*.62)+' '+cx+' '+(cy-s*.35)+'C'+cx+' '+(cy-s*.62)+' '+(cx+s*.12)+' '+(cy-s*.95)+' '+(cx+s*.42)+' '+(cy-s*.95)+'C'+(cx+s*.95)+' '+(cy-s*.95)+' '+(cx+s*1.15)+' '+(cy+s*.1)+' '+cx+' '+(cy+s*.85)+'Z',6);}
  function flower(x,y,s){var o='';for(var i=0;i<6;i++){var a=i*Math.PI/3;o+=C(x+Math.cos(a)*s,y+Math.sin(a)*s,s*.72,5);}return o+C(x,y,s*.55,5)+L('M'+x+' '+(y+s*1.4)+'C'+(x-8)+' '+(y+s*2.6)+' '+(x+10)+' '+(y+s*3.4)+' '+x+' '+(y+s*4.6),5)+P('M'+x+' '+(y+s*3.2)+'Q'+(x-s*1.5)+' '+(y+s*2.7)+' '+(x-s*1.7)+' '+(y+s*3.9)+'Q'+(x-s*.7)+' '+(y+s*4.1)+' '+x+' '+(y+s*3.2)+'Z',5);}
  function cloud(x,y,s,face){var o=P('M'+(x-90*s)+' '+(y+28*s)+'a42 '+(42*s)+' 0 0 1 18 '+(-62*s)+'a58 '+(58*s)+' 0 0 1 104 '+(-20*s)+'a46 '+(46*s)+' 0 0 1 62 '+(38*s)+'a34 '+(34*s)+' 0 0 1 -20 '+(44*s)+'Z',6);
    if(face)o+=C(x-28*s,y,5*s,4)+C(x+28*s,y,5*s,4)+L('M'+(x-24*s)+' '+(y+18*s)+'Q'+x+' '+(y+34*s)+' '+(x+24*s)+' '+(y+18*s),5)+C(x-52*s,y+16*s,11*s,4)+C(x+52*s,y+16*s,11*s,4);return o;}
  function sun(x,y,r){var o=C(x,y,r,7);for(var i=0;i<12;i++){var a=i*Math.PI/6;o+=L('M'+(x+Math.cos(a)*(r+16))+' '+(y+Math.sin(a)*(r+16))+'L'+(x+Math.cos(a)*(r+48))+' '+(y+Math.sin(a)*(r+48)),7);}
    return o+C(x-r*.34,y-r*.12,6,5)+C(x+r*.34,y-r*.12,6,5)+L('M'+(x-r*.36)+' '+(y+r*.28)+'Q'+x+' '+(y+r*.58)+' '+(x+r*.36)+' '+(y+r*.28),6)+C(x-r*.58,y+r*.24,r*.16,4)+C(x+r*.58,y+r*.24,r*.16,4);}
  function moon(x,y,r){return P('M'+(x+r*.75)+' '+(y-r)+'A'+r+' '+r+' 0 1 0 '+(x+r*.75)+' '+(y+r)+'A'+(r*.78)+' '+(r*.78)+' 0 1 1 '+(x+r*.75)+' '+(y-r)+'Z',7)+C(x-r*.28,y-r*.18,6,5)+L('M'+(x-r*.52)+' '+(y+r*.3)+'Q'+(x-r*.25)+' '+(y+r*.5)+' '+(x+r*.02)+' '+(y+r*.3),6)+star(x+r*.85,y-r*.55,26)+star(x+r*1.15,y+r*.25,19);}
  function tree(x,y,s){return P('M'+(x-24*s)+' '+y+'L'+(x-14*s)+' '+(y-150*s)+'L'+(x+14*s)+' '+(y-150*s)+'L'+(x+24*s)+' '+y+'Z',6)+L('M'+x+' '+(y-70*s)+'Q'+(x-55*s)+' '+(y-105*s)+' '+(x-78*s)+' '+(y-150*s),6)+L('M'+x+' '+(y-95*s)+'Q'+(x+52*s)+' '+(y-125*s)+' '+(x+72*s)+' '+(y-168*s),6)
    +C(x,y-235*s,92*s,7)+C(x-82*s,y-185*s,62*s,7)+C(x+82*s,y-185*s,62*s,7)+C(x-38*s,y-250*s,13*s,5)+C(x+42*s,y-218*s,13*s,5)+C(x+8*s,y-168*s,13*s,5)+L('M'+(x-55*s)+' '+(y-275*s)+'Q'+x+' '+(y-305*s)+' '+(x+58*s)+' '+(y-272*s),5);}
  function fence(y){var o='';for(var x=55;x<880;x+=82){o+=P('M'+x+' '+y+'L'+x+' '+(y-78)+'L'+(x+22)+' '+(y-102)+'L'+(x+44)+' '+(y-78)+'L'+(x+44)+' '+y+'Z',5);}return o+L('M35 '+(y-58)+'H865M35 '+(y-24)+'H865',6);}
  function backdrop(seed,night){
    var o='<rect width="900" height="1273" fill="#fff"/>';
    o+= night? moon(735,175,82) : sun(140,175,72);
    o+=cloud(620,150,1,true)+cloud(330,255,.72,true);
    o+=star(90,390,24)+star(815,360,28)+star(760,520,20)+heart(105,545,28);
    if(seed%3===0)o+=P('M120 470A330 330 0 0 1 780 470L700 470A250 250 0 0 0 200 470Z',6)+P('M200 470A250 250 0 0 1 700 470L625 470A175 175 0 0 0 275 470Z',6);
    o+=P('M0 1010Q220 905 455 985T900 965V1273H0Z',7)+P('M0 1115Q260 1035 520 1100T900 1085V1273H0Z',7);
    o+=fence(1045);
    o+=flower(95,1085,24)+flower(800,1095,27)+flower(690,1160,20)+flower(205,1170,21);
    o+=tree(105,1015,.82)+tree(805,1025,.72);
    for(var i=0;i<14;i++){var x=55+((seed*97+i*61)%790),y=1120+((seed*53+i*37)%105);o+=L('M'+x+' '+y+'q5 -26 14 -34M'+(x+16)+' '+y+'q-2 -24 -12 -34',4);}
    return o;
  }
  function frame(title,sub,inner,seed,night){
    return '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1273" viewBox="0 0 900 1273">'
      +backdrop(seed||1,night)
      +R(34,34,832,1205,42,8)+R(56,56,788,1161,34,4)
      +inner
      +R(170,1160,560,72,36,6)+T(450,1208,title,40)
      +(sub?T(450,1145,sub,30):'')
      +T(450,95,'لينو ستوري',30)
      +'</svg>';
  }
  /* Lino: center-parted dark hair, fur hood, segmented puffer jacket with
     zipper+pockets, big lashed eyes, open smile, rosy cheeks, boots. */
  function lino(x,y,s,prop){
    var o='<g transform="translate('+x+' '+y+') scale('+s+')">';
    o+=P('M-118 -215Q-150 40 -92 150L92 150Q150 40 118 -215Q60 -285 0 -285Q-60 -285 -118 -215Z',8); /* hair back */
    o+=P('M-92 -190Q-125 -40 -88 118Q-55 88 -58 -30Q-60 -140 -34 -205Z',6)+P('M92 -190Q125 -40 88 118Q55 88 58 -30Q60 -140 34 -205Z',6);
    for(var i=0;i<7;i++){var a=Math.PI*(0.08+i*0.14);o+=C(Math.cos(a)*112,-205+Math.sin(a)*42,27,6);} /* fur hood */
    o+=E(0,-175,88,98,8); /* face */
    o+=P('M-88 -205Q-45 -268 0 -262Q-8 -225 -30 -198Q-62 -218 -88 -205Z',6)+P('M88 -205Q45 -268 0 -262Q8 -225 30 -198Q62 -218 88 -205Z',6);
    o+=L('M0 -262Q2 -238 0 -222',5);
    o+=E(-36,-178,17,23,6)+E(36,-178,17,23,6)+C(-36,-172,7,5)+C(36,-172,7,5)+C(-30,-186,4,3)+C(42,-186,4,3);
    o+=L('M-56 -196l-16 -10M-50 -205l-12 -15M56 -196l16 -10M50 -205l12 -15',5);
    o+=L('M-58 -218Q-36 -230 -15 -218M15 -218Q36 -230 58 -218',6);
    o+=L('M0 -160Q7 -148 0 -140',5);
    o+=P('M-30 -122Q0 -92 30 -122Q22 -88 0 -86Q-22 -88 -30 -122Z',6)+L('M-18 -104Q0 -94 18 -104',5);
    o+=C(-62,-128,17,5)+C(62,-128,17,5);
    o+=P('M-105 -55Q-150 70 -128 190L128 190Q150 70 105 -55Q55 -82 0 -82Q-55 -82 -105 -55Z',8); /* jacket */
    o+=L('M-132 5Q0 38 132 5M-138 78Q0 112 138 78M-134 148Q0 180 134 148',6);
    o+=L('M0 -80V190',7);for(var z=-58;z<180;z+=24)o+=L('M-11 '+z+'H11',5);
    o+=R(-112,105,58,52,14,6)+R(54,105,58,52,14,6)+L('M-112 122H-54M54 122H112',5);
    o+=P('M-105 -38Q-190 15 -205 -85Q-215 -125 -178 -132Q-145 -138 -138 -95Q-128 -35 -82 8Z',8); /* raised arm */
    o+=C(-188,-128,27,7)+L('M-205 -145l-14 -24M-188 -152l-4 -30M-170 -146l10 -27',6);
    o+=P('M105 -38Q180 35 168 128Q162 168 126 158Q96 148 96 105Q96 40 78 5Z',8)+C(150,150,26,7);
    o+=P('M-82 190L-70 335L-18 335L-8 205Z',8)+P('M82 190L70 335L18 335L8 205Z',8);
    o+=L('M-76 255H-16M16 255H76',6);
    o+=P('M-78 335H-8L8 382Q10 405 -22 405H-92Q-112 405 -104 378Z',8)+P('M8 335H78L104 378Q112 405 92 405H22Q-10 405 -8 382Z',8);
    o+=L('M-88 372H2M-2 372H88',6);
    if(prop==='book')o+=P('M92 92Q150 62 205 92V205Q150 176 92 205Z',7)+P('M205 92Q258 62 310 92V205Q258 176 205 205Z',7)+L('M205 92V205M115 115Q155 95 188 112M222 112Q255 95 292 115M115 145Q155 125 188 142M222 142Q255 125 292 145',5)+star(205,158,20);
    if(prop==='star')o+=star(-205,-205,58)+L('M-178 -132L-198 -160',7);
    if(prop==='balloon')o+=E(255,-210,82,105,7)+P('M232 -108H278L255 -70Z',6)+L('M255 -70Q215 10 168 128',6)+heart(255,-215,42);
    if(prop==='kite')o+=P('M255 -330L350 -215L255 -95L160 -215Z',7)+L('M255 -330V-95M160 -215H350',6)+L('M255 -95Q215 -10 168 128',6)+star(255,-215,34);
    if(prop==='flower')o+=flower(190,30,34);
    if(prop==='cat')o+=animal('cat',215,300,.62);
    if(prop==='rabbit')o+=animal('rabbit',220,295,.62);
    return o+'</g>';
  }
  function person(x,y,s,kind){
    var o='<g transform="translate('+x+' '+y+') scale('+s+')">';
    o+=P('M-78 -150Q-95 30 -60 95L60 95Q95 30 78 -150Q40 -205 0 -205Q-40 -205 -78 -150Z',7);
    o+=E(0,-132,66,74,7)+E(-25,-138,12,17,5)+E(25,-138,12,17,5)+C(-25,-132,5,4)+C(25,-132,5,4);
    o+=L('M-22 -92Q0 -72 22 -92',6)+C(-45,-98,13,4)+C(45,-98,13,4);
    if(kind==='doctor')o+=P('M-70 -190Q0 -238 70 -190L62 -158Q0 -188 -62 -158Z',7)+C(0,-196,17,6)+L('M0 -208V-184M-12 -196H12',6);
    else if(kind==='chef')o+=C(-38,-205,34,7)+C(0,-228,42,7)+C(38,-205,34,7)+R(-62,-190,124,42,12,7);
    else if(kind==='fire')o+=P('M-88 -168Q0 -245 88 -168L105 -140H-105Z',7)+R(-24,-205,48,42,12,6);
    else if(kind==='astro')o+=C(0,-132,96,8)+P('M-70 -205Q0 -245 70 -205',6);
    else if(kind==='engineer'||kind==='builder')o+=P('M-76 -168A76 62 0 0 1 76 -168L92 -140H-92Z',7)+L('M-40 -205Q0 -222 40 -205',6);
    else if(kind==='pilot'||kind==='police')o+=P('M-72 -178Q0 -228 72 -178L78 -148Q0 -176 -78 -148Z',7)+C(0,-190,15,6)+star(0,-190,10);
    else o+=P('M-68 -185Q0 -235 68 -185Q35 -205 0 -202Q-35 -205 -68 -185Z',7);
    o+=P('M-88 -35Q-120 80 -100 175L100 175Q120 80 88 -35Q45 -60 0 -60Q-45 -60 -88 -35Z',8);
    o+=L('M0 -58V175M-104 35Q0 62 104 35M-104 105Q0 132 104 105',6);
    o+=P('M-88 -15Q-165 35 -150 120Q-142 152 -112 140Q-88 128 -86 78Z',7)+C(-132,132,24,7);
    o+=P('M88 -15Q165 35 150 120Q142 152 112 140Q88 128 86 78Z',7)+C(132,132,24,7);
    o+=P('M-68 175L-58 315L-14 315L-6 190Z',7)+P('M68 175L58 315L14 315L6 190Z',7);
    o+=P('M-66 315H-6L8 355Q8 375 -24 375H-82Q-98 375 -90 350Z',7)+P('M6 315H66L90 350Q98 375 82 375H24Q-8 375 -8 355Z',7);
    if(kind==='doctor')o+=L('M-38 -45Q-55 45 0 62Q55 45 38 -45',7)+C(0,82,24,7)+C(0,82,10,5)+R(42,18,42,58,10,6)+L('M63 32V62M48 47H78',6);
    if(kind==='teacher')o+=R(120,-120,190,150,14,7)+L('M145 -75H285M145 -35H255',6)+T(215,-88,'أ ب ج',42)+L('M132 132L190 55',8);
    if(kind==='artist')o+=P('M130 150L215 -95L300 150Z',7)+R(145,-80,140,150,12,7)+sun(185,-25,28)+P('M150 55Q205 5 280 55L280 70H150Z',6)+C(-145,95,42,7)+C(-160,82,11,5)+C(-132,78,11,5)+C(-145,108,11,5);
    if(kind==='farmer')o+=L('M150 150L215 -60',9)+L('M185 -95L245 -35M215 -115L275 -55M245 -135L300 -75',7)+flower(-150,55,30);
    if(kind==='baker')o+=E(205,95,82,48,7)+L('M155 72Q180 92 205 72Q230 92 255 72',6)+C(-140,90,38,7)+heart(-140,90,22);
    if(kind==='pilot')o+=P('M110 80Q230 20 330 70Q250 105 150 125Z',7)+P('M205 55L255 -35L300 -30L275 62Z',7)+C(275,72,17,6)+C(225,82,15,6);
    if(kind==='astro')o+=star(205,-95,42)+C(275,35,58,7)+P('M235 70Q275 35 318 68Q285 105 240 92Z',6)+R(-58,15,116,78,18,7)+C(-28,48,13,5)+C(12,48,13,5)+R(-38,68,76,14,7,5);
    if(kind==='fire')o+=P('M125 145Q215 95 300 130L285 175Q205 145 140 185Z',7)+L('M285 130Q345 95 365 35M300 150Q360 135 385 80M270 170Q335 180 375 140',7)+P('M-150 40Q-185 -45 -140 -105Q-125 -55 -105 -80Q-82 -25 -112 40Q-132 68 -150 40Z',7);
    if(kind==='police')o+=star(-45,28,24)+R(38,8,52,66,12,6)+L('M132 132L205 45',10)+C(215,35,20,6);
    if(kind==='engineer')o+=R(125,-55,185,145,12,7)+C(185,5,38,6)+L('M245 -30L295 55M245 55L295 -30',6)+L('M132 132L180 70',8);
    return o+'</g>';
  }
  function animal(kind,x,y,s){
    var o='<g transform="translate('+x+' '+y+') scale('+s+')">';
    function eyes(dx,dy){return E(-dx,dy,13,18,5)+E(dx,dy,13,18,5)+C(-dx,dy+5,5,4)+C(dx,dy+5,5,4)+L('M'+(-dx-18)+' '+(dy-24)+'Q'+(-dx)+' '+(dy-34)+' '+(-dx+18)+' '+(dy-24)+'M'+(dx-18)+' '+(dy-24)+'Q'+dx+' '+(dy-34)+' '+(dx+18)+' '+(dy-24),5);}
    function legs(){return P('M-105 105L-95 205H-48L-38 118Z',7)+P('M48 118L58 205H105L98 105Z',7)+L('M-100 178H-42M52 178H102',6);}
    if(kind==='lion'){for(var i=0;i<14;i++){var a=i*Math.PI/7;o+=C(Math.cos(a)*128,-105+Math.sin(a)*128,42,7);}o+=C(0,-105,112,8)+eyes(38,-125)+P('M-24 -78Q0 -98 24 -78Q18 -52 0 -50Q-18 -52 -24 -78Z',6)+L('M0 -52V-34M0 -34Q-28 -12 -52 -30M0 -34Q28 -12 52 -30',6)+C(-68,-62,17,5)+C(68,-62,17,5)+E(0,88,118,105,8)+E(0,105,66,72,6)+legs()+L('M112 70Q190 35 178 -55',8)+C(178,-72,28,7);}
    else if(kind==='elephant'){o+=E(0,75,145,118,8)+C(-105,-72,92,8)+C(105,-72,92,8)+C(-105,-72,52,6)+C(105,-72,52,6)+C(0,-82,96,8)+eyes(36,-105)+P('M-28 -42Q-38 70 18 128Q48 158 78 132Q48 112 38 62Q30 -5 28 -42Z',8)+L('M-18 18Q18 38 42 18M-8 68Q22 86 48 68',6)+P('M-58 -18Q-105 28 -128 8Q-88 -8 -66 -42Z',7)+P('M58 -18Q105 28 128 8Q88 -8 66 -42Z',7)+legs()+L('M-140 55Q-190 105 -165 175',8);}
    else if(kind==='giraffe'){o+=P('M-45 -35L-25 -245L48 -245L62 -25Z',8)+E(8,-275,72,58,8)+C(-42,-330,24,7)+C(58,-330,24,7)+L('M-25 -300V-350M42 -300V-350',8)+C(-25,-362,17,6)+C(42,-362,17,6)+eyes(30,-282)+E(8,-238,34,24,6)+C(-4,-242,6,4)+C(22,-242,6,4)+C(8,-165,30,6)+C(-12,-82,36,6)+C(28,-118,24,6)+E(0,88,132,102,8)+C(-58,58,34,6)+C(48,105,42,6)+C(82,35,26,6)+legs()+L('M128 55Q190 95 172 178',8)+C(172,192,24,7);}
    else if(kind==='zebra'||kind==='horse'){o+=E(0,82,145,102,8)+P('M72 20Q105 -105 168 -165L225 -118Q180 -55 150 42Z',8)+P('M168 -165Q245 -190 268 -118Q275 -72 225 -58L160 -78Z',8)+C(205,-132,9,5)+C(248,-92,8,4)+P('M150 -178Q105 -105 92 -5Q125 -35 142 -95Q158 -150 178 -185Z',7);
      if(kind==='zebra')o+=L('M-95 8Q-70 82 -92 158M-38 -8Q-15 82 -35 178M28 -8Q50 82 32 178M88 8Q108 78 92 152M118 -55Q145 -18 138 35',9);
      else o+=star(0,75,42)+L('M-70 25Q0 55 70 25',6);
      o+=legs()+L('M-140 45Q-205 110 -180 205',10)+L('M-180 205Q-150 160 -142 95',7);}
    else if(kind==='rabbit'){o+=E(-58,-285,42,128,8)+E(58,-285,42,128,8)+E(-58,-285,20,92,6)+E(58,-285,20,92,6)+C(0,-105,105,8)+eyes(38,-128)+P('M-18 -88Q0 -104 18 -88Q12 -66 0 -64Q-12 -66 -18 -88Z',6)+R(-24,-58,48,42,10,6)+L('M0 -58V-16',6)+C(-68,-70,17,5)+C(68,-70,17,5)+E(0,88,105,108,8)+E(0,108,58,72,6)+E(-92,198,62,30,7)+E(92,198,62,30,7)+C(122,78,38,7);}
    else if(kind==='cat'||kind==='dog'||kind==='bear'||kind==='panda'||kind==='fox'||kind==='monkey'){
      if(kind==='cat'||kind==='fox')o+=P('M-92 -168L-118 -268L-28 -205Z',8)+P('M92 -168L118 -268L28 -205Z',8)+P('M-88 -195L-98 -238L-55 -205Z',6)+P('M88 -195L98 -238L55 -205Z',6);
      if(kind==='dog')o+=E(-108,-118,42,92,8)+E(108,-118,42,92,8);
      if(kind==='bear'||kind==='panda'||kind==='monkey')o+=C(-88,-190,46,8)+C(88,-190,46,8)+C(-88,-190,24,6)+C(88,-190,24,6);
      o+=C(0,-105,112,8);
      if(kind==='panda')o+=E(-42,-128,30,40,6)+E(42,-128,30,40,6);
      if(kind==='monkey')o+=E(0,-72,72,58,7)+C(-112,-105,34,7)+C(112,-105,34,7);
      if(kind==='fox')o+=P('M-112 -82Q0 28 112 -82Q72 8 0 18Q-72 8 -112 -82Z',7);
      o+=eyes(40,-132)+E(0,-78,30,22,6)+C(0,-84,10,5)+L('M0 -62V-42M0 -42Q-30 -20 -55 -38M0 -42Q30 -20 55 -38',6)+C(-72,-68,16,5)+C(72,-68,16,5);
      if(kind==='cat')o+=L('M-105 -72H-168M-100 -48L-160 -30M105 -72H168M100 -48L160 -30',5);
      o+=E(0,90,112,104,8)+E(0,110,62,70,6)+legs();
      o+= kind==='fox'?P('M105 95Q215 65 205 -45Q255 75 150 150Q118 168 105 95Z',8):L('M108 72Q185 35 178 -48',9);
      if(kind==='monkey')o+=L('M108 80Q205 120 188 205',9)+C(188,218,24,7);
    }
    else if(kind==='owl'){o+=E(0,-25,132,190,8)+P('M-105 -175L-72 -112L-28 -168Z',7)+P('M105 -175L72 -112L28 -168Z',7)+C(-48,-105,43,7)+C(48,-105,43,7)+C(-48,-105,17,6)+C(48,-105,17,6)+C(-42,-112,5,4)+C(54,-112,5,4)+P('M-24 -58L24 -58L0 -18Z',7)+E(0,72,76,92,7)+L('M-55 25Q0 55 55 25M-62 72Q0 102 62 72M-48 120Q0 148 48 120',6)+P('M-125 -55Q-185 55 -118 145Q-92 62 -88 -25Z',7)+P('M125 -55Q185 55 118 145Q92 62 88 -25Z',7)+L('M-55 205H-25M-40 205V228M25 205H55M40 205V228',7);}
    else if(kind==='penguin'){o+=E(0,-15,128,205,8)+E(0,35,82,145,7)+eyes(38,-128)+P('M-28 -88L28 -88L0 -48Z',7)+C(-68,-82,16,5)+C(68,-82,16,5)+P('M-122 -45Q-190 55 -135 145Q-105 58 -92 -5Z',7)+P('M122 -45Q190 55 135 145Q105 58 92 -5Z',7)+L('M-55 45Q0 75 55 45',6)+E(-58,205,58,26,7)+E(58,205,58,26,7)+heart(0,105,36);}
    else if(kind==='turtle'){o+=E(-25,55,155,112,8)+L('M-145 10Q-25 -55 105 8M-155 72Q-25 125 105 72M-82 -38Q-62 55 -82 148M28 -45Q48 55 28 158',6)+C(155,-18,58,8)+eyes(0,0).replace(/-0/g,'0')+C(145,-38,8,5)+L('M145 8Q168 24 190 6',6)+C(185,2,13,5)+E(-112,172,55,34,7)+E(72,172,55,34,7)+star(-28,55,42);}
    else if(kind==='fish'){o+=P('M-185 0Q-70 -145 95 -105Q205 -72 225 0Q205 72 95 105Q-70 145 -185 0Z',8)+P('M-185 0L-285 -105Q-255 0 -285 105Z',8)+C(128,-35,24,7)+C(128,-35,9,5)+L('M178 28Q205 48 225 22',6)+P('M-35 -105Q25 -185 92 -118Q35 -82 -35 -105Z',7)+P('M-15 92Q45 165 105 98Q45 68 -15 92Z',7)+L('M55 -88Q25 0 55 88M-25 -105Q-55 0 -25 105M-105 -82Q-132 0 -105 82',6)+C(-62,28,22,6)+C(8,-28,18,6)+C(72,38,15,6);}
    else if(kind==='butterfly'){o+=E(-118,-92,105,82,8)+E(118,-92,105,82,8)+E(-105,72,88,72,8)+E(105,72,88,72,8)+C(-128,-102,34,6)+C(128,-102,34,6)+C(-105,72,26,6)+C(105,72,26,6)+E(0,0,34,145,8)+C(0,-168,42,8)+eyes(0,0)+C(-14,-176,7,5)+C(14,-176,7,5)+L('M-14 -145Q0 -128 14 -145',6)+L('M-18 -205Q-72 -268 -112 -245M18 -205Q72 -268 112 -245',7)+C(-118,-248,15,6)+C(118,-248,15,6)+L('M-28 -55H28M-30 0H30M-28 58H28',6);}
    else if(kind==='bee'){o+=E(-82,-128,82,48,7)+E(82,-128,82,48,7)+E(0,0,112,145,8)+L('M-105 -58Q0 -28 105 -58M-112 18Q0 48 112 18M-88 92Q0 120 88 92',10)+eyes(38,-88)+L('M-28 -42Q0 -22 28 -42',6)+C(-65,-52,15,5)+C(65,-52,15,5)+L('M-28 -138Q-58 -195 -92 -188M28 -138Q58 -195 92 -188',7)+C(-98,-190,14,6)+C(98,-190,14,6)+P('M0 145L-24 205L24 205Z',7);}
    else if(kind==='frog'){o+=C(-72,-142,48,8)+C(72,-142,48,8)+C(-72,-142,22,7)+C(72,-142,22,7)+C(-72,-142,8,5)+C(72,-142,8,5)+E(0,-35,145,112,8)+L('M-82 -28Q0 42 82 -28',7)+C(-98,-5,20,5)+C(98,-5,20,5)+E(0,105,105,88,8)+E(0,118,58,62,6)+E(-128,185,68,34,7)+E(128,185,68,34,7)+L('M-155 172l-28 -18M155 172l28 -18',6);}
    else if(kind==='duck'||kind==='chicken'){o+=E(0,72,132,98,8)+C(92,-72,72,8)+P('M148 -82Q225 -68 218 -32Q175 -8 142 -38Z',8)+C(105,-92,11,5)+C(68,-48,16,5)+P('M-48 -5Q35 -55 82 18Q25 82 -62 55Q-82 22 -48 -5Z',7)+L('M-25 18Q25 -18 62 18',6)+P('M-125 35Q-205 -25 -218 -105Q-145 -72 -105 -5Z',7)+L('M-35 165V218M45 165V218',8)+L('M-62 218H-8M18 218H72',7);
      if(kind==='chicken')o+=C(55,-142,28,7)+C(92,-158,34,7)+C(128,-140,28,7)+P('M72 -18Q58 28 82 48Q105 25 92 -18Z',7);}
    else if(kind==='camel'){o+=E(0,82,150,98,8)+C(-55,-18,58,8)+C(48,-28,66,8)+P('M105 25Q145 -105 205 -155L255 -105Q205 -45 168 55Z',8)+P('M205 -155Q275 -178 292 -118Q292 -78 242 -72L188 -92Z',8)+C(232,-132,9,5)+C(268,-98,8,4)+legs()+L('M-145 55Q-198 112 -175 192',8)+R(-72,18,132,72,18,7)+L('M-72 45H60',6);}
    else if(kind==='sheep'){for(var j=0;j<12;j++){var aa=j*Math.PI/6;o+=C(Math.cos(aa)*105,45+Math.sin(aa)*78,48,7);}o+=E(0,48,125,92,8)+E(128,-28,58,72,8)+E(82,-78,38,22,7)+E(172,-78,38,22,7)+eyes(0,0)+C(112,-48,8,5)+C(148,-48,8,5)+L('M112 -5Q130 12 148 -5',6)+legs();}
    else {o+=E(0,80,125,105,8)+C(0,-95,102,8)+eyes(38,-118)+E(0,-72,34,26,6)+L('M0 -48Q-28 -28 -52 -42M0 -48Q28 -28 52 -42',6)+legs();}
    return o+'</g>';
  }
  function objectIcon(kind,x,y,s){
    var o='<g transform="translate('+x+' '+y+') scale('+s+')">';
    if(['lion','duck','fox','camel','horse','sheep','dog','wolf','giraffe','fish','sun','falcon','frog','owl','butterfly','moon','book','lemon','banana','star','flower','apple','cat','elephant','rabbit','turtle','bee','penguin','bear','panda','monkey','zebra'].indexOf(kind)>=0){
      if(kind==='sun')return o+sun(0,0,105)+'</g>';
      if(kind==='moon')return o+moon(0,0,105)+'</g>';
      if(kind==='star')return o+star(0,0,125)+heart(0,10,42)+'</g>';
      if(kind==='flower')return o+flower(0,-85,62)+'</g>';
      if(kind==='apple')return o+P('M0 -72Q-95 -145 -150 -45Q-185 75 -72 145Q-28 168 0 138Q28 168 72 145Q185 75 150 -45Q95 -145 0 -72Z',8)+L('M0 -72Q8 -135 48 -168',8)+P('M48 -168Q125 -195 150 -125Q92 -92 48 -168Z',7)+C(-62,8,24,6)+'</g>';
      if(kind==='lemon')return o+E(0,0,150,102,8)+C(-150,0,28,7)+C(150,0,28,7)+L('M-105 -45Q0 0 105 -45M-105 45Q0 0 105 45',6)+P('M25 -92Q95 -145 135 -88Q78 -58 25 -92Z',7)+'</g>';
      if(kind==='banana')return o+P('M-145 -105Q-105 95 105 128Q185 132 205 82Q55 92 -58 -28Q-112 -88 -105 -145Z',8)+L('M-92 -82Q-48 55 118 92',6)+'</g>';
      if(kind==='book')return o+P('M0 -125Q-82 -165 -165 -125V128Q-82 92 0 132Z',8)+P('M0 -125Q82 -165 165 -125V128Q82 92 0 132Z',8)+L('M0 -125V132M-132 -82Q-68 -112 -28 -88M28 -88Q68 -112 132 -82M-132 -28Q-68 -58 -28 -34M28 -34Q68 -58 132 -28',6)+star(0,58,34)+'</g>';
      if(kind==='wolf')kind='dog'; if(kind==='falcon')kind='owl';
      return o+animal(kind,0,20,.92)+'</g>';
    }
    if(kind==='plane')o+=P('M-210 45Q-80 -25 150 -42Q235 -38 238 8Q235 52 145 62Q-65 82 -210 45Z',8)+P('M-25 -32L55 -155L118 -148L72 -28Z',7)+P('M-155 28L-225 -62L-168 -72L-98 18Z',7)+C(165,8,22,6)+C(105,12,19,6)+C(48,16,19,6)+C(-12,20,19,6);
    else if(kind==='cloud')o+=cloud(0,0,1.7,true)+star(-150,105,28)+star(155,92,24);
    else if(kind==='grapes'){o+=L('M0 -145Q18 -195 62 -218',8)+P('M62 -218Q145 -228 152 -155Q88 -132 62 -218Z',7);[[-72,-72],[0,-82],[72,-72],[-105,8],[-35,0],[38,0],[105,8],[-68,82],[2,88],[72,82],[0,158]].forEach(function(p){o+=C(p[0],p[1],43,7);});}
    else if(kind==='pomegranate')o+=C(0,28,132,8)+P('M-42 -92L-58 -148L-12 -122L12 -158L34 -118L68 -142L52 -88Z',7)+C(-48,-18,24,6)+C(28,-38,24,6)+C(62,42,24,6)+C(-28,72,24,6)+C(-78,52,20,6);
    else if(kind==='gift')o+=R(-125,-28,250,175,18,8)+R(-148,-92,296,72,18,8)+L('M0 -92V147',8)+E(-58,-128,58,36,7)+E(58,-128,58,36,7)+star(0,58,38);
    else if(kind==='jasmine')o+=flower(-70,-55,48)+flower(78,18,42)+flower(-15,105,38);
    else if(kind==='hand')o+=P('M-72 150V-35Q-72 -78 -38 -78Q-8 -78 -8 -35V-118Q-8 -158 24 -158Q55 -158 55 -118V-82Q72 -112 98 -92Q122 -72 102 -28L72 72Q58 150 -15 158Q-72 158 -72 150Z',8)+L('M-38 -35V55M24 -82V55',6)+heart(18,92,34);
    else if(kind==='antelope')o+=animal('deer',0,20,.92);
    else o+=star(0,0,110)+heart(0,5,45);
    return o+'</g>';
  }
  function scenePage(title,sub,inner,seed,night){return frame(title,sub,inner,seed,night);}

  var SECTIONS=[
    {id:'lino',name:'لينو وأصحابها',count:10},
    {id:'animals',name:'حيوانات لطيفة',count:20},
    {id:'arabic',name:'حروف عربية',count:28},
    {id:'english',name:'حروف إنجليزية',count:26},
    {id:'numbers',name:'أرقام وعدّ',count:10},
    {id:'professions',name:'مهن جميلة',count:10},
    {id:'world',name:'العالم حولنا',count:12},
    {id:'activities',name:'أنشطة ومتاهات',count:8}
  ];
  var pages=[];
  function add(section,title,desc,level,svg){pages.push({id:'pack-'+(pages.length+1),section:section,title:title,desc:desc,level:level,svg:svg});}

  var linoScenes=[
    ['لينو وكتاب الحكايات','book','لينو تفتح كتابًا تخرج منه النجوم'],
    ['لينو وبذرة النجمة','star','لينو تزرع بذرة نجمة مضيئة'],
    ['لينو والبالون الوردي','balloon','لينو تمسك بالون قلب كبير'],
    ['لينو والطائرة الورقية','kite','لينو تطيّر طائرة ورقية ملونة'],
    ['لينو ووردة الحديقة','flower','لينو تسقي وردة كبيرة مبتسمة'],
    ['لينو والقط الصغير','cat','لينو تلعب مع قطها الصغير'],
    ['لينو والأرنبة رورو','rabbit','لينو ورورو في الحديقة'],
    ['لينو تقرأ قبل النوم','book','لينو تقرأ تحت الهلال والنجوم'],
    ['لينو في مكتبة القصص','book','لينو بين رفوف كتب ملونة'],
    ['لينو وكل الأصدقاء','star','لينو تحتفل مع أصدقاء القصص']
  ];
  linoScenes.forEach(function(sc,i){
    var extra='';
    if(i===7)extra=cloud(210,430,.9,true)+star(700,430,34)+heart(720,600,36);
    if(i===8)extra=R(105,330,150,430,18,7)+R(645,330,150,430,18,7)+[0,1,2].map(function(r){return L('M120 '+(455+r*120)+'H240M660 '+(455+r*120)+'H780',7)+R(135,365+r*120,28,82,8,5)+R(175,365+r*120,28,82,8,5)+R(680,365+r*120,28,82,8,5)+R(720,365+r*120,28,82,8,5);}).join('');
    if(i===9)extra=animal('rabbit',180,790,.55)+animal('cat',725,790,.55)+animal('owl',725,430,.5)+animal('turtle',175,455,.5);
    add('lino',sc[0],sc[2],i<4?1:(i<8?2:3),scenePage(sc[0],'لوّن لينو بألوانك الجميلة',extra+lino(450,650,1.08,sc[1]),i+2,i===7));
  });

  var animals=[['lion','الأسد ملك الغابة'],['elephant','الفيل اللطيف'],['giraffe','الزرافة الطويلة'],['zebra','الحمار الوحشي المخطط'],['rabbit','الأرنبة رورو'],['cat','القط المشمش'],['dog','الكلب الوفي'],['bear','الدب العسلي'],['panda','الباندا الظريفة'],['fox','الثعلب الذكي'],['monkey','القرد المرح'],['owl','البومة الحكيمة'],['penguin','البطريق الصغير'],['turtle','السلحفاة الصبورة'],['fish','السمكة الذهبية'],['butterfly','الفراشة الملونة'],['bee','النحلة النشيطة'],['frog','الضفدع القافز'],['duck','البطة الصفراء'],['horse','الحصان الجميل']];
  animals.forEach(function(a,i){
    var extra='';
    if(a[0]==='fish')extra=C(180,420,28,6)+C(250,340,20,6)+C(720,390,24,6)+P('M120 900Q160 760 120 650Q190 760 165 900Z',6)+P('M760 900Q720 745 770 635Q825 760 800 900Z',6)+star(705,610,30);
    if(a[0]==='penguin')extra=P('M95 900Q300 790 520 875T850 850V980H95Z',7)+star(180,430,28)+heart(725,455,32);
    if(a[0]==='bee'||a[0]==='butterfly')extra=flower(150,760,42)+flower(755,780,46)+flower(690,920,34);
    if(a[0]==='owl')extra=L('M120 875Q450 790 790 875',14)+C(190,500,24,6)+C(720,500,24,6);
    add('animals',a[1],'حيوان لطيف من عالم القصص ينتظر ألوانك',i<7?1:(i<14?2:3),scenePage(a[1],'من قسم حيوانات لطيفة',extra+animal(a[0],450,665,1.12),i+12,a[0]==='owl'));
  });

  var arabic=[['أ','أسد','lion'],['ب','بطة','duck'],['ت','تفاح','apple'],['ث','ثعلب','fox'],['ج','جمل','camel'],['ح','حصان','horse'],['خ','خروف','sheep'],['د','دجاجة','chicken'],['ذ','ذئب','wolf'],['ر','رمان','pomegranate'],['ز','زرافة','giraffe'],['س','سمكة','fish'],['ش','شمس','sun'],['ص','صقر','falcon'],['ض','ضفدع','frog'],['ط','طائرة','plane'],['ظ','ظبي','antelope'],['ع','عنب','grapes'],['غ','غيمة','cloud'],['ف','فراشة','butterfly'],['ق','قمر','moon'],['ك','كتاب','book'],['ل','ليمون','lemon'],['م','موزة','banana'],['ن','نجمة','star'],['هـ','هدية','gift'],['و','وردة','flower'],['ي','ياسمين','jasmine']];
  arabic.forEach(function(it,i){
    var inner='<text x="300" y="650" font-size="430" font-weight="900" text-anchor="middle" fill="#fff" stroke="'+INK+'" stroke-width="7" font-family="Arial, sans-serif">'+esc(it[0])+'</text>'
      +objectIcon(it[2],650,520,.92)
      +R(150,790,600,92,46,7)+T(450,855,it[0]+'  •  '+it[1],58)
      +L('M150 955H750M150 1045H750',5)
      +[0,1,2,3,4].map(function(k){return '<text x="'+(660-k*105)+'" y="1035" font-size="82" font-weight="900" text-anchor="middle" fill="none" stroke="#9a8fb0" stroke-width="2" stroke-dasharray="7 8" font-family="Arial, sans-serif">'+esc(it[0])+'</text>';}).join('')
      +star(150,300,30)+heart(760,285,30);
    add('arabic','حرف '+it[0]+' — '+it[1],'لوّن الحرف والصورة وتتبّع الحرف',1,scenePage('حرف '+it[0],'لوّن وتتبّع',inner,i+32,false));
  });

  var english=[['A','Apple','apple'],['B','Butterfly','butterfly'],['C','Cat','cat'],['D','Duck','duck'],['E','Elephant','elephant'],['F','Fish','fish'],['G','Grapes','grapes'],['H','Horse','horse'],['I','Ice cream','gift'],['J','Jasmine','jasmine'],['K','Kite','star'],['L','Lion','lion'],['M','Moon','moon'],['N','Nest','owl'],['O','Owl','owl'],['P','Penguin','penguin'],['Q','Queen','star'],['R','Rabbit','rabbit'],['S','Sun','sun'],['T','Turtle','turtle'],['U','Umbrella','cloud'],['V','Violin','book'],['W','Whale','fish'],['X','Xylophone','star'],['Y','Yo-yo','heart'],['Z','Zebra','zebra']];
  english.forEach(function(it,i){
    var inner='<text x="285" y="650" font-size="400" font-weight="900" text-anchor="middle" fill="#fff" stroke="'+INK+'" stroke-width="7" font-family="Arial, sans-serif">'+it[0]+'</text>'
      +'<text x="285" y="790" font-size="150" font-weight="900" text-anchor="middle" fill="#fff" stroke="'+INK+'" stroke-width="5" font-family="Arial, sans-serif">'+it[0].toLowerCase()+'</text>'
      +objectIcon(it[2]==='heart'?'star':it[2],650,520,.92)
      +R(150,850,600,92,46,7)+T(450,915,it[0]+' is for '+it[1],54)
      +L('M150 985H750M150 1075H750',5)
      +[0,1,2,3,4].map(function(k){return '<text x="'+(240+k*105)+'" y="1065" font-size="82" font-weight="900" text-anchor="middle" fill="none" stroke="#9a8fb0" stroke-width="2" stroke-dasharray="7 8" font-family="Arial, sans-serif">'+it[0]+'</text>';}).join('')
      +star(150,300,30)+heart(760,285,30);
    add('english','Letter '+it[0]+' — '+it[1],'Color the letter and picture, then trace',1,scenePage('Letter '+it[0],'Color and trace',inner,i+60,false));
  });

  var countKinds=['star','apple','flower','heart','fish','butterfly','balloon','book','duck','bee'];
  for(var n=1;n<=10;n++){
    var objs='';
    for(var k=0;k<n;k++){
      var cx=190+(k%5)*130, cy=k<5?700:885;
      if(countKinds[n-1]==='star')objs+=star(cx,cy,48);
      else if(countKinds[n-1]==='heart')objs+=heart(cx,cy,48);
      else if(countKinds[n-1]==='flower')objs+=flower(cx,cy-55,34);
      else objs+=objectIcon(countKinds[n-1]==='balloon'?'star':countKinds[n-1],cx,cy,.34);
    }
    var innerN='<text x="300" y="610" font-size="420" font-weight="900" text-anchor="middle" fill="#fff" stroke="'+INK+'" stroke-width="7" font-family="Arial, sans-serif">'+n+'</text>'
      +T(610,455,'عدّ ولوّن',58)+T(610,545,String(n).replace(/[0-9]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d];})+' من الأشياء الجميلة',42)
      +objs+star(140,300,28)+heart(765,300,30);
    add('numbers','رقم '+n+' — عدّ ولوّن','عدّ الأشياء ولوّن الرقم',1,scenePage('رقم '+n,'عدّ ولوّن',innerN,n+86,false));
  }

  var professions=[['doctor','الطبيبة الطيبة'],['teacher','المعلمة المحبوبة'],['farmer','المزارع النشيط'],['baker','الخبازة الماهرة'],['pilot','الطيارة الشجاعة'],['astro','رائدة الفضاء'],['fire','بطلة الإطفاء'],['police','الشرطية الصديقة'],['artist','الرسامة الصغيرة'],['engineer','المهندسة المبدعة']];
  professions.forEach(function(pr,i){
    add('professions',pr[1],'مهنة جميلة تساعد الناس كل يوم',2,scenePage(pr[1],'من قسم مهن جميلة',person(420,650,1.05,pr[0]),i+96,false));
  });

  function worldScene(kind){
    if(kind==='castle')return R(300,470,300,430,20,8)+R(185,560,130,340,18,8)+R(585,560,130,340,18,8)+P('M175 560L250 425L325 560Z',8)+P('M575 560L650 425L725 560Z',8)+P('M285 470L450 300L615 470Z',8)+L('M450 300V215',8)+P('M450 215H545L512 248L545 282H450Z',7)+P('M390 900V720Q450 655 510 720V900Z',8)+C(450,560,48,7)+R(228,650,48,82,24,6)+R(624,650,48,82,24,6)+star(450,560,28);
    if(kind==='lighthouse')return P('M385 900L425 430H505L545 900Z',8)+L('M405 610H525M395 745H535',8)+R(405,345,120,90,16,8)+C(465,390,34,7)+P('M385 345L465 255L545 345Z',8)+L('M505 365L735 285M505 420L735 500M425 365L195 285M425 420L195 500',6)+P('M95 945Q210 885 330 940T570 940T850 930V1010H95Z',7)+animal('fish',250,820,.55);
    if(kind==='train')return R(170,520,430,250,42,8)+R(600,590,165,180,32,8)+R(215,565,92,92,18,7)+R(335,565,92,92,18,7)+R(455,565,82,92,18,7)+C(265,825,58,8)+C(430,825,58,8)+C(670,825,58,8)+C(265,825,24,6)+C(430,825,24,6)+C(670,825,24,6)+L('M95 900H825M140 900l35 -45M300 900l35 -45M470 900l35 -45M650 900l35 -45',7)+cloud(250,400,.9,true)+cloud(620,350,.75,true)+star(450,640,34);
    if(kind==='rocket')return P('M450 230Q585 390 565 690Q520 790 450 800Q380 790 335 690Q315 390 450 230Z',8)+C(450,470,82,8)+C(450,470,48,7)+P('M345 650Q220 760 205 900Q300 875 365 790Z',8)+P('M555 650Q680 760 695 900Q600 875 535 790Z',8)+P('M390 800Q450 925 510 800Q475 850 450 850Q425 850 390 800Z',7)+star(205,390,36)+star(710,430,42)+moon(735,650,58)+heart(450,640,34);
    if(kind==='ship')return P('M170 760H740L665 905H255Z',8)+L('M450 760V330',9)+P('M465 350Q620 455 600 650H465Z',8)+P('M435 390Q305 485 320 650H435Z',8)+P('M450 330H555L520 368L555 405H450Z',7)+C(330,825,30,7)+C(450,825,30,7)+C(570,825,30,7)+P('M80 945Q190 885 310 940T550 940T830 930V1015H80Z',7)+animal('fish',250,700,.48);
    if(kind==='pyramids')return P('M450 330L735 900H165Z',8)+L('M450 330L450 900',7)+P('M690 560L855 900H545Z',8)+P('M120 650L300 900H35Z',8)+sun(735,360,58)+animal('camel',450,800,.62)+flower(180,940,30);
    if(kind==='treehouse')return tree(450,930,1.55)+R(300,430,300,235,24,8)+P('M275 445L450 310L625 445Z',8)+R(405,535,92,130,42,7)+C(345,520,34,7)+C(555,520,34,7)+L('M345 665V900M390 665V900',7)+[0,1,2,3].map(function(i){return L('M345 '+(715+i*52)+'H390',7);}).join('')+animal('owl',680,560,.55);
    if(kind==='library')return R(150,330,600,570,24,8)+[0,1,2].map(function(r){var o=L('M185 '+(505+r*150)+'H715',8);for(var i=0;i<7;i++)o+=R(205+i*72,390+r*150,48,112,10,6);return o;}).join('')+lino(450,830,.62,'book');
    if(kind==='beach')return sun(180,360,70)+P('M450 430L720 690Q450 590 180 690Z',8)+L('M450 430V900',9)+L('M450 430L330 645M450 430L575 645',6)+E(690,845,92,92,8)+L('M625 780Q690 845 755 780M625 910Q690 845 755 910',6)+animal('turtle',255,845,.68)+star(760,470,34);
    if(kind==='farm')return R(255,520,390,380,20,8)+P('M225 535L450 350L675 535Z',8)+R(390,690,120,210,16,8)+L('M390 690L510 900M510 690L390 900',7)+C(450,545,52,7)+animal('sheep',205,845,.58)+animal('duck',705,835,.58)+flower(150,650,34)+flower(770,650,34);
    if(kind==='city')return R(150,430,150,470,16,8)+R(330,330,190,570,16,8)+R(550,470,160,430,16,8)+[0,1,2,3].map(function(r){return R(185,490+r*95,34,48,8,5)+R(240,490+r*95,34,48,8,5)+R(375,405+r*105,42,58,8,5)+R(445,405+r*105,42,58,8,5)+R(590,535+r*90,34,46,8,5)+R(650,535+r*90,34,46,8,5);}).join('')+P('M330 330L425 245L520 330Z',8)+star(425,430,30)+tree(115,930,.65)+tree(790,930,.65);
    return P('M180 900Q240 520 450 430Q660 520 720 900Z',8)+C(450,650,105,8)+P('M345 900Q450 760 555 900Z',7)+flower(210,760,38)+flower(700,760,38)+animal('butterfly',680,430,.62)+heart(450,650,42);
  }
  var world=[['castle','قصر الحكايات'],['lighthouse','المنارة المضيئة'],['train','قطار القصص'],['rocket','صاروخ النجوم'],['ship','سفينة سندباد'],['pyramids','أهرامات مصر'],['treehouse','بيت الشجرة'],['library','مكتبة لينو'],['beach','يوم على الشاطئ'],['farm','مزرعة الأصدقاء'],['city','مدينة الألوان'],['garden','حديقة الكلمات']];
  world.forEach(function(w,i){add('world',w[1],'مكان جميل من العالم حولنا',i<6?2:3,scenePage(w[1],'من قسم العالم حولنا',worldScene(w[0]),i+106,w[0]==='rocket'));});

  function maze(seed){
    var n=9,cell=62,x0=171,y0=360,visited=[],stack=[[0,0]],walls=[];
    for(var y=0;y<n;y++){visited.push([]);for(var x=0;x<n;x++)visited[y].push(false);}
    visited[0][0]=true;
    var dirs=[[1,0],[-1,0],[0,1],[0,-1]],removed={};
    function key(a,b){return a[0]+','+a[1]+'>'+b[0]+','+b[1];}
    var rnd=seed*7919+13;function rand(){rnd=(rnd*9301+49297)%233280;return rnd/233280;}
    while(stack.length){var cur=stack[stack.length-1],opts=[];
      dirs.forEach(function(d){var nx=cur[0]+d[0],ny=cur[1]+d[1];if(nx>=0&&ny>=0&&nx<n&&ny<n&&!visited[ny][nx])opts.push([nx,ny]);});
      if(!opts.length){stack.pop();continue;}
      var nxt=opts[Math.floor(rand()*opts.length)];visited[nxt[1]][nxt[0]]=true;removed[key(cur,nxt)]=removed[key(nxt,cur)]=true;stack.push(nxt);}
    var o=R(x0-18,y0-18,n*cell+36,n*cell+36,24,8);
    for(var yy=0;yy<n;yy++)for(var xx=0;xx<n;xx++){
      var px=x0+xx*cell,py=y0+yy*cell;
      if(yy===0&&xx!==0)o+=L('M'+px+' '+py+'H'+(px+cell),7);
      if(xx===0)o+=L('M'+px+' '+py+'V'+(py+cell),7);
      if(!removed[key([xx,yy],[xx+1,yy])])o+=L('M'+(px+cell)+' '+py+'V'+(py+cell),7);
      if(yy<n-1&&!removed[key([xx,yy],[xx,yy+1])])o+=L('M'+px+' '+(py+cell)+'H'+(px+cell),7);
      if(yy===n-1&&xx!==n-1)o+=L('M'+px+' '+(py+cell)+'H'+(px+cell),7);
    }
    return o+lino(x0+28,y0-88,.34,'star')+star(x0+n*cell-28,y0+n*cell+72,42)+T(450,1015,'ساعد لينو توصل للنجمة',42);
  }
  var activities=[
    ['متاهة حديقة لينو',function(){return maze(3);}],
    ['متاهة مكتبة القصص',function(){return maze(11);}],
    ['متاهة جزيرة الكنز',function(){return maze(23);}],
    ['وصّل النقط واكتشف الصورة',function(){var pts=[];for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,r=i%2?150:330;pts.push([450+Math.cos(a)*r,650+Math.sin(a)*r]);}return pts.map(function(p,i){return C(p[0],p[1],30,6)+T(p[0],p[1]+11,String(i+1),34);}).join('')+heart(450,665,70)+T(450,1060,'وصّل الأرقام بالترتيب',44);}],
    ['لوّن حسب الرقم',function(){return sun(220,500,105)+cloud(620,470,1.25,true)+P('M150 900Q450 720 750 900V980H150Z',8)+flower(300,820,48)+flower(610,830,52)+[[1,'أصفر'],[2,'أزرق'],[3,'أخضر'],[4,'وردي']].map(function(it,i){return C(220+i*155,1065,42,6)+T(220+i*155,1078,String(it[0]),38)+T(220+i*155,1140,it[1],30);}).join('')+T(220,500,'1',52)+T(620,485,'2',52)+T(450,900,'3',52)+T(300,820,'4',40);}],
    ['أكمل النمط',function(){var o='';for(var r=0;r<3;r++)for(var i=0;i<5;i++){var x=190+i*130,y=470+r*190;if(i===4)o+=R(x-52,y-52,104,104,20,6)+T(x,y+18,'؟',58);else o+=(r===0?(i%2?heart(x,y,48):star(x,y,52)):r===1?(i%2?flower(x,y-45,34):C(x,y,48,7)):(i%2?moon(x,y,48):sun(x,y,42)));}return o+T(450,1085,'ارسم الشكل الناقص ولوّنه',44);}],
    ['عدّ النجوم ولوّنها',function(){var o='';for(var i=0;i<12;i++)o+=star(180+(i%4)*180,470+Math.floor(i/4)*190,62);return o+R(245,1010,410,92,46,7)+T(450,1072,'عدد النجوم = ؟',46);}],
    ['ابحث عن الحروف',function(){var letters='لينوقصصنجمةكتابشمسقمروردة'.split(''),o='';for(var r=0;r<5;r++)for(var c=0;c<5;c++){var x=210+c*120,y=455+r*115;o+=R(x-52,y-52,104,104,18,6)+T(x,y+24,letters[(r*5+c)%letters.length],58);}return o+T(450,1085,'دوّر على حروف: ل ي ن و',44);}]
  ];
  activities.forEach(function(act,i){add('activities',act[0],'نشاط ممتع ينمّي التركيز والذكاء',i<3?2:3,scenePage(act[0],'من قسم أنشطة ومتاهات',act[1](),i+118,false));});

  /* ---------- A4 PDF export (no library, no network) ---------- */
  function svgToJpeg(svg,quality){
    return new Promise(function(resolve,reject){
      var url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
      var img=new Image();
      img.onload=function(){
        var c=document.createElement('canvas');c.width=900;c.height=1273;
        var ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,900,1273);ctx.drawImage(img,0,0,900,1273);
        URL.revokeObjectURL(url);
        c.toBlob(function(b){if(!b){reject(new Error('pdf-image'));return;}b.arrayBuffer().then(function(buf){resolve(new Uint8Array(buf));});},'image/jpeg',quality||0.86);
      };
      img.onerror=function(){URL.revokeObjectURL(url);reject(new Error('svg-load'));};
      img.src=url;
    });
  }
  function buildPdf(jpegs){
    var enc=new TextEncoder(),parts=[],offsets=[],len=0;
    function push(x){var b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length;}
    function obj(n,body){offsets[n]=len;push(n+' 0 obj\n');if(typeof body==='function')body();else push(body);push('\nendobj\n');}
    push('%PDF-1.4\n');
    var pageIds=jpegs.map(function(_,i){return 4+i*3;});
    obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
    obj(2,'<< /Type /Pages /Kids ['+pageIds.map(function(id){return id+' 0 R';}).join(' ')+'] /Count '+jpegs.length+' >>');
    obj(3,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    jpegs.forEach(function(jpeg,i){
      var pageId=4+i*3,contentId=pageId+1,imageId=pageId+2;
      obj(pageId,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im'+i+' '+imageId+' 0 R >> >> /Contents '+contentId+' 0 R >>');
      var content='q 595.28 0 0 841.89 0 0 cm /Im'+i+' Do Q';
      obj(contentId,'<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream');
      obj(imageId,function(){push('<< /Type /XObject /Subtype /Image /Width 900 /Height 1273 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');push(jpeg);push('\nendstream');});
    });
    var xref=len,total=4+jpegs.length*3;
    push('xref\n0 '+total+'\n0000000000 65535 f \n');
    for(var n=1;n<total;n++)push(String(offsets[n]).padStart(10,'0')+' 00000 n \n');
    push('trailer\n<< /Size '+total+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');
    return new Blob(parts,{type:'application/pdf'});
  }
  function downloadBlob(blob,name){
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  }
  function downloadPdf(pagesToPrint,name,onProgress){
    var jpegs=[],i=0;
    function next(){
      if(i>=pagesToPrint.length){downloadBlob(buildPdf(jpegs),name);return Promise.resolve(jpegs.length);}
      if(onProgress)onProgress(i+1,pagesToPrint.length);
      return svgToJpeg(pagesToPrint[i].svg).then(function(j){jpegs.push(j);i++;return next();});
    }
    return next();
  }
  function canvasPdf(canvas,name){
    return new Promise(function(resolve){
      canvas.toBlob(function(b){b.arrayBuffer().then(function(buf){
        downloadBlob(buildPdf([new Uint8Array(buf)]),name);resolve();
      });},'image/jpeg',0.9);
    });
  }

  window.LINO_COLORING_PACK={sections:SECTIONS,pages:pages,downloadPdf:downloadPdf,canvasPdf:canvasPdf};
  window.LINO_COLORING_PLATES=pages.map(function(p){
    var plate={id:p.id,section:p.section,level:p.level,story:'حقيبة تلوين لينو ستوري',title:p.title,desc:p.desc,svg:p.svg};
    var cached=null;
    Object.defineProperty(plate,'src',{get:function(){
      if(!cached)cached='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(p.svg);
      return cached;
    }});
    return plate;
  });
})();
