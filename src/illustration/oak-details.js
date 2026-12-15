// Extended Painted oak library. Recipes share a 50 by 50 local frame.
// The caller supplies physical proportions and the same pens as the furniture.
export function drawDetails(c,t,v,pen){
  const {path,line,box,dot,boards,grain,stud,fruit,ink,oak,dark,gold,iron,linen,red,teal}=pen;
  const stone='#9c9183',silver='#bec3b8',green='#758845',leaf='#a1ad59',water='#639598',
    blue='#9080af',clay='#bb634a',ice='#b5dadd',coal='#44383b',wax='#f9b645';
  const accent=[teal,red,'#857198'][v%3],pick=(...a)=>a[v%a.length];
  function local(x,y,angle,scale,draw){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.translate(-25,-25);draw();c.restore();
  }
  function ring(x,y,r,out,inside){
    dot(x,y,r,out,1.9);dot(x,y-1,r*.73,inside,1.35);
    line([x-r*.62,y-r*.54,x-r*.34,y-r*.79,x+.2*r,y-r*.84],'#fff6cf9e',1.3);
  }
  function spoke(n,draw,offset=0){
    for(let i=0;i<n;i++)local(25,25,offset+i*2*Math.PI/n,1,()=>draw(i));
  }
  function heap(count,draw,extent=16){
    for(let i=0;i<count;i++){
      const a=i*2.4+v*.43,r=extent*Math.sqrt((count-1-i)/count);
      draw(25+r*Math.cos(a),25+r*Math.sin(a),i);
    }
  }
  function gems(count,color,r=5){
    heap(count,(x,y,i)=>{
      const u=r*(.8+(i%3)*.13);
      path([x-u,y,x-u*.3,y-u,x+u*.8,y-u*.6,x+u,y+u*.43,x,y+u,x-u*.83,y+u*.56],color,1.1);
      line([x-u*.7,y,x,y-u*.6,x+u*.53,y-u*.43],'#fff6d39c',1.25);
      line([x,y+u*.7,x+u*.67,y+u*.35],'#22162366',1.4);
    },20-r);
  }
  function gild(n=12,r=4){
    heap(n,(x,y,i)=>{dot(x,y,r,i%3?gold:wax,1);dot(x-r*.25,y-r*.35,r*.33,linen,0)},20-r);
  }
  function vessel(x,y,r,col,liquid=ink){
    dot(x,y,r,col,1.7);dot(x-r*.38,y-r*.41,r*.23,'#fffbe18c',0);
    ring(x,y,r*.52,col,liquid);
  }
  function plinth(){
    box(4,5,42,40,stone,2.1);box(7,7,36,33,'#c3b59b');line([9,37,41,37],dark,1.6);
  }
  function figure(){
    path([9,31,10,16,23,12,39,16,42,31,33,37,17,36],stone);
    line([12,20,14,30,25,34,35,30,38,19],linen,2);
    dot(25,24,9,'#c4b59b');path([21,29,25,35,28,30],stone,1);
    line([19,21,22,18,28,18],linen,1.6);
  }
  function paper(x,y,w,h){
    path([x,y+1,x+w-3,y,x+w,y+4,x+w-1,y+h,x+1,y+h-1],linen,1.4);
    for(let j=5;j<h-2;j+=4)line([x+3,y+j,x+w-(j%3+3),y+j+.6],dark,1);
  }
  function tome(){
    box(3,7,44,37,dark);paper(5,6,20,34);paper(25,6,20,34);line([25,9,25,39],oak,1.7);
    path([29,6,32,6,32,35,29,31],red,.6);
  }
  function shelves(n){
    boards(3,4,44,42,4);
    for(let i=0;i<n;i++){
      const x=5+i*40/n;
      box(x,9,40/n,32,dark);
      if(t==='niches')vessel(x+20/n,26,5,clay);
      else if(t==='rack'){box(x+3,10,4,27,iron);box(x+2,26,6,3,gold)}
      else if(t==='bookcart'){box(x+1,11,40/n-2,28,[teal,red,oak,green][i%4]);line([x+1,31,x+40/n-2,31],gold,2)}
      else{box(x+1,10,40/n-2,27,oak);stud(x+14/n,30)}
    }
  }
  function glow(x,y,r){
    dot(x,y,r,clay);path([x-r*.62,y+2,x-2,y-r,x,y-3,x+r*.7,y-r*.4,x+r*.5,y+4,x,y+r*.7],wax,1);
    dot(x,y+2,r*.28,linen,0);
  }
  function coil(r=20,col=oak){
    for(let i=r;i>4;i-=5){dot(25,25,i,col);dot(25,25,i-3,ink,.8)}
  }
  function shard(col){
    path([17,38,13,15,24,3,37,12,35,36,24,46],col);
    path([24,3,26,15,35,36,37,12],'#fffce764',1);line([14,15,26,15,24,45],ink);
    line([17,18,19,34,23,40],'#2b204066',2.8);
  }
  function sprig(col){
    path([22,41,17,26,19,14,25,4,31,17,30,29],col,1.4);
    line([23,45,25,13],dark,1.2);line([21,24,23,15],linen,1);
  }
  function strap(y){
    box(5,y,40,5,iron);stud(10,y+2);stud(40,y+2);
  }
  switch(t){
    case 'sofa':case 'divan':case 'pew':
      boards(3,6,44,38,4);
      if(t!=='pew'){
        const n=t==='sofa'?3:1;
        for(let i=0;i<n;i++){
          const x=6+i*38/n,u=38/n;
          path([x,13,x+u-1,12,x+u,38,x+2,41],accent,1.3);
          line([x+2,35,x+2,17,x+u-3,16],linen,.85);stud(x+u/2,27);
        }
      }
      box(3,4,44,9,t==='sofa'?accent:dark);
      for(const x of t==='divan'?[3]:[3,42])box(x,9,5,32,oak);
      break;
    case 'partition':boards(2,11,46,28,3);for(const x of [2,16,30,44])box(x,6,4,38,dark);break;
    case 'bedroll':
      path([7,5,43,5,40,23,44,45,32,47,6,44,9,29],accent);
      box(5,4,40,9,'#c4a779');line([11,14,16,33,11,42,37,43],linen,1.2);
      line([31,16,37,25,36,36],dark,2);break;
    case 'displaycase':case 'washstand':case 'writingtable':case 'butcherblock':
      boards(3,4,44,42,t==='butcherblock'?6:3);
      if(t==='displaycase'){
        box(6,8,38,32,water);for(let i=0;i<3;i++)dot(13+i*12,24,4,gold);
        line([8,26,16,10,22,10,9,36],'#e1fffa99',2);
      }else if(t==='washstand'){ring(15,24,10,silver,teal);box(30,12,11,26,linen)}
      else if(t==='writingtable'){box(4,5,42,7,dark);stud(10,8);stud(40,8)}
      else for(let i=0;i<7;i++)line([8+i*4,10+i%3*5,13+i*4,27+i%2*9],dark);
      break;
    case 'locker':case 'niches':case 'bookcart':case 'rack':
      shelves(({locker:2,niches:3,bookcart:5,rack:4})[t]);break;
    case 'mirror':box(4,5,42,40,gold);box(8,9,34,31,water);line([10,30,22,11,27,11,12,37],ice,3);stud(36,36);break;
    case 'lecternstand':case 'lectern':
      boards(5,8,40,33,3);if(t==='lectern')local(25,23,-.04,.78,tome);box(4,36,42,6,dark);break;
    case 'sarcophagus':case 'bier':case 'slab':
      if(t==='bier'){boards(5,4,40,42,5);path([12,8,36,6,42,36,32,43,10,42],linen);line([17,8,34,29,14,39],oak,2)}
      else {plinth();if(t==='sarcophagus'){local(25,17,0,.66,figure);path([14,23,35,23,31,37,18,37],stone);line([19,25,25,36,29,25],gold,1.5)}}
      break;
    case 'pillar':plinth();ring(25,24,17,stone,'#c7b99f');line([12,17,22,20,19,25,29,31],dark);break;
    case 'statue':plinth();figure();break;
    case 'shrine':case 'idol':
      boards(4,5,42,40,3);local(25,23,0,t==='idol'?1:.67,figure);
      if(t==='shrine')for(const x of [10,40]){dot(x,32,5,gold);glow(x,32,3)}
      else path([15,20,13,9,24,13,36,8,34,21],gold);
      break;
    case 'effigy':path([20,3,29,4,31,14,46,12,45,23,31,21,32,46,19,45,20,22,4,24,4,14,19,15],oak);dot(25,15,9,linen);line([18,26,31,34,18,37],red,2.5);break;
    case 'font':case 'well':case 'basin':
      ring(25,25,22,t==='basin'?silver:stone,t==='well'?ink:water);
      if(t==='well'){spoke(12,()=>line([25,3,24,9]));box(3,21,44,6,oak);box(19,20,12,8,dark)}
      else if(t==='font')spoke(8,()=>stud(25,6));
      line([15,28,22,30,30,29],ice,1.3);break;
    case 'trough':box(2,4,46,42,oak);box(5,9,40,30,teal);grain(8,15,20);line([17,33,35,31],ice,1.5);break;
    case 'drain':case 'grate':
      if(t==='drain')ring(25,25,22,iron,coal);
      else{box(4,4,42,42,iron);box(7,7,36,36,ink)}
      for(let i=-2;i<3;i++){const d=t==='grate'?18:Math.sqrt(256-36*i*i);box(23+i*6,25-d,3,d*2,iron,1)}
      if(t==='grate')strap(21);break;
    case 'sundial':ring(25,25,22,stone,linen);spoke(16,()=>line([25,10,25,14]));path([25,27,26,11,36,31],iron);break;
    case 'wheel':case 'hoops':case 'rope':
      if(t==='rope'){coil();line([23,27,38,40,46,37],oak,3);break}
      if(t==='wheel'){spoke(8,()=>box(23,5,4,21,oak));dot(25,25,6,iron);stud(25,25)}
      for(const r of t==='wheel'?[21]:[21,15,9]){
        c.beginPath();c.arc(25,25,r,0,7);c.strokeStyle=ink;c.lineWidth=5;c.stroke();c.strokeStyle=t==='wheel'?dark:iron;c.lineWidth=2.4;c.stroke();
      }break;
    case 'bucket':case 'malt':case 'alms':case 'mortar':case 'stewpot':case 'cauldron':
      ring(25,25,20,['bucket','malt','alms'].includes(t)?oak:iron,({bucket:water,malt:gold,alms:dark,mortar:green,stewpot:clay,cauldron:teal})[t]);
      if(t==='alms')local(25,25,0,.68,()=>gild());
      else if(t==='mortar')path([20,24,42,4,46,10,26,30],stone);
      else if(t==='bucket')line([6,24,9,13,24,4,39,12,44,24],ink,2.5);
      else{
        heap(12,(x,y,i)=>dot(x,y,i%2?2:1,t==='malt'?linen:i%2?green:gold,.65),12);
        if(t!=='malt')for(const x of [4,46])box(x-2,19,4,11,iron);
        if(t==='cauldron')line([6,25,17,31,33,32,44,25],ink,2);
      }break;
    case 'bell':ring(25,25,21,gold,'#b77d36');dot(25,25,10,gold);box(22,15,6,21,dark);stud(25,24);break;
    case 'censer':ring(25,25,18,gold,iron);spoke(6,()=>dot(25,17,2,ink));stud(25,25);spoke(3,()=>line([25,8,25,2],gold,3));break;
    case 'hearth':case 'firepit':
      if(t==='hearth'){plinth();box(10,11,30,30,coal);strap(37)}
      else{dot(25,25,19,ink);spoke(10,i=>dot(25,6,5,i%2?stone:silver),.15)}
      for(const a of [-.57,.62])local(25,26,a,.73,()=>box(5,21,40,9,dark));
      glow(25,24,10);break;
    case 'taper':case 'lantern':
      if(t==='lantern'){box(6,6,38,38,iron);box(10,10,30,30,wax);spoke(4,()=>line([8,8,23,23],ink,2));dot(25,25,10,gold)}
      else ring(25,25,20,gold,linen);
      glow(25,24,7);break;
    case 'seal':case 'plate':case 'fruitbowl':case 'pie':case 'drum':
      ring(25,25,21,t==='drum'?dark:t==='pie'?oak:t==='seal'?clay:stone,t==='seal'?red:t==='pie'?gold:linen);
      if(t==='fruitbowl')fruit(25,25);
      if(t==='pie')spoke(5,()=>line([25,12,27,19],dark,2));
      if(t==='drum')spoke(9,()=>stud(25,7));
      if(t==='seal')path([15,24,24,14,36,24,25,35],gold);break;
    case 'bread':path([3,25,9,10,24,5,37,8,47,22,44,35,29,44,11,40],gold);
      for(let i=0;i<3;i++)line([14+i*10,13,10+i*10,23,11+i*10,30],linen,2.8);break;
    case 'soap':box(5,7,40,36,linen);box(9,11,31,27,'#e5c699');line([13,34,12,15,30,15],linen,2);break;
    case 'mug':case 'tankards':case 'pitcher':{
      function mug(){box(33,17,14,15,oak);ring(21,25,17,oak,'#9d4b2f');dot(14,19,4,linen,0)}
      if(t==='mug')mug();
      if(t==='tankards'){local(14,19,-.6,.59,mug);local(34,30,1,.55,mug)}
      if(t==='pitcher'){ring(37,29,10,clay,dark);vessel(21,25,17,clay);path([12,21,3,12,21,16],clay)}
      break;
    }
    case 'jars':case 'flasks':case 'inkpots':
      for(const [x,y,r] of t==='inkpots'?[[14,25,11],[36,24,10]]:[[15,19,11],[35,16,9],[29,35,12]])
        vessel(x,y,r,t==='jars'?clay:t==='inkpots'?iron:pick(blue,water,green),t==='inkpots'?ink:oak);
      break;
    case 'bottle':case 'inkpot':case 'urn':case 'perfume':case 'specimen':case 'retort':
      if(t==='inkpot')box(7,7,36,36,iron);
      if(t==='urn')for(const x of [8,42])ring(x,25,6,gold,dark);
      vessel(25,25,t==='inkpot'?14:18,({urn:clay,perfume:blue,bottle:green,inkpot:coal,specimen:teal,retort:water})[t],t==='perfume'?gold:ink);
      if(t==='retort')path([23,21,39,7,46,8,44,13,28,29],ice);
      if(t==='specimen')line([17,26,24,19,33,22,29,32,24,28],leaf,3);
      if(t==='perfume')spoke(5,()=>stud(25,11));break;
    case 'chalice':case 'goblet':
      ring(25,25,19,t==='chalice'?gold:silver,red);
      if(t==='chalice')spoke(6,()=>dot(25,9,2,teal,1));line([16,22,20,17,26,16],linen,1.5);break;
    case 'folio':tome();break;
    case 'letter':paper(7,4,36,42);dot(31,34,6,red);break;
    case 'ledger':box(6,4,38,42,red);box(6,4,8,42,dark);box(19,11,18,11,linen);strap(31);break;
    case 'map':paper(4,5,42,40);path([5,17,14,12,21,17,22,29,33,29,37,44,6,44],green,1);line([13,37,10,26,27,20,33,11],red,2);dot(34,11,3,ink);break;
    case 'scrolls':case 'bandage':case 'planks':case 'ingots':
      for(let i=0;i<3;i++)local(25,12+i*13,i===1?-.12:.04,.92,()=>{
        box(4,18,42,14,t==='planks'?oak:t==='ingots'?iron:linen);
        if(t==='planks')grain(7,24,34);
        else if(t==='ingots')line([6,29,9,22,42,22,45,28],silver,2);
        else {box(7,18,4,14,oak);box(24,17,4,16,t==='bandage'?red:dark)}
      });break;
    case 'quill':path([12,35,14,16,25,5,43,3,38,17,31,23,36,22,30,30],linen);line([5,46,36,10],dark,2);break;
    case 'globe':case 'scrying':case 'compass':case 'orrery':case 'sigil':
      if(t==='sigil'){
        spoke(5,()=>line([25,4,37,42,6,18],accent,2.3));dot(25,25,5,gold);break;
      }
      ring(25,25,22,gold,t==='compass'?linen:t==='globe'?water:coal);
      if(t==='globe'){path([10,18,22,11,32,17,26,24,18,24,17,30],green,1);path([34,24,39,28,30,39,26,33],leaf,1);line([8,14,42,36],gold,3)}
      if(t==='compass'){spoke(8,()=>line([25,9,25,13]));path([13,37,23,21,37,13,27,29],red);stud(25,25)}
      if(t==='scrying'){dot(25,25,14,blue);dot(20,18,5,ice,0);dot(29,24,2,linen,0)}
      if(t==='orrery'){dot(25,25,6,wax);spoke(3,i=>{line([25,19,25,11],gold,2);dot(25,12,4,[teal,clay,silver][i])})}
      break;
    case 'telescope':case 'spyglass':
      if(t==='telescope')spoke(3,()=>box(22,3,6,21,dark));
      box(4,17,39,15,iron);box(18,13,22,23,gold);box(38,8,7,33,iron);box(4,14,5,21,dark);
      line([20,16,37,16],linen,2);break;
    case 'dice':
      for(const [x,y,a,n] of [[15,17,.17,5],[34,34,-.24,3]])local(x,y,a,.52,()=>{
        box(5,5,40,40,linen);for(let i=0;i<n;i++)dot([13,25,37,13,37][i],[13,25,37,37,13][i],3,ink,0);
      });break;
    case 'hoard':case 'coins':
      gild(t==='hoard'?66:12,t==='hoard'?3:5);
      if(t==='hoard'){
        local(17,19,-.4,.43,()=>{boards(4,7,42,36,3);strap(12);strap(31)});
        for(const [x,y,col] of [[32,27,red],[33,17,teal],[25,36,blue]])path([x-4,y,x,y-4,x+4,y,x,y+4],col,1);
      }break;
    case 'crown':ring(25,25,17,gold,dark);spoke(6,()=>{path([18,12,25,3,32,12],gold);dot(25,10,2,red)});break;
    case 'harp':path([3,4,38,10,46,21,41,39,31,46,24,42,36,32,37,18,12,12,31,43,23,45],oak);
      for(let i=0;i<5;i++)line([15+i*5,11,27+i*2,38-i*3],gold,1.5);break;
    case 'horn':case 'tusk':case 'talons':
      for(const x of t==='talons'?[10,25,40]:[25])local(x,25,0,1,()=>{
        c.translate(25,0);c.scale(t==='talons'?.35:1,1);c.translate(-25,0);
        path([6,4,28,6,26,19,30,32,43,44,26,40,13,29,8,17],linen);
        line([11,12,20,30,32,39],oak,2);if(t==='horn')box(5,4,25,7,gold);
      });break;
    case 'bats':
      for(const [x,y,a] of [[16,15,-.4],[34,25,.5],[17,36,.25]])local(x,y,a,.62,()=>path([2,9,19,15,24,11,28,15,48,9,40,30,30,26,24,36,18,26,8,30],coal));break;
    case 'mask':case 'skull':case 'hornhelm':
      if(t==='hornhelm'){
        path([4,5,18,16,32,16,46,5,41,26,25,31,8,25],linen);
        dot(25,27,16,iron);box(22,10,6,34,gold);
      }else{
        path([6,21,11,9,23,4,38,8,44,20,40,31,34,34,32,45,17,44,15,34,8,31],t==='skull'?linen:gold);
        if(t==='skull')for(let x=18;x<33;x+=4)line([x,39,x,44]);
        else path([8,17,25,20,43,14,39,28,22,33,10,27],teal);
      }
      for(const x of [16,34])dot(x,25,5,ink,1,t==='skull'?5:2.5);
      path([22,34,25,29,28,34],dark,1);break;
    case 'ribs':case 'fossil':
      if(t==='fossil')path([3,19,12,6,38,8,47,26,33,44,7,39],stone);
      for(let i=0;i<6;i++){
        const y=9+5*i;
        for(const s of [-1,1]){
          const x=25+s*(17-Math.abs(2-i)*2);
          const a=[25,y,x,y+3,x-s*2,y+8];
          line(a,dark,4);line(a,linen,2.2);
        }
      }
      box(23,6,4,36,linen);break;
    case 'bones':case 'driftwood':case 'straw':
      heap(t==='straw'?19:5,(x,y,i)=>local(x,y,i*.82,.57,()=>{
        if(t==='bones')path([3,18,11,19,13,23,37,23,40,18,46,21,43,26,47,30,39,33,36,28,13,28,7,33,3,30,5,25],linen);
        else if(t==='straw')line([5,27,21,22,44,26],i%2?gold:oak,3);
        else{path([4,22,12,24,24,19,21,14,29,21,46,25,32,32,7,29],oak);grain(8,26,30)}
      }),11);break;
    case 'root':case 'coral':
      spoke(t==='root'?5:7,i=>{
        const y=i%2?3:8,clr=t==='root'?dark:clay;
        path([21,28,19,16,12,10,19,12,24,y,23,14,31,8,25,20,29,25],clr,1.4);
        line([23,24,21,16,24,y+3],oak,1.4);
      },v*.57);dot(25,25,6,t==='root'?oak:red);break;
    case 'reeds':case 'kelp':case 'herbs':case 'wreath':
      if(t==='wreath'){
        spoke(12,i=>local(25,11,1.1,.52,()=>sprig(i%2?green:leaf)));
        for(const x of [20,29])dot(x,40,4,red);break;
      }
      for(let i=-2;i<=2;i++)local(25+i*5,24+Math.abs(i)*2,i*.32,.92,()=>sprig(t==='kelp'?teal:i%2?green:leaf));
      if(t==='herbs')box(15,34,20,5,oak);break;
    case 'nest':coil(21,dark);for(const [x,y] of [[18,21],[31,21],[24,33]])dot(x,y,6,linen,1,7);break;
    case 'fungi':case 'caps':case 'shelfcap':case 'spores':case 'barnacles':case 'shells':
      if(t==='spores'){heap(24,(x,y,i)=>dot(x,y,1+i%3,leaf,1));break}
      heap(t==='shelfcap'?3:t==='barnacles'?10:5,(x,y,i)=>{
        const r=t==='barnacles'?5:t==='caps'?7:8;
        const clr=({fungi:teal,caps:clay,shelfcap:oak,barnacles:stone,shells:linen})[t];
        dot(x,y,r,clr,1.4,t==='shelfcap'?5:r);
        if(t==='shells'||t==='barnacles')dot(x,y,r*.43,t==='shells'?oak:dark);
        else for(const [a,b] of [[-3,-2],[1,-3],[3,1]])dot(x+a,y+b,1.2,linen,0);
      },14);break;
    case 'clam':
      path([4,19,9,10,15,8,20,5,28,7,35,6,43,13,46,22,32,43,17,43],linen);
      for(let i=0;i<6;i++)line([25,40,10+i*6,12],oak,1.5);break;
    case 'rock':case 'gravel':case 'sulfur':case 'icefloes':case 'basalt':case 'coals':case 'cinders':case 'offal':
      gems(({rock:1,gravel:16,sulfur:9,icefloes:5,basalt:4,coals:12,cinders:18,offal:6})[t],
        ({rock:stone,gravel:stone,sulfur:gold,icefloes:ice,basalt:iron,coals:coal,cinders:clay,offal:red})[t],
        ({rock:19,gravel:3,sulfur:6,icefloes:8,basalt:10,coals:5,cinders:3,offal:7})[t]);break;
    case 'geode':case 'tidepool':case 'caldera':case 'fumarole':
      path([3,22,8,11,23,4,40,9,46,28,34,42,18,45,4,36],t==='caldera'?coal:stone);
      ring(24,25,t==='fumarole'?10:15,t==='tidepool'?green:dark,({geode:blue,tidepool:water,caldera:clay,fumarole:ink})[t]);
      if(t==='geode')spoke(8,()=>path([21,11,25,19,29,12],ice,1));
      if(t==='tidepool')for(const x of [18,28,31])dot(x,23,x%4+1,ice,.6);
      if(t==='caldera')glow(24,24,7);
      if(t==='fumarole')line([24,25,30,20,24,15,28,7],silver,3);break;
    case 'crystal':case 'obsidian':case 'stalagmite':case 'stalactites':case 'icicles':case 'serac':
      for(let i=-1;i<=1;i++){
        const hanging=['icicles','stalactites'].includes(t);
        local(25+i*11,25+i*3,hanging?Math.PI+i*.11:i*.65,i?.58:.87,
          ()=>shard(({crystal:blue,obsidian:coal,stalagmite:stone,stalactites:stone,icicles:ice,serac:water})[t]));
      }break;
    case 'iceflower':case 'frost':
      spoke(6,()=>{
        if(t==='iceflower')path([25,3,30,14,25,25,20,14],ice,1.3);
        else line([25,4,25,25],water,2.5);
        line([20,9,25,16,30,9],ice,2);
      });dot(25,25,4,linen);break;
    case 'windcrust':case 'lavaropes':
      for(let i=0;i<4;i++){const y=9+i*9;const a=[6,y+4,17,y-3,29,y+3,44,y-4];line(a,t==='windcrust'?water:coal,6);line(a,t==='windcrust'?ice:clay,3)}
      break;
    case 'scorch':spoke(11,i=>path([20,25,26,3+i%4*3,30,26],'#4c2921a9',0));dot(25,25,9,coal,0);break;
    case 'pelt':path([6,6,19,11,25,5,32,11,45,5,38,23,45,44,28,38,25,47,21,38,5,44,12,23],oak);
      for(let i=0;i<4;i++)line([15,13+6*i,25,21+6*i,35,13+6*i],dark,2);break;
    case 'scales':case 'carapace':
      if(t==='carapace')dot(25,25,17,dark,2,22);
      for(let y=0;y<3;y++)for(let x=0;x<3;x++)local(13+x*12+y%2*2,14+y*11,0,.43,()=>path([8,8,42,8,40,25,25,44,11,26],t==='scales'?teal:iron,3));break;
    case 'web':case 'silk':case 'spinner':
      spoke(t==='silk'?5:8,()=>{line([25,3,25,25],silver,1.5);for(let i=7;i<=20;i+=6)line([25,i,25+(25-i)*.71,25-(25-i)*.71],linen,1.2)},.21);
      if(t==='spinner'){spoke(8,()=>line([25,23,19,13,23,7],ink,2));dot(25,25,7,coal,1,10);dot(25,19,4,red)}
      break;
    case 'sacks':case 'silkbag':case 'cocoon':
      for(const x of t==='sacks'?[14,35]:[25])local(x,x===14?22:26,x===14?-.2:.1,1,()=>{
        const w=t==='sacks'?10:17;
        path([25-w,22,20,12,18,5,33,5,30,12,25+w,21,24+w,39,25,44,26-w,39],t==='sacks'?oak:linen);
        line([19,12,31,11],dark,3);
        if(t!=='sacks')for(let i=0;i<4;i++)line([12,21+i*4,37,17+i*5],stone,1.5);
        if(t==='cocoon')line([17,14,32,40,38,23,16,38],silver,2);
      });break;
    case 'keys':case 'shackles':
      if(t==='keys'){
        for(const a of [-.35,.24])local(25,25,a,.93,()=>{
          ring(12,25,9,gold,dark);box(19,22,26,6,gold);box(38,27,6,9,gold);
        });
      }else{
        for(const x of [12,38])ring(x,25,10,iron,coal);
        line([19,26,23,33,28,33,32,25],ink,4);line([19,26,23,33,28,33,32,25],silver,1);
      }break;
    case 'scalespan':box(5,20,40,6,gold);for(const x of [12,38])ring(x,28,9,gold,oak);stud(25,23);break;
    case 'bellows':
      box(3,21,19,7,iron);path([12,20,28,5,39,10,39,38,28,45,12,29],dark);
      path([14,22,29,10,34,14,34,34,29,39,14,27],oak);stud(24,25);
      for(const y of [11,32])box(34,y,13,6,oak);break;
    case 'mould':plinth();for(let i=0;i<2;i++)box(10,11+i*15,30,12,coal);break;
    case 'mallet':case 'paddle':case 'tongs':
      if(t==='tongs'){for(const s of [-1,1])line([25+s*13,44,25-s*6,17,25-s*11,9,25-s*5,4],iron,5);stud(25,25)}
      else{
        box(21,8,8,38,oak);
        if(t==='mallet'){box(4,5,42,16,dark);box(9,5,6,16,iron);grain(19,14,23)}
        else{path([6,4,43,4,40,20,25,25,8,21],oak);grain(11,14,25)}
      }break;
    case 'press':case 'winch':case 'pump':
      boards(4,6,42,38,4);
      if(t==='press'){ring(25,25,17,dark,red);strap(21);dot(25,24,6,iron)}
      if(t==='winch'){for(let i=0;i<7;i++)box(11+i*4,11,4,28,oak,1);for(const x of [7,39])box(x,7,5,36,iron)}
      if(t==='pump'){ring(19,25,14,iron,coal);box(15,20,30,10,iron);dot(39,25,4,ink);line([19,24,14,4],gold,4)}
      break;
    case 'block':dot(25,25,21,dark);dot(24,24,17,oak);dot(23,23,11,'#c49064');grain(10,22,25);line([24,41,29,28,24,26,35,14],ink,1.7);break;
    case 'thread':coil(18,accent);dot(25,25,7,oak);line([33,40,43,45,48,36],accent,2);break;
    case 'fishrack':
      boards(4,5,42,40,3);
      for(const x of [12,25,38]){
        path([x,8,x+5,17,x+1,32,x+5,40,x-5,40,x-1,32,x-5,16],silver,1.2);
        dot(x,14,1,ink);line([x-3,18,x+3,18],iron,2);
      }break;
    case 'shields':
      for(const x of [15,32]){
        ring(x,x-1>20?30:18,13,iron,x===15?teal:red);stud(x,x===15?18:30);
      }break;
    case 'standard':box(3,4,44,5,oak);path([8,8,41,8,43,46,24,34,7,45],accent);path([17,20,25,11,33,20,25,30],gold);break;
    case 'sledge':case 'orecart':case 'handcart':
      for(const y of [5,40])box(3,y,43,5,dark);
      boards(5,10,32,30,4);
      if(t!=='sledge')for(const y of [3,39])box(12,y,15,7,iron);
      if(t==='orecart')local(21,25,0,.7,()=>gems(9,iron,6));
      if(t==='handcart')for(const y of [12,33])box(34,y,14,5,oak);
      break;
    case 'anchor':
      path([22,11,28,11,28,37,39,30,36,27,46,24,45,35,42,33,25,46,8,33,5,36,4,24,14,27,11,30,22,37],iron);
      box(10,15,30,5,oak);ring(25,8,6,iron,coal);break;
    default:throw Error('Missing oak drawing for '+t);
  }
}
