# 声途 · 通勤语音助手

适配手机的中文网页应用。接入指南对比腾讯 WorkBuddy 手机端、微信小程序、微信助理、豆包语音通话及企业智能体，附官方来源和可复制的通勤开场白。

## 使用

1. 点击「开始语音对话」或选一个话题后点「开始说话」。允许浏览器使用麦克风。识别成功后会朗读预设问题，再听下一轮。可以随时点停止，或用键盘输入。
2. 说「结束记录」或点「交给 WorkBuddy」，核对并编辑内容。通过系统分享选择 WorkBuddy，或复制粘贴到应用或小程序，确认后再发送。
3. 如需朗读，复制 WorkBuddy 回复并在对话里点「粘贴并朗读回复」。也可在「语音设置」里单独朗读。

这里的引导是本地固定问题，不是模型生成的回答。网页不读取个人账号、后台会话或剪贴板，不会自动发送任务。语音由浏览器和系统处理，可能使用厂商在线服务；本应用不保存音频。默认仅在当前浏览器保留最近 30 条对话文字，支持关闭保存和清除记录。请勿口述敏感信息。

使用语音和系统分享需要浏览器支持，建议使用安全连接（HTTPS）或 localhost。保持页面在前台，不保证锁屏、后台或蓝牙耳机唤醒。驾驶中不要操作手机。

## 本地运行

使用 Node.js 22.12+，在项目目录运行 `npm ci`、`npm run dev`。`npm run build` 生成静态站点 `dist/`，可通过 `npm run preview` 预览。

- `npm test`：验证话题、整理内容和记录上限。
- 启动开发服务后，在装有 Chrome 和 Python Playwright 的环境运行 `python3 tests/browser.py`，可设置 `APP_URL` 测试预览服务。测试模拟浏览器识别、朗读、系统分享，覆盖手机和桌面尺寸，不会调用真实账号。

## 资料与边界

截至 2026 年 12 月 17 日（北京时间），[官方应用](https://www.workbuddy.cn/docs/workbuddyapp/features/Create-Task)记录了语音输入和系统分享，[苹果版本记录](https://apps.apple.com/cn/app/id6761374913)列出语音播报。[微信小程序](https://www.workbuddy.cn/docs/workbuddymini/quick-start/Overview)支持语音发任务。[企业智能体](https://www.workbuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/CloudAgent)可单独集成，不等于个人手机应用会话。未从上述资料确认个人会话可由第三方自动收发或持续免提通话。