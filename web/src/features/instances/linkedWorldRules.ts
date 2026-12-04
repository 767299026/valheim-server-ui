import native from './nativeDifficulty132.json'
import type { ConfigFormValues } from './useInstanceConfigForm'
import { RATES, FLAG_GROUPS } from './advancedWorldRuleCatalog'

export type Group = keyof typeof native.groups
type RuleValue = number | boolean
type Rules = Record<string, RuleValue>
export const GROUPS = Object.keys(native.groups) as Group[]
export const STANDARD_FLAGS = ['nobuildcost','playerevents','passivemobs','nomap','fire']
const catalog = native.groups as unknown as Record<Group,Record<string,Rules>>
const presets = native.presets as Record<string,Rules>
const keysFor = (g: Group) => [...new Set(Object.values(catalog[g]).flatMap(v => Object.keys(v)).concat(g === 'deathpenalty' ? ['deathkeepinventory'] : []))]
export const GROUP_KEYS = Object.fromEntries(GROUPS.map(g => [g,keysFor(g)])) as Record<Group,string[]>
export const LINKED_KEYS = [...new Set(GROUPS.flatMap(g=>GROUP_KEYS[g]))]
const BASE_KEYS = [...LINKED_KEYS,...STANDARD_FLAGS]
export const isLinked = (k:string) => LINKED_KEYS.includes(k)
const defaultOf = (k:string):RuleValue => RATES.find(r=>r.key===k)?.normal ?? false
const normalGroup = (g:Group):Rules => Object.fromEntries(GROUP_KEYS[g].map(k=>[k,defaultOf(k)]))
const groupOption = (g:Group,option:string):Rules => ({...normalGroup(g),...(catalog[g][option] ?? {})})
const same = (a:Rules,b:Rules,keys:string[]) => keys.every(k=>a[k]===b[k])
export function identifyGroup(g:Group, rules:Rules): string {
 return Object.keys(catalog[g]).find(o=>same(rules,groupOption(g,o),GROUP_KEYS[g])) ?? '__custom'
}
function presetRules(preset:string):Rules {
 return {...Object.fromEntries(BASE_KEYS.map(k=>[k,defaultOf(k)])),...(presets[preset]??{})}
}
export function effectiveRules(c:ConfigFormValues):Rules {
 const result=presetRules(c.preset)
 for(const g of GROUPS) if(c.modifiers[g]) Object.assign(result,groupOption(g,c.modifiers[g]))
 for(const k of STANDARD_FLAGS) result[k]=c.setkeys.includes(k)
 for(const [k,v] of Object.entries(c.advanced_rates)) result[k]=v===''?NaN:Number(v)
 for(const [k,v] of Object.entries(c.advanced_flags)) result[k]=v
 return result
}
export function identifyPreset(rules:Rules):string {
 return Object.keys(presets).filter(k=>k!=='').find(p=>same(rules,presetRules(p),BASE_KEYS)) ?? ''
}
// A linked edit materializes the complete linked rule vector, not only one
// key. This prevents clearing a preset or changing a group from altering
// other linked rules. Independent hidden rules remain untouched.
function materialize(c:ConfigFormValues, rules:Rules, preset=''):ConfigFormValues {
 const rates={...c.advanced_rates},flags={...c.advanced_flags}
 for(const k of LINKED_KEYS){
  const v=rules[k]
  if(typeof v==='number') rates[k]=Number.isNaN(v)?'':v
  else flags[k]=Boolean(v)
 }
 const modifiers={...c.modifiers}
 for(const g of GROUPS){
  const option=identifyGroup(g,rules)
  modifiers[g]=option==='__custom'?'':option
 }
 return {...c,preset,modifiers,setkeys:STANDARD_FLAGS.filter(k=>rules[k]===true),advanced_rates:rates,advanced_flags:flags}
}
export function selectGroup(c:ConfigFormValues,g:Group,option:string):ConfigFormValues {
 if(option==='__custom'||!(option in catalog[g])) return c
 return materialize(c,{...effectiveRules(c),...groupOption(g,option)})
}
export function selectPreset(c:ConfigFormValues,preset:string):ConfigFormValues {
 if(preset==='') return materialize(c,effectiveRules(c))
 if(!(preset in presets)) return c
 // Apply only the preset's owned keys; independent rules survive.
 return materialize(c,{...effectiveRules(c),...presetRules(preset)},preset)
}
export function editLinked(c:ConfigFormValues,k:string,value:number|string|boolean):ConfigFormValues {
 return materialize(c,{...effectiveRules(c),[k]:typeof value==='boolean'?value:value===''?NaN:Number(value)})
}
export function liveRules(live:{modifiers?:Record<string,string>;global_keys?:string[]}):Rules {
 const mods=Object.fromEntries(Object.entries(live.modifiers??{}).map(([k,v])=>[k.toLowerCase(),v]))
 const keys=new Set((live.global_keys??[]).map(k=>k.toLowerCase().split(' ')[0]))
 const result:Rules={}
 for(const r of RATES) result[r.key]=mods[r.key]===undefined?r.normal:Number(mods[r.key])
 for(const k of [...STANDARD_FLAGS,...FLAG_GROUPS.flatMap(g=>g.rules.map(r=>r[0]))]) result[k]=keys.has(k)||k in mods
 return result
}
export function backfill(c:ConfigFormValues,live:{modifiers?:Record<string,string>;global_keys?:string[]}):ConfigFormValues {
 const actual=liveRules(live)
 const rates=Object.fromEntries(RATES.map(r=>[r.key,Number(actual[r.key])]))
 const flags=Object.fromEntries(FLAG_GROUPS.flatMap(g=>g.rules.map(([k])=>[k,Boolean(actual[k])] as const)))
 return materialize({...c,advanced_rates:rates,advanced_flags:flags},actual,identifyPreset(actual))
}
export function linkedValue(c:ConfigFormValues,k:string):RuleValue|undefined {
 return isLinked(k)?effectiveRules(c)[k]:undefined
}
