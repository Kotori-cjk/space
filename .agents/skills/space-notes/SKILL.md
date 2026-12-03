---
name: space-notes
description: 在用户要求把笔记保存到 Colorful Seika Space 并同步到 Google Drive 时使用。查询当前学科，提交 Markdown 笔记，等待本机与 Drive 保存回执。
---

# 保存 Space 笔记

从 Space 仓库运行 `node scripts/agent-notes.mjs`。如果当前项目根是 Kotori_seika，使用 `node space/scripts/agent-notes.mjs`。

1. 运行 `node scripts/agent-notes.mjs subjects`，根据返回的名称确定 `id`。只有目标学科无法判断时才向用户确认。
2. 将 Markdown 写到 `space-agent-inbox` 下的临时草稿，传绝对路径以避免工作目录歧义。运行 `node scripts/agent-notes.mjs append --subject ID --title "标题" --file "草稿路径"`。入口只追加笔记。涉及正文的临时文件留在 Git 忽略目录中，收到成功回执后删除草稿。
3. 仅在回执含 `ok:true` 与 `synced:true` 时报告本机和云端均已保存。报告学科、标题与 `noteId`。失败时转述错误。

`DRIVE_NOT_CONNECTED` 表示需要用户在正在收件的 Space 标签页连接 Drive。遇到 `NO_RECEIPT`，先检查浏览器是否已选收件目录并保持开启。遇到 `NO_RECEIPT` 或 `CLOUD_SAVED_LOCAL_FAILED` 后重试同一份内容时，用 `--id` 传回执的请求 ID，以免重复。遇到 `DRIVE_BUSY` 或 `DRIVE_CONFLICT`，待同步结束后用相同请求 ID 重试。

首次使用时可运行 `node scripts/agent-notes.mjs setup` 创建目录。由用户在 Space 设置的「Agent 笔记」中选择输出的目录。保留现有浏览器的 Drive 会话，直接使用 CLI 提交。
