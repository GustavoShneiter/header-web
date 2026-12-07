import type {Challenge,Event,FinanceItem,Habit,Task} from "../../lib/workspace-types";
import {dateKey,weekDays} from "../../lib/planner.mjs";

// Fixed demonstration date, never the user's live workspace.
export const demoToday=new Date(2026,11,9,10,24);
export const todayKey=dateKey(demoToday);
export const demoWeek=weekDays(demoToday,1) as Date[];
export const previousDate=(offset:number)=>dateKey(new Date(2026,11,9+offset,12));
const makeTask=(id:string,title:string,offset:number,period:string,time:string,completed=false,parent:string|null=null):Task=>({
  id,owner_id:"prototype",parent_id:parent,is_parent:false,title,scheduled_date:previousDate(offset),weekday:new Date(2026,11,9+offset,12).getDay(),period,completed,position:Number(id.replace(/\D/g,""))||0,description:"",due_time:time,kind:"check",background:"",text_color:"",accent:"#ffd43b",
});
export const initialTasks:Task[]=[
  makeTask("t1","Organizar prioridades",0,"morning","08:30",true),
  makeTask("t2","Responder os clientes",0,"morning","09:00",true),
  {...makeTask("t3","Projeto Header",0,"morning","10:30"),is_parent:true,kind:"list"},
  makeTask("t4","Revisar as telas principais",0,"morning","",false,"t3"),
  makeTask("t5","Ajustar a navegação",0,"morning","",true,"t3"),
  makeTask("t6","Preparar apresentação",0,"afternoon","14:00"),
  makeTask("t7","Caminhada no parque",0,"evening","18:30"),
  makeTask("t8","Planejar conteúdo",-2,"morning","09:00",true),
  makeTask("t9","Enviar proposta",-1,"afternoon","15:00",true),
  makeTask("t10","Revisar orçamento",1,"morning","10:00"),
  makeTask("t11","Publicar portfólio",2,"afternoon","14:00"),
  makeTask("t12","Mercado da semana",3,"morning","09:00"),
];
export const initialEvents:Event[]=[
  {id:"e1",owner_id:"prototype",title:"Reunião do projeto",date:todayKey,time:"11:30",type:"Trabalho",description:"Revisão da proposta visual.",color:"#9a81dc",completed:false},
  {id:"e2",owner_id:"prototype",title:"Treino",date:todayKey,time:"18:00",type:"Pessoal",description:"",color:"#5daca7",completed:false},
  {id:"e3",owner_id:"prototype",title:"Consulta de rotina",date:previousDate(2),time:"15:00",type:"Saúde",description:"",color:"#9a81dc",completed:false},
  {id:"e4",owner_id:"prototype",title:"Almoço em família",date:previousDate(4),time:"12:00",type:"Pessoal",description:"",color:"#5daca7",completed:false},
];
export const initialHabits:Habit[]=[
  {id:"h1",owner_id:"prototype",title:"Ler um pouco",goal:"20 minutos",days:[0,1,2,3,4,5,6],completions:[-8,-7,-6,-5,-4,-3,-2,-1,0].map(previousDate),color:"#ffd43b",archived:false},
  {id:"h2",owner_id:"prototype",title:"Beber água",goal:"2 litros",days:[0,1,2,3,4,5,6],completions:[-8,-7,-5,-4,-2,-1,0].map(previousDate),color:"#5daca7",archived:false},
  {id:"h3",owner_id:"prototype",title:"Movimentar o corpo",goal:"30 minutos",days:[1,2,3,4,5],completions:[-7,-6,-5,-2,-1].map(previousDate),color:"#9a81dc",archived:false},
  {id:"h4",owner_id:"prototype",title:"Estudar design",goal:"30 minutos",days:[1,2,3,4,5],completions:[-7,-6,-2,0].map(previousDate),color:"#d79b69",archived:false},
];
export const initialChallenges:Challenge[]=[
  {id:"c1",owner_id:"prototype",title:"Menos tempo no celular",situation:"Uso o celular entre as atividades.",desired:"Estar mais presente.",strategy:"Deixar o celular longe durante o foco.",checks:[{date:previousDate(-2),score:3,note:"Um bloco sem distrações."},{date:previousDate(-1),score:4,note:"Mais fácil durante a manhã."}],archived:false},
  {id:"c2",owner_id:"prototype",title:"Dormir melhor",situation:"Vou dormir em horários diferentes.",desired:"Ter uma rotina de sono.",strategy:"Desligar as telas às 22h.",checks:[{date:previousDate(-1),score:3,note:"Consegui desligar mais cedo."}],archived:false},
];
export const initialFinance:FinanceItem[]=[
  ["income","Trabalho","Renda principal",5400],
  ["income","Projeto de identidade visual","Freelance",1200],
  ["bill","Aluguel","Moradia",1650],
  ["bill","Supermercado","Alimentação",680],
  ["bill","Restaurantes","Alimentação",260],
  ["bill","Internet e celular","Casa",160],
  ["bill","Transporte","Mobilidade",320],
  ["bill","Plano de saúde","Saúde",410],
  ["planned","Cadeira de trabalho","Escritório",890],
  ["planned","Fim de semana na serra","Viagem",1350],
].map(([kind,title,category,amount],i)=>({id:"f"+i,owner_id:"prototype",kind,title,category,amount,description:"",product_url:"",photo_url:""} as FinanceItem));
