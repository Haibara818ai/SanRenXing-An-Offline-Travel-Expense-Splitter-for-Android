<h1 align="center">SanRenXing — An Offline Travel Expense Tracker and Bill Splitter for Android</h1>
<p align="center"><a href="README.md">简体中文</a> · <strong>English</strong></p>

SanRenXing assumes one traveler pays up front. Each expense can have its own participants, percentages and fixed amounts. Repayments are tracked per person and expense. Java hosts the WebView and manages SQLite. The UI and accounting logic use plain JavaScript, so you can work on both in a desktop browser.

**[Download Android v1.1.0](https://github.com/Haibara818ai/SanRenXing-An-Offline-Travel-Expense-Splitter-for-Android/releases/tag/v1.1.0)** · Android 8.0+ · GPL-3.0-only

Install over the existing official app to keep your ledger. Do not uninstall first. Beta and debug packages use separate storage.

<p align="center">
  <img src="docs/screenshots/home.png" width="32%" alt="My trips">
  <img src="docs/screenshots/trip.png" width="32%" alt="Expense filters">
  <img src="docs/screenshots/split.png" width="32%" alt="Split by amount or percentage">
</p>

<p align="center">
  <img src="docs/screenshots/due.png" width="32%" alt="Receivables by traveler">
  <img src="docs/screenshots/statement.png" width="32%" alt="Personal statement">
  <img src="docs/screenshots/settings.png" width="32%" alt="Preferences and backups">
</p>

The desktop preview uses sample trips. Android adds system sharing, haptic feedback, device authentication and recent-app privacy.

## Changes in 1.1.0

- Select multiple expenses for a traveler and enter the amount received. Older expenses settle first. Share a statement showing only that person’s items.
- Reuse travel companions, customize expense categories, choose a default payment method and adjust colors or dark mode.
- Restore deleted trips and expenses for 30 days. JSON backups include active trips and covers. They are unencrypted and exclude preferences and deleted items. Import appends copies.

## Run the sample ledger

On macOS or Linux, start with Git, Bash and Python 3.

```bash
git clone https://github.com/Haibara818ai/SanRenXing-An-Offline-Travel-Expense-Splitter-for-Android.git sanrenxing
cd sanrenxing
bash preview/build.sh
```

Open `build/preview.html` in a browser. The screenshots use the [sample ledger](preview/start.js). The interface is in Simplified Chinese. Open the hotel entry (洱海边民宿) to inspect a three-way split of ¥960. Under 待收款, swipe left on that entry for 小满 and confirm receipt of ¥320. The outstanding balance for paid expenses drops from ¥640 to ¥320. Personal spending stays the same. Reload to reset the demo.

## Build the Android debug APK

The app runs on Android 8.0 and later. Install JDK 17, Node.js 18+, zip, Android SDK Platform 35 and Build Tools 35.0.0. Set `JAVA_HOME` and `ANDROID_HOME` to the JDK and Android SDK roots. The build invokes SDK tools directly and requires no Gradle or npm packages.

```bash
bash build.sh --debug
# Optional, with adb and a connected test device
adb install -r build/SanRenXing-debug.apk
```

The [build script](build.sh) runs the tests, bundles web assets, compiles Java, generates DEX, aligns the APK and signs it. The debug package `cn.sanrenxing.trip.debug` has its own data directory. Keep the generated `build/debug.p12` to install future debug builds over the same app.

## Follow a write through the code

1. In [ui.js](assets/ui.js), `mountTrips(root, trips, persist)` takes a ledger and a persistence callback. Forms edit a draft. The `commit` function replaces the active ledger only after the callback succeeds. [ui.css](assets/ui.css) handles layout and swipe styles.
2. In [ledger.js](assets/ledger.js), `allocate` computes shares and `reconcile` checks edits against recorded repayments. Changing a settled share requires undoing that repayment first.
3. [start.js](assets/start.js) serializes the trip array (or a format 2 snapshot with trips and preferences) and calls `TravelStore.write`. [MainActivity.java](src/cn/sanrenxing/trip/MainActivity.java) replaces the snapshot chunks in one SQLite transaction and reads them back in `seq` order. The desktop preview substitutes its own callback, so it cannot exercise Android persistence.
4. When loading legacy `trips` and `bills` tables, the startup code converts records with `Ledger.legacy` and saves a snapshot. Test both migration and the next launch when changing stored fields.

## Accounting rules and tests

Store `value` as an integer in fen (100 fen = ¥1). Member key `"0"` identifies the payer. Only participants appear in `weights`. Manual percentage and amount adjustments live in `edits`. An equal split of 100 fen yields 34, 33 and 33 fen. The largest-remainder method breaks ties in member order.

The unpaid flag `estimated` is independent of the payment method `method`. Unpaid totals appear after the plus sign on the trip card. The `partial` map stores partially collected amounts in fen. The `returned` array holds the member keys for settled shares and affects only the outstanding balance. Filtering by member sums that person's shares.

Run these tests from the repository root without the Android SDK.

```bash
node tests/ledger.js      # Allocation, rounding, filters and repayments
node tests/beta.js        # Combined receipts, statements and backup imports
node tests/settings.js    # Preferences, retention and recovery
node tests/touch.js       # Swipes, cancellation and scrolling
node tests/upgrade.js     # Migration, restart and failed reads
python3 tests/storage.py  # SQLite queries, rollback and snapshot ordering
```

Include regression tests in pull requests. For gesture changes, check left swipes and vertical scrolling in Android WebView and report the device and WebView version. Use sample data in bug reports and keep personal ledgers and signing files private.

## Releases and compatibility

The release package is `cn.sanrenxing.trip`. Maintainers need the original signing material for `bash build.sh --release`, which runs the [APK checks](tests/release.py). Keep the package ID and signing key stable and increment `versionCode` for upgrades. The ledger lives in private app storage. Uninstalling the app or clearing its data deletes the ledger.

Licensed under [GNU GPL v3.0](LICENSE) (GPL-3.0-only).
