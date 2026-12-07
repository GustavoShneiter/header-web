import {useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import Workspace from "../../components/workspace";
import {initialChallenges,initialEvents,initialFinance,initialHabits,initialTasks} from "../../prototypes/redesign/data";
import type {AppUser} from "../../lib/app-user";
import "../../app/globals.css";
import "../../app/liquid-glass.css";
import "../../app/home-week-refinement.css";

const user={id:"theme-preview",email:"demonstracao@example.test",name:"Conta de demonstração",createdAt:"2026-12-07T12:00:00Z",provider:"email"} satisfies AppUser;
function Preview(){
 const [ready,setReady]=useState(false),[error,setError]=useState("");
 useEffect(()=>{let active=true;fetch("/api/preview-seed",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({tasks:initialTasks,events:initialEvents,habits:initialHabits,challenges:initialChallenges,finance:initialFinance})}).then(response=>{if(!response.ok)throw Error("Inicie a prévia com THEME_QA=1.");if(active)setReady(true);}).catch(reason=>{if(active)setError(reason.message);});return()=>{active=false;};},[]);
 return <><div style={{padding:"8px 20px",background:"#242529",color:"#f5f5f6",fontSize:12}}>Prévia da biblioteca de temas · dados fictícios compartilhados entre as abas · sua conta não é acessada</div>{error?<p role="alert">{error}</p>:ready?<Workspace user={user}/>:<p>Carregando prévia…</p>}</>;
}
createRoot(document.getElementById("root")!).render(<Preview/>);
