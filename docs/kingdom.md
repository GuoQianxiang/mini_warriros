# 王国地图与蓝堡

主地图沿用 1774 × 887 的手绘底图。构建时用 FSRCNN ×4 生成 7096 × 3548 的细节层，按 8 列、4 行打包。神经网络推断采用有重叠的输入块，取中心结果后再切显示瓦片。地图在缩放时按可见区域加载 WebP，游戏运行所需资源均在本地。建筑位置与主线采用同一张底图的百分比坐标。模型来源为 [FSRCNN TensorFlow 实现](https://github.com/Saafke/FSRCNN_Tensorflow)，构建入口为 `tools/build-map-tiles.py`。

| 主线 | 蓝堡 | 守军等级 | 首胜额外钻石 |
| --- | --- | ---: | ---: |
| 3 | 南岬蓝堡 | 18 | 45 |
| 6 | 西崖蓝堡 | 32 | 60 |
| 9 | 霜冠蓝堡 | 48 | 75 |
| 12 | 翠岭蓝堡 | 68 | 90 |
| 15 | 北境蓝堡 | 95 | 105 |
| 17 | 东岭蓝堡 | 118 | 115 |
| 19 | 临海蓝堡 | 150 | 125 |
| 21 | 赤岩蓝堡 | 191 | 135 |
| 24 | 王庭蓝堡 | 260 | 150 |

蓝堡使用更强的英雄守军，士兵编制为每队 30 人。相对同一关的基础奖励，金币为两倍，英雄经验为 1.5 倍，增加三本经验书；首次攻克叠加主线首胜金币，并发放表内钻石。六处日常委托按原条件开放，地图上各自独立。旧存档的关卡编号、通关记录和资源沿用。

海外远征在传送门的独立地图上逐一攻克三个据点。首次胜利发放据点奖励并开启下一个据点。斗兽场交换阵容码导出的字段为英雄、阵位、等级、兵种、人数、技能、圣物等级与装备。挑战使用实际战斗模拟，胜场和战报写入本机存档。

## 地图插画

六张透明营地图与一张海外远征底图使用主地图作为风格参考。营地采用斜俯视角、浅赭土地、橄榄绿草丛和细褐墨线，不将名称或按钮嵌入图像。文件位于 `assets/atlas`。

**bandits.webp**　a tiny bandits' ochre hide camp with two pitched tents, a small coin chest and wagon wheel

**fortune.webp**　a fortune teller's lapis and plum pavilion, small star pennant, unlit crystal globe

**revenge.webp**　a wandering swordsman's roadside shrine, a single antique sword tilted against a low memorial of stone

**priest.webp**　a small honey-stone wayside chapel with red tile roof and one brass-bound chest

**scrolls.webp**　a little ruined scriptorium, rolled parchment beneath a sage-green canopy and stone lectern

**tokens.webp**　tiny muster yard, three wooden target dummies and two crossed training pennants

**frontier.webp**　A full wide 2:1 detailed storybook expedition map, in the very same isometric ink and gouache style as this reference, but a NEW geography: a green coastal island approached at a harbor in the southwest, a watchtower on a ridge in the center, and a formidable ruined golden keep in the northeast. Pine valleys, distant peaks, golden parchment sea. Create open space between the three locations for gameplay. Edge-to-edge art with no text, no UI, no labels, no border.
