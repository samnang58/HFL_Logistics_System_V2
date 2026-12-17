<?php

// Execute only inside the fresh, synthetic Docker rehearsal; fixtures are passed on stdin via rehearsal.
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\{Crypt, DB, Http, Schema};

require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

function verifyYC(bool $ok, string $label): void {
    if (!$ok) throw new RuntimeException('FAIL ' . $label);
    echo 'PASS ' . $label . PHP_EOL;
}
verifyYC(app()->environment('testing') && getenv('HFL_YC_SYNTHETIC_TEST')==='yes', 'synthetic testing environment');
$driver = DB::connection()->getDriverName();
verifyYC(($driver==='sqlite' && DB::connection()->getDatabaseName()===':memory:')
    || ($driver==='mysql' && DB::connection()->getDatabaseName()==='hfl_rehearsal'
        && config('database.connections.mysql.host')==='mysql'), 'isolated database only');
Http::preventStrayRequests();
if ($driver==='sqlite') {
    (require 'database/migrations/2026_12_17_150000_create_hfl_yangcheng_inbox.php')->up();
}
verifyYC(DB::table('hfl_yangcheng_inbox')->count()===0, 'empty inbox');
$business = ['customers','packages','containers','shipments','invoices','payments','incomes','hfl_china_inbox','hfl_china_media','customer_sync_logs'];
$counts = [];
foreach ($business as $table) if (Schema::hasTable($table)) {
    $counts[$table] = DB::table($table)->count();
}
if ($driver==='mysql') verifyYC(count($counts)===count($business) && array_sum($counts)===0, 'fresh full business schema');

