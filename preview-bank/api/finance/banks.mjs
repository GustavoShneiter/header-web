import {aggregate,bankAccount,bankResult,cleanTransaction,isPluggyOwner,itemIds,pluggyGet} from "../../lib/pluggy-read.mjs";

const sessionOrigin="https://header-web.vercel.app";
const privateHeaders={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const json=(body,status=200)=>Response.json(body,{status,headers:privateHeaders});

/** Preview-only bank endpoint. Production Header remains the session authority. */
export async function GET(request){return handle(request);}
export async function handle(request,{fetcher=fetch,env=process.env,pluggy=pluggyGet,owner=isPluggyOwner}={}){
 const cookie=request.headers.get("cookie")||"";
 if(!cookie||cookie.length>8192)return json({error:"Entre na sua conta."},401);
 let session;
 try{
  const response=await fetcher(sessionOrigin+"/api/auth/get-session",{headers:{Cookie:cookie,Accept:"application/json"},redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000)});
  if(!response.ok)return json({error:"Autenticação temporariamente indisponível."},503);
  session=await response.json();
 }catch{return json({error:"Autenticação temporariamente indisponível."},503);}
 if(!session?.user?.id)return json({error:"Entre na sua conta."},401);
 if(!owner(session.user.email))return json({error:"Acesso não autorizado."},403);
 let ids;
 try{ids=itemIds(env.PLUGGY_ITEM_IDS);if(!env.PLUGGY_CLIENT_ID||!env.PLUGGY_CLIENT_SECRET)throw new Error();}
 catch{return json({configured:false,banks:[],total:{balance:null,included:0,total:4,partial:true}},503);}
 const url=new URL(request.url),accountId=url.searchParams.get("account");
 if(accountId!==null){
  const index=Number(url.searchParams.get("bank")),after=url.searchParams.get("after");
  if(!Number.isInteger(index)||index<0||index>=ids.length||!/^[0-9a-f-]{36}$/i.test(accountId)||after&&after.length>500)return json({error:"Consulta inválida."},400);
  try{
   const list=await pluggy("/accounts?itemId="+encodeURIComponent(ids[index]),fetcher,env);
   if(!Array.isArray(list.results)||!list.results.some(a=>a.id===accountId&&bankAccount(a)))return json({error:"Conta indisponível."},404);
   const params=new URLSearchParams({accountId});if(after)params.set("after",after);
   const page=await pluggy("/v2/transactions?"+params,fetcher,env);
   const next=typeof page.next==="string"?new URLSearchParams(page.next.replace(/^\?/,"")).get("after"):null;
   return json({transactions:Array.isArray(page.results)?page.results.map(cleanTransaction).filter(t=>t.accountId===accountId):[],next});
  }catch{return json({error:"Extrato indisponível. Tente novamente."},502);}
 }
 const banks=await Promise.all(ids.map(async(id,index)=>{
  try{
   const item=await pluggy("/items/"+encodeURIComponent(id),fetcher,env);
   const list=await pluggy("/accounts?itemId="+encodeURIComponent(id),fetcher,env);
   if(!Array.isArray(list.results))throw new Error();
   return bankResult(index,item,list.results);
  }catch{return {index,name:`Banco ${index+1}`,status:"unavailable",updatedAt:null,accounts:[],balance:null};}
 }));
 return json({configured:true,banks,total:aggregate(banks)});
}
