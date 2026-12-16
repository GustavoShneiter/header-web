"use client";
import {useEffect,useState,type ReactNode} from "react";
import {ArrowRight,BookOpen,CalendarDays,ChartNoAxesCombined,Check,CheckCheck,ChevronDown,ChevronLeft,ChevronRight,Columns3,FileText,Flame,Focus,House,LayoutGrid,ListTodo,Menu,Moon,MoreHorizontal,Pause,Play,Plus,RotateCcw,Settings2,SlidersHorizontal,Sun,Sunrise,Sunset,Target,Timer,Wallet,X} from "lucide-react";
import Finance from "./finance";
import {TaskEditor,EventEditor,HabitEditor,ChallengeEditor,CheckInEditor} from "./planner-editors";
import {Field,Modal} from "./planner-fields";
import {calendarDays,dateKey,duplicatedTasks,editedTasks,parseDate,subtree,taskDate,weekDays} from "../lib/planner.mjs";
import {financeSummary} from "../lib/finance.mjs";
import type {Challenge,Event,FinanceItem,Habit,Task} from "../lib/workspace-types";
import {accentColors} from "../lib/profile-preferences.mjs";
import type {Preferences} from "../lib/workspace-types";
import Pomodoro from "./pomodoro";
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem,DropdownMenuSeparator} from "./ui/dropdown-menu";
import "./modern-design.css";

export const screens=[
  {id:"overview",label:"Início",title:"Visão geral",icon:House},
  {id:"week",label:"Semana",title:"Planejamento semanal",icon:Columns3},
  {id:"calendar",label:"Agenda",title:"Agenda",icon:CalendarDays},
  {id:"evolution",label:"Evolução",title:"Hábitos e desafios",icon:ChartNoAxesCombined},
  {id:"finance",label:"Finanças",title:"Financeiro",icon:Wallet},
  {id:"focus",label:"Foco",title:"Foco",icon:Timer},
] as const;
type Screen=(typeof screens)[number]["id"];
const weekdays=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
const periods=[{id:"morning",name:"Manhã",icon:Sunrise},{id:"afternoon",name:"Tarde",icon:Sunset},{id:"evening",name:"Noite",icon:Moon}];
const money=new Intl.NumberFormat("pt-BR",{style:"currency",currency:"BRL"});
const shortDate=(date:Date)=>date.toLocaleDateString("pt-BR",{day:"numeric",month:"short"}).replace(" de "," ").replace(".","");
const clock=(seconds:number)=>Math.floor(seconds/60).toString().padStart(2,"0")+":"+(seconds%60).toString().padStart(2,"0");
const emptyTask=(date:string,period="morning"):Task=>({id:crypto.randomUUID(),owner_id:"",title:"",scheduled_date:date,weekday:parseDate(date).getDay(),period,parent_id:null,is_parent:false,completed:false,position:0,description:"",due_time:"",kind:"check",background:"",text_color:"",accent:"#ffd43b"});

function SectionHead({title,action,onAction}:{title:string;action?:string;onAction?:()=>void}) {
  return <div className="rd-section-head"><h2>{title}</h2>{action&&<button className="rd-text-button" onClick={onAction}>{action}<ChevronRight size={16}/></button>}</div>;
}
function Empty({children,onAdd}:{children:ReactNode;onAdd?:()=>void}) {
  return <div className="rd-empty"><p>{children}</p>{onAdd&&<button className="rd-text-button" onClick={onAdd}><Plus size={16}/>Adicionar</button>}</div>;
}

export type ModernData={tasks:Task[];events:Event[];habits:Habit[];challenges:Challenge[];finance:FinanceItem[]};
export type ModernAccount={userId:string;name:string;preferences:Preferences;resolvedTheme:"light"|"dark";busy:boolean;data:ModernData;onDataChange:(patch:Partial<ModernData>)=>Promise<void>;onFinanceSave:(item:FinanceItem,photo:File|null)=>Promise<void>;onProfile:()=>void;onAppearance:(theme:"light"|"dark")=>Promise<void>};
const emptyData:ModernData={tasks:[],events:[],habits:[],challenges:[],finance:[]};

