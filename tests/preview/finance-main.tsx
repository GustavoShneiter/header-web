import {useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import Finance from "../../components/finance";
import type {FinanceItem} from "../../lib/workspace-types";
import "../../app/globals.css";
import "../../app/home-week-refinement.css";

// In-memory fixtures only. Nothing in this preview reads or writes an account.
const sample:FinanceItem[]=[
  ["income","Trabalho","Renda principal",5400],
  ["income","Projeto de identidade visual","Freelance",1200],
  ["bill","Aluguel","Moradia",1650],
  ["bill","Supermercado","Alimentação",680],
  ["bill","Restaurantes","alimentacao",260],
  ["bill","Internet e celular","Casa",160],
  ["bill","Transporte","Mobilidade",320],
  ["bill","Plano de saúde","Saúde",410],
  ["planned","Cadeira de trabalho","Escritório",890],
  ["planned","Fim de semana na serra","Viagem",1350],
].map(([kind,title,category,amount],index)=>({id:"preview-"+index,owner_id:"preview",kind,title,category,amount,description:"",product_url:"",photo_url:""} as FinanceItem));

function Preview(){
  const params=new URLSearchParams(location.search);
  const [items,setItems]=useState<FinanceItem[]>(params.has("empty")?[]:params.has("deficit")?sample.filter(item=>item.kind!=="income"):sample);
  const [busy,setBusy]=useState(false),[dark,setDark]=useState(params.get("theme")==="dark");
  useEffect(()=>{document.documentElement.dataset.theme=dark?"dark":"light";},[dark]);
  async function save(item:FinanceItem,photo:File|null){setBusy(true);try{if(params.has("error"))throw Error("Falha de teste ao salvar. Seus dados foram preservados.");let photo_url=item.photo_url;if(photo)photo_url=URL.createObjectURL(photo);setItems(old=>[...old.filter(row=>row.id!==item.id),{...item,photo_url}]);}finally{setBusy(false);}}
  async function remove(item:FinanceItem){if(params.has("error"))throw Error("Falha de teste ao excluir. Tente novamente.");setItems(old=>old.filter(row=>row.id!==item.id));}
  return <div className="workspace"><main style={{maxWidth:1196,padding:"24px clamp(16px,4vw,48px) 48px",margin:"auto"}}><header style={{display:"flex",gap:16,alignItems:"center",justifyContent:"space-between",borderBottom:"1px solid var(--line)",paddingBottom:16,marginBottom:24}}><strong style={{fontSize:22}}>Header<span style={{color:"var(--accent-deep)"}}> ·</span></strong><span style={{fontSize:12,color:"var(--ink)"}}>Prévia · dados de demonstração</span><button style={{padding:12,minHeight:44}} onClick={()=>setDark(!dark)}>{dark?"Tema claro":"Tema escuro"}</button></header><Finance items={items} busy={busy} onSave={save} onDelete={remove}/></main></div>;
}
createRoot(document.getElementById("root")!).render(<Preview/>);
