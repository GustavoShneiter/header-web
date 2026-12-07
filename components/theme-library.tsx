"use client";
import {useEffect,useRef,useState} from "react";
import {Check,Download,LoaderCircle} from "lucide-react";
import {downloadTheme,themeCatalog} from "@/lib/theme-catalog";
import type {DesignTheme,Preferences} from "@/lib/workspace-types";
import "./theme-library.css";

export default function ThemeLibrary({value,onChange,onApply}:{value:Preferences;onChange:(value:Preferences)=>void;onApply?:(value:Preferences)=>Promise<void>}){
 const latest=useRef(value);
 useEffect(()=>{latest.current=value;},[value]);
 const [working,setWorking]=useState<DesignTheme|null>(null),[error,setError]=useState("");
 async function download(id:DesignTheme){
  setWorking(id);setError("");
  try {await downloadTheme(id);onChange({...latest.current,installedThemes:[...new Set([...latest.current.installedThemes,id])]});}
  catch(reason){setError(reason instanceof Error?reason.message:"Não foi possível baixar. Tente novamente.");}
  finally{setWorking(null);}
 }
 async function apply(id:DesignTheme){
  setWorking(id);setError("");
  try {
   await downloadTheme(id);
   const next={...latest.current,designTheme:id,installedThemes:[...new Set([...latest.current.installedThemes,id])]};
   if(onApply)await onApply(next);else onChange(next);
  }catch(reason){setError(reason instanceof Error?reason.message:"Não foi possível aplicar. Tente novamente.");}
  finally{setWorking(null);}
 }
 return <section className="theme-library" aria-labelledby="theme-library-title"><div><h3 id="theme-library-title">Seus temas</h3><p>Baixe e aplique. A escolha acompanha sua conta.</p></div><div className="theme-library-grid">{themeCatalog.map(theme=>{
  const installed=value.installedThemes.includes(theme.id),active=value.designTheme===theme.id;
  return <article key={theme.id}><div className={"theme-art theme-art-"+theme.id} aria-hidden="true"><div className="theme-art-top"><i/><span/><span/></div><div className="theme-art-balance"><span/><strong/></div><div className="theme-art-actions"><i/><i/><i/><i/></div><div className="theme-art-lines"><span/><span/><span/></div></div><div className="theme-library-title"><h4>{theme.name}</h4>{active&&<span><Check size={13}/>Em uso</span>}</div><p>{theme.description}</p><button type="button" className={active?"secondary-button":"primary-button"} disabled={working!==null||active} onClick={()=>void(installed?apply(theme.id):download(theme.id))}>{working===theme.id?<><LoaderCircle size={16} className="theme-loader"/>Preparando…</>:active?<><Check size={16}/>Aplicado</>:installed?"Aplicar tema":<><Download size={16}/>Baixar · {theme.size}</>}</button></article>;
 })}</div>{error&&<p className="form-error" role="alert">{error}</p>}<small>Ao aplicar, os dispositivos conectados recebem o tema na próxima sincronização. No modo offline, a escolha será recebida ao reconectar.</small></section>;
}
