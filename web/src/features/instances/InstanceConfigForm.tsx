// Shared InstanceConfig form used by CreateInstancePage (POST /instances) and
// ConfigTab (PATCH /instances/{id}). Renders the fields for the
// @mantine/form instance the page obtains from useInstanceConfigForm, so both
// callers get identical fields/validation; the caller only sees the resolved
// InstanceConfig on submit, never the form's internal (string-based) shape.
import { useState } from 'react'
import {
  Accordion,
  Button,
  Checkbox,
  Divider,
  Group,
  NumberInput,
  PasswordInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TagsInput,
  TextInput,
} from '@mantine/core'
import type { BackupKind, Modifiers } from '../../api/types'
import { SectionCard } from '../../ui'
import { BACKUP_KIND_LABELS } from './backups/constants'
import { useBackupTargets } from './backups/useBackups'
import { slugify } from './instanceHelpers'
import type { FormHelpers, InstanceConfigFormApi, InstanceConfigFormSubmit } from './useInstanceConfigForm'
import classes from './InstanceConfigForm.module.css'
import { AdvancedWorldRules } from './AdvancedWorldRules'
import { useAgent } from '../agent/useAgent'
import { effectiveRules, identifyGroup, identifyPreset, selectGroup, selectPreset, backfill, liveRules, GROUP_KEYS } from './linkedWorldRules'

const REMOTE_BACKUP_KIND_OPTIONS: { value: BackupKind; label: string }[] = (
  Object.keys(BACKUP_KIND_LABELS) as BackupKind[]
).map((k) => ({ value: k, label: BACKUP_KIND_LABELS[k] }))

type ModifierKey = keyof Modifiers

export interface InstanceConfigFormProps {
  api: InstanceConfigFormApi
  formId: string
  /** Disable every field (viewer looking at ConfigTab); the save control lives outside this form. */
  readOnly?: boolean
  pendingRestart?: boolean
  onSubmit: (values: InstanceConfigFormSubmit, helpers: FormHelpers) => void
}

const PRESET_OPTIONS = [
  { value: '', label: '自定义组合' },
  { value: 'normal', label: 'Normal' },
  { value: 'casual', label: 'Casual' },
  { value: 'easy', label: 'Easy' },
  { value: 'hard', label: 'Hard' },
  { value: 'hardcore', label: 'Hardcore' },
  { value: 'immersive', label: 'Immersive' },
  { value: 'hammer', label: 'Hammer' },
]

// Options in the game's own slider order with a human label; "" is the
// middle "Normal" step, which is not passed to the server (see selectData).
type ModifierOption = { value: string; label: string }
const NORMAL: ModifierOption = { value: '', label: 'Normal' }
const MODIFIER_FIELDS: { key: ModifierKey; label: string; options: ModifierOption[] }[] = [
  {
    key: 'combat',
    label: 'Combat',
    options: [
      { value: 'veryeasy', label: 'Very easy' },
      { value: 'easy', label: 'Easy' },
      NORMAL,
      { value: 'hard', label: 'Hard' },
      { value: 'veryhard', label: 'Very hard' },
    ],
  },
  {
    key: 'deathpenalty',
    label: 'Death penalty',
    options: [
      { value: 'casual', label: 'Casual' },
      { value: 'veryeasy', label: 'Very easy' },
      { value: 'easy', label: 'Easy' },
      NORMAL,
      { value: 'hard', label: 'Hard' },
      { value: 'hardcore', label: 'Hardcore' },
    ],
  },
  {
    key: 'resources',
    label: 'Resources',
    options: [
      { value: 'muchless', label: 'Much less' },
      { value: 'less', label: 'Less' },
      NORMAL,
      { value: 'more', label: 'More' },
      { value: 'muchmore', label: 'Much more' },
      { value: 'most', label: 'Most' },
    ],
  },
  {
    key: 'raids',
    label: 'Raids',
    options: [
      { value: 'none', label: 'None' },
      { value: 'muchless', label: 'Much less' },
      { value: 'less', label: 'Less' },
      NORMAL,
      { value: 'more', label: 'More' },
      { value: 'muchmore', label: 'Much more' },
    ],
  },
  {
    key: 'portals',
    label: 'Portals',
    options: [
      { value: 'casual', label: 'Casual' },
      NORMAL,
      { value: 'hard', label: 'Hard' },
      { value: 'veryhard', label: 'Very hard' },
    ],
  },
]

