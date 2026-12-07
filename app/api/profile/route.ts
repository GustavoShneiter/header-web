import {headers} from "next/headers";
import {auth} from "@/lib/auth";
import {getDatabase} from "@/lib/database";
import {storeProfilePatch} from "@/lib/profile-storage.mjs";
import {validatePreferencesPatch} from "@/lib/profile-preferences.mjs";

async function sessionUser(){return (await auth.api.getSession({headers:await headers()}))?.user;}
export async function GET(){
 const user=await sessionUser();if(!user)return Response.json({error:"Não autorizado."},{status:401});
 const sql=getDatabase();const rows=await sql`select id,display_name,preferences,updated_at from header_profiles where id=${user.id} limit 1`;
 return Response.json({profile:rows[0]??{id:user.id,display_name:user.name||"",preferences:{}}},{headers:{"Cache-Control":"private, no-store"}});
}
export async function PATCH(request:Request){
 const user=await sessionUser();if(!user)return Response.json({error:"Não autorizado."},{status:401});
 try {
  const input=await request.json();
  if(!input||typeof input!=="object"||Array.isArray(input))throw new Error("Dados inválidos.");
  const body=input as Record<string,unknown>;
  const patch=validatePreferencesPatch(body.preferences??{});
  const hasName=Object.hasOwn(body,"display_name");
  if(hasName&&(typeof body.display_name!=="string"||!body.display_name.trim()||body.display_name.trim().length>100))throw new Error("Informe um nome de até 100 caracteres.");
  const name=hasName?(body.display_name as string).trim():user.name||"";
  const sql=getDatabase();
  const rows=await storeProfilePatch(sql,user.id,patch,name,hasName);
  return Response.json({profile:rows[0]},{headers:{"Cache-Control":"private, no-store"}});
 } catch(error) {
  if(error instanceof SyntaxError)return Response.json({error:"Dados inválidos."},{status:400});
  // Validation messages contain no SQL or account data.
  if(error instanceof Error&&/^(Prefer|Opção|Tema|Início|Foco|Baixe|Informe|Dados)/.test(error.message))return Response.json({error:error.message},{status:400});
  return Response.json({error:"Não foi possível salvar o perfil. Tente novamente."},{status:500});
 }
}
