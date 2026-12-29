<h1 align="center">三人行——一款支持多人分摊的 Android 离线旅行记账应用</h1>
<p align="center"><strong>简体中文</strong> · <a href="README.en.md">English</a></p>

三人行采用单人垫付模型。每笔支出可以指定不同的参与人，按比例或固定金额分摊，再逐人确认收款。Android 端用 Java 管理 WebView 和 SQLite，界面和计费逻辑使用原生 JavaScript。修改这两部分只需要浏览器和本地脚本，无需启动模拟器。

**[下载 Android 正式版 v1.1.0](https://github.com/Haibara818ai/SanRenXing-An-Offline-Travel-Expense-Splitter-for-Android/releases/tag/v1.1.0)** · Android 8.0+ · GPL-3.0-only

已有正式版可直接覆盖安装以保留账本，请勿先卸载。测试版和调试版使用独立的数据目录。

<p align="center">
  <img src="docs/screenshots/home.png" width="32%" alt="我的旅程">
  <img src="docs/screenshots/trip.png" width="32%" alt="支出明细与筛选">
  <img src="docs/screenshots/split.png" width="32%" alt="按比例或金额分摊">
</p>

<p align="center">
  <img src="docs/screenshots/due.png" width="32%" alt="按人收款">
  <img src="docs/screenshots/statement.png" width="32%" alt="个人对账单">
  <img src="docs/screenshots/settings.png" width="32%" alt="偏好设置与备份">
</p>

截图来自桌面预览的示例账本。Android 端还支持系统分享、触感反馈、应用锁和多任务隐私保护。

## 1.1.0 更新

- 在待收款中点选同行人，勾选多笔支出后输入实收金额，优先抵扣较早的账单。可分享只包含该成员消费的个人对账单。
- 可保存常用同行人、自定义消费类型、设置默认支付方式，调整主题色和深色模式。
- 删除的旅程和支出可在 30 天内恢复。JSON 备份包含当前旅程与封面，不含设置和已删除记录。备份未加密，导入时追加副本。

## 运行示例账本

在 macOS 或 Linux 上准备 Git、Bash 和 Python 3，执行以下命令。

```bash
git clone https://github.com/Haibara818ai/SanRenXing-An-Offline-Travel-Expense-Splitter-for-Android.git sanrenxing
cd sanrenxing
bash preview/build.sh
```

用浏览器打开 `build/preview.html`。上图来自同一份[示例数据](preview/start.js)。编辑「洱海边民宿」可以看到 960 元由三人均分。在待收款中确认小满的 320 元后，已支付部分的待收款从 640 元降至 320 元，个人支出不变。刷新页面即可重置。

## 构建 Android 调试版

目标设备为 Android 8.0 及以上。安装 JDK 17、Node.js 18+、zip、Android SDK Platform 35 和 Build Tools 35.0.0。将 `JAVA_HOME` 和 `ANDROID_HOME` 分别指向 JDK 和 SDK 根目录。构建脚本直接调用 SDK 工具，无需 Gradle 或 npm 依赖。

```bash
bash build.sh --debug
# 已安装 adb 并连接测试设备时
adb install -r build/SanRenXing-debug.apk
```

[构建脚本](build.sh)先运行测试，再打包网页资源、编译 Java、生成 DEX、对齐并签名。调试包 `cn.sanrenxing.trip.debug` 与正式包的数据相互独立。保留自动生成的 `build/debug.p12`，后续才能用同一签名覆盖安装调试版。

## 从一次保存看代码结构

1. [ui.js](assets/ui.js) 的 `mountTrips(root, trips, persist)` 接收账本和保存回调。表单编辑草稿，只有 `persist` 返回成功后，`commit` 才替换当前账本。布局与滑动样式在 [ui.css](assets/ui.css)。
2. [ledger.js](assets/ledger.js) 的 `allocate` 计算份额，`reconcile` 检查编辑是否影响已收款记录。若某人的已收金额将改变，须先撤销对应收款。
3. [start.js](assets/start.js) 把旅程数组或带有偏好设置的第 2 版快照序列化后交给 `TravelStore.write`。[MainActivity.java](src/cn/sanrenxing/trip/MainActivity.java) 在一个 SQLite 事务内替换分块快照，读取时按 `seq` 拼接。桌面预览替换了这一层，无法验证 Android 持久化。
4. 首次读取旧版 `trips` 和 `bills` 表时，`Ledger.legacy` 转换旧记录并写入快照。修改存储字段时要同时验证旧账迁移和再次启动。

## 分摊规则与测试

金额 `value` 使用整数分。成员键 `"0"` 代表记账人，`weights` 只包含参与者，`edits` 记录手动设置的比例或金额。均分 100 分时，最大余数法按成员顺序分配尾差，得到 34、33、33 分。

`estimated` 表示未支付，和支付方式 `method` 分开存储。未支付金额进入卡片「+」后的数字。`partial` 按成员记录部分收款金额（分），`returned` 保存已收款成员的键，只影响待收余额。按成员筛选时，列表总计累加该成员的份额。

在仓库根目录可单独运行以下测试，无需 Android SDK。

```bash
node tests/ledger.js    # 分摊、舍入、筛选和收款
node tests/beta.js      # 合并收款、对账单和备份导入
node tests/settings.js  # 偏好设置、过期清理和恢复
node tests/touch.js     # 左滑、取消和纵向滚动
node tests/upgrade.js   # 旧账迁移、重启和读取失败
python3 tests/storage.py  # SQLite 查询、事务回滚和快照顺序
```

提交 PR 时附上对应的回归测试。改动手势时，请在 Android WebView 中复测左滑和纵向滚动，并注明设备与 WebView 版本。请用示例账本复现问题，避免上传真实账单或签名文件。

## 发布与数据兼容

正式版使用 `cn.sanrenxing.trip`。维护者运行 `bash build.sh --release` 时需要原签名材料，脚本会执行 [APK 发布检查](tests/release.py)。覆盖升级应保持包名和签名一致并递增 `versionCode`。账本仅存于应用私有目录，卸载或清除数据会删除账本。

许可证为 [GNU GPL v3.0](LICENSE)（GPL-3.0-only）。
