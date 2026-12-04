import { Accordion, Alert, Badge, Button, Group, NumberInput, Select, SimpleGrid, Stack, Text } from '@mantine/core'
import { SectionCard } from '../../ui'
import { useAgent } from '../agent/useAgent'
import type { InstanceConfigFormApi } from './useInstanceConfigForm'
import { effectiveRules, editLinked, isLinked } from './linkedWorldRules'
import { FLAG_GROUPS, RATE_GROUPS, rateError, validateAdvancedFlags, validateAdvancedRates } from './advancedWorldRuleCatalog'

export function AdvancedWorldRules({ api, readOnly, pendingRestart }: {
  api: InstanceConfigFormApi; readOnly: boolean; pendingRestart: boolean
}) {
  const agent = useAgent(api.mode === 'edit' ? api.form.values.id : '')
  const live = agent.data?.connected && agent.data.status?.ready ? agent.data.status : undefined
  const rates = api.form.values.config.advanced_rates
  const flags = api.form.values.config.advanced_flags
  const count = Object.keys(rates).length + Object.keys(flags).length
  const cfg = api.form.values.config
  const effective = effectiveRules(cfg)
  const linked = (k:string) => cfg.bepinex_enabled && isLinked(k)
  const rateValue = (k:string): number|string => linked(k) ? (Number.isNaN(effective[k]) ? '' : Number(effective[k])) : rates[k] ?? ''
  const flagValue = (k:string): string => linked(k) ? (effective[k] ? 'on' : 'off') : flags[k] === undefined ? 'inherit' : flags[k] ? 'on' : 'off'
  function setRate(key: string, value: number | string) {
    if (linked(key)) { api.form.setFieldValue("config",editLinked(cfg,key,value)); return }
    const next = { ...rates }
    if (value === '') delete next[key]
    else next[key] = value
    api.form.setFieldValue('config.advanced_rates', next)
  }
  function setFlag(key: string, value: string | null) {
    if (linked(key)) { if(value==="on"||value==="off") api.form.setFieldValue("config",editLinked(cfg,key,value==="on")); return }
    const next = { ...flags }
    if (!value || value === 'inherit') delete next[key]
    else next[key] = value === 'on'
    api.form.setFieldValue('config.advanced_flags', next)
  }
  function actualRate(key: string, normal: number) {
    if (!live) return '实际值：暂不可读'
    const raw = live.modifiers?.[key]
    return '实际值：' + (raw ?? normal) + (key === 'worldlevel' ? '' : '%') + (raw === undefined ? '（原版缺省值）' : '')
  }
  function actualFlag(key: string) {
    if (!live) return '实际值：暂不可读'
    const found = (live.global_keys ?? []).some(k => k.toLowerCase() === key) ||
      Object.keys(live.modifiers ?? {}).some(k => k.toLowerCase() === key)
    return '实际值：' + (found ? '已开启' : '已关闭')
  }
  const rateValidation = validateAdvancedRates(rates)
  const flagValidation = validateAdvancedFlags(flags)
  return (
    <SectionCard title="高级世界规则" description="原版隐藏倍率及功能开关；难度关联参数与普通档位同步。">
      <Stack gap="sm">
        <Group justify="space-between">
          <Text size="sm" c="dimmed">已保存或编辑 {count} 项明确规则。普通难度关联参数采用同一组数值。</Text>
          <Group gap="xs">
            <Badge variant="light" color={live ? 'green' : 'gray'}>{live ? '已读取实时世界' : '未连接实时世界'}</Badge>
            {pendingRestart && <Badge color="yellow" variant="light">待重启</Badge>}
          </Group>
        </Group>
        <Alert color="blue" variant="light">
          保存后下次启动或重启生效。难度关联项的修改会同步普通档位；独立项可选择继承。数值为百分比，世界等级除外；原版缺省倍率为 100（世界等级为 0）。界面上下限为管理器安全校验范围。
        </Alert>
        {count > 0 && !api.form.values.config.bepinex_enabled && <Alert color="red">高级规则需要启用服务端 BepInEx；玩家不需要安装额外插件。</Alert>}
        {rateValidation && <Alert color="red">{rateValidation}</Alert>}
        {flagValidation && <Alert color="red">{flagValidation}</Alert>}
        {api.form.errors['config.advanced_rates'] && <Text c="red" size="sm">{api.form.errors['config.advanced_rates']}</Text>}
        {api.form.errors['config.advanced_flags'] && <Text c="red" size="sm">{api.form.errors['config.advanced_flags']}</Text>}
        <Accordion multiple defaultValue={['rates-0']} variant="separated">
          {RATE_GROUPS.map((group, i) => (
            <Accordion.Item key={group.label} value={'rates-' + i}>
              <Accordion.Control>{group.label}（倍率）</Accordion.Control>
              <Accordion.Panel>
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                  {group.rules.map(rule => (
                    <Stack gap={3} key={rule.key}>
                      <NumberInput
                        label={rule.label + ' · ' + rule.key}
                        description={rule.description + (linked(rule.key) ? " · 与普通难度联动" : "")}
                        placeholder={'继承（原版 ' + rule.normal + '）'}
                        value={rateValue(rule.key)}
                        onChange={v => setRate(rule.key, v)}
                        min={rule.min} max={rule.max}
                        allowDecimal={false} clampBehavior="none"
                        suffix={rule.key === 'worldlevel' ? '' : '%'}
                        disabled={readOnly}
                        error={api.form.errors['config.advanced_rates.' + rule.key] ?? rateError(rule, linked(rule.key) ? rateValue(rule.key) : rates[rule.key])}
                      />
                      <Group justify="space-between">
                        <Text size="xs" c={live && (linked(rule.key) || rates[rule.key] !== undefined) && Number(live.modifiers?.[rule.key] ?? rule.normal) !== Number(rateValue(rule.key)) ? 'orange' : live ? 'teal' : 'dimmed'}>{actualRate(rule.key, rule.normal)}</Text>
                        {!readOnly && !linked(rule.key) && rates[rule.key] !== undefined && <Button size="compact-xs" variant="subtle" onClick={() => setRate(rule.key, '')}>继承</Button>}
                      </Group>
                    </Stack>
                  ))}
                </SimpleGrid>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
          {FLAG_GROUPS.map((group, i) => (
            <Accordion.Item key={group.label} value={'flags-' + i}>
              <Accordion.Control>{group.label}（开关）</Accordion.Control>
              <Accordion.Panel>
                {i === 2 && <Alert color="orange" mb="sm">删除物品、重置技能等规则可能不可逆，建议先备份角色。继承的死亡惩罚预设仍可能生效。</Alert>}
                <SimpleGrid cols={{ base: 1, sm: 2 }}>
                  {group.rules.map(([key, label, description]) => (
                    <Stack gap={3} key={key}>
                      <Select
                        label={label + ' · ' + key}
                        description={description + (linked(key) ? ' · 与普通难度联动' : '')}
                        data={[...(!linked(key) ? [{ value: 'inherit', label: '继承原世界 / 预设' }] : []), { value: 'on', label: '开启' }, { value: 'off', label: '关闭' }]}
                        value={flagValue(key)}
                        onChange={v => setFlag(key, v)}
                        allowDeselect={false}
                        disabled={readOnly}
                        error={api.form.errors['config.advanced_flags.' + key]}
                      />
                      <Text size="xs" c={live && (linked(key) || flags[key] !== undefined) && ((live.global_keys ?? []).some(k => k.toLowerCase() === key) || Object.keys(live.modifiers ?? {}).includes(key)) !== (flagValue(key)==='on') ? 'orange' : live ? 'teal' : 'dimmed'}>{actualFlag(key)}</Text>
                    </Stack>
                  ))}
                </SimpleGrid>
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
        <Text size="xs" c="dimmed">实际值来自正在运行的 Valheim UI Agent；未运行时不会以配置值冒充实时值。需服务器安装并启用 BepInEx；启动时自动安装本地世界规则桥接组件，客户端无需安装。</Text>
      </Stack>
    </SectionCard>
  )
}
