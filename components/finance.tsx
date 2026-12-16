"use client";

import {Banks,useBanks} from "./banks";
import {useId,useMemo,useState} from "react";
import {ArrowDownLeft,ArrowUpRight,ArrowRight,Calculator,ChevronRight,ExternalLink,Eye,EyeOff,ImageIcon,Info,Plus,Search,ShoppingBag,SlidersHorizontal,Trash2,Wallet,X} from "lucide-react";
import {financeSummary,matchesFinance,simulatePurchase} from "@/lib/finance.mjs";
import type {FinanceItem} from "@/lib/workspace-types";
import {Field,Modal} from "./planner-fields";
import "./finance.css";

const money=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
const blank=(kind:FinanceItem["kind"]):FinanceItem=>({id:crypto.randomUUID(),owner_id:"",kind,title:"",category:"",amount:0,description:"",product_url:"",photo_url:""});
const groupName=(item:FinanceItem)=>item.category.trim()||"Sem grupo";

function FinanceEditor({initial,groups,onSave,onClose}:{initial:FinanceItem;groups:string[];onSave:(item:FinanceItem,photo:File|null)=>Promise<void>;onClose:()=>void}){
  const [draft,setDraft]=useState(initial),[photo,setPhoto]=useState<File|null>(null),[saving,setSaving]=useState(false),[error,setError]=useState("");
  const planned=draft.kind==="planned";
  async function submit(event:React.FormEvent){event.preventDefault();setSaving(true);setError("");try{if(!draft.title.trim())throw new Error("Informe um nome.");if(!Number.isFinite(draft.amount)||draft.amount<=0)throw new Error("Informe um valor maior que zero.");await onSave({...draft,title:draft.title.trim(),category:draft.category.trim(),description:draft.description.trim(),product_url:draft.product_url.trim()},photo);onClose();}catch(reason){setError(reason instanceof Error?reason.message:"Não foi possível salvar.");}finally{setSaving(false);}}
  return <Modal title={planned?"Gasto planejado":draft.kind==="income"?"Fonte de renda":"Conta do mês"} description={planned?"Organize compras por grupos para comparar prioridades. O gasto planejado não altera o saldo previsto.":"Você pode editar ou remover este item quando precisar."} onClose={()=>{if(!saving)onClose();}}><form className="editor-form" onSubmit={submit}><fieldset disabled={saving}><Field label={planned?"O que você pretende comprar?":draft.kind==="income"?"Nome da fonte":"Nome da conta"}><input required autoFocus maxLength={240} value={draft.title} onChange={event=>setDraft({...draft,title:event.target.value})} placeholder={planned?"Ex.: Cadeira para escritório":draft.kind==="income"?"Ex.: Cliente Aurora":"Ex.: Aluguel"}/></Field><div className="form-grid"><Field label={planned?"Valor previsto":"Valor do mês"}><input required min="0.01" step="0.01" type="number" inputMode="decimal" value={draft.amount||""} onChange={event=>setDraft({...draft,amount:Number(event.target.value)})} placeholder="0,00"/></Field><Field label={planned?"Grupo (opcional)":"Tipo / categoria (opcional)"}><input maxLength={120} list={planned?"planned-groups":undefined} value={draft.category} onChange={event=>setDraft({...draft,category:event.target.value})} placeholder={planned?"Ex.: Casa, trabalho, viagem":"Ex.: Cliente, moradia"}/>{planned&&<datalist id="planned-groups">{groups.map(group=><option key={group} value={group}/>)}</datalist>}</Field></div>{planned&&<><Field label="Link do produto (opcional)"><input type="url" value={draft.product_url} onChange={event=>setDraft({...draft,product_url:event.target.value})} placeholder="https://..."/></Field><Field label="Foto da compra (opcional)"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>{const file=event.target.files?.[0]??null;if(file&&file.size>10*1024*1024){setError("A foto deve ter no máximo 10 MB.");event.currentTarget.value="";return;}setError("");setPhoto(file);}}/><small className="helper-text">{photo?photo.name:draft.photo_url?"Foto já salva. Escolha outra para substituir.":"JPG, PNG ou WebP, até 10 MB."}</small></Field>{draft.photo_url&&!photo&&<a className="finance-photo-link" href={draft.photo_url} target="_blank" rel="noreferrer">Abrir foto atual</a>}</>}<Field label={planned?"Descrição / motivo (opcional)":"Observação (opcional)"}><textarea rows={3} maxLength={500} value={draft.description} onChange={event=>setDraft({...draft,description:event.target.value})}/></Field>{error&&<p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button className="primary-button">{saving?"Salvando…":"Salvar"}</button></div></fieldset></form></Modal>;
}

