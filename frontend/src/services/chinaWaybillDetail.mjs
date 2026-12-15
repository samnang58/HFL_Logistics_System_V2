export function validWaybill(value) {
  return typeof value === 'string' && /^[A-Za-z0-9-]{1,64}(?![\s\S])/.test(value);
}

export function validateWaybillDetail(response, requested) {
  const data = response?.data;
  if (!validWaybill(requested) || !data || data.waybillNumber !== requested ||
      !Number.isSafeInteger(data.parcelCount) || !Number.isSafeInteger(data.receivedCount) ||
      data.parcelCount < 0 || data.receivedCount < 0 || data.receivedCount > data.parcelCount ||
      data.remainingCount !== data.parcelCount - data.receivedCount) {
    throw new Error('Invalid waybill detail response.');
  }
  return {
    waybillNumber: requested,
    parcelCount: data.parcelCount,
    receivedCount: data.receivedCount,
    remainingCount: data.remainingCount,
  };
}
