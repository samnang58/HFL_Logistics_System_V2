#!/usr/bin/env python3
"""Explicit production operations; no automatic database changes."""
import argparse
import base64
import os
from pathlib import Path
import re
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
GATES = ('HFL_BUILD_REVIEWED','HFL_RESTORE_REHEARSED','HFL_ACCESS_TESTED',
         'HFL_ROLLBACK_READY','HFL_OPERATIONS_APPROVED')

def need(ok, msg):
    if not ok:
        raise SystemExit('STOP: ' + msg)

def run(*args, **kwargs):
    return subprocess.run(args, cwd=ROOT, check=True, **kwargs)

def out(*args):
    return run(*args, stdout=subprocess.PIPE, text=True).stdout.strip()

def docker_local():
    need(not os.getenv('DOCKER_HOST') and not os.getenv('DOCKER_CONTEXT'), 'Docker endpoint override')
    ctx = out('docker','context','show')
    need(out('docker','context','inspect',ctx,'--format','{{.Endpoints.docker.Host}}').startswith('unix://'), 'local Unix Docker daemon required')

def read_env(path):
    vals = {}
    for line in path.read_text().splitlines():
        if not line or line.startswith('#'):
            continue
        k, sep, v = line.partition('=')
        need(sep and re.fullmatch('[A-Z][A-Z0-9_]*',k) and k not in vals, 'invalid or duplicate env key')
        need(not any(ord(c)<32 for c in v), 'invalid env value')
        vals[k]=v
    return vals

def private(path, file=True):
    p = Path(path)
    need(p.is_absolute() and (p.is_file() if file else p.is_dir()), 'required absolute private path missing')
    need(not p.is_symlink() and not p.resolve().is_relative_to(ROOT), 'private files must be outside checkout')
    if file:
        need(not p.stat().st_mode & 0o077, 'private env file must be chmod 600')
    return p

