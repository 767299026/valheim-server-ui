# Valheim Server UI · 中文增强版

> **非官方社区衍生版本**，基于 [jonasthim/valheim-server-ui](https://github.com/jonasthim/valheim-server-ui) v1.21.3 开发。原作者：**Jonas Thim**。感谢原作者及所有上游贡献者。本项目不是 Iron Gate 或上游作者的官方中文版。

[原项目英文 README](README.upstream.md) · [MIT 许可证](LICENSE) · [改动说明](docs/CHANGES.zh-CN.md)

## 项目简介

通过浏览器安装、管理和备份英灵神殿（Valheim）独立服务器，支持 SteamCMD、Mod 管理、BepInEx、实时控制台、玩家管理、定时任务、世界备份和多实例。中文增强版在上游已有功能基础上增加面向中文玩家的界面、Mod 配置翻译和世界规则管理。

## 中文增强版的改动

- 管理界面和常用 Mod 配置的简体中文翻译；保留原始参数名称，部分未收录字段仍可能显示英文。
- 新增 16 项数值倍率、世界等级和 18 项特殊规则开关。
- 通过 Valheim UI Agent 读取真实世界值，并提供明确确认的回填操作。
- 普通难度与高级规则双向联动：按实际数值识别档位，任意非原版组合显示自定义；选择普通档位同步对应数值。
- 修复关闭免费建造、恢复默认难度后历史世界规则残留的问题；明确移除旧规则并保留世界进度。
- 后端规则白名单、范围与互斥检查，保存后重启应用。
- 修复 Thunderstore 返回 null 依赖项时的处理问题。

## 安装与构建（当前为源码发布候选）

本版本基于上游 v1.21.3，世界规则联动表提取自 Valheim 1.0.32。**正式发布包尚未上传时，请不要执行上游 README 中的在线安装命令来安装中文版。** 上游英文 README 中的命令会下载原版。

### Windows x64

需要 Go 1.26.9（见 go.mod）、Node.js 22 或以上、npm，以及 SteamCMD/BepInEx（运行时依赖）。在仓库根目录执行：

~~~powershell
cd web
npm ci
node tests/linked-world-rules.cjs
npm run build
cd ..
go test ./internal/domain
go build -trimpath -ldflags "-X main.version=v1.21.3 -X main.commit=zh-world-rules-linked" -o bin/valheim-ui.exe ./cmd/valheim-ui
~~~

已有上游 Windows 管理服务的用户应先备份管理器程序、数据目录和世界存档，确认无人在线后正常停止游戏实例及管理服务，再将新编译的程序替换原管理器程序，启动管理服务，并在浏览器强制刷新。请勿直接覆盖仍在运行的程序。原版服务安装流程见 [上游 Windows 文档](README.upstream.md#windows)。待本仓库正式 Release 发布后，仓库内安装脚本默认使用本衍生仓库的发布渠道。

### Linux

上游提供 Linux/systemd 安装方式，源码使用同一 Go/React 架构，可尝试按上游说明运行 make build，并使用本仓库内的本地安装脚本：

~~~bash
make deps
make build VERSION=v1.21.3 COMMIT=zh-world-rules-linked
sudo ./deploy/install.sh --binary bin/valheim-ui
~~~

当前增强功能实机验证以 Windows x64 为主，Linux 安装及增强规则尚未完整实测。不要在未备份的正式世界上首次验证。

## 世界规则使用

1. 在服务端启用 BepInEx 和上游 Valheim UI Agent。
2. 启动游戏实例，在「配置」页点击「读取当前实际值并回填」，确认后将当前真实规则读入表单。该操作不直接保存或重启。
3. 修改普通难度档位或高级数值，保存配置并在无人在线时重启服务器。
4. 重新读取实际值，检查界面是否与游戏一致。

高级世界规则依赖服务端的 ValheimUI.WorldRules 桥接插件（随管理器嵌入、启动时安装），玩家不需要额外安装客户端 Mod。纯原版模式保留原版追加式参数行为。死亡删除物品、重置技能、建筑承重等规则可能产生不可逆影响，调整前请备份。

## 已知限制

- 目前简体中文覆盖常用界面及已收录 Mod 配置，不保证全部第三方插件完全汉化。
- 原版档位表以 1.0.32 为准，游戏升级后需要重新核对。
- 部分上游 Windows 自动化测试使用 Linux 脚本或存在临时文件清理问题；完整跨平台测试和正式浏览器交互验收仍待补充。
- 当前提供的是源码候选；未经验证的版本不能视为正式 Release。首次部署请保留回滚备份。

## 致谢与授权

原项目：[Valheim Server UI — Jonas Thim](https://github.com/jonasthim/valheim-server-ui)，基准提交 dabec19585e3f401eceb127840c71542fa84dac1（v1.21.3）。

本仓库继承原项目 MIT License，保留原版权声明、许可证和 Git 历史。中文化及扩展功能由社区维护，改动不代表上游原作者认可。Valheim 游戏及其专有资源归各自权利人所有，本仓库不提供游戏本体、私人存档、用户账号数据或第三方游戏程序集。