function FinanceRow({item,busy,hidden,onEdit,onDelete}:{item:FinanceItem;busy:boolean;hidden:boolean;onEdit:()=>void;onDelete:()=>void}){
  const Icon=item.kind==="income"?ArrowDownLeft:item.kind==="bill"?ArrowUpRight:ShoppingBag;
  return <article className="fn-record">
    <button className="fn-record-main" onClick={onEdit} disabled={busy} aria-label={"Editar "+item.title}>
      <Icon size={19} aria-hidden="true"/><span><strong>{item.title}</strong><small>{item.category||"Sem categoria"}{item.description?" · "+item.description:""}</small></span>
    </button>
    <strong className={"fn-amount "+(item.kind==="income"?"fn-positive":"")}>{hidden?"••••":(item.kind==="income"?"+ ":"")+money.format(Number(item.amount))}</strong>
    {item.kind==="planned"&&item.product_url&&<a className="fn-icon" href={item.product_url} target="_blank" rel="noreferrer" aria-label={"Abrir produto "+item.title}><ExternalLink size={17}/></a>}
    {item.kind==="planned"&&item.photo_url&&<a className="fn-icon" href={item.photo_url} target="_blank" rel="noreferrer" aria-label={"Abrir foto de "+item.title}><ImageIcon size={17}/></a>}
    <button className="fn-icon" disabled={busy} onClick={onDelete} aria-label={"Excluir "+item.title}><Trash2 size={17}/></button>
  </article>;
}

type Area = "overview" | "activity" | "planned";
type KindFilter = "all" | "income" | "bill";
type Panel = "analysis" | "simulation" | null;

function CategoryRing({categories,total,hidden}:{categories:ReturnType<typeof financeSummary>["categories"];total:number;hidden:boolean}) {
  const parts=categories.slice(0,3);
  if(categories.length>3) {
    const rest=categories.slice(3);
    parts.push({key:"other",label:"Outras",amount:rest.reduce((sum,item)=>sum+Math.round(item.amount*100),0)/100,count:rest.reduce((sum,item)=>sum+item.count,0),share:rest.reduce((sum,item)=>sum+item.share,0)});
  }
  const circumference=2*Math.PI*78;
  let offset=0;
  return <div className="fn-distribution" role="img" aria-label={hidden?"Valores ocultos":"Distribuição das contas por categoria, total de "+money.format(total)}>
    <div className="fn-ring">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r="78" className="fn-ring-track"/>
        {!hidden&&parts.map((part,index)=>{
          const length=part.share/100*circumference;
          const start=offset;offset+=length;
          return <circle key={part.key} cx="100" cy="100" r="78" className={"fn-ring-part fn-series-"+index} strokeDasharray={`${Math.max(0,length-Math.min(3,length*.15))} ${circumference}`} strokeDashoffset={-start} transform="rotate(-90 100 100)"/>;
        })}
      </svg>
      <div><span>Contas</span><strong>{hidden?"••••":money.format(total)}</strong></div>
    </div>
  </div>;
}

