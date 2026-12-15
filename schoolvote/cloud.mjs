// 수업 모드 저장소: Firebase Realtime Database (프로젝트 coding-e1e94, 경로 schoolvote/)
// 로그인 화면 없이 익명 인증만 사용합니다. 권한은 수업 코드 + 개인 참여 코드로 확인합니다.
import {initializeApp,getAuth,signInAnonymously,onAuthStateChanged,connectAuthEmulator,getDatabase,ref,get,set,update,onValue,runTransaction,connectDatabaseEmulator} from './firebase.js';
import {firebaseConfig} from './config.js';

const EMU=new URLSearchParams(location.search).has('emu');
let app,auth,db,ready;
export function connect(){
  if(ready)return ready;
  const cfg=EMU?{apiKey:'demo',projectId:'demo-board',databaseURL:'http://127.0.0.1:9000?ns=demo-board-default-rtdb'}:firebaseConfig;
  app=initializeApp(cfg,'schoolvote');auth=getAuth(app);db=getDatabase(app);
  if(EMU){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectDatabaseEmulator(db,'127.0.0.1',9000)}
  ready=new Promise((resolve,reject)=>{
    const stop=onAuthStateChanged(auth,user=>{if(user){stop();resolve(user)}});
    signInAnonymously(auth).catch(err=>{stop();reject(Error('수업 서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요. ('+(err.code||err.message)+')'))});
  });
  return ready;
}
export const uidNow=()=>auth?.currentUser?.uid;
const R=path=>ref(db,'schoolvote/'+path);
const ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function randomCode(n){const a=new Uint32Array(n);crypto.getRandomValues(a);return [...a].map(x=>ALPHA[x%ALPHA.length]).join('')}
const friendly=err=>{
  const m=String(err?.code||err?.message||err);
  if(/PERMISSION_DENIED|permission/i.test(m))return '권한이 없습니다. 수업 코드와 참여 코드를 다시 확인해 주세요.';
  return '수업 서버 요청을 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.';
};
async function guard(fn){try{return await fn()}catch(err){if(err?.isInput)throw err;throw Error(friendly(err))}}

