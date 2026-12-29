<p align="center"><img src="artwork/三人行.png" width="88" alt="三人行"></p>
<h1 align="center">三人行 · Android 旅行记账与 AA 分摊</h1>
<p align="center"><strong>简体中文</strong> · <a href="README.en.md">English</a></p>
<p align="center">SanRenXing · Offline Travel Expense Tracker &amp; Bill Splitter · Android 8.0+ · GPL-3.0-only</p>

<p align="center"><img src="assets/covers/mountain.jpg" width="32%" alt="山川封面"> <img src="assets/covers/city.jpg" width="32%" alt="城市封面"> <img src="assets/covers/coast.jpg" width="32%" alt="海岸封面"></p>

三人行是一款离线旅行记账应用，适合朋友结伴出游、家庭旅行和自驾游。你可以逐笔选择参与 AA 的人，按比例或金额分摊费用，随时查看个人支出、垫付总额和待收款。同行者无需注册或安装应用。

## 一笔住宿费怎么算

四个人出行，只有你、小满和阿哲住了一晚民宿。你先付了 960 元。记账时勾选这三人，默认每人 320 元。小满转账后，在她名下左滑这笔住宿费，点「已收款」。

| 进度 | 个人支出 | 总支出 | 待收款 |
| --- | ---: | ---: | ---: |
| 你支付房费后 | ¥320 | ¥960 | ¥640 |
| 小满还款后 | ¥320 | ¥960 | ¥320 |

收款只改变待收余额。账本默认由你垫付整笔费用，暂不支持多个付款人或同一份额分批收款。

## 使用方法

- **新建旅程**　自己默认加入，给同行人填写昵称。可选 11 张插画封面，也可以使用自己的照片。
- **记一笔**　选择消费类型和表情，分别设置现金或信贷、已支付或未支付。只勾选实际参与的人，可均分，也可输入比例或指定金额。金额按人民币分计算。
- **查看明细**　组合筛选支付方式、支付状态和归属。选中某人时，底部总计只统计该人的份额。顶部「+」后的金额表示未支付部分。
- **确认支付和收款**　在支出明细中左滑未支付条目，点「已支付」。在待收款中左滑已垫付的条目，点「已收款」。可在「已收款」里撤销。

## 本地预览

在项目根目录运行以下命令，仅需要 Bash 和 Python 3。

```bash
bash preview/build.sh
```

用浏览器打开生成的 `build/preview.html`。预览使用示例账本，刷新后重置。手机应用的界面语言为简体中文。

## 构建 Android 应用

在 macOS 或 Linux 上准备 JDK 17、Node.js 18+、Python 3、Bash、zip，以及 Android SDK Platform 35 和 Build Tools 35.0.0。将 `JAVA_HOME` 和 `ANDROID_HOME` 分别设为 JDK 和 Android SDK 目录。无需安装 npm 依赖。

```bash
git clone https://github.com/Haibara818ai/SanRenXing-Android-Travel-Expense-Splitter.git
cd SanRenXing-Android-Travel-Expense-Splitter
bash build.sh --debug
```

脚本先运行测试，再生成 `build/SanRenXing-debug.apk`。调试版使用独立包名 `cn.sanrenxing.trip.debug` 和本地生成的测试密钥，可与正式版并存。保留 `build/debug.p12` 才能使用同一签名更新自己的调试版。请勿将测试密钥用于正式发布。

## 数据与升级

应用不申请联网权限。手机账本、分摊记录和自选封面保存在应用私有 SQLite 数据库中，没有云端备份。**卸载或清除应用数据会删除账本。** 更新正式版时，请直接覆盖安装同包名、同签名且内部版本号更高的 APK。

## 项目结构与贡献

| 路径 | 用途 |
| --- | --- |
| [assets/ledger.js](assets/ledger.js) | 金额分配、舍入、筛选与收款计算 |
| [assets/ui.js](assets/ui.js) · [assets/ui.css](assets/ui.css) | 手机与桌面预览共用的界面和手势 |
| [MainActivity.java](src/cn/sanrenxing/trip/MainActivity.java) | Android WebView、SQLite 事务和系统图片选择器 |
| [tests](tests/) | 记账、手势、旧账升级和发布检查 |

欢迎提交 Issue 或 Pull Request。修改分摊或存储逻辑时，请补充回归测试。报告问题时请使用示例数据，避免公开个人账单。

本项目采用 [GNU GPL 第 3 版](LICENSE)（GPL-3.0-only）。
