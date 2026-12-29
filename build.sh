#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mode=${1:---debug}
case "$mode" in
  --release) app_id=cn.sanrenxing.trip ;;
  --beta) app_id=cn.sanrenxing.trip.beta ;;
  --debug) app_id=cn.sanrenxing.trip.debug ;;
  *) echo "Usage: ./build.sh [--debug|--beta|--release]" >&2; exit 2 ;;
esac
if [[ -f .tools/env.sh ]]; then
  source .tools/env.sh
else
  export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
  : "${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK directory}"
  export PATH="${JAVA_HOME:+$JAVA_HOME/bin:}$ANDROID_HOME/build-tools/35.0.0:$PATH"
fi
mkdir -p build
JAR="$ANDROID_HOME/platforms/android-35/android.jar"
OUT=$(mktemp -d "$PWD/build/work.XXXXXX")
mkdir -p "$OUT/classes" "$OUT/test"
node tests/ledger.js
node tests/beta.js
node tests/settings.js
node tests/touch.js
node tests/upgrade.js
python3 tests/storage.py
python3 bundle.py "$OUT/web"
aapt2 compile --dir res -o "$OUT/res.zip"
manifest=AndroidManifest.xml
if [[ "$mode" != --release ]]; then
  manifest="$OUT/AndroidManifest.xml"
  sed "s/cn.sanrenxing.trip.statements/$app_id.statements/" AndroidManifest.xml > "$manifest"
  if [[ "$mode" == --beta ]]; then
    sed -e 's/label="三人行"/label="三人行测试版"/' -e 's/versionCode="[0-9]*"/versionCode="26"/' -e 's/versionName="[^"]*"/versionName="1.1.0-beta.3"/' "$manifest" > "$OUT/beta.xml"
    mv "$OUT/beta.xml" "$manifest"
  fi
  set -- --rename-manifest-package "$app_id"
else
  set --
fi
aapt2 link "$@" -A "$OUT/web" -I "$JAR" --manifest "$manifest" -o "$OUT/app.zip" "$OUT/res.zip"
javac --release 8 -encoding UTF-8 -cp "$JAR" -d "$OUT/classes" src/cn/sanrenxing/trip/*.java
jar cf "$OUT/classes.jar" -C "$OUT/classes" .
d8 --min-api 26 --lib "$JAR" --output "$OUT" "$OUT/classes.jar"
(cd "$OUT"; zip -q app.zip classes.dex; zipalign -f 4 app.zip aligned.apk)
umask 077
if [[ "$mode" == --beta ]]; then
  mkdir -p .keys
  if [[ ! -e .keys/beta.p12 && ! -e .keys/beta.pass ]]; then
    python3 -c 'import secrets; print(secrets.token_hex(24))' > .keys/beta.pass
    keytool -genkeypair -keystore .keys/beta.p12 -storetype PKCS12 -alias beta \
      -storepass:file .keys/beta.pass -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=SanRenXing Beta"
  fi
  apksigner sign --ks .keys/beta.p12 --ks-pass file:.keys/beta.pass --out "$OUT/beta.apk" "$OUT/aligned.apk"
  apksigner verify "$OUT/beta.apk"
  zipalign -c 4 "$OUT/beta.apk"
  mv "$OUT/beta.apk" 三人行-1.1.0-beta.3.apk
  exit 0
fi
if [[ "$mode" == --debug ]]; then
  # This key signs only the development app, in its own Android sandbox.
  if [[ ! -e build/debug.p12 ]]; then
    keytool -genkeypair -keystore build/debug.p12 -storetype PKCS12 -alias debug \
      -storepass android -keypass android -keyalg RSA -keysize 2048 \
      -validity 10000 -dname "CN=Android Debug"
  fi
  apksigner sign --ks build/debug.p12 --ks-pass pass:android --out "$OUT/debug.apk" "$OUT/aligned.apk"
  apksigner verify "$OUT/debug.apk"
  zipalign -c 4 "$OUT/debug.apk"
  mv "$OUT/debug.apk" build/SanRenXing-debug.apk
  echo "Built build/SanRenXing-debug.apk"
  exit 0
fi
if [[ ! -s .keys/trip.p12 || ! -s .keys/password ]]; then
  echo "缺少原签名文件或密码，请恢复 .keys 备份。未生成新签名。" >&2
  exit 1
fi
apksigner sign --ks .keys/trip.p12 --ks-pass file:.keys/password --out "$OUT/trip.apk" "$OUT/aligned.apk"
apksigner verify --verbose "$OUT/trip.apk"
zipalign -c 4 "$OUT/trip.apk"
python3 tests/release.py "$OUT/trip.apk"
mv -f "$OUT/trip.apk" 三人行.apk
