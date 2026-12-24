/** Only a native exclusive lock can grant permission to load/write a Forgotten Lands save. */
export const FL_WRITER_LOCK_NAME='lb-forgotten-world-exclusive';
export const FL_WRITER_RETRY_MS=[80,150,250,400,500] as const;
type NativeRequest=(name:string,options:{ifAvailable:true},callback:(lock:unknown|null)=>void|Promise<void>)=>Promise<unknown>;
type Callbacks={acquired:(release:()=>void)=>void;waiting:()=>void;busy:()=>void;failed:()=>void};
type Delay=(ms:number)=>Promise<void>;
const delay:Delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
/** Retry only non-blocking native requests; each attempt either owns the lock or performs no save operation. */
export function acquireForgottenWriterLock(request:NativeRequest,callbacks:Callbacks,wait:Delay=delay){
 let cancelled=false;
 async function run(){
  for(let i=0;i<=FL_WRITER_RETRY_MS.length;i++){
   if(cancelled)return;
   let busy=false;
   try{
    await request(FL_WRITER_LOCK_NAME,{ifAvailable:true},lock=>{
     if(cancelled)return;
     if(!lock){busy=true;return;}
     // Promise stays pending for the entire writer session, including storage commits.
     return new Promise<void>(resolve=>{
      let released=false;const release=()=>{if(!released){released=true;resolve();}};
      try{callbacks.acquired(release);}catch{release();callbacks.failed();}
     });
    });
   }catch{if(!cancelled)callbacks.failed();return;}
   if(cancelled||!busy)return;
   if(i===FL_WRITER_RETRY_MS.length){callbacks.busy();return;}
   callbacks.waiting();await wait(FL_WRITER_RETRY_MS[i]);
  }
 }
 void run();
 // Cancel only the pending acquisition; an acquired lock is owned until its explicit release.
 return ()=>{cancelled=true;};
}
