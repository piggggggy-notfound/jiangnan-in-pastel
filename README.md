# 江南十一景 · Eleven Views of Jiangnan

A boat glides under a stone bridge in Suzhou. A waterwheel turns outside a silk workshop in Nanxun. In Huzhou, bamboo shadows fall across the wall of a teahouse. These eleven miniature scenes are built from geometry and drawn in real time with Three.js and WebGL 2.

[Try Suzhou on Garden](https://garden.tripolabs.com/seed/brush-town/#s20-pastel) · [Download the standalone viewer](https://github.com/piggggggy-notfound/jiangnan-in-pastel/releases/latest/download/jiangnan-in-pastel.html) · [Watch all eleven scenes](https://x.com/PiggggggyZhu/status/2137943481633120276)

<p align="center"><img src="docs/suzhou.jpg" width="510" alt="A pastel miniature of a canal, black-roofed boat, arched bridge, flower stall and willow in Suzhou"></p>

The Garden link opens Suzhou in a larger collection. This repository focuses on the eleven Jiangnan scenes from the film. It starts in pastel and keeps your choice of medium when you change scenes.

## Explore

Open the downloaded HTML file in a WebGL 2 browser. The viewer works offline, with no account, API key, font download or model server.

| Action | Control |
| --- | --- |
| Turn a house or see it from above | Drag on the scene |
| Move in or out | Pinch or scroll |
| Push a boat or ripple the water | Tap the boat or canal |
| Stir the trees | Tap a branch, hold Shift while dragging, or press 拂风 |
| Switch between pastel and ink | 粉彩 / 水墨 |
| Change scenes | Click the place name or use the left and right arrows |
| Return to the opening angle | 复位 or R |

## Build from source

Use Node.js 22 or later and npm.

```sh
npm ci --ignore-scripts
npm test
npm run build
```

Open `dist/index.html`. To start at a particular scene, append a fragment such as `#s24-pastel` for Nanxun or `#s0-ink` for Huzhou. The scene IDs and display order live in [views.mjs](src/views.mjs).

## How it works

- [craft.mjs](src/craft.mjs) builds roofs, masonry, windows, boats and garden structures in metres. The Huzhou tea house has a [separate generator](src/model.mjs).
- [arbor.mjs](src/arbor.mjs) builds the branches. [limbs.mjs](src/limbs.mjs) passes movement from stems to twigs, with a delayed response at the tips.
- [ferry.mjs](src/ferry.mjs) updates each boat's position and roll. The water shader uses the moving hull to place a reflection and wake.
- [wash.mjs](src/wash.mjs) shades the materials. [travelling-ink.mjs](src/travelling-ink.mjs) lays down paper grain, edge strokes and colour washes in a second pass.
- [test.mjs](test.mjs) builds every scene and checks mesh indices, vertex data, camera bounds, plant motion and the boat trajectories.

## 中文说明

这组微缩建筑按短片顺序编排。点下方地名直接选景，左右箭头逐景看。拖动旋转，双指或滚轮缩放。轻点乌篷船催舟，按住 Shift 拂过树枝，点「复位」回到初始视角。

苏州 · 柳桥花埠 ｜ 南浔 · 水轮丝坊 ｜ 乌镇 · 蓝印晒场 ｜ 杭州 · 荷风水榭 ｜ 绍兴 · 乌篷酒肆 ｜ 南京 · 秦淮戏台 ｜ 扬州 · 芍药月门 ｜ 无锡 · 运河米行 ｜ 龙泉 · 青瓷龙窑 ｜ 嘉兴 · 稻田秧舍 ｜ 湖州 · 竹间茶馆

下载独立网页即可离线玩。Garden 是完整作品的苏州入口，本仓库只包含江南十一景，默认粉彩，也可以切到水墨。画面为风格化创作。

## Credits and license

Created by [piggggggy-notfound](https://github.com/piggggggy-notfound) with assistance from Astra. Project code is available under the [MIT License](LICENSE). The viewer bundles [Three.js](https://github.com/mrdoob/three.js) with its MIT notice. [esbuild](https://github.com/evanw/esbuild) runs only at build time.
