export function decodeDataExport(response) {
  const data = response?.data;
  if (response?.success !== true || !data || !/^HFL_Data_Report_\d{4}-\d{2}-\d{2}\.xlsx$/.test(data.filename ?? '') ||
      !Number.isInteger(data.count) || data.count < 0 || data.count > 5000 ||
      typeof data.base64 !== 'string' || data.base64.length > 11184812) {
    throw new Error('Invalid export response.');
  }
  const bytes = Uint8Array.from(atob(data.base64), c => c.charCodeAt(0));
  if (bytes.length < 4 || bytes[0] !== 80 || bytes[1] !== 75 || bytes[2] !== 3 || bytes[3] !== 4) throw new Error('Invalid workbook.');
  return {filename:data.filename,count:data.count,bytes};
}
