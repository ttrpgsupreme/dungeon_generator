import {rng} from '../core/random.js';
import plans from './preview-plans.json' with {type:'json'};

// Small engraved vignettes. All geometry is in a 120 by 96 frame.
const palettes={
  jade:['#142729','#345554','#839478','#efc784'],
  ember:['#291c26','#653239','#bd6542','#ffcc74'],
  frost:['#122333','#295473','#79b4bc','#fff0c7'],
  dusk:['#1f2030','#4d4665','#96829a','#f8d191'],
  ochre:['#282124','#674935','#b78b52','#ffe1a0'],
  moss:['#17251f','#394d33','#819450','#f3d490']
};
const inks={
  ember:'basalt dragon foundry burned ritual',
  frost:'glacier tide sewer flooded ice quartz haunted',
  dusk:'palace tower cult crypt catacomb ghoul spider alchemy undead cultists sealed',
  ochre:'temple mine inn settlement fortress library kobold cellars camp stripped ruined restoring maintained evacuated',
  moss:'cavern basilisk wolf troll overgrown roots marsh blighted nesting'
};
let serial=0;
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
export function skyline(theme,kind='location',value=theme){
  const name=kind==='feature'?value:theme;

  const palette=Object.keys(inks).find(k=>inks[k].split(' ').includes(name))??'jade';
  const [ink,shade,tone,gold]=palettes[palette],cream='#fff0c0';
  const random=rng(kind+'/'+theme+'/'+value);
  const id='engraving'+(++serial);
  const url=k=>'url(#'+id+k+')';
  const sky=url('sky'),stone=url('stone'),shine=url('shine'),hatch=url('hatch');
  const path=(d,f=ink,s='none',w=1)=>d?'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>':'';
  const line=(d,s=gold,w=1)=>path(d,'none',s,w);
  const disk=(x,y,r,f=gold)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>';
  const group=(x,y,k,body)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+body+'</g>';
  const glow=(x,y,r)=>disk(x,y,r,shine);
  const gradients=[['sky',ink,tone],['stone',tone,shade]].map(([key,a,b])=>`<linearGradient id="${id+key}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('');
  const defs=`<defs>${gradients}<radialGradient id="${id}shine"><stop stop-color="${cream}"/><stop offset=".3" stop-color="${gold}" stop-opacity=".65"/><stop offset="1" stop-color="${gold}" stop-opacity="0"/></radialGradient><pattern id="${id}hatch" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0" stroke="${ink}" stroke-opacity=".52" stroke-width="1"/></pattern></defs>`;
  const tree=(x,y,k)=>group(x,y,k,path('M0-48L-8-26-4-28-12-14-7-16-16 0H16L7-16 12-14 4-28 8-26Z')+line('M0-48L-8-26-4-28-12-14-7-16-16 0',tone));
  const ridge=(y,f)=>path('M0 96'+repeat(21,i=>'L'+i*6+' '+(y+8*Math.sin(i*.65)+random()*12|0))+'V96Z',f);
  const sun=random.int(32,87);
  const backdrop=path('M0 0H120V96H0Z',sky)+glow(sun,34,52)+disk(sun,34,23)+
    repeat(14,i=>line('M'+random.int(-20,95)+' '+(9+i*3)+'h'+random.int(9,45),i%2?gold:tone,.65))+
    ridge(39,tone)+ridge(54,shade)+ridge(67,ink);

  const pine=tree(5,97,1.55)+tree(17,98,.82)+tree(116,97,1.3)+tree(104,97,.62);
  const windows=(n,x,y)=>repeat(n,i=>line('M'+(x+i*7)+' '+y+'v6',i%3?gold:ink,3));
  const gate=(x,y,k)=>group(x,y,k,path('M-9 0V-14Q-9-21 0-26Q9-21 9-14V0',ink,gold,1.4)+line('M-5 0V-14Q-5-17 0-21',shade,2)+glow(0,-3,10));
  function tower(x,y,k,spire=false){
    const roof=spire?'M-15 0L0-31 15 0Z':'M-14 0v-8h6v4h5v-4h6v4h5v-4h6v8Z';
    return group(x,y,k,path('M-12 0H12V70H-12Z',stone,ink,2)+path('M2 0H12V70H2Z',ink)+
      path('M-6 0H7V66H-6Z',hatch)+path(roof,ink,gold,1.2)+
      (spire?path('M-14-1L0-31-4-1Z',tone):'')+line('M-12 43V0H12M-12 17H3')+
      windows(2,-8,6)+windows(2,-8,24));
  }
  const hall=(x,y,k)=>group(x,y,k,path('M-26 0H26V31H-26Z',stone,ink,2)+path('M-32 0L-15-19H19L32 0Z',ink,gold)+path('M-28-2L-14-17H16L7-2Z',shade)+line('M-20-6H8M-16-11H12',tone)+windows(2,-21,7)+windows(2,13,7)+gate(0,30,.88));
  const rock=path('M0 0H120V96H91L88 62 77 38 54 23 36 42 26 71 29 96H0Z',ink)+
    path('M0 0H120L96 16 77 12 70 25 48 14 23 41 9 73Z',shade)+
    path('M73 23L86 12 115 69 97 53 100 88 84 50Z',stone)+
    line('M5 79L22 39 48 13 69 25M23 80L32 44 53 23M78 38L88 60 93 88',tone,1.5)+
    repeat(11,i=>path('M'+i*12+' 0l5 '+random.int(6,26)+' 7 -26Z'));
  const water=path('M0 74Q31 69 61 74T120 74V96H0Z',shade)+repeat(24,i=>line('M'+random.int(0,111)+' '+random.int(75,95)+'h'+random.int(3,17),i%4?tone:gold,1.4));
  const shard=(x,y,k)=>group(x,y,k,path('M0 0L-10-36 0-56 10-36 6 0Z',stone,gold)+path('M0-56V0L-7-35Z',cream)+path('M0-30L10-36 4 0Z',shade));
  const crystals=shard(44,83,.68)+shard(74,84,.81)+shard(58,84,1.22)+glow(59,54,26);
  const mushrooms=repeat(6,i=>group(22+i*15,84,[.4,.82,1.32,.56,.92,.5][i],path('M-4 0Q4-12-2-27H3Q10-17 6 0Z',tone)+glow(0,-28,24)+path('M-17-24Q-4-48 16-27Q10-21-17-24Z',stone,gold,2)+line('M-12-25L0-29 11-26',cream,2)));
  const flame=(x,y,k)=>group(x,y,k,glow(0,-19,35)+path('M0 0Q-20-5-11-29L-6-19Q2-31-2-44Q14-29 9-19L14-24Q19-6 0 0Z',gold)+path('M0 0Q-10-8 2-24Q1-15 7-11L5-3Z',cream));
  const cross=(x,y,k)=>group(x,y,k,path('M-4 0V-23H-14V-30H-4V-40H4V-30H14V-23H4V0Z',ink,tone,1.5));
  const tombs=repeat(5,i=>cross(12+i*23,89,[.55,.8,1.45,.63,.91][i]));
  const web=repeat(10,i=>'<g transform="rotate('+i*36+' 60 46)">'+line('M60 46V-23M60 35Q62 38 66.46 37.1M60 24Q64 30 72.93 28.2M60 10Q66 19 81.16 16.88M60-6Q71 9 90.56 3.93',cream,.9)+'</g>');
  const tent=(x,y,k)=>group(x,y,k,path('M-33 0L-3-40 15-36 37 0Z',stone,ink,2)+path('M-3-40L15-36 37 0H12Z',hatch)+path('M-17 0L-5-28 4 0Z')+line('M-33 0L3-47M-8-47L12 0',gold,2));
  const arch=path('M8 88V38Q60-26 112 38V88H89V44Q60 2 31 44V88Z',stone,ink,3)+line('M30 86V45Q60 0 90 45V86M6 44H31M89 44H114M48 11L53 27M72 11L67 27',gold,2);
  const vault=rock+arch+path('M31 88V45Q60 1 89 45V88Z')+glow(60,65,33);
  const eyes=line('M42 46l10 4M78 46l-10 4',cream,4);
  const skull=path('M47 65Q28 55 37 31Q60 9 83 31Q92 55 73 65V78H47Z',tone,ink,3)+disk(49,48,8,ink)+disk(71,48,8,ink)+path('M55 64L60 54 65 64Z')+line('M52 70v8M60 70v8M68 70v8',ink,3);
  const bars=repeat(7,i=>line('M'+(36+8*i)+' 29V88',ink,4))+line('M28 51H91M28 73H91',ink,5);
  const flag=(x,y)=>group(x,y,1,line('M0 50V0',ink,3)+path('M1 1Q12-4 29 3L18 9 27 15Q14 11 1 18Z',shade,gold));
  const scroll=path('M29 18Q38 17 39 27L87 22 80 74 30 80Q39 74 29 18Z',gold,ink,3)+line('M41 33L78 30M44 42L72 39M42 50L65 48M43 59L60 57',shade,2)+disk(72,61,11,ink)+disk(72,61,7,tone);
  const bottle=path('M49 14H71V20H67V39L88 72Q92 81 80 81H40Q28 81 32 72L53 39V20H49Z',shade,cream,2)+path('M47 54Q53 60 74 54L85 76H35Z',gold)+glow(60,64,32)+disk(57,45,4,cream)+disk(62,32,2,cream);
  const villages=hall(42,44,.75)+tower(75,38,.66,true)+hall(87,61,.72)+hall(25,68,.69)+hall(55,64,.92);
  const ruins=path('M13 86V39L23 24 29 47 40 44 46 68 55 69 57 80 73 75 79 46 88 50 92 18 105 13V86Z',stone,ink,3)+line('M15 54H40M22 64H43M82 62H105M88 36H104M96 50V62',ink,2);
  const scene={
    settlement:()=>villages+pine,
    castle:()=>flag(58,6)+tower(59,30,1.23)+tower(27,46,.85,true)+tower(91,46,.85,true)+hall(59,64,1)+pine,
    watch:()=>flag(54,5)+tower(55,34,1.4)+path('M0 92L47 68 82 71 120 91V96H0Z')+tree(15,89,1.2),
    monastery:()=>tower(36,40,.89,true)+hall(66,51,1.1)+cross(68,34,.62)+repeat(6,i=>gate(29+i*12,85,.54))+pine,
    palace:()=>path('M6 76V47L15 33H105L114 47V76Z',stone,ink,2)+
      path('M5 47L14 32H106L115 47Z',ink,gold)+windows(15,11,51)+windows(15,11,64)+
      repeat(2,i=>group(19+i*82,75,1,path('M-13 0V-32H13V0Z',stone,ink)+path('M-15-32L-9-50H9L15-32Z',ink,gold)+
        windows(3,-7,-27)+windows(3,-7,-13)+disk(0,-40,3)+line('M0-50V-58')))+
      path('M37 77V41L60 24 83 41V77Z',stone,ink,2)+path('M33 42L60 21 87 42Z',shade,gold,2)+disk(60,34,4)+
      repeat(6,i=>line('M'+(40+i*8)+' 45v29',cream,2))+gate(60,76,.85)+
      line('M33 76H87M30 80H90M26 84H94',gold,2)+path('M43 87H77L86 96H34Z',tone,gold),
    prison:()=>arch+bars+tower(15,39,.82)+tower(105,39,.82)+line('M31 61H88',tone,2),
    fortress:()=>rock+tower(33,50,.9)+tower(87,50,.9)+tower(60,38,1.34)+gate(60,84,1.32),
    temple:()=>glow(60,25,32)+disk(60,25,13)+disk(60,25,10,shade)+disk(60,25,8)+
      path('M14 84L23 38H49L54 84ZM66 84L71 38H97L106 84Z',stone,ink,2)+
      line('M20 38H51M69 38H100M43 48H77',gold,4)+path('M50 81V50H70V81Z')+
      repeat(2,i=>group(12+i*96,83,1,path('M-5 0L-2-53 0-62 3-53 5 0Z',shade,gold)+line('M0-59V0',tone,2)))+
      repeat(2,i=>group(36+i*48,57,1,disk(0,0,6,ink)+disk(0,0,4)+line('M0 5V18M-5 10H5',gold,2)))+
      repeat(7,i=>line('M'+(50-i*4)+' '+(71+i*3)+'h'+(20+i*8),gold,1.6)),
    tower:()=>tower(56,38,1.09,true)+tower(81,56,.7,true)+tower(35,64,.56,true)+line('M55 50H80M37 68H56',gold,3)+glow(53,48,17)+pine,
    civic:()=>hall(52,55,1.32)+path('M12 41L52 15 92 41Z')+line('M16 44H88M21 46V78M36 46V78M68 46V78M83 46V78M11 81H93M7 86H97M52 15V3H69L64 8 69 12H52',ink,3)+disk(52,31,5)+glow(52,68,14),
    inn:()=>path('M73 50V15H84V51Z')+hall(54,51,1.37)+line('M26 51L46 25 68 51M29 53V78M78 53V78M17 49H4V62',ink,3)+disk(9,65,7)+glow(54,77,18),
    crypt:()=>hall(60,49,1.15)+cross(60,32,.65)+cross(20,87,.8)+cross(95,92,1)+pine,
    catacomb:()=>vault+repeat(3,i=>group(16+i*33,39+(i%2)*10,.62,skull)),
    alchemy:()=>rock+bottle+group(6,42,.5,bottle)+group(56,48,.46,bottle),
    library:()=>arch+repeat(4,j=>group(34,39+j*12,1,repeat(9,i=>path('M'+i*6+' 0h5v-'+(5+random.int(0,5))+'h-5Z',[tone,ink,gold][i%3]))+line('M-2 1H56',ink,2)))+group(3,44,.58,scroll),
    mine:()=>rock+line('M27 85L34 36H86L93 85M26 36H94',ink,10)+line('M29 83L35 34H91M86 38L92 84',tone,2)+line('M19 96L54 60M101 96L66 60M35 74H85M26 82H94M18 92H102',gold,2.8),
    foundry:()=>tower(31,26,.72)+tower(87,12,.61)+hall(59,53,1.38)+flame(59,84,.86)+glow(59,79,30),
    sewer:()=>vault+bars+water+line('M4 21H20V63H38',ink,9),
    cellars:()=>vault+repeat(3,i=>group(33+i*24,70-i%2*17,1,disk(0,0,17,ink)+disk(0,0,14,tone)+disk(0,0,12,shade)+line('M-6-10V10M0-12V12M6-10V10'))),
    hideout:()=>rock+hall(61,49,.88)+water+path('M12 74H66L55 84H24Z')+line('M36 74V40L60 64H36',ink,3),
    cavern:()=>rock+mushrooms,
    glacier:()=>ridge(53,cream)+crystals+water+path('M0 96V36L18 52 38 96M120 96V25L104 55 84 96',stone),
    basalt:()=>path('M0 80L48 26H72L120 80Z')+flame(59,35,.87)+path('M48 26L69 26 62 45 82 59 59 74 115 96H39L69 62 53 46Z',gold)+glow(59,33,32),
    tide:()=>rock+path('M20 80Q61-20 103 80L89 85Q60 20 34 85Z',shade,ink,3)+water,
    caves:()=>rock+water+repeat(5,i=>path('M'+(25+i*16)+' 0l5 '+random.int(21,48)+' 8-48Z')),
    wolf:()=>rock+path('M29 19L48 34 71 34 91 19 84 48 89 57 73 62 64 77H56L47 62 31 57 36 48Z',ink,tone,2)+path('M54 65L60 46 66 65Z',shade)+eyes,
    kobold:()=>rock+tent(57,78,.83)+flag(70,23)+flame(40,84,.55)+line('M77 85L92 29M70 85L85 29M75 66L82 66M80 48H87',gold,2),
    basilisk:()=>rock+path('M20 52Q60 10 100 52Q60 85 20 52Z',ink,gold,2)+disk(60,50,19,tone)+disk(60,50,14,gold)+path('M60 32L65 49 60 68 55 49Z')+disk(52,43,3,cream),
    ghoul:()=>tombs+group(12,11,.82,skull)+glow(53,50,9)+glow(70,50,9),
    spider:()=>rock+web+disk(60,41,10,ink)+disk(60,54,6,ink)+line('M60 49L44 36 41 23M60 49L38 45 30 34M60 49L39 53 34 64M60 49L47 62 43 76M60 49L76 36 79 23M60 49L82 45 90 34M60 49L81 53 86 64M60 49L73 62 77 76',ink,3),
    troll:()=>water+path('M0 76L14 50H106L120 76H88Q60 43 32 76Z',stone,ink,3)+tree(13,59,1)+tree(110,61,.8)+group(23,39,.62,eyes),
    dragon:()=>rock+path('M29 73Q20 42 61 33L41 12 75 27 99 19 84 36 103 52 85 60 67 47Q43 55 61 74Z',ink,gold,2)+path('M73 35L85 39 76 40Z',cream)+repeat(60,()=>disk(26+random()*70,69+random()*16,random()*3,random()>.5?gold:tone)),
    cult:()=>vault+disk(60,39,18,gold)+disk(60,36,15,ink)+path('M37 80L49 60 60 53 71 60 83 80Z')+flame(35,76,.6)+flame(85,76,.6)
  };
  const roots=repeat(6,i=>group(i*22,0,1,line('M0 0Q-15 24 0 35T-6 73M-6 22L8 26 18 45',ink,6)+line('M-2 0Q-17 24-2 35T-8 73',tone,1.4)));
  const leaf=(x,y,k)=>group(x,y,k,path('M0 0Q-7-18-22-16Q-20 2 0 0Z',tone,ink)+path('M0 0Q7-18 22-16Q20 2 0 0Z',shade,gold));
  const crate=(x,y,k)=>group(x,y,k,path('M0 0H32V32H0Z',stone,ink,3)+line('M2 2L30 30M2 30L30 2',ink,4)+line('M3 4L30 31M4 30L31 3'));
  const features={
    abandoned:()=>ruins+group(9,-8,.66,web)+tree(106,90,.86),
    flooded:()=>arch+path('M0 54Q20 48 60 54T120 54V96H0Z',shade)+group(0,-18,1,water)+water,
    overgrown:()=>arch+repeat(15,i=>leaf(14+i*6,34+22*Math.sin(i*.46),.61))+group(10,13,.86,mushrooms),
    ruined:()=>ruins+path('M7 90L14 72 36 83 56 61 84 90Z',hatch,tone,2)+cross(77,85,.8),
    haunted:()=>tombs+glow(60,46,43)+path('M36 80Q47 70 44 40Q60 7 76 40Q73 64 88 80L66 72 61 88 51 73Z',cream)+disk(54,44,4,ink)+disk(66,44,4,ink),
    maintained:()=>hall(59,49,1.2)+tree(13,82,1.1)+tree(105,82,1.1)+flag(56,6)+line('M19 86H99M28 91H90',gold,2),
    evacuated:()=>hall(79,39,.74)+crate(26,49,1.12)+crate(64,66,.65)+line('M32 84L92 61',ink,4)+disk(71,64,16,ink)+disk(71,64,13,tone)+line('M60 64H82M71 52V76M63 56L79 72M63 72L79 56',ink,2),
    garrison:()=>tower(25,41,1)+tower(91,41,1)+flag(58,7)+path('M33 38H84V63Q77 80 59 88Q40 80 33 63Z',shade,gold,3)+path('M57 40H81V62Q76 77 57 84Z',ink)+line('M58 40V84M35 56H82',gold,5),
    camp:()=>tent(37,77,1)+tent(89,77,.78)+flame(62,86,.84)+pine,
    outlaws:()=>tent(64,80,1.23)+line('M28 91L40 9',ink,5)+path('M39 10L87 18 76 30 85 52 34 41Z',ink,tone)+group(30,8,.47,skull),
    cultists:()=>arch+repeat(3,i=>group(34+i*26,84,i===1?1.2:.8,path('M-18 0L-11-35 0-51 11-35 18 0Z',ink,tone)+line('M-5-31H5',gold,3)))+flame(60,81,.5),
    stripped:()=>arch+crate(27,57,.87)+path('M45 62H94V84H45Z',shade,ink,2)+path('M45 62L41 35H91L94 62Z',ink,gold,2)+line('M44 65H95M54 69V84M85 69V84',tone,3),
    burned:()=>ruins+flame(38,83,1.1)+flame(66,83,1.65)+flame(91,87,.86),
    collapsed:()=>rock+line('M12 76L45 24 101 58',ink,9)+repeat(12,i=>group(15+(i%6)*17,85-Math.floor(i/6)*14,random()+.55,path('M-14 5L-10-12 5-17 15-3 12 6Z',stone,ink,2)+path('M-14 5L-10-12 5-17Z',tone))),
    restoring:()=>ruins+line('M22 86V17M54 86V9M86 86V17M22 17L86 83M86 17L22 83M9 25H109M9 53H109',ink,5)+line('M21 86V17M53 86V9M85 86V17M9 24H109M9 52H109',gold,1.6)+crate(42,64,.8),
    roots:()=>vault+roots+leaf(33,18,1)+leaf(84,22,1),
    marsh:()=>water+repeat(13,i=>group(i<7?i*6:118-(i-7)*6,93,random()+.56,line('M0 0Q2-14-5-28M0 0L6-17',ink,2)+line('M-5-28L-9-37',ink,5)))+tree(103,74,.95),
    ice:()=>arch+repeat(8,i=>path('M'+(15+i*12)+' 0l5 '+random.int(24,69)+' 7-69Z',stone,cream))+water,
    nesting:()=>rock+repeat(12,i=>line('M14 '+(69+i)+'Q60 '+(90+i)+' 106 '+(65+i),i%2?tone:ink,3))+repeat(3,i=>group(38+i*21,i===1?42:52,1,path('M0 0C-10 3-17 28 0 28C17 28 10 3 0 0Z',gold,ink,1.6)+disk(-3,13,2,shade)+disk(3,19,3,tone))),
    quartz:()=>rock+crystals,
    undead:()=>tombs+group(13,4,.8,skull)+line('M26 93L21 66M21 68L13 59M21 69L20 54M22 70L29 60M86 91L94 60M94 66L85 57M94 63L101 56',cream,3),
    ritual:()=>rock+disk(60,47,32,gold)+disk(60,47,30,ink)+line('M60 17Q104 50 60 77Q16 50 60 17M60 32Q82 46 60 63Q38 46 60 32M21 50H99M60 8V85',gold,2)+glow(60,47,22)+flame(16,86,.6)+flame(104,86,.6),
    sealed:()=>vault+line('M19 28L100 83M19 83L100 28',tone,6)+line('M46 59V44A14 14 0 0 1 74 44V59',cream,6)+path('M38 51H82V82H38Z',gold,ink,2)+disk(60,64,5,ink)+line('M60 64V74',ink,4),
    blighted:()=>tree(22,84,1.3)+path('M43 88L58 60 37 43 26 18 45 40 59 47 54 9 65 36 88 11 68 46 65 64 91 53 103 32 95 60 68 72 73 88Z')+group(18,54,.49,mushrooms)
  };
  function plan(){
    const p=plans[theme+'/'+value];
    if(!p){
      return group(-2,20,.64,scroll)+group(30,-5,.89,scroll)+group(64,55,.4,scroll);
    }
    const k=Math.min(104/p.w,80/p.h);
    const offset=group(60-p.w*k/2,48-p.h*k/2,k,'<g transform="translate('+(-p.x)+' '+(-p.y)+')">'+
      path(p.yards,tone,ink,1/k)+line(p.paths,ink,5/k)+line(p.paths,gold,2.4/k)+path(p.floor,gold,ink,1.6/k)+
      '<g transform="translate(0 '+(-1/k)+')">'+line(p.floor,cream,.55/k)+'</g></g>');
    return path('M0 0H120V96H0Z',shade)+path('M0 0H120V96H0Z',hatch)+
      group(1,3,1,'<g opacity=".45" style="filter:brightness(0)">'+offset+'</g>')+offset+
      line('M4 17V4H17M103 4H116V17M4 79V92H17M103 92H116V79',tone);
  }
  const illustration=kind==='layout'?plan():backdrop+(kind==='feature'?features[value]():(Object.hasOwn(scene,theme)?scene[theme]:scene.castle)());
  return `<svg viewBox="0 0 120 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true" stroke-linejoin="round">${defs}${illustration}
    <g opacity=".24">${repeat(44,()=>line('M'+random.int(0,120)+' '+random.int(0,96)+'h'+random.int(1,5),cream,.7))}</g>
    <rect x="1" y="1" width="118" height="94" fill="none" stroke="${ink}" stroke-width="3" opacity=".65"/>
    </svg>`;
}
