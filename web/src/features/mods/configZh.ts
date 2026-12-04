/* Display-only localized labels and explanations for built-in BepInEx/ValheimUI configs.
 * Save operations retain entry.section, entry.key, entry.value and acceptable_values verbatim.
 */
const fields: Record<string, [label: string, description: string]> = {
  "BepInEx.cfg|Caching|EnableAssemblyCache": [
    "启用程序集缓存",
    "缓存 BepInEx 发现的插件和补丁的程序集元数据，加快后续启动和扫描速度。建议保持开启。"
  ],
  "BepInEx.cfg|Chainloader|HideManagerGameObject": [
    "隐藏管理器对象",
    "在 Unity 中隐藏 BepInEx 管理器对象。仅在遇到特定兼容性问题时开启；可能影响旧版插件。"
  ],
  "BepInEx.cfg|Harmony.Logger|LogChannels": [
    "Harmony 日志频道",
    "设置要监听的 Harmony 日志级别。IL 会输出完整补丁代码，仅调试时使用。"
  ],
  "BepInEx.cfg|Logging|UnityLogListening": [
    "接收 Unity 日志",
    "将 Unity 日志信息纳入 BepInEx 日志系统。"
  ],
  "BepInEx.cfg|Logging|LogConsoleToUnityLog": [
    "控制台日志转发到 Unity",
    "把标准输出信息写入 Unity 日志。一般无需开启；只有 Unity 日志缺少控制台消息时才启用。"
  ],
  "BepInEx.cfg|Logging.Console|Enabled": [
    "开启日志控制台",
    "显示 BepInEx 控制台日志输出。"
  ],
  "BepInEx.cfg|Logging.Console|PreventClose": [
    "禁止关闭日志控制台",
    "阻止关闭控制台窗口，避免误关；对无界面的专用服务器通常无需修改。"
  ],
  "BepInEx.cfg|Logging.Console|ShiftJisEncoding": [
    "使用 Shift-JIS 编码",
    "开启时控制台使用 Shift-JIS；关闭时使用 UTF-8。一般保持关闭。"
  ],
  "BepInEx.cfg|Logging.Console|StandardOutType": [
    "标准输出重定向方式",
    "控制台日志输出的目标。Auto 为自动选择；其他选项用于排查日志重定向问题。"
  ],
  "BepInEx.cfg|Logging.Console|LogLevels": [
    "控制台日志级别",
    "选择在控制台显示的日志级别，如错误、警告和信息；可同时选择多个级别。"
  ],
  "BepInEx.cfg|Logging.Console|ForceBepInExTTYDriver": [
    "强制使用 BepInEx TTY 驱动",
    "强制 BepInEx 使用控制台 TTY 输出驱动。"
  ],
  "BepInEx.cfg|Logging.Disk|WriteUnityLog": [
    "写入 Unity 日志",
    "将 Unity 日志消息同时写入磁盘日志文件。"
  ],
  "BepInEx.cfg|Logging.Disk|AppendLog": [
    "追加而非覆盖日志",
    "每次启动时追加到旧日志文件，而不是覆盖旧内容。"
  ],
  "BepInEx.cfg|Logging.Disk|Enabled": [
    "启用磁盘日志",
    "是否将 BepInEx 日志写入磁盘。建议保持开启，方便排查问题。"
  ],
  "BepInEx.cfg|Logging.Disk|LogLevels": [
    "磁盘日志级别",
    "选择需要保存到日志文件的级别，例如错误、警告、信息和调试。"
  ],
  "BepInEx.cfg|Preloader|ApplyRuntimePatches": [
    "应用运行时补丁",
    "是否应用 Harmony 等运行时补丁。一般必须保持开启，否则部分 Mod 无法工作。"
  ],
  "BepInEx.cfg|Preloader|HarmonyBackend": [
    "Harmony 补丁后端",
    "选择 MonoMod/Harmony 使用的补丁实现方式。Auto 由程序自动决定；一般无需改动。"
  ],
  "BepInEx.cfg|Preloader|DumpAssemblies": [
    "导出补丁程序集",
    "将打过补丁的程序集输出到 BepInEx/DumpedAssemblies，主要供开发者调试使用。"
  ],
  "BepInEx.cfg|Preloader|LoadDumpedAssemblies": [
    "从导出文件加载程序集",
    "从 BepInEx/DumpedAssemblies 加载已经生成的程序集，主要供调试器使用，并会覆盖“导出补丁程序集”设置。"
  ],
  "BepInEx.cfg|Preloader|BreakBeforeLoadAssemblies": [
    "加载前触发调试断点",
    "在加载补丁程序集前调用 Debugger.Break，仅供开发调试。"
  ],
  "BepInEx.cfg|Preloader.Entrypoint|Assembly": [
    "入口程序集",
    "预加载器要挂钩的程序集文件，通常为 UnityEngine.CoreModule.dll。"
  ],
  "BepInEx.cfg|Preloader.Entrypoint|ForceEntryType": [
    "强制 GameObject 入口类型",
    "忽略指定的入口类型，强制使用 GameObject。"
  ],
  "BepInEx.cfg|Preloader.Entrypoint|Type": [
    "入口类型名",
    "在目标程序集中查找入口方法的类或类型名称。"
  ],
  "BepInEx.cfg|Preloader.Entrypoint|Method": [
    "入口方法名",
    "在指定入口类型中挂钩的方法，默认是静态构造函数 .cctor。"
  ],
  "se.jonasthim.valheimui.agent.cfg|Chat|ServerName": [
    "聊天发送者名称",
    "管理面板执行聊天广播时显示的发送者。留空则使用服务器名称（-name）。"
  ],
  "se.jonasthim.valheimui.agent.cfg|Map|Resolution": [
    "地图采样分辨率",
    "世界地图采样的边长（256～4096）。2048 与游戏地图相近；4096 海岸线更精细，但每次完整采样耗时约为四倍。"
  ],
  "se.jonasthim.valheimui.agent.cfg|Map|RenderBudgetMs": [
    "每帧地图渲染预算（毫秒）",
    "服务器每帧用于渲染地图的时间。数值越小生成越慢，但越不容易卡顿。"
  ],
  "se.jonasthim.valheimui.agent.cfg|Map|AutoRender": [
    "世界载入后自动生成地图",
    "世界加载完成后立即渲染地图，而不是等待第一次查看地图时才生成。"
  ],
  "se.jonasthim.valheimui.agent.cfg|Server|Port": [
    "管理插件 API 端口",
    "管理插件使用的 TCP 端口。设为 0 时沿用游戏的 -port 数值；TCP 与游戏的 UDP 不冲突。"
  ],
  "se.jonasthim.valheimui.agent.cfg|Server|BindAddress": [
    "API 监听地址",
    "建议保持 127.0.0.1，仅允许本机管理器连接。不要暴露到公网。"
  ],
  "se.jonasthim.valheimui.agent.cfg|Server|Token": [
    "管理插件认证令牌（敏感）",
    "用于验证管理面板与游戏插件之间的请求，由管理器在启动前自动写入。请勿对外分享或手动更改。"
  ],
  "se.jonasthim.valheimui.agent.cfg|Server|SnapshotIntervalMs": [
    "世界状态采样间隔（毫秒）",
    "设置 GET /v1/status 世界状态采样的时间间隔。"
  ],
  "se.jonasthim.valheimui.gameplay.cfg|Autofeed|Enabled": [
    "启用自动喂养",
    "从附近带标牌的饲料箱中取食物喂养饥饿的驯养动物；修改实时生效。"
  ],
  "se.jonasthim.valheimui.gameplay.cfg|Autofeed|SignPrefix": [
    "饲料箱标牌前缀",
    "把以指定文字开头的标牌所对应的箱子识别为饲料箱（不区分大小写）；留空则范围内所有箱子都算。"
  ],
  "se.jonasthim.valheimui.gameplay.cfg|Autofeed|SignRadius": [
    "标牌识别半径（米）",
    "标牌与饲料箱之间允许的最大距离。"
  ],
  "se.jonasthim.valheimui.gameplay.cfg|Autofeed|Range": [
    "喂养范围（米）",
    "饲料箱与动物之间允许的最大距离。"
  ],
  "se.jonasthim.valheimui.gameplay.cfg|Autofeed|IntervalSeconds": [
    "喂养扫描间隔（秒）",
    "每隔多少秒扫描一次饥饿的动物。"
  ],
  "se.jonasthim.valheimui.gameplay.cfg|Autofeed|Debug": [
    "输出自动喂养调试日志",
    "记录每次喂养对应的动物、箱子及距离；日志非常详细，仅排查问题时开启。"
  ],
  "se.jonasthim.valheimui.gameplay.cfg|Raids|Enabled": [
    "启用袭击拦截规则",
    "阻止 Disabled 列表中的随机事件自然触发；修改后实时生效。"
  ],
  "se.jonasthim.valheimui.gameplay.cfg|Raids|Disabled": [
    "禁止自然触发的袭击列表",
    "以英文逗号分隔的随机事件 ID，例如 army_eikthyr,wolves。手动触发命令仍能启动这些事件。"
  ]
}
const sections: Record<string, string> = {
  "Caching": "程序集缓存",
  "Chainloader": "链式加载器",
  "Harmony.Logger": "Harmony 日志",
  "Logging": "日志",
  "Logging.Console": "控制台日志",
  "Logging.Disk": "磁盘日志",
  "Preloader": "预加载器",
  "Preloader.Entrypoint": "预加载器入口",
  "Chat": "聊天广播",
  "Map": "世界地图",
  "Server": "管理插件 API",
  "Autofeed": "自动喂养",
  "Raids": "随机袭击"
}

export const isChineseMods = () =>
  typeof window !== 'undefined' && window.localStorage.getItem('valheim-ui-language') !== 'en'

export function configSectionName(section: string): string {
  return isChineseMods() ? sections[section] ?? section : section
}

export function configFieldLabel(fileName: string, section: string, key: string): string {
  if (!isChineseMods()) return key
  return fields[`${fileName}|${section}|${key}`]?.[0] ?? key
}

export function configFieldHelp(fileName: string, section: string, key: string, rawDescription: string): string {
  if (!isChineseMods()) return rawDescription
  return fields[`${fileName}|${section}|${key}`]?.[1] ?? rawDescription
}
