import type {NeonQueryFunction} from "@neondatabase/serverless";
import type {Preferences} from "./workspace-types";
export function storeProfilePatch(sql:NeonQueryFunction<false,false>,ownerId:string,patch:Partial<Preferences>,name:string,hasName:boolean):Promise<Record<string,unknown>[]>;
