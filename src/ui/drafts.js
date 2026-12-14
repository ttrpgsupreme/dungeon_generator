import {importDungeon} from '../core/validation.js';

let connection;
function database(){
  if(!connection)connection=new Promise((resolve,reject)=>{
    const request=indexedDB.open('delve-forge',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
    request.onblocked=()=>reject(new Error('Draft database is blocked.'));
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      db.onversionchange=()=>{db.close();connection=null;};
      db.onclose=()=>{connection=null;};
      resolve(db);
    };
  }).catch(error=>{connection=null;throw error;});
  return connection;
}

async function transaction(key,record){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('drafts',record?'readwrite':'readonly');
    const store=tx.objectStore('drafts');
    const request=record?store.put(record,key):store.get(key);
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error);
  });
}

// Keep the same world, user and seed keys. Check the fallback first when
// a more recent write ran out of database quota or storage was disabled.
export async function loadDraft(key){
  let primary,backup,legacy;
  try{primary=await transaction(key);}catch{/* Local storage may still work. */}
  try{
    legacy=localStorage.getItem(key);
    backup=JSON.parse(localStorage.getItem(key+':fallback'));
  }catch{/* Storage can be unavailable in private browsing. */}
  const candidates=[backup,primary].filter(Boolean).sort((a,b)=>b.saved-a.saved);
  for(const record of candidates){
    try{return importDungeon(JSON.stringify(record.model));}catch{/* Try the next intact draft. */}
  }
  if(legacy)try{return importDungeon(legacy);}catch{/* Ignore obsolete maps. */}
}

export async function saveDraft(key,model){
  const record={saved:Date.now(),model};
  try{
    await transaction(key,record);
  }catch{
    localStorage.setItem(key+':fallback',JSON.stringify(record));
    return;
  }
  // Only retire the old draft once IndexedDB has committed the new one.
  try{
    localStorage.removeItem(key);
    localStorage.removeItem(key+':fallback');
  }catch{/* No local storage access is needed after a successful commit. */}
}
