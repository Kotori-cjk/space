---
name: space-notes
description: 通过命令行把 Markdown 笔记、分类和原图写入 Colorful Seika Space 的指定学科，并检查 Google Drive 同步回执。适用于单篇写入和 Obsidian 笔记导入。
---

# Space 笔记与 Drive 同步

在 Space 仓库运行 `node scripts/agent-notes.mjs`。从 Kotori_seika 根目录调用时使用 `node space/scripts/agent-notes.mjs`。以下命令通过本机收件目录和已授权的 Space 标签页直接同步，整个写入过程无需操作网页。

```powershell
node scripts/agent-notes.mjs status
node scripts/agent-notes.mjs subjects
node scripts/agent-notes.mjs append --subject ID --title "标题" --file "原文.md" --category "分类" --image-dir "原图目录"
```

用 `status` 确认 `connected:true` 和 `protocol:2`，再用 `subjects` 确认目标学科 ID。`--category` 会复用同名分类或创建分类，可省略。`--image-dir` 将原文中的 `![[图片文件名.png]]` 关联到该目录下的原图，保留出现在正文中的位置和图片字节。支持 PNG、JPEG、WebP 和 GIF。无图时省略该参数。若原文引用与原图文件名不同，先在临时草稿中修正引用。草稿放在 Git 忽略的 `space-agent-inbox`，源文件可直接传绝对路径。

每篇笔记分别提交。仅在回执含 `ok:true` 和 `synced:true` 时报告已保存到本机和 Drive。带图笔记还需核对 `imageCount`。

`DRIVE_NOT_CONNECTED` 需要用户连接或续授权。`NO_RECEIPT` 时运行 `setup` 查看收件目录，请用户确认 Space 标签页已开启 Agent 收件并保持打开。站点更新或刷新后可能需要重新连接和开启收件。连接失败时报告具体错误，由用户恢复授权。

重试同一笔记时用 `--id` 保留原请求 ID。`DRIVE_BUSY` 可短暂等待后重试。`DRIVE_CONFLICT` 或 `CATEGORY_CONFLICT` 需先核对本机与云端状态。`CLOUD_SAVED_LOCAL_FAILED` 表示已上传，使用同一 ID 补齐本机保存。