$token = bin2hex(random_bytes(32));
$events = json_decode(base64_decode(getenv('HFL_YC_FIXTURES') ?: '', true), true, 16, JSON_THROW_ON_ERROR);
verifyYC(is_array($events) && count($events)===6, 'six draft fixtures');
$encode = static fn(array $event) => json_encode($event, JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
$counter = 0;
$send = function(mixed $body, ?string $auth, ?string $ip=null, string $suffix='', string $content='application/json') use ($kernel, $encode, &$counter) {
    $counter++;
    $server = ['CONTENT_TYPE'=>$content,'HTTP_ACCEPT'=>'application/json',
        'REMOTE_ADDR'=>$ip ?? '192.0.2.'.(($counter % 250)+1)];
    if ($auth!==null) $server['HTTP_AUTHORIZATION']='Bearer '.$auth;
    $raw = is_string($body) ? $body : $encode($body);
    $r = Request::create('/api/v1/yangcheng/events'.$suffix,'POST',[],[],[],$server,$raw);
    $res = $kernel->handle($r);
    $kernel->terminate($r,$res);
    return [$res->getStatusCode(), json_decode($res->getContent(),true), $res->headers->get('Cache-Control')];
};
$status = static fn(array $result, int $code) => $result[0]===$code;
$first=$events[0];

verifyYC($status($send($first,$token),404), 'disabled by default');
config(['hfl_yangcheng.receive'=>true,'hfl_yangcheng.inbound_token'=>$token]);
$app->instance('env','production');
verifyYC($status($send($first,$token),404), 'production cannot enable receiver');
$app->instance('env','testing');
config(['hfl_exchange.secret'=>$token]);
verifyYC($status($send($first,$token),404), 'existing exchange credential cannot be reused');
config(['hfl_exchange.secret'=>'']);
verifyYC($status($send($first,null),401), 'missing bearer');
verifyYC($status($send($first,str_repeat('0',64)),401), 'wrong bearer');
verifyYC($status($send($first,$token,null,'?token=not-a-secret'),400), 'query parameters refused');
verifyYC($status($send($first,$token,null,'','text/plain'),400), 'wrong content type');
verifyYC($status($send('{',$token),400), 'malformed JSON');
verifyYC($status($send(str_repeat('x',262145),$token),413), 'bounded body');
$mutate = static fn(array $e, array $changes) => array_replace($e,$changes);
verifyYC($status($send($mutate($first,['schemaVersion'=>2]),$token),400), 'unknown schema version');
verifyYC($status($send($mutate($first,['schemaVersion'=>'1']),$token),400), 'string schema version refused');
verifyYC($status($send($mutate($first,['eventType'=>'Unknown']),$token),400), 'unknown event type');
verifyYC($status($send($mutate($first,['eventId'=>'not-uuid']),$token),400), 'invalid event id');
verifyYC($status($send($mutate($first,['occurredAt'=>'2026-02-30T00:00:00Z']),$token),400), 'invalid calendar date');
verifyYC($status($send($mutate($first,['occurredAt'=>'2026-12-05T00:00:00']),$token),400), 'timezone required');
verifyYC($status($send($mutate($first,['payload'=>[]]),$token),400), 'array payload refused');
$by = array_column($events,null,'eventType');
$receipt=$by['WarehouseReceived']; $link=$by['WaybillParcelsLinked']; $measured=$by['PackageMeasured'];
$bad=$receipt; $bad['payload']['expressNo']=123; verifyYC($status($send($bad,$token),400),'numeric tracking number refused');
$bad=$receipt; $bad['waybillNumber']='fake'; verifyYC($status($send($bad,$token),400),'parcel event cannot carry waybill');
$bad=$link; unset($bad['waybillNumber']); verifyYC($status($send($bad,$token),400),'waybill envelope required');
$bad=$link; $bad['payload']['parcels'][]=$bad['payload']['parcels'][0]; verifyYC($status($send($bad,$token),400),'duplicate expressId refused');
$bad=$measured; $bad['payload']['weightKg']='18.5'; verifyYC($status($send($bad,$token),400),'numeric string not coerced');
$bad=$measured; $bad['payload']['lengthCm']=-1; verifyYC($status($send($bad,$token),400),'negative measurement refused');
$bad=$measured; $bad['payload']['unexpected']='x'; verifyYC($status($send($bad,$token),400),'unknown payload field refused');
verifyYC(DB::table('hfl_yangcheng_inbox')->count()===0, 'rejected events not inserted');
// Deliberately send fixtures out of chronological order; no business import is performed.
foreach (array_reverse($events) as $e) {
    $r=$send($e,$token);
    verifyYC($r[0]===200 && $r[1]===['success'=>true,'eventId'=>$e['eventId']]
        && str_contains((string)$r[2],'no-store'), 'durable ACK '.$e['eventType']);
    $row=DB::table('hfl_yangcheng_inbox')->where('event_id',$e['eventId'])->first();
    verifyYC($row!==null && $row->encrypted_event!==$encode($e)
        && Crypt::decryptString($row->encrypted_event)===$encode($e)
        && $row->body_sha256===hash('sha256',$encode($e))
        && $row->state==='pending_review', 'encrypted exact body '.$e['eventType']);
    verifyYC(array_slice($send($e,$token),0,2)===array_slice($r,0,2), 'identical ACK for replay '.$e['eventType']);
}
$received=DB::table('hfl_yangcheng_inbox')->where('event_id',$receipt['eventId'])->first();
verifyYC(json_decode(Crypt::decryptString($received->encrypted_event),true)['payload']['expressNo']==='001234567890','leading zeros preserved');
$container=$by['WaybillContainerLinked'];
verifyYC(json_decode(Crypt::decryptString(DB::table('hfl_yangcheng_inbox')->where('event_id',$container['eventId'])->value('encrypted_event')),true)['payload']['insideNo']==='YC-CN-003柜','Unicode insideNo preserved');
$utc=DB::table('hfl_yangcheng_inbox')->where('event_id',$by['LogisticsStatusChanged']['eventId'])->value('occurred_utc');
verifyYC((string)$utc==='2026-12-05 06:30:00.123456','UTC with microseconds');
$bad=$measured; $bad['payload']['weightKg']=99;
verifyYC($status($send($bad,$token),409),'same eventId different body conflict');
verifyYC(DB::table('hfl_yangcheng_inbox')->count()===6, 'exact six events after retries and conflict');
foreach ($counts as $table=>$before) verifyYC(DB::table($table)->count()===$before,'unchanged '.$table);
// Keep a separate IP for limiter test, repeated valid replay must not duplicate work.
for ($i=0;$i<30;$i++) {
    if (!$status($send($receipt,$token,'198.51.100.21'),200)) throw new RuntimeException('unexpected rate limit before 30');
}
verifyYC($status($send($receipt,$token,'198.51.100.21'),429),'rate limit');
verifyYC(DB::table('hfl_yangcheng_inbox')->count()===6,'rate-limited replay no write');
if ($driver==='sqlite') {
    Schema::drop('hfl_yangcheng_inbox');
    verifyYC($status($send($receipt,$token),503),'unavailable storage never acknowledged');
}
echo "HFL YANGCHENG ".strtoupper($driver)." INBOX PASS\n";
