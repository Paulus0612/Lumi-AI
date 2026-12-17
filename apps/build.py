"""Build self-contained test packages from the same production React code."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / '.hosting'
OUT = ROOT / 'releases'
SDK = WORK / 'sdk'
TOOLS = Path(os.environ.get('LUMI_BUILD_TOOLS', SDK / 'android-16'))
PLATFORM = Path(os.environ.get('LUMI_ANDROID_JAR', SDK / 'android-36/android.jar'))
ANDROID = ROOT / 'apps/android'


def run(*args, cwd=ROOT):
    subprocess.run([str(x) for x in args], cwd=cwd, check=True)


def bundle(folder):
    web = folder / 'web'
    run(ROOT / 'frontend/node_modules/.bin/vite.cmd', 'build', '--mode', 'packaged',
        '--outDir', web, cwd=ROOT / 'frontend')
    (web / 'api').mkdir()
    shutil.copy(ROOT / 'model-ai/artifacts/intent.json', web / 'api/model')
    shutil.copy(ROOT / 'frontend/THIRD-PARTY-LICENSES.txt', web)
    return web


def windows(folder, web):
    binary = OUT / 'Lumi-AI-Windows.exe'
    with zipfile.ZipFile(folder / 'app.zip', 'w', zipfile.ZIP_DEFLATED) as package:
        for file in web.rglob('*'):
            if file.is_file():
                package.write(file, file.relative_to(web).as_posix())
    # ICO supports embedded PNG resources.
    icon = (web / 'icon-192.png').read_bytes()
    (folder / 'lumi.ico').write_bytes(struct.pack('<HHHBBBBHHII',0,1,1,192,192,0,0,1,32,len(icon),22)+icon)
    csc = Path(os.environ['WINDIR']) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
    run(csc, '/nologo', '/target:winexe', '/optimize+', '/platform:anycpu', '/win32icon:lumi.ico',
        '/resource:app.zip,app.zip', '/reference:System.IO.Compression.dll',
        '/reference:System.Windows.Forms.dll', '/out:'+str(binary), ROOT / 'apps/windows/Lumi.cs', cwd=folder)
    return binary


def android(folder, web):
    binary = OUT / 'Lumi-AI-Android.apk'
    resources = folder / 'res/drawable'
    resources.mkdir(parents=True)
    shutil.copy(web / 'icon-192.png', resources / 'lumi.png')
    aapt = TOOLS / 'aapt2.exe'
    run(aapt,'compile','--dir',folder/'res','-o',folder/'res.zip')
    run(aapt,'link','-I',PLATFORM,'--manifest',ANDROID/'AndroidManifest.xml','-A',web,
        '-o',folder/'base.apk',folder/'res.zip')
    classes = folder / 'classes'
    classes.mkdir()
    run('javac','--release','8','-encoding','UTF-8','-classpath',PLATFORM,
        '-d',classes,ANDROID/'MainActivity.java')
    run('jar','cf',folder/'classes.jar','-C',classes,'.')
    run('java','-cp',TOOLS/'lib/d8.jar','com.android.tools.r8.D8','--min-api','26',
        '--lib',PLATFORM,'--output',folder,folder/'classes.jar')
    with zipfile.ZipFile(folder/'base.apk','a') as apk:
        apk.write(folder/'classes.dex','classes.dex',zipfile.ZIP_DEFLATED)
        assert 'assets/api/model' in apk.namelist()
        assert any(p.endswith('.bin') for p in apk.namelist())
    run(TOOLS/'zipalign.exe','-f','4',folder/'base.apk',folder/'aligned.apk')
    store = WORK / 'lumi-test.keystore'
    if not store.exists():
        run('keytool','-genkeypair','-keystore',store,'-storepass','android','-keypass','android',
            '-alias','androiddebugkey','-keyalg','RSA','-keysize','2048','-validity','3650',
            '-dname','CN=Lumi AI Debug,O=Lumi Test,C=ID')
    signer = ['java','-jar',TOOLS/'lib/apksigner.jar']
    run(*signer,'sign','--ks',store,'--ks-pass','pass:android','--ks-key-alias','androiddebugkey',
        '--v4-signing-enabled','false','--out',binary,folder/'aligned.apk')
    run(*signer,'verify','--verbose',binary)
    run(TOOLS/'zipalign.exe','-c','4',binary)
    return binary


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    WORK.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=WORK) as temp:
        folder = Path(temp)
        web = bundle(folder)
        outputs = []
        for builder in [windows, android]:
            if len(sys.argv)==1 or builder.__name__ in sys.argv:
                result = builder(folder, web)
                print(result,hashlib.sha256(result.read_bytes()).hexdigest(),flush=True)
                outputs.append(result)
        if len(outputs)==2:
            version = json.loads((ROOT/'frontend/package.json').read_text(encoding='utf8'))['version']
            archive = OUT / ('v'+version)
            archive.mkdir(exist_ok=True)
            checksums = []
            for binary in outputs:
                shutil.copy2(binary, archive/binary.name)
                checksums.append(hashlib.sha256(binary.read_bytes()).hexdigest()+'  '+binary.name+'\n')
            (archive/'SHA256SUMS.txt').write_bytes(''.join(checksums).encode('ascii'))
            shutil.copy2(archive/'SHA256SUMS.txt', OUT/'SHA256SUMS.txt')
