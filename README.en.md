<p align="center"><img src="artwork/三人行.png" width="88" alt="SanRenXing"></p>
<h1 align="center">SanRenXing · Android Travel Expense Tracker &amp; Bill Splitter</h1>
<p align="center"><a href="README.md">简体中文</a> · <strong>English</strong></p>
<p align="center">三人行 · Offline group trip accounting · Android 8.0+ · GPL-3.0-only</p>

<p align="center"><img src="assets/covers/mountain.jpg" width="32%" alt="Mountain cover"> <img src="assets/covers/city.jpg" width="32%" alt="City cover"> <img src="assets/covers/coast.jpg" width="32%" alt="Coast cover"></p>

SanRenXing is an offline expense tracker for group trips, family vacations and road trips. Split shared costs with just the people involved, track repayments and see what the trip cost you. Only one person needs the Android app. No account or internet connection is required.

## How a shared stay works

Four people travel together, but only you, Xiaoman and Azhe stay at a guesthouse. You pay ¥960. Select those three people to split the bill equally at ¥320 each. When Xiaoman pays you back, swipe left on the stay under her name and tap **已收款** (Received).

| Progress | Your share | Total paid up front | Still owed to you |
| --- | ---: | ---: | ---: |
| You pay the guesthouse | ¥320 | ¥960 | ¥640 |
| Xiaoman pays you back | ¥320 | ¥960 | ¥320 |

Reimbursement only changes the outstanding balance. The app assumes you pay each bill in full. It currently supports one payer and one repayment per person per bill.

## Using the app

- **Create a trip.** You are included automatically. Add companions by nickname and choose one of 11 illustrated covers or a photo.
- **Add an expense.** Choose a category and emoji. Set cash or credit separately from paid or unpaid. Select the participants and split equally, by percentage, or by fixed amount. Amounts are stored in integer fen, with 100 fen per Chinese yuan.
- **Review expenses.** Combine filters for payment method, payment status and participant. Selecting a person limits the total below the list to their share. The smaller amount after the plus sign on each summary shows the unpaid portion.
- **Record a payment.** Swipe left on an unpaid expense and tap **已支付** (Paid). Under **待收款** (Outstanding), swipe left on a paid item to record a reimbursement. You can undo it under **已收款** (Received).

## Desktop preview

Run this command from the repository root with Bash and Python 3.

```bash
bash preview/build.sh
```

Open `build/preview.html` in a browser. The sample ledger resets on reload. The app interface is in Simplified Chinese.

## Build for Android

On macOS or Linux, install JDK 17, Node.js 18+, Python 3, Bash, zip, Android SDK Platform 35 and Build Tools 35.0.0. Set `JAVA_HOME` to the JDK directory and `ANDROID_HOME` to the Android SDK directory. No npm dependencies are required.

```bash
git clone https://github.com/Haibara818ai/SanRenXing-Android-Travel-Expense-Splitter.git
cd SanRenXing-Android-Travel-Expense-Splitter
bash build.sh --debug
```

The script runs the tests and builds `build/SanRenXing-debug.apk`. The development build uses its own package ID, `cn.sanrenxing.trip.debug`, and a locally generated test key. It can coexist with the official app. Keep `build/debug.p12` to update your own development build with the same signature. Never use the test key for production releases.

## Data and updates

The Android app requests no internet permission. It stores trips, shares and custom covers in a private SQLite database on the device. There is no cloud backup. **Uninstalling the app or clearing its data deletes the ledger.** To upgrade, install an APK with the same package ID and signature and a higher version code over the existing app.

## Project layout and contributions

| Path | Purpose |
| --- | --- |
| [assets/ledger.js](assets/ledger.js) | Allocation, rounding, filters and reimbursements |
| [assets/ui.js](assets/ui.js) · [assets/ui.css](assets/ui.css) | Interface and gestures shared by Android and the preview |
| [MainActivity.java](src/cn/sanrenxing/trip/MainActivity.java) | Android WebView, SQLite transactions and the system photo picker |
| [tests](tests/) | Ledger, gesture, upgrade and release checks |

Issues and pull requests are welcome. Please add regression tests for changes to allocation or storage. Use sample data in bug reports to keep personal expenses private.

Licensed under the [GNU General Public License version 3](LICENSE) (GPL-3.0-only).
