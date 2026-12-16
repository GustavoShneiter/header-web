import {useEffect,useState} from "react";
import {Eye,EyeOff,RefreshCw} from "lucide-react";

type Account={id:string;name:string;balance:number|null};
type Bank={index:number;name:string;status:string;accounts:Account[];balance:number|null};
type Overview={banks:Bank[];total:{included:number;balance:number|null}};
type Entry={id:string;date:string;description:string;amount:number|null;status:string};
type Page={transactions:Entry[];next:string|null};
const endpoint="/api/finance/banks";
const labels:Record<string,string>={ok:"Atualizado",partial:"Dados parciais",attention:"Verifique o consentimento",updating:"Atualizando"};
export function useBanks(userId?:string){
 const [data,setData]=useState<Overview>();
 const [error,setError]=useState("");
 const [revision,refresh]=useState(0);
 const [visible,show]=useState(false);
 useEffect(()=>{
  if(!userId)return;
  const controller=new AbortController();
  async function load(){
   try{
    const res=await fetch(endpoint,{cache:"no-store",signal:controller.signal});
    if(res.status===403||res.status===401){show(false);setData(undefined);return}
    if(!res.ok)throw Error();
    const result=await res.json();
    if(!controller.signal.aborted){setData(result as Overview);setError("");show(true)}
   }catch{if(!controller.signal.aborted){setError("Consulta indisponível. Tente atualizar.");setData(undefined);show(true)}}
  }
  void load();
  const timer=setInterval(()=>{if(!document.hidden)void load()},300000);
  return ()=>{controller.abort();clearInterval(timer)};
 },[userId,revision]);
 return {data,error,visible,reload:()=>refresh(n=>n+1)};
}
type Props={model:ReturnType<typeof useBanks>;statement:boolean;money:(value:number)=>string;hidden:boolean;toggle:()=>void;open:()=>void};
export function Banks({model,statement,money,hidden,toggle,open}:Props){
 const {data,error,reload}=model;
 const format=(value:number|null)=>value==null?"—":money(value);
 const [choice,choose]=useState("");
 const accounts=data?.banks.flatMap(b=>b.accounts.map(a=>({key:b.index+"|"+a.id,label:b.name+" · "+a.name})))??[];
 const selected=accounts.find(a=>a.key===choice)?.key||accounts[0]?.key;
 return <section className="fn-banks">
  <div className="fn-section-heading"><h2>{statement?"Extrato bancário":"Saldo bancário"}</h2><div>
   <button className="fn-icon" aria-label={hidden?"Mostrar valores":"Ocultar valores"} onClick={toggle}>{hidden?<EyeOff size={18}/>:<Eye size={18}/>}</button>
   <button className="fn-icon" aria-label="Atualizar bancos" onClick={reload}><RefreshCw size={17}/></button></div></div>
  {error&&<p role="status">{error}</p>}
  {data&&(!statement?<><strong style={{fontSize:30}}>{format(data.total.balance)}</strong>
   <details><summary>{data.total.included} de {data.banks.length} bancos incluídos{data.total.included<data.banks.length?" · Saldo parcial":""}</summary>
   {data.banks.map(b=><div className="bank-line" key={b.index}><span>{b.name}<small>{labels[b.status]||"Indisponível"}</small></span><strong>{format(b.balance)}</strong></div>)}</details>
   <button className="fn-text-action" onClick={open}>Ver extrato →</button></>:selected?<><select aria-label="Conta bancária" value={selected} onChange={e=>choose(e.target.value)}>{accounts.map(a=><option key={a.key} value={a.key}>{a.label}</option>)}</select>
   <Statement key={selected} account={selected} snapshot={data} format={format}/></>:<p>Nenhuma conta disponível para consulta.</p>)}
 </section>
}
function Statement({account,snapshot,format}:{account:string;snapshot:Overview;format:(n:number|null)=>string}){
 const [page,setPage]=useState<Page>();
 const [cursor,setCursor]=useState("");
 const [retry,repeat]=useState(0);
 const [status,setStatus]=useState("loading");
 useEffect(()=>{setCursor("");setPage(undefined)},[snapshot]);
 useEffect(()=>{
  const controller=new AbortController();
  const [bank,id]=account.split("|");
  const params=new URLSearchParams({bank,account:id});
  if(cursor)params.set("after",cursor);
  setStatus("loading");
  fetch(endpoint+"?"+params,{signal:controller.signal,cache:"no-store"}).then(res=>{if(!res.ok)throw Error();return res.json() as Promise<Page>}).then((result:Page)=>{
   if(controller.signal.aborted)return;
   setPage(old=>({...result,transactions:cursor?[...old?.transactions??[],...result.transactions]:result.transactions}));
   setStatus("ready");
  }).catch(()=>{if(!controller.signal.aborted)setStatus("error")});
  return ()=>controller.abort();
 },[account,cursor,retry,snapshot]);
 return <>{page?.transactions.map(t=><div className="bank-line" key={t.id}><span>{t.description}<small>{t.date.slice(0,10).split("-").reverse().join("/")}{t.status==="PENDING"?" · Pendente":""}</small></span><strong>{format(t.amount)}</strong></div>)}
 {status==="loading"?<p role="status">Carregando extrato…</p>:status==="error"?<button className="fn-text-action" onClick={()=>repeat(n=>n+1)}>Extrato indisponível · Tentar novamente</button>:page?.next?<button className="fn-text-action" onClick={()=>setCursor(page.next!)}>Carregar mais</button>:!page?.transactions.length?<p>Sem movimentações.</p>:null}</>
}

