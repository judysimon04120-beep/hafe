# 从 GitHub 到手机桌面

## 1 · 用 GitHub 保存代码

本项目使用 [judysimon04120-beep/hafe](https://github.com/judysimon04120-beep/hafe)，可见性为 **Public（公开）**。不需要重复创建仓库。任何人都能查看源码、内置素材和提交历史。不要把自己的健康数据、照片、JSON 备份或密钥加入仓库、Issue 或公开讨论。

- 原电脑：在项目目录执行 `git status` 检查改动，确认没有个人文件，提交审核后的改动后再推送。第一次推送命令为 `git push -u origin main`。需要登录时由账号持有人在官方窗口操作，不要向他人发送密码或验证码。
- 换电脑：用 `git clone https://github.com/judysimon04120-beep/hafe.git` 下载代码和提交历史。源码 ZIP 也可以交给其他 AI，但不含版本历史。
- 在仓库首页看到 `README.md`、`build.cjs`、`web/` 和 `tests/` 后，核对最新提交。如提示冲突，先停下，不要强制覆盖。

## 2 · 用固定的正式入口

[打开 HAFE](https://judysimon04120-beep.github.io/hafe/)。这是网页应用入口，不是 GitHub 源码页面。建议日常只用这个网址安装到主屏幕。入口公开，但应用不上传个人记录。

GitHub Pages 使用 GitHub Actions 模式。合并到 `main` 的应用、测试、构建和发布配置改动会触发 [HAFE Pages](https://github.com/judysimon04120-beep/hafe/actions/workflows/pages.yml)。构建先运行核心测试，只将 `dist/` 部署到站点。仅改说明文档不会触发更新。发布前先在本地验证，再合并到 `main`。如需重新发布，在该工作流中选 Run workflow 和 main。无需购买域名或上传压缩包。

## 3 · 添加荷包蛋图标

**iPhone**：用 Safari 打开正式网址 → 共享（有些布局先点“更多”）→ 添加到主屏幕 → 如果显示「作为网页 App 打开」，请开启 → 添加。没找到该项时，到共享菜单底部编辑操作。

**安卓**：用 Chrome 打开正式网址，在右上角菜单中选择「添加到主屏幕」并选「安装」，或在 HAFE 的「我的 → 安装与离线」使用浏览器提供的安装按钮（若有）。

**验收**：从主屏幕点荷包蛋，保持联网，等「我的 → 安装与离线」显示「离线已就绪」。先用示例数据测试：退出应用，开飞行模式并关闭 Wi-Fi，再从图标打开，记一条测试饮食、关闭重开，确认它还在。恢复联网后删除测试记录。若未就绪，联网重开，再点「检查离线资源」。请勿用清除网站数据的办法排错。

## 4 · 把自己的旧记录带过来

1. 回到原电脑、原浏览器、原文件或网址，点击「我的 → 备份与恢复 → 导出备份」，把 JSON 私下传到手机“文件”中。保留一份原件。
2. 在手机上**从桌面图标进入**。如已有记录，请先导出这份手机数据；导入会覆盖而不是合并。
3. 点「我的 → 备份与恢复 → 恢复备份」，选刚才的 JSON，核对条数再确定。抽查一天的贴纸、体重和目标。
4. 没有旧记录就跳过恢复，点「我的 → 清除示例数据」。手机之间不自动同步，建议以常用的 iPhone 为主，每周及重要升级前导出一次。

## 5 · 以后怎么改

- **仓库**是项目文件夹，**提交**是一次存档，**推送**是把存档上传，**分支**是试改副本。`main` 放你认可的版本。
- 交给其他 AI 时，可提供最新源码 ZIP 或只授权目标仓库，让它先读 `AI-HANDOVER.md`。请它在新分支上改，测试后给你预览。确定喜欢再合并到 `main`。不要让不熟悉的改动直接上线。
- 更新时先联网打开，进入「我的 → 安装与离线 → 检查离线资源」。如已有新版，保存手头的记录，关闭所有 HAFE 窗口和标签页，稍后重新打开。不需要删除图标或清除数据。

参考：[GitHub 新建仓库](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository) · [GitHub Pages](https://docs.github.com/en/pages) · [Apple 主屏幕网页应用](https://support.apple.com/guide/iphone/iphea86e5236/ios)
