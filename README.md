# 蛋蛋闯关记（Dandan Adventure）

星露谷像素风横版动作冒险网页游戏。与小狸花 **Jett** 一起闯荡六大关卡，锻造武器、释放人猫合体奥义、挑战守关 Boss，找齐线索营救话痨 **小井**！

## 在线游玩
- 访问 GitHub Pages 即可用电脑键鼠或手机触控游玩。

## 开启手机版

本地调试手机版可以直接运行 `npm run dev:mobile`。常规开发和构建默认关闭手机触控和全屏 Web App 模式。要开启，在项目根目录的 `.env.local` 中加入：

```dotenv
VITE_ENABLE_MOBILE=true
```

开发时重启 Vite。部署时带上同一配置重新运行 `npm run build`，再发布生成的 `dist`。开启后手机会自动显示触控布局，也可以在桌面点「手机触控」，或在网址后加 `?mobile=1` 手动切换。删除该配置或改成 `false` 即可关回去。

## 本地开发
```bash
npm install
npm run dev      # 启动本地与局域网服务
npm run test     # 运行核心逻辑测试
npm run build    # 构建生产版本
```
