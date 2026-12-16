// For comparison run git archive --format=tar -o tmp/roads-base/src.tar b237df7 src
// in the project root after creating tmp/roads-base. Extract there with tar -xf tmp/roads-base/src.tar -C tmp/roads-base.
export function cases(batch){
  return 'linear crossroads clustered radial mining agricultural woodland riverside fortified'.split(' ').map((settlementPattern,i)=>({
    theme:'settlement',seed:settlementPattern+'-'+batch,settlementPattern,rooms:[9,18,32,48][batch],
    landscape:['fields','forest','mountains','caves'][i===6?1:i===4?2:(batch+i)%4],
    entrances:1+(i+batch)%3,river:i===7?'through':i===1&&batch>1?'outside':'off',
    townCenter:['well','stones','tree','shaft','market'][(i+batch)%5],palette:'parchment'
  }));
}
