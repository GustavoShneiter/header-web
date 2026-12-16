import test from "node:test";
import assert from "node:assert/strict";
import {aggregate,bankResult,cleanTransaction,isPluggyOwner,itemIds,pluggyGet} from "./pluggy-read.mjs";

const ids=["11111111-1111-4111-8111-111111111111","22222222-2222-4222-8222-222222222222","33333333-3333-4333-8333-333333333333","44444444-4444-4444-8444-444444444444"];
test("owner gate and exactly four distinct item ids",()=>{assert.equal(isPluggyOwner("other@example.test"),false);assert.deepEqual(itemIds(ids.join(",")),ids);assert.throws(()=>itemIds(ids[0]));assert.throws(()=>itemIds([ids[0],ids[0],ids[2],ids[3]].join(",")));});
test("available balance excludes credit and unknown values",()=>{
 const item={status:"UPDATED",connector:{name:"Banco fictício"}};
 const good=bankResult(0,item,[{id:"a",name:"Corrente",type:"BANK",subtype:"CHECKING_ACCOUNT",currencyCode:"BRL",balance:120},{id:"b",name:"Cartão",type:"CREDIT",subtype:"CREDIT_CARD",currencyCode:"BRL",balance:900},{id:"c",name:"Investimento",type:"INVESTMENT",currencyCode:"BRL",balance:600}]);
 const expired=bankResult(1,{status:"LOGIN_ERROR"},[{id:"d",name:"Conta",type:"BANK",subtype:"SAVINGS_ACCOUNT",currencyCode:"BRL",balance:80}]);
 const missing=bankResult(2,item,[{id:"e",name:"Conta",type:"BANK",subtype:"CHECKING_ACCOUNT",currencyCode:"BRL",balance:null}]);
 const empty=bankResult(3,item,[]);
 assert.equal(good.balance,120);assert.equal(expired.balance,null);assert.equal(missing.balance,null);assert.equal(empty.balance,null);
 assert.deepEqual(aggregate([good,expired,missing,empty]),{balance:120,included:1,total:4,partial:true});
 assert.equal(aggregate([expired,missing]).balance,null);
 assert.deepEqual(cleanTransaction({id:"t",accountId:"a",amount:-5,date:"2026-12-09",description:"Compra"}).amount,-5);
});
test("four fictional institutions stay isolated when one consent fails",()=>{
 const account=(id,balance)=>({id,name:"Conta",type:"BANK",subtype:"CHECKING_ACCOUNT",currencyCode:"BRL",balance});
 const banks=[bankResult(0,{status:"UPDATED"},[account("a",100)]),bankResult(1,{status:"LOGIN_ERROR"},[account("b",200)]),bankResult(2,{status:"UPDATED"},[account("c",0)]),bankResult(3,{status:"UPDATED"},[account("d",75)] )];
 const result=aggregate(banks);assert.equal(result.balance,175);assert.equal(result.included,3);assert.equal(result.partial,true);
 assert.deepEqual(banks.map(bank=>bank.status),["ok","attention","ok","ok"]);
 assert.equal(banks[1].balance,null);
});
test("fictional Pluggy transport authenticates server-side and reads only fixed endpoint",async()=>{
 const calls=[];const fetcher=async(url,options)=>{calls.push({url,method:options.method||"GET",key:options.headers["X-API-KEY"]||null});return {ok:true,status:200,json:async()=>url.endsWith("/auth")?{apiKey:"fictional-key"}:{results:[]}};};
 await pluggyGet("/accounts?itemId=fictional-id",fetcher,{PLUGGY_CLIENT_ID:"fictional-id",PLUGGY_CLIENT_SECRET:"fictional-secret"});
 assert.deepEqual(calls.map(c=>c.method),["POST","GET"]);
 assert.equal(calls[1].url,"https://api.pluggy.ai/accounts?itemId=fictional-id");
 assert.equal(calls[1].key,"fictional-key");
});
