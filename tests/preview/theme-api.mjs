import {mergePreferences,validatePreferencesPatch} from "../../lib/profile-preferences.mjs";

/** Explicit THEME_QA=1 only. Shared memory simulates two clients; never touches an account. */
export function themePreviewApi(){
 let seeded=false;
 const state={tasks:[],events:[],habits:[],challenges:[],finance:[],profile:{id:"theme-preview",display_name:"Conta de demonstração",preferences:{designTheme:"classic",installedThemes:["classic"],theme:"dark",accent:"amber"}}};
 const tables={header_tasks:"tasks",header_events:"events",header_habits:"habits",header_challenges:"challenges",header_finance_items:"finance"};
 return {name:"theme-preview-memory-api",configureServer(server){
  server.middlewares.use(async(req,res,next)=>{
   const url=new URL(req.url,"http://127.0.0.1");
   if(!["/api/workspace","/api/profile","/api/preview-seed"].includes(url.pathname))return next();
   const send=(data,status=200)=>{res.statusCode=status;res.setHeader("Content-Type","application/json");res.setHeader("Cache-Control","no-store");res.end(JSON.stringify(data));};
   try {
    let body="";if(req.method!=="GET")for await(const chunk of req)body+=chunk;
    const input=body?JSON.parse(body):{};
    if(url.pathname==="/api/preview-seed"){
     if(req.method!=="POST")return send({error:"Method not allowed"},405);
     if(!seeded){for(const key of Object.values(tables))if(Array.isArray(input[key]))state[key]=input[key].map(row=>({...row,owner_id:"theme-preview"}));seeded=true;}
     return send({ok:true});
    }
    if(url.pathname==="/api/profile"){
     if(req.method==="PATCH"){
      state.profile.preferences=mergePreferences(state.profile.preferences,validatePreferencesPatch(input.preferences??{}));
      if(input.display_name!==undefined){if(typeof input.display_name!=="string"||!input.display_name.trim())return send({error:"Informe um nome."},400);state.profile.display_name=input.display_name.trim();}
     }else if(req.method!=="GET")return send({error:"Method not allowed"},405);
     return send({profile:state.profile});
    }
    if(req.method==="GET")return send(state);
    const table=req.method==="DELETE"?url.searchParams.get("table"):input.table,key=tables[table];
    if(!key)return send({error:"Tabela inválida na prévia."},400);
    if(req.method==="DELETE")state[key]=state[key].filter(row=>row.id!==url.searchParams.get("id"));
    else if(req.method==="POST"&&Array.isArray(input.rows))for(const row of input.rows)state[key]=[...state[key].filter(old=>old.id!==row.id),{...row,owner_id:"theme-preview"}];
    else return send({error:"Dados inválidos."},400);
    send({ok:true});
   }catch(error){send({error:error instanceof Error?error.message:"Erro na prévia."},400);}
  });
 }};
}