export async function createRoom({title,size,state}){
  const user=await connect();
  return guard(async()=>{
    let code;
    for(let i=0;i<6;i++){
      code=randomCode(6);
      try{await set(R(`rooms/${code}/meta`),{creator:user.uid,title,capacity:size,createdAt:Date.now()});break}
      catch(err){code=null}
    }
    if(!code)throw Error('수업 코드를 만들지 못했습니다. 다시 시도해 주세요.');
    const hostKey='T'+randomCode(9),keys={[hostKey]:'host'},cards=[];
    for(let i=1;i<=size;i++){let k;do{k=randomCode(8)}while(keys[k]);keys[k]='s:'+i;cards.push(k)}
    await set(R(`keys/${code}`),keys);
    await set(R(`rooms/${code}/hosts/${user.uid}`),hostKey);
    await set(R(`rooms/${code}/state`),{json:JSON.stringify(state),rev:1});
    await set(R(`rooms/${code}/phase`),'proposals');
    return {code,key:hostKey,cards};
  });
}
// 반환: {host:boolean, no:number}
export async function joinRoom(code,key,name){
  const user=await connect();
  return guard(async()=>{
    const meta=(await get(R(`rooms/${code}/meta`))).val();
    if(!meta)throw Object.assign(Error('수업을 찾을 수 없습니다. 수업 코드를 확인해 주세요.'),{isInput:true});
    try{await set(R(`rooms/${code}/hosts/${user.uid}`),key);return {host:true,no:0,capacity:meta.capacity}}catch{}
    try{
      await set(R(`rooms/${code}/members/${user.uid}`),{key,name:name||'',joinedAt:Date.now()});
    }catch{throw Object.assign(Error('참여 코드가 맞지 않습니다. 선생님이 나누어 준 코드를 확인해 주세요.'),{isInput:true})}
    const me=(await get(R(`rooms/${code}/members/${user.uid}`))).val();
    await set(R(`rooms/${code}/joined/${key}`),true);
    return {host:false,no:me?.no||0,capacity:meta.capacity};
  });
}
export async function whoAmI(code){
  const user=await connect();
  const [h,m,meta]=await Promise.all([get(R(`rooms/${code}/hosts/${user.uid}`)).catch(()=>null),get(R(`rooms/${code}/members/${user.uid}`)).catch(()=>null),get(R(`rooms/${code}/meta`)).catch(()=>null)]);
  if(h?.exists())return {host:true,key:h.val(),capacity:meta?.val()?.capacity};
  if(m?.exists())return {host:false,key:m.val().key,name:m.val().name,capacity:meta?.val()?.capacity};
  return null;
}
export async function studentNumber(code,key){
  // 학생 번호는 교사만 읽을 수 있는 키 표에 있으므로, 학생은 자기 키의 번호를 rooms/$code/keyNo/$key 에서 읽습니다.
  const v=(await get(R(`rooms/${code}/keyNo/${key}`)).catch(()=>null))?.val();
  return v||0;
}
// 실시간 구독. cb(partial) 로 바뀐 조각을 전달
export function watch(code,me,cb){
  const subs=[];
  const on=(path,fn)=>subs.push(onValue(R(path),snap=>fn(snap.val()),()=>{}));
  on(`rooms/${code}/state`,v=>cb({state:v}));
  on(`rooms/${code}/phase`,v=>cb({phase:v}));
  on(`rooms/${code}/joined`,v=>cb({joined:Object.keys(v||{}).length}));
  on(`rooms/${code}/voted`,v=>cb({voted:Object.keys(v||{}).length}));
  if(!me.host){
    on(`rooms/${code}/ballots/${me.key}`,v=>cb({ballot:v||{}}));
    on(`rooms/${code}/likes/${me.key}`,v=>cb({liked:Object.keys(v||{})}));
    on(`rooms/${code}/keyNo/${me.key}`,v=>cb({no:v||0}));
  }
  return ()=>subs.forEach(u=>u());
}
// 공유 상태 변경(트랜잭션). mutate(state)가 오류를 던지면 변경하지 않고 오류를 다시 던집니다.
export async function mutateState(code,mutate){
  await connect();
  let failure=null;
  const res=await runTransaction(R(`rooms/${code}/state`),cur=>{
    if(!cur)return cur;
    failure=null;
    try{const s=JSON.parse(cur.json);mutate(s);return {json:JSON.stringify(s),rev:(cur.rev||0)+1}}
    catch(err){failure=err;return}
  },{applyLocally:false}).catch(err=>{throw Error(friendly(err))});
  if(failure)throw failure;
  if(!res.committed)throw Error('다른 학생과 동시에 저장했습니다. 다시 시도해 주세요.');
  return JSON.parse(res.snapshot.val().json);
}
export const setPhase=(code,phase)=>guard(()=>set(R(`rooms/${code}/phase`),phase));
export const writeBallot=(code,key,fields)=>guard(()=>update(R(`rooms/${code}/ballots/${key}`),fields).then(()=>set(R(`rooms/${code}/voted/${key}`),true)));
export const setLike=(code,key,pid,on)=>guard(()=>set(R(`rooms/${code}/likes/${key}/${pid}`),on?true:null));
export const saveNote=(code,key,concept,text)=>guard(()=>set(R(`rooms/${code}/notes/${key}/${concept}`),text||null));
export const logActivity=(code,key,type,text)=>set(R(`rooms/${code}/activity/${key}/${Date.now().toString(36)+randomCode(4)}`),{t:Date.now(),type,text:String(text||'').slice(0,300)}).catch(()=>{});
export async function readNote(code,key,concept){return (await get(R(`rooms/${code}/notes/${key}/${concept}`)).catch(()=>null))?.val()||''}
export async function allBallots(code){return guard(async()=>Object.values((await get(R(`rooms/${code}/ballots`))).val()||{}))}
export async function manage(code){
  return guard(async()=>{
    const keys=(await get(R(`keys/${code}`))).val()||{};
    const members=(await get(R(`rooms/${code}/members`))).val()||{};
    const names={};for(const m of Object.values(members))if(m.name)names[m.key]=m.name;
    const cards=Object.entries(keys).filter(([,r])=>r.startsWith('s:')).sort((a,b)=>Number(a[1].slice(2))-Number(b[1].slice(2))).map(([k])=>k);
    return {hostKey:Object.keys(keys).find(k=>keys[k]==='host'),cards,names};
  });
}
export async function records(code){
  return guard(async()=>{
    const [keys,members,voted,notes,activity]=await Promise.all(['keys/'+code,`rooms/${code}/members`,`rooms/${code}/voted`,`rooms/${code}/notes`,`rooms/${code}/activity`].map(p=>get(R(p)).then(s=>s.val()||{})));
    const byKey={};
    for(const m of Object.values(members)){const no=Number(String(keys[m.key]||'').slice(2))||0;if(!byKey[m.key]||m.name)byKey[m.key]={key:m.key,no,name:m.name||byKey[m.key]?.name||''}}
    return {members:Object.values(byKey).sort((a,b)=>a.no-b.no),voted,notes,activity};
  });
}
export const publishKeyNumbers=(code,cards)=>guard(()=>set(R(`rooms/${code}/keyNo`),Object.fromEntries(cards.map((k,i)=>[k,i+1]))));
