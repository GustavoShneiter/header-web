export const accentColors={coral:"#ed6846",violet:"#7457d9",ocean:"#247fa5",jade:"#39856c",amber:"#ffd21a",berry:"#b35382",neon:"#a3ff12"};
export const designThemes=["classic","modern-design"];
const enums={designTheme:designThemes,theme:["light","dark","system"],accent:Object.keys(accentColors),font:["editorial","system","compact"],glass:["soft","balanced","vivid"],motion:["gentle","off"],defaultPeriod:["morning","afternoon","evening"]};

/** Validate only the changed keys. Never replace preferences belonging to another client. */
export function validatePreferencesPatch(value) {
  if(!value||typeof value!=="object"||Array.isArray(value))throw new Error("Preferências inválidas.");
  const patch={};
  for(const [key,next] of Object.entries(value)) {
    if(Object.hasOwn(enums,key)) {if(!enums[key].includes(next))throw new Error("Opção inválida: "+key);patch[key]=next;}
    else if(key==="installedThemes") {
      if(!Array.isArray(next)||next.some(id=>!designThemes.includes(id)))throw new Error("Tema desconhecido.");
      patch[key]=[...new Set(["classic",...next])];
    } else if(key==="weekStart") {if(next!==0&&next!==1)throw new Error("Início de semana inválido.");patch[key]=next;}
    else if(key==="showCompleted"||key==="compact") {if(typeof next!=="boolean")throw new Error("Preferência inválida: "+key);patch[key]=next;}
    else if(key==="focus") {if(typeof next!=="string"||next.length>500)throw new Error("Foco deve ter até 500 caracteres.");patch[key]=next;}
    else throw new Error("Preferência desconhecida: "+key);
  }
  if(patch.designTheme==="modern-design"&&patch.installedThemes&&!patch.installedThemes.includes("modern-design"))throw new Error("Baixe o tema antes de aplicar.");
  return patch;
}

export function preferencesPatch(base,next) {
  const changed={};
  for(const key of [...Object.keys(enums),"installedThemes","weekStart","showCompleted","compact","focus"]) {
    if(next[key]!==undefined&&JSON.stringify(base[key])!==JSON.stringify(next[key]))changed[key]=next[key];
  }
  return validatePreferencesPatch(changed);
}

/** Merge for clients and tests; the API does the equivalent atomically in Postgres. */
export function mergePreferences(remote,patch) {
  const next={...remote,...validatePreferencesPatch(patch)};
  next.installedThemes=[...new Set(["classic",...(remote.installedThemes||[]),...(patch.installedThemes||[]),...(next.designTheme==="modern-design"?["modern-design"]:[])])];
  return next;
}

export function normalizePreferences(value,defaults) {
  const raw=value&&typeof value==="object"&&!Array.isArray(value)?value:{};
  const result={...raw,...defaults};
  for(const key of [...Object.keys(enums),"installedThemes","weekStart","showCompleted","compact","focus"]) {
    if(raw[key]===undefined)continue;
    try {Object.assign(result,validatePreferencesPatch({[key]:raw[key]}));} catch { /* Keep supported defaults; never rewrite the server here. */ }
  }
  if(result.designTheme==="modern-design")result.installedThemes=[...new Set([...result.installedThemes,"modern-design"])];
  return result;
}
