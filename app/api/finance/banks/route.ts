import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {aggregate,bankAccount,bankResult,cleanTransaction,isPluggyOwner,itemIds,pluggyGet} from "@/lib/pluggy-read.mjs";

export const dynamic="force-dynamic";
const privateHeaders={"Cache-Control":"private, no-store"};
export async function GET(request:Request){
 const user=(await auth.api.getSession({headers:await headers()}))?.user;
 if(!user)return Response.json({error:"Entre na sua conta."},{status:401,headers:privateHeaders});
 if(!isPluggyOwner(user.email))return Response.json({error:"Acesso não autorizado."},{status:403,headers:privateHeaders});
 // Reuse the Android gateway until this deployment has its own Pluggy configuration.
 if(!process.env.PLUGGY_CLIENT_ID&&!process.env.PLUGGY_CLIENT_SECRET&&!process.env.PLUGGY_ITEM_IDS){
   const target=new URL("https://header-pq83rebfe-gustavoshneiter1111-1806.vercel.app/api/finance/banks");
   const params=new URL(request.url).searchParams;
   for(const key of ["bank","account","after"])if(params.has(key))target.searchParams.set(key,params.get(key)!);
   const cookie=(request.headers.get("cookie")||"").split(";").map(v=>v.trim()).filter(v=>/^(?:__Secure-)?better-auth\.session_token=/.test(v)).join("; ");
   try{
     const response=await fetch(target,{headers:{cookie},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(25000)});
     if(response.headers.get("content-type")?.includes("application/json"))return Response.json(await response.json(),{status:response.status,headers:privateHeaders});
   }catch{}
   return Response.json({error:"Consulta indisponível"},{status:503,headers:privateHeaders});
 }
 let ids:string[];
 try{ids=itemIds(process.env.PLUGGY_ITEM_IDS);if(!process.env.PLUGGY_CLIENT_ID||!process.env.PLUGGY_CLIENT_SECRET)throw new Error();}
 catch{return Response.json({configured:false,banks:[],total:{balance:null,included:0,total:4,partial:true}},{status:503,headers:privateHeaders});}
 const url=new URL(request.url),index=Number(url.searchParams.get("bank"));
 const accountId=url.searchParams.get("account"),after=url.searchParams.get("after");
 if(accountId!==null){
  if(!Number.isInteger(index)||index<0||index>3||!/^[0-9a-f-]{36}$/i.test(accountId)||after&&after.length>500)return Response.json({error:"Consulta inválida."},{status:400,headers:privateHeaders});
  try{
   const list=await pluggyGet("/accounts?itemId="+encodeURIComponent(ids[index]));
   if(!Array.isArray(list.results)||!list.results.some((a:Record<string,unknown>)=>a.id===accountId&&bankAccount(a)))return Response.json({error:"Conta indisponível."},{status:404,headers:privateHeaders});
   const params=new URLSearchParams({accountId});if(after)params.set("after",after);
   const page=await pluggyGet("/v2/transactions?"+params);
   const next=typeof page.next==="string"?new URLSearchParams(page.next.replace(/^\?/,"")).get("after"):null;
   return Response.json({transactions:Array.isArray(page.results)?page.results.map(cleanTransaction).filter((t:{accountId:string})=>t.accountId===accountId):[],next},{headers:privateHeaders});
  }catch{return Response.json({error:"Extrato indisponível. Tente novamente."},{status:502,headers:privateHeaders});}
 }
 const banks=await Promise.all(ids.map(async(id,i)=>{
  try{const item=await pluggyGet("/items/"+encodeURIComponent(id));const list=await pluggyGet("/accounts?itemId="+encodeURIComponent(id));if(!Array.isArray(list.results))throw new Error();return bankResult(i,item,list.results);}
  catch{return {index:i,name:`Banco ${i+1}`,status:"unavailable",updatedAt:null,accounts:[],balance:null};}
 }));
 return Response.json({configured:true,banks,total:aggregate(banks)},{headers:privateHeaders});
}