// The five groups are derived from Valheim 1.0.32 native slider definitions.
const DIFFICULTY_KEYS: Record<ModifierKey, { rates: [string,string][]; flags: [string,string][] }> = {
  combat: { rates: [['playerdamage','玩家伤害'],['enemydamage','敌人伤害'],['enemyspeedsize','速度体型'],['enemyleveluprate','升星']], flags: [] },
  deathpenalty: { rates: [['skillreductionrate','技能损失']], flags: [['deathkeepequip','保留装备'],['deathdeleteitems','删除物品'],['deathdeleteunequipped','删除未装备'],['deathskillsreset','技能重置']] },
  resources: { rates: [['resourcerate','资源']], flags: [] },
  raids: { rates: [['eventrate','袭击间隔']], flags: [] },
  portals: { rates: [], flags: [['teleportall','不限物品'],['noportals','禁用传送'],['nobossportals','限制Boss传送']] },
}
const SETKEY_OPTIONS: { value: string; label: string; description: string }[] = [
  { value: 'nobuildcost', label: 'No build cost', description: 'Building requires no materials' },
  { value: 'playerevents', label: 'Player-based raids', description: 'Raids follow each player\'s own progress' },
  { value: 'passivemobs', label: 'Passive mobs', description: 'Enemies do not attack until provoked' },
  { value: 'nomap', label: 'No map', description: 'Map and minimap are disabled' },
  { value: 'fire', label: 'Fire hazards', description: 'Wood can catch fire and spread outside the Ashlands' },
]

// The empty value means "-modifier is not passed": without a preset (or with
// the Normal preset, which is the game's defaults) the rule runs at Normal;
// with any other preset it runs that preset's value for the rule, so the
// middle step is labelled "From preset" instead of "Normal". Valheim's command
// line has no explicit "normal" modifier value to override a preset with.
function presetOverridesRules(preset: string) {
  return preset !== '' && preset !== 'normal'
}

function selectData(options: ModifierOption[], hasPreset: boolean) {
  return options.map((o) => (o.value === '' && hasPreset ? { value: '', label: 'From preset' } : o))
}

