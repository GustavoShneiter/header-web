import type {FinanceItem} from "./workspace-types";
export type FinanceCategory = {key:string;label:string;amount:number;count:number;share:number};
export function financeSummary(items:FinanceItem[]): {income:number;bills:number;planned:number;balance:number;afterPlans:number;committed:number|null;categories:FinanceCategory[]};
export function matchesFinance(item:FinanceItem,query:string,category?:string):boolean;
export function simulatePurchase(balance:number,amount:number):number;
