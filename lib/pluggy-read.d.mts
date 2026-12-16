export function isPluggyOwner(email:unknown):boolean;
export function itemIds(raw:unknown):string[];
export function bankAccount(account:Record<string,unknown>):boolean;
export function cleanTransaction(value:Record<string,unknown>):{id:string;accountId:string;date:string;description:string;amount:number|null;status:string};
export function bankResult(index:number,item:Record<string,unknown>,accounts:Record<string,unknown>[]):{index:number;name:string;status:string;updatedAt:string|null;accounts:{id:string;name:string;balance:number|null;currency:string}[];balance:number|null};
export function aggregate(banks:ReturnType<typeof bankResult>[]):{balance:number|null;included:number;total:number;partial:boolean};
export function pluggyGet(path:string,fetcher?:typeof fetch,env?:NodeJS.ProcessEnv):Promise<Record<string,unknown>>;
