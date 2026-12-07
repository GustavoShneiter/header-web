import test from "node:test";
import assert from "node:assert/strict";
import {mergePreferences,preferencesPatch,validatePreferencesPatch} from "./profile-preferences.mjs";

test("changes theme and neon without discarding unrelated or future preferences",()=>{
 const remote={accent:"amber",theme:"dark",focus:"Estudar",futureOption:{keep:true},installedThemes:["classic"]};
 const next=mergePreferences(remote,{designTheme:"modern-design",accent:"neon",installedThemes:["classic","modern-design"]});
 assert.equal(next.accent,"neon");assert.equal(next.designTheme,"modern-design");assert.equal(next.theme,"dark");assert.equal(next.focus,"Estudar");assert.deepEqual(next.futureOption,{keep:true});
});
test("a stale device sends only the fields the user actually changed",()=>{
 const base={theme:"dark",accent:"amber",focus:"A",designTheme:"classic",installedThemes:["classic"]};
 const patch=preferencesPatch(base,{...base,accent:"neon"});
 assert.deepEqual(patch,{accent:"neon"});
 const newer=mergePreferences(base,{designTheme:"modern-design",installedThemes:["classic","modern-design"],focus:"B"});
 const result=mergePreferences(newer,patch);
 assert.equal(result.designTheme,"modern-design");assert.equal(result.focus,"B");assert.equal(result.accent,"neon");
});
test("theme library is additive across devices and legacy updates preserve the active theme",()=>{
 const remote={designTheme:"modern-design",installedThemes:["classic","modern-design"]};
 assert.deepEqual(mergePreferences(remote,{installedThemes:["classic"]}).installedThemes,["classic","modern-design"]);
 assert.equal(mergePreferences(remote,{theme:"light"}).designTheme,"modern-design");
});
test("unknown theme packages, malformed colors and incorrect types are rejected",()=>{
 for(const patch of [{designTheme:"https://unsafe.example/theme.js"},{accent:"#fff"},{installedThemes:["unknown"]},{weekStart:7},{compact:"false"},{theme:"neon"},{other:true}])assert.throws(()=>validatePreferencesPatch(patch));
 assert.deepEqual(validatePreferencesPatch({accent:"neon"}),{accent:"neon"});
});
