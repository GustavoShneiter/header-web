import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/postcss";
import {fileURLToPath} from "node:url";
import {themePreviewApi} from "./theme-api.mjs";
const path=(v)=>fileURLToPath(new URL(v,import.meta.url));
export default defineConfig({root:path("./"),publicDir:path("../../public"),plugins:[react(),...(process.env.THEME_QA==="1"?[themePreviewApi()]:[]),...(process.env.PLANNER_QA==="1"?[{name:"planner-qa-memory-api",configureServer(server){let tasks=[];server.middlewares.use("/api/workspace",(req,res)=>{res.setHeader("Content-Type","application/json");if(req.method==="GET"){res.end(JSON.stringify({tasks,events:[],habits:[],challenges:[],finance:[],profile:null}));return;}let body="";req.on("data",chunk=>body+=chunk);req.on("end",()=>{try{const value=JSON.parse(body);if(value.table==="header_tasks")for(const row of value.rows)tasks=[...tasks.filter(t=>t.id!==row.id),row];res.end(JSON.stringify({ok:true}));}catch{res.statusCode=400;res.end(JSON.stringify({error:"Invalid QA request"}));}});});}}]:[])],resolve:{alias:[{find:"next/link",replacement:path("./link.tsx")},{find:"@",replacement:path("../../")}]},css:{postcss:{plugins:[tailwind()]}},server:{host:"127.0.0.1",port:5174,strictPort:true,fs:{allow:[path("../../")]}}});
