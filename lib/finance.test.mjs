import test from "node:test";
import assert from "node:assert/strict";
import {financeSummary,matchesFinance,simulatePurchase} from "./finance.mjs";
const item = (kind, amount, category = "", title = "Conta") => ({kind, amount, category, title, description:""});

test("sums money in cents and keeps future purchases outside the planning balance", () => {
  const s = financeSummary([item("income",0.3),item("bill",0.1),item("bill",0.2),item("planned",120)]);
  assert.equal(s.balance,0);
  assert.equal(s.afterPlans,-120);
  assert.equal(s.committed,100);
});
test("groups all bills by normalized category and orders the actual totals", () => {
  const s = financeSummary([item("bill",100,"Saúde"),item("bill",50," saude "),item("bill",120,"Casa"),item("bill",10)]);
  assert.equal(s.categories.length,3);
  assert.deepEqual(s.categories[0],{key:"saude",label:"Saúde",amount:150,count:2,share:150/280*100});
  assert.equal(s.categories.reduce((sum,c)=>sum+c.amount,0),s.bills);
  assert.ok(Math.abs(s.categories.reduce((sum,c)=>sum+c.share,0)-100)<0.00001);
});
test("no income has no meaningful commitment percentage, including negative balance", () => {
  const empty = financeSummary([]);
  assert.equal(empty.committed,null);
  assert.equal(empty.balance,0);
  const deficit = financeSummary([item("bill",500)]);
  assert.equal(deficit.committed,null);
  assert.equal(deficit.balance,-500);
  assert.equal(financeSummary([item("income",100),item("bill",150)]).committed,150);
});
test("search and drilldown use the same category normalization, including missing categories", () => {
  const bill = item("bill",20,"Saúde","Remédio");
  assert.ok(matchesFinance(bill,"remedio","saude"));
  assert.equal(matchesFinance(bill,"aluguel","saude"),false);
  assert.ok(matchesFinance(item("bill",10),"","sem categoria"));
  assert.ok(matchesFinance(item("bill",10,"   "),"","sem categoria"));
});
test("purchase simulation is read-only and computes a signed balance in cents", () => {
  assert.equal(simulatePurchase(0.3,0.1),0.2);
  assert.equal(simulatePurchase(100,125),-25);
  assert.equal(simulatePurchase(-20,10),-30);
  assert.equal(simulatePurchase(100,NaN),100);
});
