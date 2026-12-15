export function decodeCustomerExcel(response) {
  const payload = response?.data ?? response;
  const data = payload?.data ?? payload;
  if (!data || !/^HFL_Customers_\d{4}-\d{2}-\d{2}\.xlsx$/.test(data.filename ?? '') ||
      !Number.isInteger(data.count) || data.count < 0 || typeof data.base64 !== 'string') {
    throw new Error('Invalid customer export response.');
  }
  const binary = atob(data.base64);
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
  if (bytes.length < 4 || bytes[0] !== 80 || bytes[1] !== 75 || bytes[2] !== 3 || bytes[3] !== 4) {
    throw new Error('Invalid Excel workbook.');
  }
  return { filename: data.filename, count: data.count, bytes };
}
