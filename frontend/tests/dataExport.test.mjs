import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeDataExport} from '../src/services/dataExportDecode.mjs';
const data={filename:'HFL_Data_Report_2026-12-14.xlsx',count:7,base64:'UEsDBA=='};
test('data export decodes authenticated workbook envelope',()=>{
  assert.deepEqual([...decodeDataExport({success:true,data}).bytes],[80,75,3,4]);
});
test('data export rejects malformed envelopes, paths, counts and signatures',()=>{
  for(const x of [{...data,filename:'../a.xlsx'},{...data,count:5001},{...data,base64:'SGVsbG8='},null]) assert.throws(()=>decodeDataExport({success:true,data:x}));
  assert.throws(()=>decodeDataExport({success:false,data}));
});
