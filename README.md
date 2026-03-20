# 问道尘寰录

一个基于 `React + Vite + TypeScript` 的单机修仙小游戏原型，包含：

- 基础门派选择
- 修炼与突破系统
- 简易回合制战斗
- 神兽养成与出战
- 神器合成、炼化与装备
- `localStorage` 本地存档

## 本地启动

当前工作区里还没有 Node.js 运行环境。等本机安装好 Node 18+ 后，在项目根目录执行：

```bash
npm install
npm run dev
```

构建命令：

```bash
npm run build
```

测试命令：

```bash
npm run test
```

## 目录结构

```text
src/
  App.tsx                主界面与五大功能页
  styles.css             国风水墨视觉样式
  game/
    constants.ts         门派、敌人、神兽、神器与区域配置
    engine.ts            数值、战斗、成长与结算逻辑
    GameContext.tsx      全局状态与 reducer
    storage.ts           本地存档接口
    types.ts             核心类型定义
    engine.test.ts       纯逻辑测试
```
