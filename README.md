# 看点什么 · DSH Message Console

面向个人的 DSH 消息聚合插件，在一个入口查看 GitHub 与 B站的变化、分析结果和待处理事项。

**最近正式版：1.0.1（DSH 0.2.1 系列）** · [发布说明](docs/releases/v1.0.1.md) · [宣传视频（B站）](https://www.bilibili.com/video/BV1cpxc6qEuH/)

## 主要功能

- **GitHub**：汇总 issue、PR、release，核实问题、审查变更并给出处理建议。
- **B站**：汇总视频评论和私信；评论支持拟稿、独立监督及按来源授权自动回复，私信仅查看和评定重要程度。
- **阅读与处理**：变化提醒、重要性排序、搜索筛选、批量已读与已处理。
- **工作会话**：复用 DSH 模型、工具和真实会话历史，可回到原会话继续讨论。
- **评价学习**：根据个人评价提出提示词和文字配置修改，确认后生效。

## Quick start

当前开发分支适配 DSH `0.3.0-rc.N`（含 RC4），保留对 `0.2.3-alpha.3` 的支持。旧版 Release 安装包不包含这次适配。使用 Node.js `^24.22.3 || >=26.13.1`、npm、curl 和 tar，在本仓库的 `dev` 分支根目录准备安装包。

```sh
npm run setup:jev
npm ci
npm run build
mkdir -p .local/packages
npm pack ./node_modules/dsh-prompt-assembler --pack-destination .local/packages
npm pack ./.local/ci/jev --pack-destination .local/packages
npm pack --pack-destination .local/packages
```

三个包依次为 [Assembler 1.2.2](https://github.com/Player-MINEPIG/dsh-prompt-assembler/tree/44ca900e8bf08fee0443e2831164a613f406a392)、[Jev 0.3.4](https://github.com/Player-MINEPIG/dsh-orchestration/tree/464289931ee83c32197a5a22188de6df523c34a4/packages/jev) 和看点什么。Jev 使用链接中的共享决策实现，只安装该子包。从旧宿主升级时，先确认这两个共享插件的 `engines.dsh` 都包含 `0.3.0-rc.4`。旧版 Jev 也可能显示 0.3.4。

### GUI 安装（官方桌面端与 Web）

在目标宿主的 **插件 → 添加插件** 中逐个输入 `.local/packages` 下安装包的绝对路径，依次安装并启用。远程 Web 需先把包上传到服务器。按提示重启后，在已安装插件中确认三者均已启用。桌面端和 Web 各自使用独立的 profile。

### CLI 安装（macOS / Linux）

先等待在途工作结束并停止目标 Host。保留安装包目录。已有兼容宿主或共享插件时跳过对应安装命令。

```sh
npm install -g @deepseek-ai/dsh@0.3.0-rc.4
dsh plugin --profile web add "$PWD/.local/packages/dsh-prompt-assembler-1.2.2.tgz"
dsh plugin --profile web add "$PWD/.local/packages/dsh-jev-plugin-0.3.4.tgz"
dsh plugin --profile web add "$PWD/.local/packages/dsh-message-console-1.0.1.tgz"
dsh web
```

已有服务按原方式启动。升级后检查模型、工作区和各来源的调度与自动回复授权。

### 首次使用

1. 按 [Jev 仓库说明](https://github.com/Player-MINEPIG/dsh-orchestration/tree/464289931ee83c32197a5a22188de6df523c34a4/packages/jev)配置决策 profile，可使用 DSH 普通模型或 Jev 服务。
2. 打开 **看点什么 → 全局配置**，选择模型并配置 GitHub / B站凭据。
3. 在 **添加来源** 中选择 GitHub 仓库、B站视频或私信，绑定已有工作区并保存。
4. 点击 **刷新并整理**；首次采集的历史内容可用 **整理已有数据** 分析。

GitHub 和私信只读；B站评论自动回复需要单独开启来源授权。进阶配置、远程访问和常见安装问题见[安装与账号配置](docs/INSTALLATION.md)。

## Reference

| 内容 | 文档 |
| --- | --- |
| 安装、依赖、账号与 VPS | [安装与账号配置](docs/INSTALLATION.md) |
| 来源、阅读、处理与错误恢复 | [使用指南](docs/USAGE.md) |
| 模型、上下文、会话与 Agent 工具 | [模型工作流](docs/MODEL-WORKFLOWS.md) |
| 专项功能 | [自动回复](docs/AUTO-REPLIES.md) · [私信](docs/PRIVATE-MESSAGES.md) · [评价学习](docs/FEEDBACK.md) · [图片缓存](docs/IMAGES.md) |
| 数据迁移与回退 | [数据存储](docs/STORAGE.md) |
| 开发与扩展 | [预览与验证](docs/VERIFICATION.md) · [架构与 API](docs/ARCHITECTURE.md) · [开发与发布流程](docs/DEVELOPMENT.md) |

## 许可证

[MIT](LICENSE)
