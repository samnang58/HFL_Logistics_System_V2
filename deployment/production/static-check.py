#!/usr/bin/env python3
"""Source-level checks; not a replacement for the Docker test."""
from pathlib import Path
import ast
import subprocess
import os
import shutil

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
def check(condition,label):
    if not condition: raise SystemExit('FAIL '+label)
    print('PASS '+label)
for p in HERE.glob('*.py'):
    ast.parse(p.read_text(),filename=str(p))
check(True,'Python syntax')
for p in HERE.glob('*.sh'):
    subprocess.run(['bash','-n',str(p)],check=True)
check(True,'shell syntax')
compose=(ROOT/'docker-compose.production.yml').read_text()
check(compose.count('ports:')==1 and '"80:8080"' in compose and '"443:8443"' in compose
      and 'profiles: [workers]' in compose and compose.count('profiles: [workers]')==2,
      'web only public; workers opt-in')
check('hfl-local-data-v2' not in compose and '/var/lib/mysql' not in compose,'no old volume or DB mount')
dockerfile=(ROOT/'Dockerfile.production').read_text()
check('php-fpm' in dockerfile and 'artisan serve' not in dockerfile and 'npm ci' in dockerfile
      and 'VITE_API_URL=/api/v1 npm run build' in dockerfile,'PHP-FPM and same-origin React build')
nginx=(HERE/'nginx.conf').read_text()
check(all(x in nginx for x in ('ssl_protocols TLSv1.2 TLSv1.3','/storage/','/uploads/',
    '/api/partner/china/','/api/v1/telegram/webhook','customer/profile/avatar')),'Nginx boundary rules')
fastcgi=(HERE/'fastcgi.conf').read_text()
params={}
for line in fastcgi.splitlines():
    if line.strip().startswith('fastcgi_param '):
        name,val=line.strip().removesuffix(';').split(None,2)[1:]
        check(name not in params,'single FastCGI '+name)
        params[name]=val
check(not any(line.strip().startswith('include ') for line in fastcgi.splitlines()),'no duplicate included FastCGI parameters')
check(params.get('SCRIPT_FILENAME')=='/app/public/index.php' and params.get('SCRIPT_NAME')=='/index.php'
      and params.get('DOCUMENT_ROOT')=='/app/public' and params.get('DOCUMENT_URI')=='/index.php'
      and params.get('REQUEST_URI')=='$request_uri' and params.get('QUERY_STRING')=='$query_string'
      and params.get('REQUEST_METHOD')=='$request_method'
      and params.get('HTTP_AUTHORIZATION')=='$http_authorization','fixed front controller and original API request preserved')
check('cgi.fix_pathinfo=0' in (HERE/'php.ini').read_text(),'CGI path rewriting disabled')
# A pure PHP source file must not emit bytes before Laravel sends headers.
php_files=[ROOT/'backend/public/index.php']
for directory in ('app','bootstrap','config','routes','database/migrations'):
    php_files.extend(sorted((ROOT/'backend'/directory).rglob('*.php')))
bad=[str(p.relative_to(ROOT)) for p in php_files if not p.read_bytes().startswith(b'<?php')]
check(not bad,'PHP opening tag at byte zero ('+str(len(php_files))+' files): '+(', '.join(bad) if bad else 'no premature output'))
health=(HERE/'health-check.sh').read_text()
check('check 401 /api/v1/auth/me application/json' in health and 'check 404 /api/v1/__hfl_route_probe__ application/json' in health,'guest plus unknown API route checks')
env=dict(s.split('=',1) for s in (HERE/'.env.production.example').read_text().splitlines() if s and not s.startswith('#'))
check(all(v=='false' for k,v in env.items() if k.startswith('HFL_CN_') and k not in ('HFL_CN_INBOUND_SECRET','HFL_CN_IMAGE_HOST')), 'China switches disabled')
check(env['CHINA_API_MODE']=='disabled' and env['TELEGRAM_BOT_TOKEN']==env['AWS_ACCESS_KEY_ID']==''
      and env['HFL_MYSQL_TLS_REQUIRED']=='true' and env['APP_DEBUG']=='false', 'no integration credentials and debug disabled')
check(env['HFL_YC_INTEGRITY_AUDIT']=='false' and env['HFL_YC_MONITOR_ENABLED']=='false' and env['HFL_YC_RECEIVE_ENABLED']=='false' and env['HFL_YC_CUSTOMER_REVIEW']=='false' and env['HFL_YC_LOGISTICS_REVIEW']=='false'
      and env['HFL_YC_PHOTO_WORKER']=='false' and env['HFL_YC_QUERY_REVIEW']=='false' and env['HFL_YC_PHOTO_REVIEW']=='false' and env['HFL_YC_PHOTO_HOSTS']=='' and env['HFL_YC_INBOUND_TOKEN']==''
      and 'location ^~ /api/v1/yangcheng/' in nginx and 'location = /api/v1/china-sync/yangcheng-monitor { return 404; }' in nginx and 'PASS YangCheng POST blocked' in health,
      'YangCheng draft disabled and production web boundary blocked')
check('**/.env' in (ROOT/'Dockerfile.production.dockerignore').read_text(),'build context excludes secrets')
if shutil.which('node'):
    files=sorted((ROOT/'frontend/tests').glob('*.test.mjs'))+sorted((ROOT/'tests').glob('*.test.mjs'))
    subprocess.run(['node','--test',*[str(f) for f in files]],cwd=ROOT,check=True)
else:
    print('NOTE Node unavailable, frontend regression suite not run here')
print('HFL PRODUCTION STATIC PASS — Docker runtime not verified by this check.')
