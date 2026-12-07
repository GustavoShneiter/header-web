import type {AccentColor,Preferences} from "./workspace-types";
export const accentColors:Record<AccentColor,string>;
export const designThemes:string[];
export function validatePreferencesPatch(value:unknown):Partial<Preferences>;
export function preferencesPatch(base:Partial<Preferences>,next:Preferences):Partial<Preferences>;
export function mergePreferences(remote:Partial<Preferences>,patch:Partial<Preferences>):Partial<Preferences>;
export function normalizePreferences(value:unknown,defaults:Preferences):Preferences;
