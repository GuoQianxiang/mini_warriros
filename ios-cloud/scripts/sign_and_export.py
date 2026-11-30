"""Run only on an ephemeral macOS runner. Never print signing secrets."""
import os,base64,subprocess,tempfile,pathlib,plistlib,secrets,re,datetime,shutil
def run(args,quiet=False):
    return subprocess.run(args,check=True,stdout=subprocess.PIPE if quiet else None,stderr=subprocess.PIPE if quiet else None)
required=['BUILD_CERTIFICATE_BASE64','P12_PASSWORD','BUILD_PROVISION_PROFILE_BASE64']
if any(not os.environ.get(n) for n in required):raise SystemExit('Missing Apple signing secrets. Configure certificate, its password, and device provisioning profile in repository Actions secrets.')
bundle=os.environ.get('BUNDLE_ID','com.miniwarriors.offline')
if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9.-]+',bundle):raise SystemExit('Invalid bundle identifier')
with tempfile.TemporaryDirectory(prefix='mw-sign-') as directory:
    tmp=pathlib.Path(directory);keychain=tmp/'sign.keychain-db';password=secrets.token_urlsafe(32);installed=None
    try:
        (tmp/'certificate.p12').write_bytes(base64.b64decode(os.environ[required[0]],validate=True))
        (tmp/'profile.mobileprovision').write_bytes(base64.b64decode(os.environ[required[2]],validate=True))
        profile=plistlib.loads(run(['security','cms','-D','-i',str(tmp/'profile.mobileprovision')],True).stdout)
        team=profile['TeamIdentifier'][0];uuid=profile['UUID'];ent=profile['Entitlements']
        if not re.fullmatch(r'[A-Fa-f0-9-]+',uuid):raise SystemExit('Invalid provisioning profile UUID')
        if profile['ExpirationDate']<datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None):raise SystemExit('Provisioning profile has expired')
        appid=ent['application-identifier'];expected=team+'.'+bundle
        if appid!=expected and not(appid.endswith('.*') and expected.startswith(appid[:-1])):raise SystemExit('Profile does not match IOS_BUNDLE_ID')
        if not profile.get('ProvisionedDevices'):raise SystemExit('Use a development or Ad Hoc profile containing your test iPhone; this workflow does not upload to the App Store.')
        run(['security','create-keychain','-p',password,str(keychain)],True)
        run(['security','set-keychain-settings','-lut','21600',str(keychain)],True)
        run(['security','unlock-keychain','-p',password,str(keychain)],True)
        run(['security','import',str(tmp/'certificate.p12'),'-P',os.environ['P12_PASSWORD'],'-A','-t','cert','-f','pkcs12','-k',str(keychain)],True)
        run(['security','set-key-partition-list','-S','apple-tool:,apple:','-k',password,str(keychain)],True)
        run(['security','list-keychains','-d','user','-s',str(keychain)],True)
        ids=run(['security','find-identity','-v','-p','codesigning',str(keychain)],True).stdout.decode()
        found=re.search(r'\b([A-F0-9]{40})\b',ids)
        if not found:raise SystemExit('Imported certificate has no usable signing identity')
        installed=pathlib.Path.home()/'Library/MobileDevice/Provisioning Profiles'/f'{uuid}.mobileprovision';installed.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(tmp/'profile.mobileprovision',installed)
        run(['xcodebuild','-project','ios/MiniWarriors.xcodeproj','-scheme','MiniWarriors','-configuration','Release','-destination','generic/platform=iOS','-archivePath','build/MiniWarriors.xcarchive','DEVELOPMENT_TEAM='+team,'PRODUCT_BUNDLE_IDENTIFIER='+bundle,'CODE_SIGN_STYLE=Manual','CODE_SIGN_IDENTITY='+found[1],'PROVISIONING_PROFILE_SPECIFIER='+uuid,'archive'])
        options={'method':'debugging' if ent.get('get-task-allow') else 'release-testing','teamID':team,'signingStyle':'manual','signingCertificate':found[1],'provisioningProfiles':{bundle:uuid},'destination':'export'}
        out=tmp/'ExportOptions.plist';out.write_bytes(plistlib.dumps(options))
        run(['xcodebuild','-exportArchive','-archivePath','build/MiniWarriors.xcarchive','-exportPath','build/export','-exportOptionsPlist',str(out)])
    finally:
        if installed and installed.exists():installed.unlink()
        subprocess.run(['security','delete-keychain',str(keychain)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
