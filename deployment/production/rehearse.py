#!/usr/bin/env python3
"""Docker-only synthetic production-stack rehearsal. Never mounts existing HFL volumes."""
import base64
import json
import os
from pathlib import Path
import secrets
import subprocess
import tempfile
import time
import urllib.request
import urllib.error
import ssl
import struct
import zlib
import uuid

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
PREFIX='hfl-prod-test-'+uuid.uuid4().hex[:12]
containers=[]
volumes=[]
network=None
images=[]
def run(*args, **kw):
    return subprocess.run(args, cwd=ROOT, check=True, **kw)
def out(*args):
    return run(*args,stdout=subprocess.PIPE,text=True).stdout.strip()
def quiet(*args):
    return subprocess.run(args,cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def need(ok,msg):
    if not ok: raise RuntimeError(msg)
def wait(check,msg):
    for _ in range(100):
        if check(): return
        time.sleep(2)
    raise RuntimeError(msg)
def launch(name,*args):
    cid=out('docker','run','-d','--name',PREFIX+'-'+name,'--network',PREFIX,*args)
    containers.append(cid)
    return cid

def main(tmp):
    global network
    need(not os.getenv('DOCKER_HOST') and not os.getenv('DOCKER_CONTEXT'),'local Docker only')
    ctx=out('docker','context','show')
    need(out('docker','context','inspect',ctx,'--format','{{.Endpoints.docker.Host}}').startswith('unix://'),'local Docker context required')
    print('Synthetic rehearsal:',PREFIX,flush=True)
    for target in ('backend','web'):
        tag=PREFIX+'-'+target
        run('docker','build','--pull','-f','Dockerfile.production','--target',target,'-t',tag,'.')
        images.append(tag)
    run('docker','pull','mysql:8.4')
    network=out('docker','network','create','--label','hfl.purpose=synthetic-production-test',PREFIX)
    tls=tmp/'tls'; tls.mkdir()
    # Private temporary CA and two hostname-verified certificates; no external certificates used.
    ca=tls/'ca.pem'; cakey=tmp/'ca-key.pem'
    conf=tmp/'ca.cnf'
    conf.write_text('[req]\ndistinguished_name=dn\nx509_extensions=ca\nprompt=no\n[dn]\nCN=HFL synthetic test CA\n[ca]\nbasicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\n')
    run('openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','2','-config',str(conf),'-keyout',str(cakey),'-out',str(ca),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for host,cert,key in [('mysql','mysql.pem','mysql-key.pem'),('localhost','fullchain.pem','privkey.pem')]:
        ext=tmp/(host+'.cnf'); csr=tmp/(host+'.csr')
        ext.write_text('basicConstraints=critical,CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:'+host+'\n')
        run('openssl','req','-new','-newkey','rsa:2048','-nodes','-subj','/CN='+host,'-keyout',str(tls/key),'-out',str(csr),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        run('openssl','x509','-req','-in',str(csr),'-CA',str(ca),'-CAkey',str(cakey),'-CAcreateserial','-days','2','-extfile',str(ext),'-out',str(tls/cert),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    # MySQL user needs read permission inside its mount. Parent temp directory is private.
    for n in ('ca.pem','mysql.pem','mysql-key.pem','fullchain.pem'): (tls/n).chmod(0o644)
    pw=secrets.token_hex(32)
    mysqlenv=tmp/'mysql.env'
    mysqlenv.write_text('MYSQL_ROOT_PASSWORD='+secrets.token_hex(32)+'\nMYSQL_DATABASE=hfl_rehearsal\nMYSQL_USER=hfl_test\nMYSQL_PASSWORD='+pw+'\n')
    mysqlenv.chmod(0o600)
    mysql=launch('mysql','--network-alias','mysql','--network-alias','incorrect-hostname','--env-file',str(mysqlenv),
                 '--tmpfs','/var/lib/mysql:rw,size=2g','--mount',f'type=bind,src={tls},dst=/tls,readonly',
                 'mysql:8.4','--require-secure-transport=ON','--ssl-ca=/tls/ca.pem',
                 '--ssl-cert=/tls/mysql.pem','--ssl-key=/tls/mysql-key.pem','--mysqlx=OFF','--skip-log-bin','--event-scheduler=OFF','--local-infile=OFF')
    wait(lambda: quiet('docker','exec',mysql,'sh','-c','MYSQL_PWD="$MYSQL_PASSWORD" mysql --ssl-mode=VERIFY_IDENTITY --ssl-ca=/tls/ca.pem -hmysql -u"$MYSQL_USER" "$MYSQL_DATABASE" -e "SELECT 1"').returncode==0,'isolated MySQL TLS did not start')
    print('PASS fresh MySQL 8.4 with verified TLS',flush=True)
    appenv=tmp/'app.env'
    cfg={}
    for line in (HERE/'.env.production.example').read_text().splitlines():
        if line and not line.startswith('#'):
            k,_,v=line.partition('='); cfg[k]=v
    cfg.update(APP_URL='https://localhost',APP_KEY='base64:'+base64.b64encode(os.urandom(32)).decode(),
               DB_HOST='mysql',DB_DATABASE='hfl_rehearsal',DB_USERNAME='hfl_test',DB_PASSWORD=pw)
    appenv.write_text(''.join(k+'='+v+'\n' for k,v in cfg.items())); appenv.chmod(0o600)
    compose_env=tmp/'deploy.env'
    compose_env.write_text(''.join(k+'='+v+'\n' for k,v in {
        'HFL_DOMAIN':'localhost','HFL_RELEASE':'synthetic','HFL_APP_ENV_FILE':str(appenv),
        'HFL_STATE_DIR':str(tmp/'state'),'HFL_TLS_DIR':str(tls),'HFL_MYSQL_CA':str(ca)}.items()))
    (tmp/'state/storage').mkdir(parents=True)
    (tmp/'state/billing/assets').mkdir(parents=True)
    e={k:v for k,v in os.environ.items() if not k.startswith(('HFL_','COMPOSE_'))}
    run('docker','compose','--project-name',PREFIX,'--env-file',str(compose_env),
        '-f',str(ROOT/'docker-compose.production.yml'),'config','--quiet',env=e)
    print('PASS production Compose schema (no services started)',flush=True)
    for suffix in ('storage','billing'):
        vol=out('docker','volume','create','--label','hfl.purpose=synthetic-production-test',PREFIX+'-'+suffix)
        volumes.append(vol)
    backend=launch('backend','--network-alias','backend','--env-file',str(appenv),
                   '--read-only','--security-opt','no-new-privileges:true',
                   '--tmpfs','/tmp:uid=33,gid=33,mode=1777',
                   '--tmpfs','/app/bootstrap/cache:uid=33,gid=33,mode=0770',
                   '--mount',f'type=volume,src={volumes[0]},dst=/app/storage',
                   '--mount',f'type=volume,src={volumes[1]},dst=/app/public/assets',
                   '--mount',f'type=bind,src={ca},dst=/run/hfl/mysql-ca.pem,readonly',
                   PREFIX+'-backend')
    # Readiness check also has to reject a bad hostname. Check this before migrations.
    negative=b'''<?php
require 'vendor/autoload.php';
$app=require 'bootstrap/app.php';
$app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap();
try { Illuminate\\Support\\Facades\\DB::connection()->getPdo(); exit(0); }
catch (Throwable $e) { exit(7); }
'''
    r=subprocess.run(['docker','exec','-i','-e','DB_HOST=incorrect-hostname',backend,'php'],input=negative,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    need(r.returncode==7,'MySQL wrong hostname negative test did not reject connection')
    print('PASS incorrect MySQL hostname rejected',flush=True)
    run('docker','exec',backend,'php','artisan','migrate','--force','--no-interaction')
    run('docker','exec',backend,'php','artisan','hfl:readiness')
    # Use only the fresh rehearsal DB and a separate in-memory SQLite connection.
    # Tests are not included in the production image and no real credentials are used.
    test_source=(ROOT/'backend/tests/HflOffline/yangcheng.php').read_bytes()
    fixtures=base64.b64encode((ROOT/'backend/tests/HflOffline/yangcheng_events.json').read_bytes()).decode()
    test_env={**os.environ,'HFL_YC_FIXTURES':fixtures}
    for driver in ('sqlite','mysql'):
        args=['docker','exec','-i','-e','APP_ENV=testing','-e','HFL_YC_SYNTHETIC_TEST=yes',
            '-e','HFL_YC_FIXTURES','-e','HFL_YC_INTEGRITY_AUDIT=false','-e','HFL_YC_MONITOR_ENABLED=false','-e','HFL_YC_PHOTO_WORKER=false','-e','CACHE_STORE=array','-e','SESSION_DRIVER=array',
            '-e','HFL_YC_RECEIVE_ENABLED=false','-e','HFL_YC_CUSTOMER_REVIEW=false','-e','HFL_YC_LOGISTICS_REVIEW=false','-e','HFL_YC_INBOUND_TOKEN=',
            '-e','DB_CONNECTION='+driver]
        if driver=='sqlite':
            args+=['-e','DB_DATABASE=:memory:']
        result=subprocess.run([*args,backend,'php'],input=test_source,env=test_env,check=False,
            stdout=subprocess.PIPE,timeout=90)
        print(result.stdout.decode(),end='',flush=True)
        need(result.returncode==0 and ('HFL YANGCHENG '+driver.upper()+' INBOX PASS').encode() in result.stdout,
            'YangCheng inbox test marker missing')
        need(('HFL YANGCHENG '+driver.upper()+' CUSTOMER REVIEW PASS').encode() in result.stdout,
            'YangCheng customer review marker missing')
        need(('HFL YANGCHENG '+driver.upper()+' LOGISTICS REVIEW PASS').encode() in result.stdout,
            'YangCheng logistics review marker missing')
        need(('HFL YANGCHENG '+driver.upper()+' PHOTO WORKER PASS').encode() in result.stdout,
            'YangCheng photo worker marker missing')
        need(('HFL YANGCHENG '+driver.upper()+' MONITOR PASS').encode() in result.stdout,
            'YangCheng staff monitor marker missing')
        need(('HFL YANGCHENG '+driver.upper()+' INTEGRITY AUDIT PASS').encode() in result.stdout,
            'YangCheng draft integrity audit marker missing')
    query_test=(ROOT/'backend/tests/HflOffline/yangcheng_query.php').read_bytes()
    result=subprocess.run(['docker','exec','-i','-e','APP_ENV=testing','-e','HFL_YC_SYNTHETIC_TEST=yes',
        '-e','DB_CONNECTION=sqlite','-e','DB_DATABASE=:memory:','-e','CACHE_STORE=array',
        '-e','HFL_YC_QUERY_REVIEW=false','-e','HFL_YC_PHOTO_REVIEW=false','-e','HFL_YC_PHOTO_HOSTS=',
        backend,'php'],input=query_test,stdout=subprocess.PIPE,timeout=90)
    print(result.stdout.decode(),end='',flush=True)
    need(result.returncode==0 and b'HFL YANGCHENG QUERY AND PHOTO DRAFT PASS' in result.stdout,
         'YangCheng query/photo draft test marker missing')
    testpass=secrets.token_hex(24)
    seed=b'''<?php
require 'vendor/autoload.php';
$app=require 'bootstrap/app.php';
$app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap();
if (config('database.connections.mysql.database')!=='hfl_rehearsal' || App\\Models\\User::count()!==0) exit(8);
$pw=Illuminate\\Support\\Facades\\Hash::make(getenv('HFL_TEST_PASSWORD'));
foreach (['admin'=>'Super Admin','sales'=>'Sales'] as $name=>$role) {
 App\\Models\\User::create(['name'=>'Synthetic '.$name,'email'=>$name.'@example.invalid','password'=>$pw,'role'=>$role,'is_active'=>true,'permissions'=>[]]);
}
'''
    e={**os.environ,'HFL_TEST_PASSWORD':testpass}
    run('docker','exec','-i','-e','HFL_TEST_PASSWORD',backend,'php',input=seed,env=e)
    web=launch('web','--env','HFL_DOMAIN=localhost','-p','127.0.0.1::8443',
               '--mount',f'type=bind,src={tls},dst=/run/hfl/tls,readonly',
               '--mount',f'type=volume,src={volumes[1]},dst=/var/lib/hfl/billing/assets,readonly',
               PREFIX+'-web')
    run('docker','exec',web,'nginx','-t')
    port=out('docker','port',web,'8443/tcp').split(':')[-1]
    url='https://localhost:'+port
    e={**os.environ,'HFL_HEALTH_CA':str(ca)}
    run('bash',str(HERE/'health-check.sh'),url,env=e)
    context=ssl.create_default_context(cafile=str(ca))
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args,**kwargs):
            return None
    opener=urllib.request.build_opener(urllib.request.HTTPSHandler(context=context),NoRedirect())
    def req(path,method='GET',data=None,token=None):
        headers={'Accept':'application/json'}
        if token: headers['Authorization']='Bearer '+token
        if data is not None: headers['Content-Type']='application/json'
        req=urllib.request.Request(url+path,data=None if data is None else json.dumps(data).encode(),method=method,headers=headers)
        try:
            with opener.open(req,timeout=15) as r:
                return r.status,r.read()
        except urllib.error.HTTPError as ex:
            return ex.code,ex.read()
    needle='/api/v1'
    status,_=req(needle+'/auth/login','POST',{'email':'admin@example.invalid','password':secrets.token_hex(24)})
    need(status==401,'incorrect password not rejected')
    print('PASS incorrect password rejected',flush=True)
    for name in ('admin','sales'):
        status,body=req(needle+'/auth/login','POST',{'email':name+'@example.invalid','password':testpass})
        need(status==200,'synthetic login failed')
        login=json.loads(body)
        need(login.get('success') is True and login['data']['user']['email']==name+'@example.invalid','login identity mismatch')
        token=login['data']['token']
        need(isinstance(token,str) and bool(token),'missing bearer token')
        status,body=req(needle+'/auth/me',token=token)
        need(status==200,'Bearer forwarding failed')
        current=json.loads(body)
        need(current.get('success') is True and current['data']['email']==name+'@example.invalid','authenticated identity mismatch')
        expected=200 if name=='admin' else 403
        need(req(needle+'/users',token=token)[0]==expected,'role access mismatch')
        need(req(needle+'/china-sync/exchange-summary',token=token)[0]==(404 if name=='admin' else 403),'disabled exchange/permission mismatch')
        need(req(needle+'/china-sync/yangcheng-monitor',token=token)[0]==404,'production YangCheng monitor not blocked')
        if name=='admin':
            # A synthetic non-payment test image, not a real QR.
            def chunk(kind,data):
                return struct.pack('>I',len(data))+kind+data+struct.pack('>I',zlib.crc32(kind+data))
            png=(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',1,1,8,2,0,0,0))
                +chunk(b'IDAT',zlib.compress(b'\x00\xff\x00\x00'))+chunk(b'IEND',b''))
            boundary='hfl'+uuid.uuid4().hex
            body=('--'+boundary+'\r\nContent-Disposition: form-data; name="qr"; filename="test.png"\r\nContent-Type: image/png\r\n\r\n').encode()+png+('\r\n--'+boundary+'--\r\n').encode()
            upload=urllib.request.Request(url+needle+'/billing/settings/aba-khqr',data=body,method='POST',
                headers={'Authorization':'Bearer '+token,'Accept':'application/json','Content-Type':'multipart/form-data; boundary='+boundary})
            with opener.open(upload,timeout=15) as r:
                need(r.status==200,'synthetic billing image upload failed')
            status,served=req('/assets/aba-khqr.png')
            need(status==200 and served==png,'billing image not byte-identical across web/backend')
            print('PASS synthetic billing asset shared securely',flush=True)
        need(req(needle+'/auth/logout','POST',token=token)[0]==200,'logout failed')
        need(req(needle+'/auth/me',token=token)[0]==401,'revoked token accepted')
        print('PASS synthetic '+name+' login, access, logout, token revocation',flush=True)
    print('HFL PRODUCTION SYNTHETIC PASS. No existing DB or volume mounted.',flush=True)

if __name__=='__main__':
    with tempfile.TemporaryDirectory(prefix='hfl-prod-local-') as d:
        try: main(Path(d))
        finally:
            for cid in reversed(containers): quiet('docker','rm','-f',cid)
            for vol in volumes: quiet('docker','volume','rm',vol)
            if network: quiet('docker','network','rm',network)
            for image in images: quiet('docker','image','rm',image)
