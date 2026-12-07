import assert from "node:assert/strict";
import {Client} from "pg";
import {storeProfilePatch} from "../lib/profile-storage.mjs";

// Temporary table only, checked before the shared production query is invoked.
// Does not select, change or create an actual account profile.
const localModule=process.env.PGLITE_MODULE;
if(!localModule&&!process.env.DATABASE_URL)throw new Error("Set DATABASE_URL or PGLITE_MODULE for the isolated temporary-table check.");
const local=localModule?new (await import(localModule)).PGlite():null;
const client=local?{connect:async()=>{},query:(text,params)=>local.query(text,params),end:()=>local.close()}:new Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:15000});
try {
 await client.connect();await client.query("begin");
 await client.query("create temporary table header_profiles(id text primary key,display_name text not null default '',preferences jsonb not null default '{}'::jsonb,updated_at timestamptz default now()) on commit drop");
 const isolated=(await client.query("select relnamespace=pg_my_temp_schema() isolated from pg_class where oid='header_profiles'::regclass")).rows[0];
 assert.equal(isolated.isolated,true,"test must never resolve a persistent table");
 const sql=async(strings,...parameters)=>{
  let query=strings[0];for(let i=0;i<parameters.length;i++)query+="$"+(i+1)+strings[i+1];
  return (await client.query(query,parameters)).rows;
 };
 const owner="temporary-theme-owner",other="temporary-other-owner";
 await storeProfilePatch(sql,owner,{theme:"dark",focus:"keep",accent:"amber"},"Nome inicial",true);
 await client.query("update header_profiles set preferences=preferences||'{\"futureOption\":{\"keep\":true}}'::jsonb where id=$1",[owner]);
 await storeProfilePatch(sql,other,{accent:"coral"},"Outra conta",true);
 await storeProfilePatch(sql,owner,{designTheme:"modern-design",installedThemes:["classic","modern-design"],accent:"neon"},"ignored",false);
 const [row]=await storeProfilePatch(sql,owner,{theme:"light",installedThemes:["classic"]},"ignored",false);
 assert.equal(row.preferences.designTheme,"modern-design");assert.equal(row.preferences.accent,"neon");assert.equal(row.preferences.theme,"light");
 assert.equal(row.preferences.focus,"keep");assert.deepEqual(row.preferences.futureOption,{keep:true});
 assert.deepEqual(new Set(row.preferences.installedThemes),new Set(["classic","modern-design"]));assert.equal(row.display_name,"Nome inicial");
 const untouched=(await client.query("select * from header_profiles where id=$1",[other])).rows[0];
 assert.equal(untouched.preferences.accent,"coral");assert.equal(untouched.display_name,"Outra conta");
 console.log(`Profile storage (${local?'local Postgres WASM':'Postgres'}): merge, additive library, unchanged preferences and owner isolation passed in an isolated temporary table.`);
} catch(error) {
 console.error("Temporary profile storage verification failed:",error instanceof assert.AssertionError?error.message:error.code||error.name);
 process.exitCode=1;
} finally {await client.query("rollback").catch(()=>{});await client.end().catch(()=>{});}