export default function Finance({items,busy,onSave,onDelete,userId}:{userId?:string;items:FinanceItem[];busy:boolean;onSave:(item:FinanceItem,photo:File|null)=>Promise<void>;onDelete:(item:FinanceItem)=>Promise<void>}) {
  const banks=useBanks(userId);
  const [statement,setStatement]=useState(false);
  const [editing,setEditing]=useState<FinanceItem|null>(null);
  const [deleting,setDeleting]=useState<FinanceItem|null>(null);
  const [removing,setRemoving]=useState(false);
  const [error,setError]=useState("");
  const [tab,setTab]=useState<Area>("overview");
  const [kindFilter,setKindFilter]=useState<KindFilter>("all");
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("");
  const [hidden,setHidden]=useState(false);
  const [simulation,setSimulation]=useState("");
  const [panel,setPanel]=useState<Panel>(null);
  const searchId=useId(),simulationId=useId();
  const summary=useMemo(()=>financeSummary(items),[items]);
  const groups=useMemo(()=>Array.from(new Set(items.filter(item=>item.kind==="planned").map(groupName))).filter(name=>name!=="Sem grupo").sort((a,b)=>a.localeCompare(b,"pt-BR")),[items]);
  const plans=items.filter(item=>item.kind==="planned");
  const currentItems=items.filter(item=>tab==="planned"?item.kind==="planned":item.kind!=="planned"&&(kindFilter==="all"||item.kind===kindFilter));
  const filtered=currentItems.filter(item=>matchesFinance(item,query,category));
  const total=(rows:FinanceItem[])=>rows.reduce((sum,item)=>sum+Math.round(Number(item.amount)*100),0)/100;
  const showMoney=(value:number)=>hidden?"••••":money.format(value);
  const result=simulatePurchase(summary.balance,Number(simulation));
  const topCategory=summary.categories[0];
  const newKind:FinanceItem["kind"]=tab==="planned"?"planned":kindFilter==="income"?"income":"bill";
  const analysis=hidden?"Valores ocultos":summary.income===0?"Adicione sua renda":summary.balance<0?showMoney(-summary.balance)+" acima da renda":Math.round(summary.committed??0)+"% da renda em contas";

  function navigate(area:Area,filter:KindFilter="all",group="") {
    setStatement(false);setTab(area);setKindFilter(filter);setQuery("");setCategory(group);setError("");
  }
  function editNew(kind:FinanceItem["kind"]) {setEditing(blank(kind));}
  async function remove() {
    if(!deleting)return;
    setRemoving(true);setError("");
    try {await onDelete(deleting);setDeleting(null);}
    catch(reason) {setError(reason instanceof Error?reason.message:"Não foi possível excluir. Tente novamente.");}
    finally {setRemoving(false);}
  }
  const row=(item:FinanceItem)=><FinanceRow key={item.id} item={item} busy={busy||removing} hidden={hidden} onEdit={()=>setEditing(item)} onDelete={()=>{setError("");setDeleting(item);}}/>;

  return <section className="finance-next" aria-label="Planejamento financeiro">
    <header className="fn-heading">
      <h1>Finanças</h1>
      <nav className="fn-nav" aria-label="Áreas financeiras">
        {([["overview","Resumo"],["activity","Movimentações"],["planned","Planos"]] as const).map(([id,label])=><button key={id} aria-current={tab===id?"page":undefined} onClick={()=>navigate(id)}>{label}</button>)}
      </nav>
    </header>
    {tab==="activity"&&banks.visible&&<div className="fn-kind-filter"><button aria-pressed={!statement} onClick={()=>setStatement(false)}>Meus registros</button><button aria-pressed={statement} onClick={()=>setStatement(true)}>Extrato bancário</button></div>}
    {banks.visible&&(tab==="overview"||(tab==="activity"&&statement))&&<Banks model={banks} statement={tab==="activity"} money={showMoney} hidden={hidden} toggle={()=>setHidden(!hidden)} open={()=>{navigate("activity");setStatement(true)}}/>}
    {tab==="activity"&&statement&&banks.visible?null:tab==="overview"?<div className="fn-home-grid">
        <section className="fn-wallet" aria-labelledby="fn-balance-title">
          <div className="fn-wallet-head"><h2 id="fn-balance-title">Saldo previsto</h2><div><button className="fn-icon" aria-label="Entender o saldo previsto" onClick={()=>setPanel("analysis")}><Info size={18}/></button><button className="fn-icon" aria-label={hidden?"Mostrar valores":"Ocultar valores"} aria-pressed={hidden} onClick={()=>setHidden(!hidden)}>{hidden?<EyeOff size={20}/>:<Eye size={20}/>}</button></div></div>
          <strong className={"fn-balance-value "+(summary.balance<0?"fn-negative":"")}>{showMoney(summary.balance)}</strong>
          <div className="fn-wallet-totals">
            <button onClick={()=>navigate("activity","income")}><span><ArrowDownLeft size={16} aria-hidden="true"/>Entradas</span><strong>{showMoney(summary.income)}</strong></button>
            <button onClick={()=>navigate("activity","bill")}><span><ArrowUpRight size={16} aria-hidden="true"/>Contas</span><strong>{showMoney(summary.bills)}</strong></button>
          </div>
        </section>
        <nav className="fn-shortcuts" aria-label="Ações rápidas">
          <button disabled={busy} onClick={()=>editNew("income")}><span><ArrowDownLeft size={23}/></span>Entrada</button>
          <button disabled={busy} onClick={()=>editNew("bill")}><span><ArrowUpRight size={23}/></span>Conta</button>
          <button disabled={busy} onClick={()=>editNew("planned")}><span><ShoppingBag size={22}/></span>Planejar</button>
          <button onClick={()=>setPanel("simulation")}><span><Calculator size={22}/></span>Simular</button>
        </nav>
        <button className={"fn-signal "+(summary.balance<0?"fn-signal-negative":"")} onClick={()=>setPanel("analysis")} aria-label={analysis+". Ver análise"}>
          <Wallet size={19} aria-hidden="true"/><span>{analysis}</span>
          {!hidden&&summary.committed!==null&&<span className="fn-signal-track" aria-hidden="true"><span style={{width:Math.min(100,summary.committed)+"%"}}/></span>}
          <ChevronRight size={18} aria-hidden="true"/>
        </button>

      <section className="fn-category-panel" aria-labelledby="fn-categories-title">
        <div className="fn-section-heading"><h2 id="fn-categories-title">Gastos por categoria</h2><button className="fn-icon" onClick={()=>navigate("activity","bill")} aria-label="Ver todas as contas"><ChevronRight size={19}/></button></div>
        <CategoryRing categories={summary.categories} total={summary.bills} hidden={hidden}/>
        <div className="fn-category-list">{summary.categories.slice(0,3).map((group,index)=><button key={group.key} onClick={()=>navigate("activity","bill",group.key)}><i className={"fn-category-dot fn-series-"+index} aria-hidden="true"/><span>{group.label}<small>{hidden?"••":Math.round(group.share)+"%"}</small></span><strong>{showMoney(group.amount)}</strong><ChevronRight size={16} aria-hidden="true"/></button>)}</div>
        {summary.categories.length>3&&<button className="fn-text-action fn-all-categories fn-other-categories" onClick={()=>navigate("activity","bill")}><span>Outras categorias</span><span>{showMoney(summary.categories.slice(3).reduce((sum,group)=>sum+Math.round(group.amount*100),0)/100)} <ChevronRight size={16}/></span></button>}
      </section>
        <section className="fn-purchases" aria-labelledby="fn-plans-title">
          <div className="fn-section-heading"><h2 id="fn-plans-title">Seus planos</h2><button className="fn-text-action" onClick={()=>navigate("planned")}>Ver todos<ChevronRight size={16}/></button></div>
          {plans.length?<div className="fn-plan-grid">{plans.slice(0,2).map(item=><button key={item.id} className="fn-plan-tile" onClick={()=>setEditing(item)}><ShoppingBag size={22} aria-hidden="true"/><strong>{item.title}</strong><span>{showMoney(Number(item.amount))}</span><ChevronRight className="fn-plan-arrow" size={17} aria-hidden="true"/></button>)}</div>:<button className="fn-new-plan" disabled={busy} onClick={()=>editNew("planned")}><Plus size={22}/><span>Planeje sua próxima compra</span><ChevronRight size={18}/></button>}
        </section>
    </div>:<section className="fn-ledger" aria-labelledby="fn-list-title">
      <div className="fn-section-heading"><div><h2 id="fn-list-title">{tab==="planned"?"Compras planejadas":"Lançamentos"}</h2><p>{currentItems.length} {currentItems.length===1?"item":"itens"}{(tab==="planned"||kindFilter!=="all")&&<> · {showMoney(total(currentItems))}</>}</p></div><button className="fn-primary" disabled={busy} onClick={()=>editNew(newKind)}><Plus size={17}/> {newKind==="planned"?"Nova compra":newKind==="income"?"Nova entrada":"Nova conta"}</button></div>
      {tab==="activity"&&<div className="fn-kind-filter" aria-label="Tipo de lançamento">{([["all","Todos"],["income","Entradas"],["bill","Contas"]] as const).map(([id,label])=><button key={id} aria-pressed={kindFilter===id} onClick={()=>{setKindFilter(id);setCategory("");}}>{label}</button>)}</div>}
      {tab==="planned"&&plans.length>0&&<div className="fn-planned-totals"><span>Total dos planos<strong>{showMoney(summary.planned)}</strong></span><span>Saldo após todos<strong className={summary.afterPlans<0?"fn-negative":""}>{showMoney(summary.afterPlans)}</strong></span></div>}
      <div className="fn-filters"><label className="fn-search" htmlFor={searchId}><Search size={18}/><span className="sr-only">Buscar por nome, categoria ou observação</span><input id={searchId} type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Buscar"/></label>{tab==="activity"&&kindFilter==="bill"&&<label className="fn-select"><SlidersHorizontal size={17}/><span className="sr-only">Filtrar categoria</span><select value={category} onChange={event=>setCategory(event.target.value)}><option value="">Todas as categorias</option>{summary.categories.map(group=><option key={group.key} value={group.key}>{group.label}</option>)}</select></label>}</div>
      {query||category?<div className="fn-filter-summary"><span>{filtered.length} {filtered.length===1?"resultado":"resultados"}{(tab==="planned"||kindFilter!=="all")&&<> · {showMoney(total(filtered))}</>}</span><button className="fn-text-action" onClick={()=>{setQuery("");setCategory("");}}>Limpar<X size={15}/></button></div>:null}
      {filtered.length?filtered.map(row):<div className="fn-empty"><p>{currentItems.length?"Nenhum resultado.":"Nenhum lançamento ainda."}</p><span>{currentItems.length?"Tente outro nome ou limpe os filtros.":"Adicione o primeiro para começar."}</span></div>}
    </section>}
    {panel==="analysis"&&<Modal title="Seu planejamento" description="Entradas menos contas. Este valor é uma previsão, não o saldo do banco." onClose={()=>setPanel(null)}>
      <div className="fn-analysis-detail"><dl><div><dt>Entradas</dt><dd>{showMoney(summary.income)}</dd></div><div><dt>Contas</dt><dd>{showMoney(summary.bills)}</dd></div><div><dt>Saldo previsto</dt><dd>{showMoney(summary.balance)}</dd></div></dl><p>{hidden?"Mostre os valores para consultar a análise.":summary.income===0?"Cadastre sua renda para calcular o comprometimento das contas.":summary.balance<0?"As contas superam a renda em "+showMoney(-summary.balance)+".":Math.round(summary.committed??0)+"% da renda está comprometida com contas."}</p>{topCategory&&!hidden&&<p>Maior categoria: {topCategory.label}, {showMoney(topCategory.amount)}.</p>}<small>Compras planejadas são separadas e não entram no saldo previsto.</small><button className="fn-primary" onClick={()=>{setPanel(null);navigate("activity",summary.income===0?"income":"bill");}}>Revisar lançamentos<ArrowRight size={16}/></button></div>
    </Modal>}
    {panel==="simulation"&&<Modal title="Simular uma compra" description="Compare uma compra com o saldo previsto. A simulação não altera seus lançamentos nem inclui outros planos." onClose={()=>setPanel(null)}>
      <div className="fn-simulator"><label htmlFor={simulationId}>Valor da compra</label><div className="fn-currency-input"><span aria-hidden="true">R$</span><input autoFocus id={simulationId} type="number" min="0" step="0.01" inputMode="decimal" placeholder="0,00" value={simulation} onChange={event=>setSimulation(event.target.value)}/></div><div className="fn-simulation-result" aria-live="polite"><span>Saldo depois da compra</span><strong className={result<0?"fn-negative":""}>{showMoney(result)}</strong><p>{Number(simulation)>0?(result<0?showMoney(-result)+" acima da margem prevista.":"Dentro da margem prevista."):"Informe o valor da compra."}</p></div><button className="fn-primary" disabled={busy||!(Number(simulation)>0)||!Number.isFinite(Number(simulation))} onClick={()=>{setPanel(null);setEditing({...blank("planned"),amount:Math.round(Number(simulation)*100)/100});}}>Planejar esta compra<ArrowRight size={16}/></button></div>
    </Modal>}
    {editing&&<FinanceEditor initial={editing} groups={groups} onSave={onSave} onClose={()=>setEditing(null)}/>}
    {deleting&&<Modal title="Excluir lançamento?" description={"Remover “"+deleting.title+"” do planejamento? Esta ação não pode ser desfeita."} onClose={()=>{if(!removing)setDeleting(null);}}>{error&&<p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><button className="secondary-button" disabled={removing} onClick={()=>setDeleting(null)}>Cancelar</button><button className="primary-button" disabled={removing} onClick={()=>void remove()}>{removing?"Excluindo…":"Excluir"}</button></div></Modal>}
  </section>;
}
