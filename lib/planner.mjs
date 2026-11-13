export const dayNames = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
export const periods = [{id:"morning",label:"Manhã"},{id:"afternoon",label:"Tarde"},{id:"evening",label:"Noite"}];
export function dateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
}
export function parseDate(value) { const [y,m,d]=value.split("-").map(Number);return new Date(y,m-1,d,12); }
export function weekDays(today = new Date(), start = 0) {
  const first = new Date(today.getFullYear(),today.getMonth(),today.getDate(),12);
  first.setDate(first.getDate() - (first.getDay()-start+7)%7);
  return Array.from({length:7},(_,i)=>new Date(first.getFullYear(),first.getMonth(),first.getDate()+i,12));
}
export function calendarDays(month,start=0) {
  const first=weekDays(new Date(month.getFullYear(),month.getMonth(),1,12),start)[0];
  return Array.from({length:42},(_,i)=>new Date(first.getFullYear(),first.getMonth(),first.getDate()+i,12));
}
export function subtree(tasks,id) {
  const ids=new Set([id]);let changed=true;
  while(changed){changed=false;for(const task of tasks)if(task.parent_id&&ids.has(task.parent_id)&&!ids.has(task.id)){ids.add(task.id);changed=true;}}
  return ids;
}
export function canParent(tasks,id,parentId) { return !parentId || !subtree(tasks,id).has(parentId); }
/** @param {any[]} tasks @param {string} id @param {number} weekday @param {string} period @param {string|null} beforeId @param {string|null} scheduledDate @param {string|null} parentId */
export function movedTasks(tasks,id,weekday,period,beforeId=null,scheduledDate=null,parentId=null) {
  const branch=subtree(tasks,id);const source=tasks.find(t=>t.id===id);
  if(!source)throw new Error("Tarefa não encontrada.");
  const target=parentId?tasks.find(t=>t.id===parentId):null;
  if(parentId&&(!target||!canParent(tasks,id,parentId)))throw new Error("Escolha outra tarefa mãe.");
  const date=target?taskDate(target):(scheduledDate||taskDate({...source,scheduled_date:null,weekday}));
  if(target){weekday=target.weekday;period=target.period;}
  const siblings=tasks.filter(t=>!branch.has(t.id)&&(t.parent_id||null)===(parentId||null)&&taskDate(t)===date&&t.period===period).sort((a,b)=>a.position-b.position);
  const at=beforeId?siblings.findIndex(t=>t.id===beforeId):-1;
  siblings.splice(at<0?siblings.length:at,0,source);
  const positions=new Map(siblings.map((t,i)=>[t.id,i]));
  return tasks.filter(t=>branch.has(t.id)||positions.has(t.id)||t.id===parentId).map(t=>({
    ...t,...(branch.has(t.id)?{weekday,period,scheduled_date:date}:{}),
    ...(t.id===parentId?{is_parent:true}:{}),
    ...(t.id===id?{parent_id:parentId}:{}),
    position:positions.get(t.id)??t.position,
  }));
}
export function duplicatedTasks(tasks,id,newId) {
  const ids=subtree(tasks,id);const branch=tasks.filter(t=>ids.has(t.id));
  const mapping=new Map(branch.map(t=>[t.id,newId()]));
  return branch.map(t=>({...t,id:mapping.get(t.id),parent_id:t.id===id?t.parent_id:mapping.get(t.parent_id)??null,title:t.id===id?t.title.slice(0,232)+" (cópia)":t.title,completed:false,position:t.position+1}));
}
export function normalizeTask(row) { return {description:"",due_time:"",kind:"check",background:"",text_color:"",accent:"#8b70db",...row,scheduled_date:taskDate(row),period:row.period==="night"?"evening":row.period}; }
export function habitStreak(habit,today=new Date()) {
  const done=new Set(habit.completions);let count=0;const cursor=new Date(today);
  for(let i=0;i<3660;i++){const key=dateKey(cursor);if(habit.created_at&&key<habit.created_at.slice(0,10))break;
    if(habit.days.includes(cursor.getDay())){if(done.has(key))count++;else if(i!==0)break;}
    cursor.setDate(cursor.getDate()-1);
  }return count;
}

// Tasks have one occurrence. Legacy rows are anchored once, never repeated in other weeks.
export function taskDate(task, today=new Date()) {
  if(task.scheduled_date)return task.scheduled_date;
  const anchor=weekDays(today,1)[0];
  anchor.setDate(anchor.getDate()+(task.weekday+6)%7);
  return dateKey(anchor);
}
export function taskOnDate(task,date){return taskDate(task)===dateKey(date);}
export function editedTasks(tasks,draft){
  if(!canParent(tasks,draft.id,draft.parent_id))throw new Error("Uma tarefa não pode ficar dentro de suas próprias subtarefas.");
  const parent=draft.parent_id?tasks.find(t=>t.id===draft.parent_id):null;
  if(draft.parent_id&&!parent)throw new Error("A tarefa mãe não está mais disponível. Escolha outra.");
  const scheduled_date=parent?taskDate(parent):taskDate(draft);
  const root={...draft,scheduled_date,weekday:parseDate(scheduled_date).getDay(),period:parent?parent.period:draft.period};
  const branch=subtree(tasks,draft.id);
  const rows=[root,...tasks.filter(t=>t.id!==draft.id&&branch.has(t.id)).map(t=>({...t,scheduled_date,weekday:root.weekday,period:root.period}))];
  if(parent)rows.push({...parent,is_parent:true});
  return rows;
}