def config(path, release):
    f = private(path)
    d = read_env(f)
    expected = set(read_env(HERE/'deploy.env.example'))
    need(set(d)==expected, 'deploy.env keys must match example')
    domain = d['HFL_DOMAIN']
    need(len(domain)<=253 and all(re.fullmatch(r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?',p) for p in domain.split('.')) and '.' in domain and not domain.endswith('.invalid'), 'real DNS hostname required')
    for k in ('HFL_APP_ENV_FILE','HFL_STATE_DIR','HFL_MYSQL_CA','HFL_TLS_DIR'):
        p=Path(d[k])
        need(p.is_absolute() and not any(c.isspace() for c in str(p)) and not p.resolve().is_relative_to(ROOT), k+' must be an external absolute path')
    app = read_env(private(d['HFL_APP_ENV_FILE']))
    template = read_env(HERE/'.env.production.example')
    need(set(app)==set(template), 'app.env keys must match production example exactly for baseline')
    configurable={'APP_NAME','APP_URL','APP_KEY','DB_HOST','DB_PORT','DB_DATABASE','DB_USERNAME','DB_PASSWORD'}
    for key,value in template.items():
        if key not in configurable:
            need(app[key]==value, key+' must retain baseline value')
    need(app['DB_PORT'].isdigit() and 1<=int(app['DB_PORT'])<=65535,'invalid database port')
    need(app['APP_URL']=='https://'+domain, 'APP_URL must match HTTPS hostname')
    try:
        key=base64.b64decode(app['APP_KEY'].removeprefix('base64:'),validate=True)
        need(app['APP_KEY'].startswith('base64:') and len(key)==32, 'persistent application key required')
    except ValueError:
        need(False,'persistent application key required')
    need(app['DB_HOST'] not in ('localhost','127.0.0.1','::1') and not app['DB_HOST'].endswith('.invalid'), 'external MySQL TLS hostname required')
    need(re.fullmatch(r'[A-Za-z0-9_]+',app['DB_DATABASE']) and app['DB_USERNAME'] and app['DB_USERNAME'].lower()!='root' and len(app['DB_PASSWORD'])>=16 and not app['DB_PASSWORD'].startswith('REPLACE_'), 'dedicated MySQL account required')
    state=Path(d['HFL_STATE_DIR'])
    for p in (state/'storage',state/'billing/assets'):
        need(p.is_dir() and not p.is_symlink() and p.stat().st_uid==33 and p.stat().st_gid==33, 'state directories must exist and belong to 33:33')
    for p in (state/'billing',state/'billing/assets'):
        need(p.is_dir() and not p.is_symlink() and p.stat().st_mode & 0o005 == 0o005, 'public billing directories need read/traverse permissions (0755)')
    need(Path(d['HFL_MYSQL_CA']).is_file(), 'MySQL CA missing')
    need(all((Path(d['HFL_TLS_DIR'])/n).is_file() for n in ('fullchain.pem','privkey.pem')), 'server TLS files missing')
    # Supply exact reviewed deployment values rather than trusting inherited shell overrides.
    env={**os.environ,**d,'HFL_RELEASE':release}
    # Explicit project name; no ambient compose override files/profiles.
    for k in list(env):
        if k.startswith('COMPOSE_'):
            env.pop(k)
    return env, domain, app['DB_HOST'], app['DB_DATABASE']

def gates():
    for gate in GATES:
        need(os.getenv(gate)=='yes', 'missing independent evidence '+gate)

def image_check(release):
    for name in ('backend','web'):
        image=f'hfl-{name}:{release}'
        need(out('docker','image','inspect',image,'--format','{{index .Config.Labels "org.opencontainers.image.revision"}}')==release, 'image revision mismatch '+name)

def main():
    p=argparse.ArgumentParser()
    p.add_argument('mode',choices=['build','validate','preflight','migrate','start','rollback'])
    p.add_argument('--env',type=Path)
    p.add_argument('--release')
    a=p.parse_args()
    need(not out('git','status','--porcelain'), 'commit and review all changes first')
    head=out('git','rev-parse','HEAD')
    release=a.release or head
    need(re.fullmatch('[0-9a-f]{40}',release), 'full commit SHA required')
    need(a.mode=='rollback' or release==head, 'release must be checked-out commit')
    docker_local()
    if a.mode=='build':
        with tempfile.TemporaryDirectory(prefix='hfl-release-') as tmp:
            proc=subprocess.Popen(['git','archive','HEAD'],cwd=ROOT,stdout=subprocess.PIPE)
            try:
                run('tar','-xf','-','-C',tmp,stdin=proc.stdout)
            finally:
                proc.stdout.close()
            need(proc.wait()==0,'archive failed')
            for name in ('backend','web'):
                run('docker','build','--pull','-f',tmp+'/Dockerfile.production','--target',name,
                    '--label','org.opencontainers.image.revision='+release,'-t',f'hfl-{name}:{release}',tmp)
        image_check(release)
        for name in ('backend','web'):
            print(name, out('docker','image','inspect',f'hfl-{name}:{release}','--format','{{.Id}}'))
        return
    need(a.env is not None,'--env /etc/hfl/deploy.env required')
    env,domain,dbhost,dbname=config(a.env,release)
    compose=['docker','compose','--project-name','hfl-production','--env-file',str(a.env),
             '-f',str(ROOT/'docker-compose.production.yml')]
    def dc(*args):
        run(*compose,*args,env=env)
    dc('config','--quiet')
    print('Validated baseline configuration. Release:',release,flush=True)
    if a.mode=='validate':
        return
    image_check(release)
    if a.mode=='migrate':
        gates()
        need(os.getenv('HFL_MAINTENANCE_CONFIRMED')=='yes','quiesce site/writers and verify backup first')
        need(input('Type target database '+dbhost+'/'+dbname+' to authorize migration: ')==dbhost+'/'+dbname,'migration not authorized')
        dc('run','--rm','--no-deps','backend','php','artisan','migrate','--force','--no-interaction')
        return
    if a.mode in ('start','rollback'):
        gates()
        if a.mode=='rollback':
            need(os.getenv('HFL_SCHEMA_COMPATIBLE')=='yes','previous release schema compatibility must be verified')
        need(input('Type '+a.mode.upper()+' '+release+' to confirm: ')==a.mode.upper()+' '+release,'operation not authorized')
    dc('run','--rm','--no-deps','backend','php','artisan','hfl:readiness')
    if a.mode=='preflight':
        return
    # Do not silently leave an old worker running during a release.
    dc('--profile','workers','stop','worker','scheduler')
    dc('up','-d','--no-build','--pull','never','backend','web')
    run('bash',str(HERE/'health-check.sh'),'https://'+domain)
    print('Web deployment health passed; workers remain stopped. Check logs and release evidence.')

if __name__=='__main__':
    main()
