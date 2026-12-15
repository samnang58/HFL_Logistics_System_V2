import apiClient from '../api/apiClient.js';
import { decodeCustomerExcel } from './customerExcelDecode.mjs';

export async function downloadAllCustomersExcel() {
  const { filename, count, bytes } = decodeCustomerExcel(await apiClient.get('/customers/export.xlsx'));
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  try {
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    // Let Safari finish consuming the object URL before releasing it.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  return count;
}
