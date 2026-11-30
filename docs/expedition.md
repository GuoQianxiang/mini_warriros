# 远征地图、学院分卷与场景音乐

图鉴封皮、四种刷新器物和学院两卷的纹章均为新绘透明插图。图鉴封面装订成暗红皮册，四种刷新分别使用铜筹、银号、金冠与圣杯。学院的龙与战盔代表召唤卷，星盘代表法术卷。分卷内的角色肖像与战斗支援栏相同。每张插图已裁去透明留白并封装为 400 × 400 WebP，文字和点击区域由页面独立绘制。

## 原创音轨

| 场景 | 本地文件 | 时长 | 配器与节奏 |
| --- | --- | --- | --- |
| 主地图 | `assets/audio/map.wav` | 55.38 秒 | 104 BPM 三拍；鲁特琴分解和弦、木笛和弓弦应答 |
| 仓库 | `assets/audio/warehouse.wav` | 50.53 秒 | 木管领奏，拨弦分解和弦，四拍行旅主题 |
| 酒馆 | `assets/audio/tavern.wav` | 25.26 秒 | 三拍舞曲，弓弦、鲁特琴和轻打击 |
| 学院 | `assets/audio/academy.wav` | 43.64 秒 | 缓慢的竖琴主题与低音长线 |
| 战斗 | `assets/audio/battle.wav` | 32.00 秒 | 号角、战鼓、低弦和切分节奏 |

`tools/score.py` 包含乐谱和合成器。混响的尾声环绕到曲首，切场时配乐在 450 毫秒内交叉淡入淡出。乐谱、音色与导出的 WAV 均在本地。梅林、列奥尼达斯、贞德、莫甘娜施放英雄技能时使用不同音高和元音变化的短战吼。团战中战吼间隔最短一秒，静音设置同样作用于战吼。

## 动作与镜头

`tools/animate-troops.py` 以双方原有手绘姿势制作动作图集。每个兵种有各自的武器和身体对位点，步态按步兵、骑兵和飞行单位分别处理。战场使用12帧循环步态、7帧出招过渡，英雄另有移动、施法和受击姿势。20 Hz 模拟负责命中与伤害，渲染按显示帧间隔插值。地图为 1–4 倍，战场为当前基础视野的 1–6 倍。

## 图像生成提示

共用画风为手绘复古军团游戏器物，透明背景、温暖的旧黄铜和羊皮纸色、清楚的轮廓，图内无文字或界面组件。

### `assets/voyage/codex.webp`

Closed hero chronicle lying three-quarter view, oxblood leather binding, gilded silhouetted mounted knight embossed on the cover, brass corners, worn cream leaves and bookmark.

### `assets/voyage/ordinary.webp`

Worn old copper tavern token with a stamped wheat sheaf leaning against two plain copper coins, single small still life for common recruitment.

### `assets/voyage/super.webp`

Polished silver hunting horn with a dark blue leather sling and two antique brass fittings, single strong diagonal silhouette, improved recruitment.

### `assets/voyage/special.webp`

Ornate little gold and garnet laurel crown on a fold of dark burgundy silk, rich but readable at 40 pixels, elite recruitment.

### `assets/voyage/holy.webp`

Antique ivory and gilt holy grail, jewel-blue cabochon, modest curling vine carving and warm highlight on rim.

### `assets/voyage/summon.webp`

An illuminated bestiary vignette for the left-hand chapter of an open grimoire: a majestic little emerald dragon alights above a legionnaire's plumed helmet, encircled by two restrained oak branches. Composition one central emblem, rich lapis, verdigris and antique gold.

### `assets/voyage/spells.webp`

An illuminated incantation vignette for the right-hand chapter of an open grimoire: an antique celestial astrolabe with a radiant amber star, a mist-blue crystal below, two subtle swirling wisps. Composition one central emblem, amber gilt and dark ultramarine.
