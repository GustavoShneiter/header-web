import {useState} from "react";
import {ArrowRight,Moon,Sun} from "lucide-react";
import ModernWorkspace,{screens} from "../../components/modern-workspace";
import {demoToday,initialChallenges,initialEvents,initialFinance,initialHabits,initialTasks} from "./data";

export default function Prototype({empty=false,...props}:{initialScreen?:string;initialTheme?:"light"|"dark";phone?:boolean;embedded?:boolean;empty?:boolean}) {
 return <ModernWorkspace {...props} fixedDate={demoToday} demoFocus={!empty} initialData={empty?undefined:{tasks:initialTasks,events:initialEvents,habits:initialHabits,challenges:initialChallenges,finance:initialFinance}}/>;
}

export function Gallery({initialTheme="dark"}:{initialTheme?:"light"|"dark"}) {
  const [theme,setTheme]=useState(initialTheme);
  return <div className="rd-gallery" data-theme={theme}><header><div><h1>Telas do Header</h1><p>Seis áreas. A mesma linguagem.</p></div><div><button onClick={()=>setTheme(theme==="dark"?"light":"dark")}>{theme==="dark"?<Sun size={18}/>:<Moon size={18}/>}Tema {theme==="dark"?"claro":"escuro"}</button><a href={"/redesign.html?theme="+theme}>Abrir protótipo<ArrowRight size={17}/></a></div></header><div className="rd-gallery-grid">{screens.map(screen=><section key={screen.id}><div><h2>{screen.title}</h2><a href={"/redesign.html?screen="+screen.id+"&theme="+theme+"&phone"} target="_blank" rel="noreferrer">Explorar<ArrowRight size={15}/></a></div><iframe key={screen.id+theme} title={screen.title} src={"/redesign.html?screen="+screen.id+"&theme="+theme+"&phone&embed"} loading="lazy"/></section>)}</div><p>Dados de demonstração · alterações somente em memória · 9 de dezembro de 2026</p></div>;
}
