import {spawnSync} from "node:child_process";
import {Pool} from "pg";
const build=spawnSync(process.execPath,["node_modules/next/dist/bin/next","build"],{stdio:"inherit",env:process.env});
if(build.status!==0)process.exit(build.status??1);
if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL ausente: migração de datas não executada.");
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:1});
try{
 await pool.query(`begin;
 select pg_advisory_xact_lock(2922026);
 alter table header_tasks add column if not exists scheduled_date text;
 update header_tasks set scheduled_date=to_char(date_trunc('week',now() at time zone 'America/Sao_Paulo')::date+((weekday+6)%7),'YYYY-MM-DD') where scheduled_date is null;
 create index if not exists header_tasks_owner_date_idx on header_tasks(owner_id,scheduled_date);
 update header_tasks set period='evening' where period='night';
 commit;`);
 console.log("Planejamento migrado para datas individuais; registros preservados.");
}finally{await pool.end();}
