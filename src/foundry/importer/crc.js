const crcTable=Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=n&1?(n>>>1)^0xedb88320:n>>>1;
  return n;
});
export function crc32(bytes){
  let crc=-1;
  for(const b of bytes)crc=(crc>>>8)^crcTable[(crc^b)&255];
  return (~crc)>>>0;
}
