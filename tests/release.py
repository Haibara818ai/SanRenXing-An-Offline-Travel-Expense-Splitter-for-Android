"""Check signed packages before publishing a local update."""
import re
import subprocess
import sys
import zipfile
from pathlib import Path
from shutil import copyfile

PACKAGE = 'cn.sanrenxing.trip'
CERT = '0407885e573b55146cac812e131279fd08a8716c57c94721a4aab843196691e6'

def inspect(apk):
    certs = subprocess.check_output(['apksigner','verify','--print-certs',apk], text=True)
    if re.findall(r'certificate SHA-256 digest: ([0-9a-f]+)',certs) != [CERT]:
        raise SystemExit('签名证书与原版不同，停止发布。')
    info = subprocess.check_output(['aapt','dump','badging',apk], text=True)
    result = re.search(r"package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'", info)
    if not result or result[1] != PACKAGE:
        raise SystemExit('应用包名不匹配，停止发布。')
    return int(result[2]),result[3]

def contents(apk):
    with zipfile.ZipFile(apk) as z:
        return {name:z.read(name) for name in z.namelist() if not name.startswith('META-INF/')}

new = Path(sys.argv[1])
code, version = inspect(new)
if code < 21 or (code == 21 and version != '1.0.0'):
    raise SystemExit('正式版 1.0.0 的内部版本号为 21，后续版本号必须递增。')
archive = Path('.tools/releases')
archive.mkdir(exist_ok=True)
latest = max((int(p.stem) for p in archive.glob('*.apk') if p.stem.isdigit()),default=20)
if code < latest:
    raise SystemExit('内部版本号低于已发布版本。')
previous = Path('三人行.apk')
for old in dict.fromkeys([previous, archive/f'{latest}.apk']):
    if not old.exists():
        continue
    prior, label = inspect(old)
    if code < prior or (code == prior and contents(new) != contents(old)) or (code > prior and version == label):
        raise SystemExit('请更新 versionName 并递增 versionCode，旧安装包已保留。')
    if code == 21 and prior == 20:
        with zipfile.ZipFile(old) as a, zipfile.ZipFile(new) as b:
            for name in ('classes.dex','assets/index.html'):
                if a.read(name) != b.read(name):
                    raise SystemExit('正式版与 2.6.8 的程序或数据处理逻辑不一致。')
        print('Verified identical native code and web assets across 2.6.8 and 1.0.0')
target = archive/f'{code}.apk'
if not target.exists():
    copyfile(new,target)
print(f'Checked {PACKAGE}, original signing certificate and release {version} ({code})')