export default function ModernWorkspace({initialScreen="overview",initialTheme="dark",phone=false,embedded=false,initialData=emptyData,fixedDate,demoFocus=false,account}:{initialScreen?:string;initialTheme?:"light"|"dark";phone?:boolean;embedded?:boolean;initialData?:ModernData;fixedDate?:Date;demoFocus?:boolean;account?:ModernAccount}) {
  const [screen,setScreen]=useState<Screen>(screens.some(s=>s.id===initialScreen)?initialScreen as Screen:"overview");
  const [localTheme,setLocalTheme]=useState(initialTheme);
  const [localName,setLocalName]=useState("Gustavo");
  const [localAccent,setAccent]=useState("#ffd43b");
  const [localData,setLocalData]=useState<ModernData>(initialData);
  const [today,setToday]=useState(()=>fixedDate??new Date());
  const [error,setError]=useState("");
  const theme=account?.resolvedTheme??localTheme;
  const name=account?.name??localName;
  const accent=account?accentColors[account.preferences.accent]:localAccent;
  const accentDeep=accent==="#a3ff12"?(theme==="dark"?"#b8ff4f":"#436900"):(theme==="dark"?accent:"#62656a");
  const data=account?.data??localData;
  const {tasks,events,habits,challenges,finance}=data;
  const todayKey=dateKey(today);
  const weekStart=account?.preferences.weekStart??1;
  async function changeData<K extends keyof ModernData>(key:K,update:ModernData[K]|((previous:ModernData[K])=>ModernData[K])) {
    const next=typeof update==="function"?update(data[key]):update;
    if(account)await account.onDataChange({[key]:next});
    else setLocalData(old=>({...old,[key]:next}));
  }
  const setTasks=(value:Task[]|((old:Task[])=>Task[]))=>changeData("tasks",value);
  const setEvents=(value:Event[]|((old:Event[])=>Event[]))=>changeData("events",value);
  const setHabits=(value:Habit[]|((old:Habit[])=>Habit[]))=>changeData("habits",value);
  const setChallenges=(value:Challenge[]|((old:Challenge[])=>Challenge[]))=>changeData("challenges",value);
  const setFinance=(value:FinanceItem[]|((old:FinanceItem[])=>FinanceItem[]))=>changeData("finance",value);
  function fire(work:Promise<unknown>) {void work.catch(reason=>setError(reason instanceof Error?reason.message:"Não foi possível salvar. Tente novamente."));}
  function setTheme(next:"light"|"dark") {if(account)fire(account.onAppearance(next));else setLocalTheme(next);}
  const setName=setLocalName;
  const [taskEditor,setTaskEditor]=useState<Task|null>(null);
  const [eventEditor,setEventEditor]=useState<Event|null>(null);
  const [habitEditor,setHabitEditor]=useState<Habit|null>(null);
  const [challengeEditor,setChallengeEditor]=useState<Challenge|null>(null);
  const [checkIn,setCheckIn]=useState<Challenge|null>(null);
  const [menu,setMenu]=useState(false),[profile,setProfile]=useState(false);
  const [evolutionTab,setEvolutionTab]=useState<"habits"|"challenges"|"history">("habits");
  const [anchor,setAnchor]=useState(today),[selectedDay,setSelectedDay]=useState(todayKey);
  const [month,setMonth]=useState(new Date(today.getFullYear(),today.getMonth(),1)),[agendaDay,setAgendaDay]=useState(todayKey);
  const [expanded,setExpanded]=useState<Set<string>>(new Set(data.tasks.filter(task=>task.is_parent).map(task=>task.id)));
  const [showArchived,setShowArchived]=useState(false);
  const [remove,setRemove]=useState<{kind:"tasks"|"events";id:string;title:string}|null>(null);
  const [focusTask,setFocusTask]=useState("");
  const [focusSettings,setFocusSettings]=useState(false);
  const [focusDraft,setFocusDraft]=useState({minutes:25,rest:5});
  const [timer,setTimer]=useState({mode:"focus" as "focus"|"rest",running:false,remaining:25*60,deadline:0,minutes:25,rest:5,focusSeconds:demoFocus?3000:0,cycles:demoFocus?2:0,records:!demoFocus?[]:[{id:"s1",time:"09:25",minutes:25},{id:"s2",time:"08:45",minutes:25}]});

  useEffect(()=>{
    document.documentElement.dataset.theme=theme;
    document.documentElement.dataset.prototype="banking";
    document.documentElement.style.setProperty("--accent",accent);
    return()=>{document.documentElement.style.removeProperty("--accent");delete document.documentElement.dataset.prototype;};
  },[theme,accent]);
  useEffect(()=>{if(fixedDate)return;const tick=window.setInterval(()=>setToday(new Date()),30000);return()=>window.clearInterval(tick);},[fixedDate]);
  useEffect(()=>{
    if(!timer.running)return;
    const tick=window.setInterval(()=>{
      const now=Date.now();
      setTimer(old=>{
        if(!old.running)return old;
        const remaining=Math.max(0,Math.ceil((old.deadline-now)/1000));
        if(remaining)return {...old,remaining};
        return {...old,running:false,remaining:0,focusSeconds:old.focusSeconds+(old.mode==="focus"?old.minutes*60:0),cycles:old.cycles+(old.mode==="focus"?1:0),records:old.mode==="focus"?[{id:String(old.deadline),time:new Date(now).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}),minutes:old.minutes},...old.records]:old.records};
      });
    },250);
    return()=>window.clearInterval(tick);
  },[timer.running]);

  const week=weekDays(anchor,weekStart) as Date[];
  const dailyTasks=tasks.filter(t=>taskDate(t)===todayKey&&!t.is_parent&&t.kind==="check");
  const done=dailyTasks.filter(t=>t.completed).length;
  const nextTask=dailyTasks.find(t=>!t.completed);
  const todayEvents=events.filter(event=>event.date===todayKey).sort((a,b)=>a.time.localeCompare(b.time));
  const activeHabits=habits.filter(h=>!h.archived&&h.days.includes(today.getDay()));
  const habitsDone=activeHabits.filter(h=>h.completions.includes(todayKey)).length;
  const financeTotals=financeSummary(finance);
  const selectedTasks=tasks.filter(t=>taskDate(t)===selectedDay&&!t.is_parent&&t.kind==="check");
  const selectedDone=selectedTasks.filter(t=>t.completed).length;
  const historyDays=Array.from({length:14},(_,i)=>new Date(today.getFullYear(),today.getMonth(),today.getDate()-13+i,12));
  const historyTotals=historyDays.map(day=>({day,total:habits.filter(h=>h.completions.includes(dateKey(day))).length}));
  const habitsTotal=historyTotals.reduce((sum,item)=>sum+item.total,0);
  const eligibleDays=week.filter(day=>dateKey(day)<=todayKey);
  const scheduledHabits=habits.filter(h=>!h.archived).reduce((sum,h)=>sum+eligibleDays.filter(day=>h.days.includes(day.getDay())).length,0);
  const weeklyHabitDone=habits.filter(h=>!h.archived).reduce((sum,h)=>sum+eligibleDays.filter(day=>h.days.includes(day.getDay())&&h.completions.includes(dateKey(day))).length,0);

  function openProfile() {if(account)account.onProfile();else setProfile(true);}
  function navigate(next:Screen) {setScreen(next);setMenu(false);}
  function newTaskFor(date:string,period=account?.preferences.defaultPeriod??"morning"):Task{return {...emptyTask(date,period),owner_id:account?.userId||"",position:tasks.reduce((max,task)=>Math.max(max,task.position),-1)+1,accent};}
  function newEvent(date=agendaDay) {setEventEditor({id:crypto.randomUUID(),owner_id:"",title:"",date,time:"",type:"Pessoal",description:"",color:"#9a81dc",completed:false});}
  function openFocusSettings() {setFocusDraft({minutes:timer.minutes,rest:timer.rest});setFocusSettings(true);}
  function newHabit() {setHabitEditor({id:crypto.randomUUID(),owner_id:"",title:"",goal:"",days:[1,2,3,4,5],completions:[],color:accent,archived:false});}
  function newChallenge() {setChallengeEditor({id:crypto.randomUUID(),owner_id:"",title:"",situation:"",desired:"",strategy:"",checks:[],archived:false});}
  function toggleHabit(habit:Habit,date=todayKey) {fire(setHabits(old=>old.map(h=>h.id===habit.id?{...h,completions:h.completions.includes(date)?h.completions.filter(key=>key!==date):[...h.completions,date]}:h)));}
  function toggleTask(task:Task) {fire(setTasks(old=>old.map(t=>t.id===task.id?{...t,completed:!t.completed}:t)));}
  function shiftWeek(amount:number) {const next=new Date(anchor);next.setDate(next.getDate()+amount*7);setAnchor(next);setSelectedDay(dateKey((weekDays(next,weekStart) as Date[])[0]));}
  async function saveTask(task:Task) {const changed=editedTasks(tasks,task) as Task[];await setTasks(old=>[...old.filter(t=>!changed.some(row=>row.id===t.id)),...changed]);}
  function taskLine(task:Task,nested=false,path:string[]=[]):ReactNode {
    if(path.includes(task.id))return null;
    const children=tasks.filter(t=>t.parent_id===task.id&&taskDate(t)===taskDate(task));
    const isGroup=task.is_parent||children.length>0;
    if(account&&!account.preferences.showCompleted&&task.completed&&!children.some(child=>!child.completed))return null;
    return <div className={"rd-task "+(nested?"rd-nested ":"")+(task.completed?"rd-done":"")} key={task.id}>
      <div className="rd-task-line">
        {isGroup?<button className="rd-check rd-group-toggle" aria-label={(expanded.has(task.id)?"Recolher ":"Expandir ")+task.title} aria-expanded={expanded.has(task.id)} onClick={()=>setExpanded(old=>{const next=new Set(old);if(next.has(task.id))next.delete(task.id);else next.add(task.id);return next;})}><ChevronDown size={17} style={{rotate:expanded.has(task.id)?undefined:"-90deg"}}/></button>:task.kind==="note"?<span className="rd-note-icon"><FileText size={18}/></span>:<button className="rd-check" role="checkbox" aria-checked={task.completed} aria-label={"Concluir "+task.title} onClick={()=>toggleTask(task)}>{task.completed&&<Check size={15}/>}</button>}
        <button className="rd-task-copy" onClick={()=>setTaskEditor(task)}><strong>{task.title}</strong>{task.due_time&&<time>{task.due_time}</time>}{isGroup&&children.length>0&&<small>{children.filter(t=>t.completed).length}/{children.length} etapas</small>}</button>
        <DropdownMenu><DropdownMenuTrigger asChild><button className="rd-icon" aria-label={"Opções de "+task.title}><MoreHorizontal size={17}/></button></DropdownMenuTrigger><DropdownMenuContent className="planner-menu" align="end"><DropdownMenuItem onSelect={()=>setTaskEditor(task)}>Editar / mover</DropdownMenuItem><DropdownMenuItem onSelect={()=>setTaskEditor({...newTaskFor(taskDate(task),task.period),parent_id:task.id})}>Adicionar subtarefa</DropdownMenuItem><DropdownMenuItem disabled={account?.busy} onSelect={()=>fire(setTasks(old=>[...old,...duplicatedTasks(old,task.id,()=>crypto.randomUUID()) as Task[]]))}>Duplicar com subtarefas</DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuItem onSelect={()=>{setError("");setRemove({kind:"tasks",id:task.id,title:task.title});}}>Excluir</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
      </div>
      {isGroup&&expanded.has(task.id)&&children.map(child=>taskLine(child,true,[...path,task.id]))}
    </div>;
  }
  function eventLine(event:Event) {
    return <article className={"rd-event "+(event.completed?"rd-done":"")} key={event.id}>
      <time>{event.time||"Dia todo"}</time><span className="rd-event-line" style={{background:event.color}}/>
      <button className="rd-event-copy" onClick={()=>setEventEditor(event)}><strong>{event.title}</strong><small>{event.type}</small></button>
      <button className="rd-check" role="checkbox" aria-checked={event.completed} aria-label={"Concluir "+event.title} onClick={()=>fire(setEvents(old=>old.map(e=>e.id===event.id?{...e,completed:!e.completed}:e)))}>{event.completed&&<Check size={15}/>}</button>
      <DropdownMenu><DropdownMenuTrigger asChild><button className="rd-icon" aria-label={"Opções de "+event.title}><MoreHorizontal size={17}/></button></DropdownMenuTrigger><DropdownMenuContent className="planner-menu" align="end"><DropdownMenuItem onSelect={()=>setEventEditor(event)}>Editar</DropdownMenuItem><DropdownMenuItem onSelect={()=>{setError("");setRemove({kind:"events",id:event.id,title:event.title});}}>Excluir</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
    </article>;
  }
  const title=screen==="overview"?"Seu dia":screen==="week"?"Sua semana":screen==="calendar"?"Agenda":screen==="evolution"?"Evolução":"Foco";
  return <div className={"header-prototype "+(phone?"rd-phone ":"")+(account?.preferences.compact?"rd-compact":"")} data-theme={theme} style={{"--accent":accent,"--accent-deep":accentDeep} as React.CSSProperties}>
    {!account&&!embedded&&<div className="rd-preview-bar"><span>Protótipo · dados de demonstração</span><a href={"/redesign.html?gallery&theme="+theme}><LayoutGrid size={14}/>Todas as telas</a></div>}
    <div className="rd-frame">
      <header className="rd-topbar"><button className="rd-brand" onClick={()=>navigate("overview")} aria-label="Header, início"><span className="rd-mark" aria-hidden="true"><i/><i/><i/></span>Header</button>
        <nav className="rd-desktop-nav" aria-label="Navegação principal">{screens.map(item=><button key={item.id} aria-current={screen===item.id?"page":undefined} onClick={()=>navigate(item.id)}><item.icon size={17}/><span>{item.label}</span></button>)}</nav>
        <div className="rd-top-actions"><button className="rd-icon" aria-label={theme==="dark"?"Ativar tema claro":"Ativar tema escuro"} onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={19}/>:<Moon size={19}/>}</button><button className="rd-avatar" aria-label="Abrir perfil" onClick={()=>openProfile()}>{name.slice(0,1).toUpperCase()}</button></div>
      </header>
      <main className={"rd-main rd-screen-"+screen}>{error&&<div className="error-banner" role="alert">{error}<button onClick={()=>setError("")}>Fechar</button></div>}{account?.busy&&<p className="rd-save-status" role="status">Salvando…</p>}
        {screen!=="finance"&&<div className="rd-page-head"><div><h1>{title}</h1>{screen==="overview"&&<span className="rd-date">{today.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"})}</span>}</div>{screen==="week"?<button className="rd-primary" onClick={()=>setTaskEditor(newTaskFor(selectedDay))}><Plus size={17}/><span>Tarefa</span></button>:screen==="calendar"?<button className="rd-primary" onClick={()=>newEvent()}><Plus size={17}/><span>Evento</span></button>:screen==="evolution"&&evolutionTab!=="history"?<button className="rd-primary" onClick={()=>evolutionTab==="habits"?newHabit():newChallenge()}><Plus size={17}/><span>{evolutionTab==="habits"?"Hábito":"Desafio"}</span></button>:screen==="focus"?<button className="rd-icon" aria-label="Configurar foco" onClick={openFocusSettings}><Settings2 size={21}/></button>:null}</div>}

        {screen==="overview"&&<>
          <section className="rd-day-card"><div><span>Seu progresso hoje</span><strong>{done}<span> / {dailyTasks.length}</span></strong><small>tarefas concluídas</small></div><button onClick={()=>navigate("week")} aria-label="Ver planejamento de hoje"><ArrowRight size={23}/></button><div className="rd-day-progress" role="meter" aria-label="Tarefas concluídas hoje" aria-valuemin={0} aria-valuemax={dailyTasks.length||1} aria-valuenow={done}><span style={{width:(dailyTasks.length?done/dailyTasks.length*100:0)+"%"}}/></div></section>
          <nav className="rd-actions" aria-label="Ações rápidas"><button onClick={()=>setTaskEditor(newTaskFor(todayKey))}><span><Plus size={23}/></span>Tarefa</button><button onClick={()=>newEvent(todayKey)}><span><CalendarDays size={22}/></span>Evento</button><button onClick={()=>{setFocusTask(nextTask?.id||"");navigate("focus");}}><span><Focus size={22}/></span>Focar</button><button onClick={()=>navigate("finance")}><span><Wallet size={22}/></span>Finanças</button></nav>
          <div className="rd-home-columns"><section><SectionHead title="No seu dia" action="Ver semana" onAction={()=>navigate("week")}/>{dailyTasks.length?dailyTasks.slice(0,4).map(task=>taskLine(task)):<Empty onAdd={()=>setTaskEditor(newTaskFor(todayKey))}>Seu dia está livre.</Empty>}<SectionHead title="Na agenda" action="Ver agenda" onAction={()=>navigate("calendar")}/>{todayEvents.length?todayEvents.map(eventLine):<Empty onAdd={()=>newEvent(todayKey)}>Nenhum compromisso hoje.</Empty>}</section>
            <aside className="rd-home-side"><SectionHead title="Seus hábitos" action="Ver todos" onAction={()=>navigate("evolution")}/><span className="rd-subtle-count">{habitsDone} de {activeHabits.length} hoje</span>{activeHabits.slice(0,3).map(h=><button className="rd-habit-mini" key={h.id} onClick={()=>toggleHabit(h)} aria-pressed={h.completions.includes(todayKey)}><span className="rd-habit-symbol"><BookOpen size={19}/></span><span>{h.title}<small>{h.goal}</small></span><i>{h.completions.includes(todayKey)?<Check size={16}/>:<Plus size={16}/>}</i></button>)}{!activeHabits.length&&<Empty onAdd={newHabit}>Crie seu primeiro hábito.</Empty>}<button className="rd-finance-peek" onClick={()=>navigate("finance")}><span><Wallet size={19}/>Saldo previsto</span><strong>{money.format(financeTotals.balance)}</strong><ArrowRight size={18}/></button></aside></div>
        </>}

        {screen==="week"&&<>
          <div className="rd-week-toolbar"><button className="rd-icon" aria-label="Semana anterior" onClick={()=>shiftWeek(-1)}><ChevronLeft size={19}/></button><strong>{shortDate(week[0])} — {shortDate(week[6])}</strong><button className="rd-icon" aria-label="Próxima semana" onClick={()=>shiftWeek(1)}><ChevronRight size={19}/></button><button className="rd-text-button" onClick={()=>{setAnchor(today);setSelectedDay(todayKey);}}>Hoje</button></div>
          <div className="rd-week-strip" aria-label="Dias da semana">{week.map(day=>{const key=dateKey(day),count=tasks.filter(t=>taskDate(t)===key&&!t.is_parent).length;return <button key={key} aria-pressed={selectedDay===key} onClick={()=>setSelectedDay(key)}><span>{weekdays[day.getDay()]}</span><strong>{day.getDate()}</strong><i aria-label={count+" tarefas"} style={{opacity:count?1:0}}/></button>;})}</div>
          <div className="rd-week-summary"><span>{selectedDone} de {selectedTasks.length} concluídas no dia</span><div><span style={{width:(selectedTasks.length?selectedDone/selectedTasks.length*100:0)+"%"}}/></div></div>
          <div className="rd-week-board">{week.filter(day=>dateKey(day)===selectedDay).map(day=>{const key=dateKey(day);return <section key={key} className={"rd-week-day "+(key===selectedDay?"is-selected":"")}><h2>{day.toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"})}</h2>{periods.map(period=>{const rows=tasks.filter(t=>taskDate(t)===key&&t.period===period.id&&(!t.parent_id||!tasks.some(parent=>parent.id===t.parent_id&&taskDate(parent)===key&&parent.period===period.id))).sort((a,b)=>a.position-b.position);return <div className="rd-period" key={period.id}><div className="rd-period-head"><period.icon size={15}/><h3>{period.name}</h3><button className="rd-icon" aria-label={"Adicionar tarefa em "+period.name+", "+shortDate(day)} onClick={()=>setTaskEditor(newTaskFor(key,period.id))}><Plus size={15}/></button></div>{rows.map(t=>taskLine(t))}{!rows.length&&<button className="rd-slot" onClick={()=>setTaskEditor(newTaskFor(key,period.id))}>Adicionar tarefa</button>}</div>;})}</section>;})}</div>
        </>}

        {screen==="calendar"&&<div className="rd-calendar-layout"><section className="rd-calendar"><div className="rd-month-head"><strong>{month.toLocaleDateString("pt-BR",{month:"long",year:"numeric"})}</strong><div><button className="rd-icon" aria-label="Mês anterior" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}><ChevronLeft size={18}/></button><button className="rd-icon" aria-label="Próximo mês" onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}><ChevronRight size={18}/></button></div></div><div className="rd-calendar-grid">{(weekStart===1?["S","T","Q","Q","S","S","D"]:["D","S","T","Q","Q","S","S"]).map((day,i)=><span className="rd-weekday-label" key={i}>{day}</span>)}{(calendarDays(month,weekStart) as Date[]).map(day=>{const key=dateKey(day),count=events.filter(e=>e.date===key).length;return <button key={key} className={day.getMonth()===month.getMonth()?"":"rd-outside"} aria-label={day.toLocaleDateString("pt-BR",{day:"numeric",month:"long"})+", "+count+" eventos"} aria-pressed={agendaDay===key} onClick={()=>setAgendaDay(key)}><span>{day.getDate()}</span>{count>0&&<i/>}</button>;})}</div><button className="rd-text-button" onClick={()=>{setMonth(new Date(today.getFullYear(),today.getMonth(),1));setAgendaDay(todayKey);}}>Voltar para hoje<ArrowRight size={15}/></button></section><section className="rd-agenda"><SectionHead title={parseDate(agendaDay).toLocaleDateString("pt-BR",{weekday:"long",day:"numeric"})}/>{events.filter(e=>e.date===agendaDay).sort((a,b)=>a.time.localeCompare(b.time)).map(eventLine)}{!events.some(e=>e.date===agendaDay)&&<Empty onAdd={()=>newEvent()}>Nenhum compromisso neste dia.</Empty>}<button className="rd-add-row" onClick={()=>newEvent()}><Plus size={18}/>Adicionar compromisso</button><SectionHead title="Em breve"/>{events.filter(e=>e.date>agendaDay).sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)).slice(0,3).map(e=><button key={e.id} className="rd-next-event" onClick={()=>{setAgendaDay(e.date);setMonth(new Date(parseDate(e.date).getFullYear(),parseDate(e.date).getMonth(),1));}}><span>{parseDate(e.date).getDate()}<small>{parseDate(e.date).toLocaleDateString("pt-BR",{month:"short"}).replace(".","")}</small></span><strong>{e.title}<small>{e.time} · {e.type}</small></strong><ChevronRight size={17}/></button>)}</section></div>}

        {screen==="evolution"&&<>
          <div className="rd-tabs" aria-label="Áreas de evolução"><button aria-pressed={evolutionTab==="habits"} onClick={()=>setEvolutionTab("habits")}>Hábitos</button><button aria-pressed={evolutionTab==="challenges"} onClick={()=>setEvolutionTab("challenges")}>Desafios</button><button aria-pressed={evolutionTab==="history"} onClick={()=>setEvolutionTab("history")}>Histórico</button></div>
          {evolutionTab==="habits"?<><section className="rd-consistency"><div><span>Constância nesta semana</span><strong>{scheduledHabits?Math.round(weeklyHabitDone/scheduledHabits*100):0}<small>%</small></strong><span>{weeklyHabitDone} de {scheduledHabits} práticas até hoje</span></div><div className="rd-mini-bars" role="img" aria-label="Práticas de hábitos nos últimos sete dias">{historyTotals.slice(-7).map(item=><div key={dateKey(item.day)}><span style={{height:(habits.length?item.total/habits.length*60:0)+"px"}}/><small>{weekdays[item.day.getDay()].slice(0,1)}</small></div>)}</div></section><SectionHead title={showArchived?"Hábitos arquivados":"Seus hábitos"} action={showArchived?"Ver ativos":"Arquivados"} onAction={()=>setShowArchived(!showArchived)}/><div className="rd-habit-list">{habits.filter(h=>h.archived===showArchived).map(h=><div className="rd-habit-week" key={h.id}><button className="rd-habit-name" onClick={()=>setHabitEditor(h)}><span className="rd-habit-symbol"><Flame size={19}/></span><span>{h.title}<small>{h.goal}</small></span><ChevronRight size={16}/></button><div className="rd-habit-checks">{week.map(day=>{const key=dateKey(day),scheduled=h.days.includes(day.getDay()),future=key>todayKey;return <div key={key}><span>{weekdays[day.getDay()].slice(0,1)}</span><button disabled={!scheduled||future||h.archived} aria-label={h.title+", "+shortDate(day)} aria-pressed={h.completions.includes(key)} onClick={()=>toggleHabit(h,key)}>{h.completions.includes(key)?<Check size={15}/>:!scheduled?<span className="rd-rest-day"/>:null}</button></div>;})}</div></div>)}</div>{!habits.length&&<Empty onAdd={newHabit}>Seu primeiro hábito começa aqui.</Empty>}<section className="rd-history"><SectionHead title="Últimos 14 dias"/><div className="rd-heatmap">{historyTotals.map(item=><span key={dateKey(item.day)} title={shortDate(item.day)+": "+item.total+" práticas"} style={{background:item.total?`color-mix(in srgb,var(--accent) ${Math.round(item.total/Math.max(1,habits.length)*100)}%,var(--soft))`:undefined}}/>)}</div><span className="rd-subtle-count">{habitsTotal} práticas registradas</span></section></>:evolutionTab==="history"?<section className="rd-history"><SectionHead title="Seu caminho até aqui"/>{[...habits.flatMap(h=>h.completions.map(date=>({id:h.id+date,date,title:h.title,note:"Hábito concluído"}))),...challenges.flatMap(c=>c.checks.map(check=>({id:c.id+check.date,date:check.date,title:c.title,note:"Progresso "+check.score+"/5 · "+check.note})))].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100).map(record=><div className="history-row" key={record.id}><CheckCheck size={18}/><div><strong>{record.title}</strong><p>{record.note}</p></div><time>{parseDate(record.date).toLocaleDateString("pt-BR")}</time></div>)}{!habits.some(h=>h.completions.length)&&!challenges.some(c=>c.checks.length)&&<Empty>Seus check-ins aparecerão aqui.</Empty>}</section>:<><SectionHead title={showArchived?"Desafios arquivados":"Seus desafios"} action={showArchived?"Ver ativos":"Arquivados"} onAction={()=>setShowArchived(!showArchived)}/><div className="rd-challenges">{challenges.filter(c=>c.archived===showArchived).map(c=><article key={c.id}><div className="rd-challenge-heading"><Target size={22}/><button className="rd-icon" aria-label={"Editar "+c.title} onClick={()=>setChallengeEditor(c)}><MoreHorizontal size={19}/></button></div><button className="rd-challenge-title" onClick={()=>setChallengeEditor(c)}>{c.title}</button><p>{c.strategy}</p><div className="rd-challenge-bottom"><span>{c.checks.length} check-ins</span><button className="rd-primary" disabled={c.archived} onClick={()=>setCheckIn(c)}>Fazer check-in<Plus size={16}/></button></div></article>)}{!challenges.length&&<Empty onAdd={newChallenge}>Crie um desafio pessoal.</Empty>}</div></>}
        </>}

        {screen==="finance"&&<Finance key={account?.userId} userId={account?.userId} items={finance} busy={account?.busy??false} onSave={async(item,photo)=>{if(account){await account.onFinanceSave(item,photo);return;}const photo_url=photo?URL.createObjectURL(photo):item.photo_url;await setFinance(old=>[...old.filter(f=>f.id!==item.id),{...item,photo_url}]);}} onDelete={async item=>setFinance(old=>old.filter(f=>f.id!==item.id))}/>}

        {screen==="focus"&&(account?<Pomodoro userId={account.userId}/>:<div className="rd-focus-layout"><section className="rd-focus-main"><div className="rd-tabs" aria-label="Modo do cronômetro">{([["focus","Foco"],["rest","Descanso"]] as const).map(([mode,label])=><button key={mode} aria-pressed={timer.mode===mode} onClick={()=>setTimer(old=>({...old,mode,running:false,deadline:0,remaining:(mode==="focus"?old.minutes:old.rest)*60}))}>{label}</button>)}</div><div className="rd-timer"><svg viewBox="0 0 280 280" aria-hidden="true"><circle cx="140" cy="140" r="123"/><circle className="rd-timer-progress" cx="140" cy="140" r="123" strokeDasharray={2*Math.PI*123} strokeDashoffset={2*Math.PI*123*(1-timer.remaining/((timer.mode==="focus"?timer.minutes:timer.rest)*60))} transform="rotate(-90 140 140)"/></svg><div><strong>{clock(timer.remaining)}</strong><span>{timer.running?(timer.mode==="focus"?"Foco em andamento":"Hora de respirar"):"No seu ritmo"}</span></div></div><label className="rd-focus-task"><ListTodo size={18}/><span className="sr-only">Atividade deste foco</span><select value={focusTask} onChange={e=>setFocusTask(e.target.value)}><option value="">Escolher uma atividade</option>{tasks.filter(t=>!t.completed&&!t.is_parent).map(t=><option value={t.id} key={t.id}>{t.title}</option>)}</select></label><div className="rd-focus-controls"><button className="rd-icon" aria-label="Reiniciar cronômetro" onClick={()=>setTimer(old=>({...old,running:false,deadline:0,remaining:(old.mode==="focus"?old.minutes:old.rest)*60}))}><RotateCcw size={20}/></button><button className="rd-primary" onClick={()=>setTimer(old=>{if(old.running)return {...old,running:false,remaining:Math.max(0,Math.ceil((old.deadline-Date.now())/1000))};const remaining=old.remaining||((old.mode==="focus"?old.minutes:old.rest)*60);return {...old,running:true,remaining,deadline:Date.now()+remaining*1000};})}>{timer.running?<Pause size={19}/>:<Play size={19}/>} {timer.running?"Pausar":"Começar"}</button><button className="rd-icon" aria-label="Ajustar duração" onClick={openFocusSettings}><SlidersHorizontal size={20}/></button></div></section><aside className="rd-focus-side"><SectionHead title="Seu foco hoje"/><div className="rd-focus-stats"><span>Tempo de foco<strong>{Math.round(timer.focusSeconds/60)}<small> min</small></strong></span><span>Ciclos completos<strong>{timer.cycles}</strong></span></div><SectionHead title="Sessões"/>{timer.records.slice(0,4).map(record=><div className="rd-focus-record" key={record.id}><span><CheckCheck size={18}/></span><strong>Foco concluído<small>{record.minutes} minutos</small></strong><time>{record.time}</time></div>)}{!timer.records.length&&<Empty>Suas sessões aparecerão aqui.</Empty>}</aside></div>)}
      </main>
      <nav className="rd-mobile-nav" aria-label="Navegação principal no celular">{screens.filter(item=>["overview","week","calendar","finance"].includes(item.id)).map(item=><button key={item.id} aria-current={screen===item.id?"page":undefined} onClick={()=>navigate(item.id)}><item.icon size={21}/><span>{item.label}</span></button>)}<button aria-expanded={menu} aria-label="Mais áreas" onClick={()=>setMenu(!menu)}><Menu size={21}/><span>Mais</span></button></nav>
      {menu&&<div className="rd-more-menu"><div className="rd-section-head"><strong>Seu Header</strong><button className="rd-icon" aria-label="Fechar menu" onClick={()=>setMenu(false)}><X size={18}/></button></div><button onClick={()=>navigate("evolution")}><ChartNoAxesCombined size={20}/>Evolução<ChevronRight size={16}/></button><button onClick={()=>navigate("focus")}><Timer size={20}/>Foco<ChevronRight size={16}/></button><button onClick={()=>{setMenu(false);openProfile();}}><Settings2 size={20}/>Perfil e aparência<ChevronRight size={16}/></button></div>}
    </div>
    {remove&&<Modal title="Excluir este item?" description={"Remover “"+remove.title+"”"+(remove.kind==="tasks"?" e suas subtarefas":"")+"? Esta ação não pode ser desfeita."} onClose={()=>{if(!account?.busy)setRemove(null);}}>{error&&<p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><button className="secondary-button" disabled={account?.busy} onClick={()=>setRemove(null)}>Cancelar</button><button className="danger-button" disabled={account?.busy} onClick={()=>{const work=remove.kind==="tasks"?setTasks(old=>{const ids=subtree(old,remove.id);return old.filter(task=>!ids.has(task.id));}):setEvents(old=>old.filter(event=>event.id!==remove.id));fire(work.then(()=>setRemove(null)));}}>Excluir</button></div></Modal>}
    {taskEditor&&<TaskEditor initial={taskEditor} tasks={tasks} onSave={saveTask} onClose={()=>setTaskEditor(null)}/>}
    {eventEditor&&<EventEditor initial={eventEditor} onSave={async event=>setEvents(old=>[...old.filter(e=>e.id!==event.id),event])} onClose={()=>setEventEditor(null)}/>}
    {habitEditor&&<HabitEditor initial={habitEditor} onSave={async habit=>setHabits(old=>[...old.filter(h=>h.id!==habit.id),habit])} onArchive={habits.some(h=>h.id===habitEditor.id)?async()=>setHabits(old=>old.map(h=>h.id===habitEditor.id?{...h,archived:!h.archived}:h)):undefined} onClose={()=>setHabitEditor(null)}/>}
    {challengeEditor&&<ChallengeEditor initial={challengeEditor} onSave={async challenge=>setChallenges(old=>[...old.filter(c=>c.id!==challenge.id),challenge])} onArchive={challenges.some(c=>c.id===challengeEditor.id)?async()=>setChallenges(old=>old.map(c=>c.id===challengeEditor.id?{...c,archived:!c.archived}:c)):undefined} onClose={()=>setChallengeEditor(null)}/>}
    {checkIn&&<CheckInEditor challenge={checkIn} date={todayKey} onSave={async challenge=>setChallenges(old=>old.map(c=>c.id===challenge.id?challenge:c))} onClose={()=>setCheckIn(null)}/>}
    {focusSettings&&<Modal title="Seu ciclo de foco" description="Aplicar reinicia o cronômetro com a duração escolhida." onClose={()=>setFocusSettings(false)}><div className="editor-form"><Field label="Foco, em minutos"><input type="number" min="1" max="180" value={focusDraft.minutes} onChange={e=>setFocusDraft(old=>({...old,minutes:Math.max(1,Math.min(180,Number(e.target.value)||1))}))}/></Field><Field label="Descanso, em minutos"><input type="number" min="1" max="60" value={focusDraft.rest} onChange={e=>setFocusDraft(old=>({...old,rest:Math.max(1,Math.min(60,Number(e.target.value)||1))}))}/></Field><button className="rd-primary" onClick={()=>{setTimer(old=>({...old,...focusDraft,running:false,deadline:0,remaining:(old.mode==="focus"?focusDraft.minutes:focusDraft.rest)*60}));setFocusSettings(false);}}>Aplicar duração</button></div></Modal>}
    {profile&&!account&&<Modal title="Seu espaço" description="Personalização da prévia. Sua conta não será alterada." onClose={()=>setProfile(false)}><div className="rd-profile"><span className="rd-profile-avatar">{name.slice(0,1).toUpperCase()}</span><Field label="Como podemos chamar você?"><input value={name} maxLength={50} onChange={e=>setName(e.target.value)}/></Field><h3>Aparência</h3><div className="rd-theme-options"><button aria-pressed={theme==="light"} onClick={()=>setTheme("light")}><Sun size={23}/>Claro</button><button aria-pressed={theme==="dark"} onClick={()=>setTheme("dark")}><Moon size={23}/>Escuro</button></div><h3>Sua cor</h3><div className="rd-accent-options">{[{color:"#ffd43b",name:"Amarelo"},{color:"#aa91f2",name:"Violeta"},{color:"#69bcb5",name:"Jade"},{color:"#f3997c",name:"Coral"},{color:"#a3ff12",name:"Verde neon"}].map(option=><button key={option.color} style={{background:option.color}} aria-label={option.name} aria-pressed={accent===option.color} onClick={()=>setAccent(option.color)}>{accent===option.color&&<Check size={20}/>}</button>)}</div><button className="rd-primary" onClick={()=>setProfile(false)}>Concluir<Check size={17}/></button></div></Modal>}
  </div>;
}
