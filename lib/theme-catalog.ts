import type {DesignTheme} from "./workspace-types";

export const themeCatalog=[
 {id:"classic" as const,name:"Header original",version:1,description:"O visual editorial do Header.",size:"Incluído"},
 {id:"modern-design" as const,name:"Modern design",version:1,description:"Grafite, atalhos visuais e mais clareza.",size:"Grátis"},
];
let modernPackage:Promise<typeof import("../components/modern-workspace")>|null=null;

/** Only first-party, versioned packages can be downloaded. Account values never become URLs. */
export function downloadModernDesign(){
 if(modernPackage)return modernPackage;
 modernPackage=(async()=>{
   const [module,response]=await Promise.all([import("../components/modern-workspace"),fetch("/themes/modern-design/v1/manifest.json",{cache:"force-cache"})]);
   if(!response.ok)throw new Error("Não foi possível baixar o tema. Tente novamente.");
   const manifest=await response.json() as {id?:unknown;version?:unknown};
   if(manifest.id!=="modern-design"||manifest.version!==1)throw new Error("Esta versão do tema não é compatível.");
   const font=await fetch("/themes/modern-design/v1/manrope.woff2",{cache:"force-cache"});
   if(!font.ok||(await font.arrayBuffer()).byteLength===0)throw new Error("O download ficou incompleto. Tente novamente.");
   return module;
 })().catch(error=>{modernPackage=null;throw error;});
 return modernPackage;
}
export async function downloadTheme(id:DesignTheme){if(id==="modern-design")await downloadModernDesign();}
