import {createHash,timingSafeEqual} from "node:crypto";

// Fingerprint of the existing Header owner account. It is not a Pluggy credential.
const ownerFingerprint="1a7ca4d6465f85fb25ed666fbd67649c4f2899f8005ca29e52fedffa6cbcc9c1";
export function isPluggyOwner(email){
 const digest=createHash("sha256").update(String(email||"").trim().toLowerCase()).digest();
 return timingSafeEqual(digest,Buffer.from(ownerFingerprint,"hex"));
}
export function itemIds(raw){
 const ids=String(raw||"").split(",").map(x=>x.trim());
 if(ids.length!==4||new Set(ids).size!==4||ids.some(x=>!/^[0-9a-f]{8}-[0-9a-f-]{27,40}$/i.test(x)))throw new Error("PLUGGY_ITEM_IDS deve conter quatro IDs distintos separados por vírgula.");
 return ids;
}
export const bankAccount=a=>a?.type==="BANK"&&["CHECKING_ACCOUNT","SAVINGS_ACCOUNT"].includes(a.subtype)&&a.currencyCode==="BRL";
export function cleanAccount(a){return {id:String(a.id),name:String(a.name||"Conta bancária").slice(0,80),balance:typeof a.balance==="number"&&Number.isFinite(a.balance)?a.balance:null,currency:"BRL"};}
export function cleanTransaction(t){return {id:String(t.id),accountId:String(t.accountId),date:String(t.date||""),description:String(t.description||"Movimentação").slice(0,160),amount:typeof t.amount==="number"&&Number.isFinite(t.amount)?t.amount:null,status:String(t.status||"")};}
export function bankResult(index,item,accounts){
 const usable=accounts.filter(bankAccount).map(cleanAccount);
 const bad=["LOGIN_ERROR","WAITING_USER_INPUT","OUTDATED"].includes(item.status);
 const status=bad?"attention":item.status==="UPDATING"?"updating":item.status!=="UPDATED"?"unavailable":item.executionStatus==="PARTIAL_SUCCESS"||!usable.length||usable.some(a=>a.balance===null)?"partial":"ok";
 return {index,name:String(item.connector?.name||item.name||`Banco ${index+1}`).slice(0,80),status,updatedAt:item.lastUpdatedAt||item.updatedAt||null,accounts:status==="ok"?usable:usable.map(a=>({...a,balance:null})),balance:status==="ok"?usable.reduce((sum,a)=>sum+a.balance,0):null};
}
export function aggregate(banks){const valid=banks.filter(b=>b.status==="ok"&&b.balance!==null);return {balance:valid.length?valid.reduce((sum,b)=>sum+b.balance,0):null,included:valid.length,total:banks.length,partial:valid.length!==banks.length};}

let key=null,expires=0;
export async function pluggyGet(path,fetcher=fetch,env=process.env,retried=false){
 const clientId=env.PLUGGY_CLIENT_ID,clientSecret=env.PLUGGY_CLIENT_SECRET;
 if(!clientId||!clientSecret)throw new Error("Pluggy não configurado.");
 if(!key||Date.now()>expires){
  const auth=await fetcher("https://api.pluggy.ai/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({clientId,clientSecret}),cache:"no-store"});
  if(!auth.ok)throw new Error("Autenticação Pluggy indisponível.");
  const data=await auth.json();if(typeof data.apiKey!=="string")throw new Error("Autenticação Pluggy incompleta.");
  key=data.apiKey;expires=Date.now()+90*60*1000;
 }
 const request=()=>fetcher("https://api.pluggy.ai"+path,{headers:{"X-API-KEY":key},cache:"no-store"});
 let response=await request();
 if(response.status===401&&!retried){key=null;expires=0;return pluggyGet(path,fetcher,env,true);}
 if(!response.ok)throw new Error("Consulta Pluggy indisponível.");
 return response.json();
}
