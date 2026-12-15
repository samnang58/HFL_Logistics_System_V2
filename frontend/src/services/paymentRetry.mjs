// Same-tab payment intent journal. No raw payment details or credentials stored.
// Exact nonnegative DECIMAL(15,4) units; the maximum is below MAX_SAFE_INTEGER.
export function paymentUnits(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  if (typeof value === 'number' && (!Number.isFinite(value) || value < 0)) return null;
  const text = String(value);
  if (text.length > 128 || !/^[0-9]+(?:\.[0-9]+)?$/.test(text) || /\s/.test(text)) return null;
  const [integer, decimals = ''] = text.split('.');
  const whole = integer.replace(/^0+/, '');
  const fraction = decimals.replace(/0+$/, '');
  if (whole.length > 11 || fraction.length > 4) return null;
  return Number(whole) * 10000 + Number(fraction.padEnd(4, '0'));
}

export function paymentDecimal(value) {
  const units = paymentUnits(value);
  if (units === null) return null;
  return `${Math.floor(units / 10000)}.${String(units % 10000).padStart(4, '0')}`;
}

export function hasOutstandingPayment(value) {
  const units = paymentUnits(value);
  return units !== null && units > 0;
}

export function paymentMoney(value) {
  const decimal = paymentDecimal(value);
  if (decimal === null) return '—';
  return '$' + (decimal.endsWith('00') ? decimal.slice(0, -2) : decimal);
}

const inFlight = new Set();
const message = 'Payment outcome is not confirmed. Retry with the same details, or reconcile the payment history before making another payment.';
const refreshMessage = 'Payment was confirmed, but the invoice could not be refreshed. Retry to refresh only; do not record another payment.';
const journalKey = (scope, id) => `hfl:payment-attempt:v1:${encodeURIComponent(scope)}:${id}`;

function readRecord(storage, key) {
  const raw = storage.getItem(key);
  if (raw === null) return null;
  const record = JSON.parse(raw);
  if (!record || !/^HFL-[0-9a-f-]{36}$/i.test(record.key) ||
      !/^[0-9a-f]{64}$/.test(record.fingerprint) ||
      !['pending', 'confirmed'].includes(record.state)) {
    throw new Error('Payment retry journal is invalid. Reconcile the payment history before proceeding.');
  }
  return record;
}

export function hasPendingPayment(invoiceId, scope, storage) {
  try {
    return readRecord(storage ?? globalThis.sessionStorage, journalKey(scope, invoiceId)) !== null;
  } catch {
    return true; // Fail closed if the journal cannot be inspected.
  }
}

export async function submitPaymentAttempt(input, {
  scope, maxAmount, send, refresh, storage, crypto,
}) {
  const id = String(input.invoice_id ?? '');
  if (!/^[1-9][0-9]*$/.test(id)) throw new Error('Invalid invoice ID.');
  const key = journalKey(scope, id);
  if (inFlight.has(key)) throw new Error('A payment request is already in progress.');
  inFlight.add(key); // Synchronous, before hashing or network activity.
  try {
    storage ??= globalThis.sessionStorage;
    crypto ??= globalThis.crypto;
    if (!storage) throw new Error('Payment retry storage is unavailable. No payment was submitted.');
    let record = readRecord(storage, key);
    const alreadyConfirmed = record?.state === 'confirmed';
    if (!alreadyConfirmed) {
      const payload = {
        invoice_id: id,
        customer_id: String(input.customer_id ?? ''),
        amount: paymentDecimal(input.amount),
        method: String(input.method ?? ''),
        reference: String(input.reference ?? '').trim(),
      };
      if (!payload.customer_id || !payload.method || payload.amount === null || !hasOutstandingPayment(payload.amount)) {
        throw new Error('Please enter a valid payment amount and payment details.');
      }
      const maximumUnits = paymentUnits(maxAmount);
      if (!record && (maximumUnits === null || paymentUnits(payload.amount) > maximumUnits)) {
        throw new Error('Please enter a valid payment amount.');
      }
      if (!crypto?.subtle || !crypto?.randomUUID) throw new Error('Secure payment retry support is unavailable. No payment was submitted.');
      // Preserve the V1 journal fingerprint for representable amounts across upgrades.
      // Number is used only for the legacy hash, never for ledger arithmetic or the POST amount.
      const legacyFingerprintPayload = { ...payload, amount: Number(payload.amount) };
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(legacyFingerprintPayload)));
      const fingerprint = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
      if (record && record.fingerprint !== fingerprint) throw new Error(message);
      const isNew = !record;
      if (isNew) {
        record = { key: `HFL-${crypto.randomUUID()}`, fingerprint, state: 'pending' };
        storage.setItem(key, JSON.stringify(record)); // Persist before sending; no unsafe fallback.
      }
      let result;
      try {
        result = await send({ ...payload, idempotency_key: record.key });
      } catch (error) {
        // The audited backend returns a structured 422 before posting. Only
        // a first-attempt explicit validation rejection permits correction.
        // After an ambiguous attempt, even a later 422 cannot clear the journal.
        const body = error?.payload;
        if (isNew && error?.status === 422 && body?.success === false &&
            typeof body.message === 'string' && body.errors && typeof body.errors === 'object') {
          storage.removeItem(key);
          throw error;
        }
        throw new Error(message);
      }
      // First POST returns {payment, invoice, income}; exact replay returns payment.
      const payment = result?.payment ?? result;
      if (!payment || !/^[1-9][0-9]*$/.test(String(payment.id ?? '')) ||
          payment.idempotency_key !== record.key || String(payment.invoice_id) !== id ||
          String(payment.customer_id) !== payload.customer_id || paymentDecimal(payment.amount) !== payload.amount ||
          payment.method !== payload.method || String(payment.reference ?? '') !== payload.reference ||
          payment.status !== 'Confirmed') throw new Error(message);
      record = { ...record, state: 'confirmed' };
      storage.setItem(key, JSON.stringify(record));
    }
    try {
      if (await refresh() !== true) throw new Error(refreshMessage);
    } catch {
      throw new Error(refreshMessage);
    }
    storage.removeItem(key);
    return alreadyConfirmed ? 'refreshed' : 'confirmed';
  } finally {
    inFlight.delete(key);
  }
}
