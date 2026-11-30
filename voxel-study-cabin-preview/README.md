# Seika 像素学习小屋

在线版位于 [Space 小屋](https://kotori-cjk.github.io/space/house/)。

在 `D:\workspace\Kotori_seika` 运行现有预览服务器，再打开 [本地小屋](http://127.0.0.1:8765/voxel-study-cabin-preview/)。

```powershell
node space/scripts/preview.mjs --port=8765
```

桌面点击场景锁定鼠标，WASD 移动，空格跳跃，E 或点击交互，Esc 释放鼠标。触屏使用左下摇杆和拖动环视，右侧的跳跃键可起跳，可直接点物件或用交互键。

壁炉旁的拱口通往走廊，两侧依抽屉配置布置七间主题卧室（演示中可设为「示巴观测」「特异点记录」「英灵召唤」「魔术礼装」「灵子转移」「秘迹研习」「工房备忘」等）。打开房门后步行进出，在室内书桌和门牌处查阅资料。坐进书架前的红沙发可以从低视点看炉火、环视。按 E 或点「起身」回到坐下前的位置。客厅中的外联木门（演示主题如「迦勒底藏书」「示巴观测室」「灵脉试炼」）会在新标签页打开配置的关联入口。客厅另一端的大门通往扩建后的日式庭院，可沿回游曲径探索池泉、枯山水、红漆拱桥、竹林、茶屋、瀑布溪径和观景亭。外苑增加林缘借景与沙石海岸，庭园无封闭空气墙，地表外连续延伸为可涉水的沧海。花瓣、锦鲤、鸟群、云影和多尺度水纹持续流动。桥、踏石和亭台可以直接走上，跳跃仍可跨越障碍。

客厅木书桌上的任务书展示当天的任务。若 Space 和预览使用相同的浏览器来源，任务书直接读取当天记录。线上 Space 和本地预览的浏览器存储分别隔离。可在原 Space 用「设置 → 数据管理 → 导出数据」，然后在任务书中选择备份。备份只提取任务字段，结果保存在当前页面内存。

客厅书桌椅直接打开 Space 的「每日任务」，卧室书桌椅直接打开对应学科抽屉。如果学科卡片配置了资料链接，入座后会打开该链接。访问需要登录的 Space 时，登录完成后会继续打开原先选择的学科。可用浏览器的返回键回到小屋。

目录使用同源 IndexedDB 的只读事务；未单独配置外部地址的房间，会回退到默认演示目录或当前站点配置。现有站点会继续执行自己的访问流程。

模型、室内布局、花园、地毯与窗景为本示例制作。烟囱石砖、门板木纹、草皮、树叶和水面使用 [Kenney Voxel Pack](https://kenney.nl/assets/voxel-pack) 的 CC0 纹理，许可见 [KENNEY-CC0.txt](assets/KENNEY-CC0.txt)。实现参考了 [three.js 方块示例](https://threejs.org/examples/#webgl_geometry_minecraft)、[three.js Water shader](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/objects/Water.js)、[noa](https://github.com/fenomas/noa) 和 [Minetest Game 的书架、灯具节点](https://github.com/minetest/minetest_game/blob/master/mods/default/nodes.lua)。海面沿用 Water shader 的多方向流动、视角菲涅耳反射和太阳高光思路，并用当前 WebGL 渲染器独立实现。
