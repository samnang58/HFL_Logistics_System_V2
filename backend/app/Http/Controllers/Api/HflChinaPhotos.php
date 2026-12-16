<?php
namespace App\Http\Controllers\Api;

use App\Models\User;
use App\Services\HflPhotoAccess;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class HflChinaPhotos
{
    public function __invoke(Request $request,HflPhotoAccess $access,string $id)
    {
        $reply=fn($data,$status=200)=>response()->json($data,$status)->header('Cache-Control','private, no-store');
        $user=$request->user();
        if (!$access->enabled() || !$user instanceof User || !$user->is_active
            || !$user->hasPermission('packages.view') || !preg_match('/^[1-9][0-9]{0,17}$/D',$id)) return $reply([],404);
        $p=$access->package((int)$id);
        $role=strtolower(trim((string)$user->role));
        if (!$p || ($role!=='super admin' && !($role==='sales' && (int)$user->id>0
            && (int)$p->customer->sales_owner_id===(int)$user->id))) return $reply([],404);
        $photo=$request->query('photo');
        if ($photo!==null && (!is_string($photo) || !preg_match('/^[1-9][0-9]{0,17}$/D',$photo))) return $reply([],422);
        $kind=$photo===null?'thumb':'full';
        $q=DB::table('hfl_china_media as m')->join('hfl_china_inbox as i','m.event_id','=','i.event_id')
            ->where('i.photo_package_id',$id)->where('i.customer_pk',$p->customer->id)
            ->where('i.tracking_number',$p->tracking)->where('m.state','ready');
        if ($photo!==null) $q->where('m.id',$photo);
        $items=[];
        foreach ($q->select('m.*','i.tracking_number','i.customer_pk')->orderByDesc('m.id')->limit(24)->get() as $row) {
            if (!$access->matches($p,$row)) continue;
            $key=$row->{$kind.'_key'};
            $prefix='hfl/china/'.$row->event_id.'/'.$row->slot.'/';
            if (!is_string($key) || !preg_match('~^'.preg_quote($prefix,'~').'[a-f0-9]{64}/'.$kind.'\.jpg$~D',$key)) continue;
            try { $url=$access->sign($key); }
            catch (\Throwable) { return $reply(['message'=>'Photos unavailable'],503); }
            $items[]=['id'=>(string)$row->id,'url'=>$url];
        }
        if ($photo!==null && !$items) return $reply([],404);
        return $reply(['photos'=>$items]);
    }
}
