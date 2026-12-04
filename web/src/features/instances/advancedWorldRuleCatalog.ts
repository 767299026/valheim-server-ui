export type RateRule = { key: string; label: string; description: string; min: number; max: number; normal: number }
const rate = (key: string, label: string, description: string, min = 0, max = 1000, normal = 100): RateRule =>
  ({ key, label, description, min, max, normal })
export const RATE_GROUPS = [
  { label: '角色成长与生存', rules: [
    rate('skillgainrate', '技能经验获取', '200 = 双倍技能经验'),
    rate('skillreductionrate', '死亡技能损失', '0 = 不扣技能经验；15 = 原损失的 15%'),
    rate('carryweightrate', '最大负重', '200 = 原版最大负重的两倍，含装备修正', 1, 2000),
    rate('foodrate', '食物消耗速度', '50 = 食物持续时间约翻倍；禁止 0', 1),
    rate('durabilityrate', '装备耐久消耗', '0 = 不消耗对应耐久'),
  ] },
  { label: '耐力与特殊能量', rules: [
    rate('staminarate', '总耐力消耗', '50 = 消耗减半'),
    rate('movestaminarate', '移动耐力消耗', '与总耐力消耗叠加；跑步、跳跃、游泳'),
    rate('staminaregenrate', '耐力恢复速度', '200 = 恢复倍率翻倍'),
    rate('eitrrate', '魔力消耗', '50 = 魔力消耗减半'),
    rate('adrenalinerate', '肾上腺素获取', '200 = 获取倍率翻倍'),
  ] },
  { label: '战斗与世界', rules: [
    rate('playerdamage', '玩家伤害', '150 = 1.5 倍伤害'),
    rate('enemydamage', '敌人伤害', '50 = 敌人伤害减半'),
    rate('enemyspeedsize', '敌人速度及体型', '限制为 1–300%，避免极端尺寸', 1, 300),
    rate('enemyleveluprate', '敌人升星相关概率', '200 = 升星概率相关倍率翻倍，不保证星数'),
    rate('resourcerate', '资源掉落倍率', '200 = 双倍资源倍率'),
    rate('eventrate', '袭击间隔倍率', '数值越大袭击通常越少；0 = 关闭随机袭击'),
    rate('worldlevel', '世界等级', '0–10；影响怪物、装备等多项数值，慎用', 0, 10, 0),
  ] },
]
export const RATES = RATE_GROUPS.flatMap(g => g.rules)
export const FLAG_GROUPS = [
  { label: '建造与制作', rules: [
    ['nocraftcost','免费制作','制作物品不消耗材料'],
    ['noworkbench','放宽工作台要求','放宽建造或拆除的工作台限制'],
    ['allpiecesunlocked','解锁全部建筑','显示所有建筑组件'],
    ['allrecipesunlocked','解锁全部配方','显示所有制作配方'],
    ['dungeonbuild','地下城建造','允许在地下城放置建筑'],
    ['nobuildingfall','禁用结构坍塌','避免建筑失去支撑后的坍塌'],
    ['noheavysnow','禁用重雪负担','禁用积雪相关建筑负担'],
    ['allheavysnow','全区域重雪','扩大重雪规则的适用范围'],
  ] },
  { label: '传送与世界规则', rules: [
    ['teleportall','无限制物品传送','允许受限物品通过传送门'],
    ['noportals','禁用传送门','禁止传送门传送'],
    ['nobossportals','Boss 相关传送限制','限制 Boss 相关传送'],
    ['nopseudodrops','禁用伪掉落','影响游戏的伪掉落处理'],
    ['worldlevellockedtools','世界等级工具限制','启用世界等级相关工具限制'],
  ] },
  { label: '死亡规则（慎用）', rules: [
    ['deathkeepequip','死亡保留装备','保留已装备物品'],
    ['deathkeepinventory','死亡保留背包','保留整个物品栏'],
    ['deathdeleteitems','死亡删除物品','可能造成物品永久丢失'],
    ['deathdeleteunequipped','死亡删除未装备物品','可能造成物品永久丢失'],
    ['deathskillsreset','死亡重置技能','可能导致技能永久丢失'],
  ] },
]
const FLAG_NAMES = new Set(FLAG_GROUPS.flatMap(g => g.rules.map(r => r[0])))
const CONFLICTS = [
  ['noheavysnow','allheavysnow'], ['noportals','teleportall','nobossportals'],
  ['deathkeepinventory','deathdeleteitems','deathdeleteunequipped'],
  ['deathkeepequip','deathdeleteitems','deathkeepinventory'],
]
export function rateError(rule: RateRule, value: number | string | undefined): string | null {
  if (value === undefined) return null
  return value !== '' && Number.isInteger(Number(value)) && Number(value) >= rule.min && Number(value) <= rule.max
    ? null : '请输入 ' + rule.min + '–' + rule.max + ' 的整数'
}
export function validateAdvancedRates(values: Record<string, number | string>): string | null {
  for (const [key, value] of Object.entries(values)) {
    const rule = RATES.find(r => r.key === key)
    if (!rule) return '存在不支持的世界倍率：' + key
    const error = rateError(rule, value)
    if (error) return rule.label + '：' + error
  }
  return null
}
export function validateAdvancedFlags(values: Record<string, boolean>): string | null {
  for (const key of Object.keys(values)) if (!FLAG_NAMES.has(key)) return '存在不支持的世界开关：' + key
  for (const group of CONFLICTS) if (group.filter(key => values[key]).length > 1) return '不能同时启用互相冲突的世界开关'
  return null
}
