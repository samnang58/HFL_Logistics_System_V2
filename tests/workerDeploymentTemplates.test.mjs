import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = name => fs.readFileSync(
  new URL('../' + name, import.meta.url),
  'utf8'
);

const supervisor = read(
  'deployment/supervisor/hfl-workers.conf.example'
);

const cron = read(
  'deployment/cron/hfl-scheduler.example'
);

const command = read(
  'backend/app/Console/Commands/WorkChinaWayBills.php'
);

const job = read(
  'backend/app/Jobs/ChinaWayBillSyncJob.php'
);

const queueConfig = read('backend/config/queue.php');

const programs = new Map();

let current = null;

for (const raw of supervisor.split(/\r?\n/)) {
  const line = raw.trim();

  if (!line || /^[;#]/.test(line)) continue;

  const section = line.match(/^\[program:([a-z-]+)\]$/);

  if (section) {
    assert.ok(!programs.has(section[1]));

    current = {};

    programs.set(section[1], current);

    continue;
  }

  assert.ok(current, 'Unexpected configuration line');

  const separator = line.indexOf('=');

  assert.ok(separator > 0);

  const key = line.slice(0, separator);
  const value = line.slice(separator + 1);

  assert.ok(!Object.hasOwn(current, key));

  current[key] = value;
}

test('all four worker templates are inactive and non-root', () => {
  assert.deepEqual(
    [...programs.keys()].sort(),
    [
      'hfl-china-customers',
      'hfl-china-waybills',
      'hfl-default',
      'hfl-telegram',
    ]
  );

  for (const program of programs.values()) {
    assert.equal(program.autostart, 'false');
    assert.equal(program.autorestart, 'true');
    assert.equal(program.numprocs, '1');

    assert.equal(program.user, 'hfl');
    assert.notEqual(program.user, 'root');

    assert.equal(program.directory, '/srv/hfl/backend');

    assert.ok(
      program.command.startsWith('/usr/bin/php8.4 artisan ')
    );

    assert.ok(!program.command.includes('--force'));
  }
});

test('WayBill worker uses dedicated runtime contract', () => {
  const program = programs.get('hfl-china-waybills');

  assert.equal(
    program.command,
    '/usr/bin/php8.4 artisan china:work --no-interaction'
  );

  assert.match(command, /TIMEOUT_SECONDS\s*=\s*900\s*;/);
  assert.match(command, /ATTEMPTS\s*=\s*1\s*;/);
  assert.match(job, /\$timeout\s*=\s*900\s*;/);
  assert.match(job, /\$tries\s*=\s*1\s*;/);
  assert.match(job, /\$failOnTimeout\s*=\s*true\s*;/);

  assert.match(
    queueConfig,
    /'china-waybills'\s*=>\s*\[[\s\S]*?'retry_after'\s*=>\s*960/
  );

  assert.equal(Number(program.stopwaitsecs), 1020);
  assert.ok(Number(program.stopwaitsecs) > 900);
});

test('ordinary workers never consume the dedicated queue', () => {
  const policies = [
    ['hfl-telegram', 'telegram-notifications', 60],
    ['hfl-china-customers', 'china-customers', 30],
    ['hfl-default', 'default', 60],
  ];

  for (const [name, queue, timeout] of policies) {
    const program = programs.get(name);

    const args = program.command.split(/\s+/);

    assert.ok(args.includes('queue:work'));
    assert.ok(args.includes('database'));
    assert.ok(args.includes('--queue=' + queue));
    assert.ok(args.includes('--timeout=' + timeout));
    assert.ok(args.includes('--tries=3'));

    assert.equal(
      args.filter(arg => arg.startsWith('--queue=')).length,
      1
    );

    assert.ok(!program.command.includes('china-waybills'));
    assert.ok(Number(program.stopwaitsecs) > timeout);
  }
});

test('shutdown settings and log destinations are isolated', () => {
  const logs = new Set();

  for (const program of programs.values()) {
    assert.equal(program.stopsignal, 'TERM');
    assert.equal(program.stopasgroup, 'true');
    assert.equal(program.killasgroup, 'true');

    assert.equal(program.redirect_stderr, 'true');
    assert.equal(program.stdout_logfile_maxbytes, '20MB');
    assert.equal(program.stdout_logfile_backups, '5');
    assert.equal(program.umask, '027');

    assert.ok(
      program.stdout_logfile.startsWith('/var/log/hfl-workers/')
    );

    assert.ok(!logs.has(program.stdout_logfile));

    logs.add(program.stdout_logfile);
  }

  assert.equal(logs.size, 4);
});

test('cron schedule remains an inactive system-cron example', () => {
  const lines = cron.split(/\r?\n/);

  const active = lines.filter(line =>
    line.trim() && !line.trim().startsWith('#')
  );

  assert.deepEqual(active, [
    'SHELL=/bin/sh',
    'PATH=/usr/local/bin:/usr/bin:/bin',
  ]);

  const schedule = lines.filter(line =>
    line.includes('artisan schedule:run')
  );

  assert.equal(schedule.length, 1);

  assert.match(
    schedule[0],
    /^# \* \* \* \* \* hfl cd \/srv\/hfl\/backend && \/usr\/bin\/php8\.4 artisan schedule:run --no-interaction/
  );
});
