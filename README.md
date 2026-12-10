# 四季小馆 · 营业试玩

一个网页版 2D 小镇餐厅经营游戏。可以在小馆开张，招呼客人，打烊后接着玩第二天。界面沿用现有的木框和纸页；新客人及员工头像暂用色块和字牌。

[打开队友试玩版](https://siji-xiaoguan-v01.netlify.app/)

本版新增男女主角走跑动画、实景地图、家具与树木遮挡、灶台进度提示，并修复菜单牌旁的穿模。

现有功能：

- 进门播放序章信，第一次营业有客人认出旧菜单的剧情提示（`src/data/story.json`）
- 新场景「栖木镇广场」（`src/game/scenes/PlazaScene.ts`），从店里门口按 E 来回切
- 广场可以和米娅对话，也可以到旁边的货架进货
- 买卖：扣金币、进材料袋、HUD 立刻更新（`src/ui/shop.ts`）
- 材料袋面板：按 `I`（`src/main.ts`）
- 数据按设计文档换成 8 种食材 / 6 道菜（含「四季旧味」「春日野莓派」两道锁着的）
- 初始资金 500 金币、食材 3 种（`src/config/game.json`）
- 营业手册、员工招募、客人自动点菜、做菜、上菜、收款、每日结算
- 设置里可切换全屏、保存回标题；标题可读回存档

---

## 一、怎么打开

```bash
cd siji-xiaoguan
pnpm install        # 已经装过就跳过
pnpm dev            # 打开 http://127.0.0.1:5180
```

## 二、如何试玩

1. 按 `B` 打开营业手册，点「开始营业」。客人会在餐桌旁显示自己点的菜。
2. `WASD` 或方向键移动，靠近灶台按 `E` 做菜，再到客人桌旁按 `E` 上菜，最后到柜台按 `E` 收款。
3. 在柜台或营业手册里点「打烊」，看结算，再点「开始下一天」。也可以在开店前从员工页招人。
4. `I` 打开材料袋；`Esc` 关闭打开的窗口，或进入设置。存档保存在当前浏览器里。
5. 点击左上角的名字查看店主档案；点击右上的小地图查看实景地图。营业时，地图会标出当前该去的设施。

额外一条（给做美术的人看）：**改 `src/config/theme.json` 里的 `colors.floorA`（地板色）或 `player.speed`（走路速度），保存后刷新就变**，不用动一行逻辑代码。改 `world.tile` 会连着房间尺寸一起变，要配着改 `cols` / `rows`。

## 2.5 截图

`shots/` 里有五张：`01-title.png` 标题、`02-create.png` 角色创建、`03-game.png` 餐厅里走动、`04-toast.png` 按 E 的反馈、`05-back-to-title.png` 按 Esc 回标题。

## 三、先占位的内容

客人用色块、员工用字牌、做菜先点击一次完成。四季变化、体力、声望和音效尚未启用。营业手册的菜单只展示已经开放的菜品和价格。

## 四、代码长什么样

```
src/
  config/theme.json      ← 布局与颜色（改这里不会坏逻辑）
  config/game.json       ← 数值（金币、时间流速、开局库存）
  data/                  ← 内容表：ingredients / recipes / skills
  core/                  ← 纯逻辑：state / time / skills（不认识 Phaser）
  game/scenes/           ← 表现：RestaurantScene（Phaser）
  ui/                    ← DOM 界面：title / character / hud / toast / modal
  bridge.ts              ← 三层之间只靠它说话
```

**唯一的铁律：`core/` 里不许 import Phaser。** 这样以后换引擎、加系统、写测试都不会被场景卡住。

## 五、怎么往上加东西

- 加一个能交互的物件：在 `RestaurantScene.createStations()` 里加一行。
- 加一个技能：`src/data/skills.json` 里加一条，角色创建界面自动多一张卡。
- 加一道菜：`src/data/recipes.json` 加一条，配 `ingredients.json` 里的食材。
- 加一个界面：`src/ui/` 新建文件，在 `main.ts` 里挂上去。

## 六、继续开发

试玩第一天之后，再扩写「四季旧味」的线索和配方解锁。做菜的细节可以在现有流程上逐步增加。

[营业玩法参考与素材替换位置](docs/营业试玩参考.md)

[菜单、食材与招募提案](docs/菜单采集与招募设计.md) · [场景遮挡做法](docs/场景遮挡做法.md)