export function InstanceConfigForm({ api, formId, readOnly = false, pendingRestart = false, onSubmit }: InstanceConfigFormProps) {
  const [idTouched, setIdTouched] = useState(api.mode === 'edit')
  const targetsQ = useBackupTargets()
  const agent = useAgent(api.mode === 'edit' ? api.form.values.id : '')
  const live = agent.data?.connected && agent.data.status?.ready ? agent.data.status : undefined
  const cfg = api.form.values.config
  const linked = cfg.bepinex_enabled
  const effective = effectiveRules(cfg)
  const actual = live ? liveRules(live) : undefined
  const [confirmBackfill, setConfirmBackfill] = useState(false)
  const groupLabel = (key: ModifierKey, option: string) => option === '__custom' ? '自定义' : MODIFIER_FIELDS.find(f => f.key === key)?.options.find(o => o.value === option)?.label ?? option
  function groupState(key: ModifierKey) {
    const g = DIFFICULTY_KEYS[key]
    if (!actual) return '实际值：暂不可读'
    const parts = g.rates.map(([k,label]) => label + ' ' + actual[k] + '%')
    parts.push(...g.flags.filter(([k]) => actual[k] === true).map(([,label]) => label))
    if (key === 'deathpenalty' && actual.deathkeepinventory) parts.push('保留物品栏')
    const differs = GROUP_KEYS[key].some(k => effective[k] !== actual[k])
    return '实际：' + groupLabel(key, identifyGroup(key,actual)) + ' · ' + (parts.length ? parts.join(' / ') : '原版默认') + (differs ? '（与待应用设置不同）' : '')
  }
  function flagState(key: string) {
    if (!live) return '实际值：暂不可读'
    const actual = (live.global_keys ?? []).some(k => k.toLowerCase() === key) || Object.keys(live.modifiers ?? {}).some(k => k.toLowerCase() === key)
    return '实际值：' + (actual ? '开启' : '关闭') + (actual !== api.form.values.config.setkeys.includes(key) ? '（与配置不一致）' : '')
  }
  const targetOptions = [
    { value: '', label: 'None' },
    ...(targetsQ.data ?? []).map((t) => ({ value: t.id, label: t.name })),
  ]

  function handleNameChange(value: string) {
    api.form.setFieldValue('name', value)
    if (api.mode === 'create' && !idTouched) api.form.setFieldValue('id', slugify(value))
  }

  return (
    <form
      id={formId}
      onSubmit={api.form.onSubmit((v) => onSubmit(api.toSubmit(v), { setErrors: (e) => api.form.setErrors(e) }))}
      className={classes.form}
    >
      <fieldset disabled={readOnly} style={{ border: 0, padding: 0, margin: 0 }}>
        <Stack gap="md">
          <SectionCard title="Server" description="Identity, in-game name and network port.">
            <Stack gap="sm">
              <SimpleGrid cols={{ base: 1, sm: 2 }} className={classes.inputRow}>
                <TextInput
                  label="Display name"
                  description="Shown in this UI"
                  required
                  {...api.form.getInputProps('name')}
                  onChange={(e) => handleNameChange(e.currentTarget.value)}
                />
                <TextInput
                  label="Instance ID"
                  description={api.mode === 'create' ? 'Used in URLs and file paths; cannot be changed later' : 'Cannot be changed'}
                  required
                  disabled={api.mode === 'edit'}
                  {...api.form.getInputProps('id')}
                  onChange={(e) => {
                    setIdTouched(true)
                    api.form.setFieldValue('id', e.currentTarget.value)
                  }}
                />
              </SimpleGrid>
              <TextInput
                label="Server name"
                description="Shown to players in the server browser"
                required
                {...api.form.getInputProps('config.name')}
              />
              <SimpleGrid cols={{ base: 1, sm: 2 }} className={classes.inputRow}>
                <TextInput label="World name" required {...api.form.getInputProps('config.world')} />
                <NumberInput
                  label="Port"
                  description="Uses port, port+1 and port+2 UDP"
                  required
                  min={1024}
                  max={65000}
                  {...api.form.getInputProps('config.port')}
                />
              </SimpleGrid>
            </Stack>
          </SectionCard>

          <SectionCard title="Access & visibility" description="Who can find and join this server.">
            <Stack gap="sm">
              {api.passwordMasked && !api.passwordUnlocked ? (
                <Group align="flex-end" gap="sm">
                  <PasswordInput
                    label="Password"
                    description="5-32 characters, not contained in the server name"
                    value="********"
                    readOnly
                    style={{ flex: 1 }}
                  />
                  <Button variant="light" onClick={api.unlockPassword}>
                    Change password
                  </Button>
                </Group>
              ) : (
                <PasswordInput
                  label="Password"
                  description="5-32 characters, not contained in the server name"
                  required
                  {...api.form.getInputProps('config.password')}
                />
              )}
              <Group>
                <Switch label="Public" description="List on the community server list" {...api.form.getInputProps('config.public', { type: 'checkbox' })} />
                <Switch label="Crossplay" description="Allow non-Steam platforms" {...api.form.getInputProps('config.crossplay', { type: 'checkbox' })} />
              </Group>
            </Stack>
          </SectionCard>

          <SectionCard title="World rules" description="Difficulty preset and per-rule overrides.">
            <Stack gap="sm">
              <Select label="Preset" data={PRESET_OPTIONS}
                value={linked ? identifyPreset(effective) : cfg.preset}
                onChange={v => {
                  if (v === null) return
                  if (linked) api.form.setFieldValue('config', selectPreset(cfg,v))
                  else api.form.setFieldValue('config.preset',v)
                }} allowDeselect={false} />
              <Text size="sm" c="dimmed">普通难度与对应高级数值双向联动；选择档位会同步修改该组数值，手动编辑数值会反向识别档位。不符合原版组合时显示“自定义”。保存后重启生效。</Text>
              {!linked && <Text size="sm" c="orange">未启用 BepInEx：使用原版追加式启动参数，无法保证清除历史规则。</Text>}
              {linked && api.mode === 'edit' && (
                <Stack gap="xs">
                  <Group gap="xs">
                    <Button type="button" size="xs" variant="light" disabled={readOnly || !actual} onClick={() => setConfirmBackfill(!confirmBackfill)}>读取当前实际值并回填</Button>
                    {confirmBackfill && <Button type="button" size="xs" color="orange" disabled={!actual} onClick={() => {
                      if (live) api.form.setFieldValue('config',backfill(cfg,live))
                      setConfirmBackfill(false)
                    }}>确认回填世界规则</Button>}
                  </Group>
                  <Text size="xs" c="dimmed">回填仅更新此表单中的世界规则，不会自动保存、重启或覆盖其他配置；未保存的世界规则编辑将被替换。</Text>
                </Stack>
              )}
              <SimpleGrid cols={{ base: 1, sm: 3 }} className={classes.inputRow}>
                {MODIFIER_FIELDS.map((f) => (
                  <Select key={f.key} label={f.label} description={groupState(f.key)}
                    data={linked ? [...f.options, {value:'__custom',label:'自定义',disabled:true}] : selectData(f.options,presetOverridesRules(cfg.preset))}
                    value={linked ? identifyGroup(f.key,effective) : cfg.modifiers[f.key]}
                    allowDeselect={false}
                    onChange={v => {
                      if (v === null) return
                      if (linked) api.form.setFieldValue('config',selectGroup(cfg,f.key,v))
                      else api.form.setFieldValue('config.modifiers.'+f.key,v)
                    }} />
                ))}
              </SimpleGrid>
              <Checkbox.Group
                label="World keys"
                value={api.form.values.config.setkeys}
                onChange={(v) => api.form.setFieldValue('config.setkeys', v)}
              >
                <SimpleGrid cols={{ base: 1, sm: 2 }} mt="xs">
                  {SETKEY_OPTIONS.map((o) => (
                    <Checkbox key={o.value} value={o.value} label={o.label} description={o.description + " · " + flagState(o.value)} />
                  ))}
                </SimpleGrid>
              </Checkbox.Group>
            </Stack>
          </SectionCard>

          <AdvancedWorldRules api={api} readOnly={readOnly} pendingRestart={pendingRestart} />

          <SectionCard title="Saves & backups" description="Save cadence and how many copies are kept.">
            <Stack gap="sm">
              <SimpleGrid cols={{ base: 1, sm: 2 }} className={classes.inputRow}>
                <NumberInput label="Save interval (sec)" min={60} {...api.form.getInputProps('config.save_interval_sec')} />
                <NumberInput label="Game backups to keep (Valheim's own)" min={0} {...api.form.getInputProps('config.game_backups')} />
                <NumberInput label="Short backup interval (sec)" min={60} {...api.form.getInputProps('config.game_backup_short_sec')} />
                <NumberInput label="Long backup interval (sec)" min={60} {...api.form.getInputProps('config.game_backup_long_sec')} />
                <NumberInput label="Manager backups: keep last" min={0} {...api.form.getInputProps('config.backup_keep_last')} />
                <NumberInput label="Manager backups: keep days" min={0} {...api.form.getInputProps('config.backup_keep_days')} />
              </SimpleGrid>
              <Switch
                label="Back up before updating"
                {...api.form.getInputProps('config.backup_before_update', { type: 'checkbox' })}
              />

              <Divider label="Off-site copy" labelPosition="left" />
              <Select
                label="Off-site target"
                description="Copy backups here after they are created; configured by an admin in Settings"
                data={targetOptions}
                allowDeselect={false}
                {...api.form.getInputProps('config.remote_backup_target_id')}
              />
              {api.form.values.config.remote_backup_target_id && (
                <Checkbox.Group
                  label="Copy these backups"
                  value={api.form.values.config.remote_backup_kinds}
                  onChange={(v) => api.form.setFieldValue('config.remote_backup_kinds', v as BackupKind[])}
                >
                  <SimpleGrid cols={{ base: 1, sm: 3 }} mt="xs">
                    {REMOTE_BACKUP_KIND_OPTIONS.map((o) => (
                      <Checkbox key={o.value} value={o.value} label={o.label} />
                    ))}
                  </SimpleGrid>
                </Checkbox.Group>
              )}
            </Stack>
          </SectionCard>

          <SectionCard flush>
            <Accordion variant="filled">
              <Accordion.Item value="advanced">
                <Accordion.Control>Advanced</Accordion.Control>
                <Accordion.Panel>
                  <Stack gap="sm">
                    <TagsInput
                      label="Extra launch arguments"
                      description="Passed verbatim after the generated arguments"
                      placeholder="Type and press Enter"
                      {...api.form.getInputProps('config.extra_args')}
                    />
                    <Switch
                      label="BepInEx enabled"
                      description="Only takes effect once BepInEx is installed from the Mods tab"
                      {...api.form.getInputProps('config.bepinex_enabled', { type: 'checkbox' })}
                    />
                    {/* Create-only: an existing instance toggles autostart
                        immediately from the Overview tab instead. */}
                    {api.mode === 'create' && (
                      <Switch
                        label="Autostart"
                        description="Start this instance automatically when the manager starts"
                        {...api.form.getInputProps('autostart', { type: 'checkbox' })}
                      />
                    )}
                    {api.mode === 'create' && (
                      <Checkbox
                        label="Download game files now"
                        description="Uncheck to create the instance without installing it yet"
                        {...api.form.getInputProps('install', { type: 'checkbox' })}
                      />
                    )}
                  </Stack>
                </Accordion.Panel>
              </Accordion.Item>
            </Accordion>
          </SectionCard>
        </Stack>
      </fieldset>
    </form>
  )
}
