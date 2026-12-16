<?php
namespace App\Console\Commands;

use App\Models\Customer;
use App\Services\ChinaCustomerSyncService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\{DB,Http};

final class HflChinaPush extends Command
{
    protected $signature='hfl:push-customer {code} {--send} {--initial}';
    protected $description='Preview one pending customer code. Explicit staging send only.';
    public function handle(ChinaCustomerSyncService $service): int
    {
        $code=(string)$this->argument('code');
        if (!app()->environment(['testing','staging']) || !preg_match('/^[A-Z0-9]{3,20}$/D',$code)) return 1;
        $row=DB::table('customer_sync_logs')->where('customer_id',$code)->where('status','pending')->first();
        $customer=Customer::where('customer_id',$code)->first();
        if (!$row || !$customer || $customer->customer_id!==$code || $row->customer_id!==$code) return 1;
        if ($this->option('initial') && ((int)$row->attempts!==0 || $row->last_error!==null)) return 1;
        try { $v=$service->buildPayload($customer); }
        catch (\InvalidArgumentException) { return 1; }
        $payload=['customer_id'=>$code,'shipping_mark'=>$v['customer_code'],'status'=>$v['status']];
        if (!$this->option('send')) {
            $this->line(json_encode($payload));
            return 0;
        }
        $cfg=config('china_customer_sync');
        $base=rtrim((string)$cfg['base_url'],'/');
        $path=(string)$cfg['endpoint'];
        $token=(string)$cfg['token'];
        if (!$service->enabled() || config('hfl_exchange.push')!==true
            || !preg_match('~^https://[a-z0-9.-]+[.][a-z]{2,}$~D',$base)
            || !preg_match('~^/[a-zA-Z0-9_/-]+$~D',$path) || str_contains($path,'//')
            || strlen($token)<32 || $token===config('hfl_exchange.secret')) return 1;
        $key=hash('sha256',json_encode([$row->id,$row->updated_at,$customer->id,$customer->updated_at,$payload]));
        $query=fn()=>DB::table('customer_sync_logs')->where('id',$row->id)
            ->where('customer_id',$code)->where('updated_at',$row->updated_at)
            ->where('status','pending')->where('attempts',$row->attempts);
        if ($query()->update(['attempts'=>DB::raw('attempts+1'),'last_attempt_at'=>now()])!==1) return 1;
        $row->attempts++;
        try {
            $response=Http::acceptJson()->asJson()->withToken($token)
                ->withHeaders(['Idempotency-Key'=>$key])->withoutRedirecting()
                ->connectTimeout(5)->timeout(15)->post($base.$path,$payload);
            $ok=$response->ok() && $response->json('accepted')===true
                && $response->json('customer_id')===$code && $response->json('idempotency_key')===$key;
        } catch (\Illuminate\Http\Client\ConnectionException) { $ok=false; }
        if (!$ok) {
            $query()->update(['last_error'=>'No verified acknowledgement']);
            $this->error('No verified acknowledgement. Review before retry.');
            return 1;
        }
        return $query()->update(['status'=>'synced','synced_at'=>now(),'last_error'=>null])===1 ? 0 : 1;
    }
}
