import test from "node:test";
import assert from "node:assert/strict";
import {handle} from "../api/finance/banks.mjs";

const ids=["11111111-1111-4111-8111-111111111111","22222222-2222-4222-8222-222222222222","33333333-3333-4333-8333-333333333333","44444444-4444-4444-8444-444444444444"];
const env={PLUGGY_CLIENT_ID:"fictional",PLUGGY_CLIENT_SECRET:"fictional",PLUGGY_ITEM_IDS:ids.join(",")};
const request=(query="",cookie="session=fictional")=>new Request("https://preview.example.test/api/finance/banks"+query,{headers:cookie?{Cookie:cookie}:{}});

test("sem sessão e outra conta param antes da Pluggy",async()=>{
 let called=0;
 const pluggy=async()=>{called++;throw new Error("não deve consultar");};
 assert.equal((await handle(request("",""),{env,pluggy})).status,401);
 const fetcher=async()=>Response.json({user:{id:"other",email:"other@example.test"}});
 assert.equal((await handle(request(),{env,pluggy,fetcher})).status,403);
 assert.equal(called,0);
});

test("quatro bancos fictícios permanecem separados após falha de consentimento",async()=>{
 const fetcher=async(url,options)=>{assert.equal(url,"https://header-web.vercel.app/api/auth/get-session");assert.equal(options.headers.Cookie,"session=fictional");return Response.json({user:{id:"owner",email:"owner@example.test"}});};
 const pluggy=async(path)=>{
  const index=ids.findIndex(id=>path.includes(id));
  if(path.startsWith("/items/"))return {status:index===1?"LOGIN_ERROR":"UPDATED",connector:{name:`Fictício ${index+1}`}};
  if(path.startsWith("/accounts?"))return {results:[{id:`${index+1}`.repeat(36),name:"Corrente",type:"BANK",subtype:"CHECKING_ACCOUNT",currencyCode:"BRL",balance:index===1?999:index*10}]};
  throw new Error("caminho inesperado");
 };
 const response=await handle(request(),{env,fetcher,pluggy,owner:()=>true});
 assert.equal(response.status,200);
 const data=await response.json();
 assert.equal(data.banks.length,4);
 assert.deepEqual(data.banks.map(bank=>bank.status),["ok","attention","ok","ok"]);
 assert.equal(data.total.included,3);
 assert.equal(data.total.balance,50);
 assert.equal(data.total.partial,true);
 assert.equal(data.banks[1].accounts[0].balance,null);
});
