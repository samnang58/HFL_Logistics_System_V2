import { useLanguage } from "../i18n/LanguageContext.jsx";

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Printer, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { getInvoice } from '../services/billingApi.js';
import apiClient from '../api/apiClient.js';

import './invoice-print.css';

// ============================================================
// HELPERS
// ============================================================

const num = value => Number(value || 0);

const money = value => `$${num(value).toFixed(2)}`;

const decimal = (value, digits = 3) =>
  num(value).toFixed(digits);

const text = value =>
  value === null || value === undefined || value === ''
    ? '—'
    : String(value);

const unwrap = response =>
  response?.data?.data ??
  response?.data ??
  response ??
  {};

// Preserve calendar dates without UTC timezone shifting.
function printDate(value) {
  if (!value) return '—';

  const match = String(value).match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-GB');
}

// ============================================================
// SHIPPING MODE
// ============================================================

function ShippingOption({
  active,
  title,
  subtitle,
  badge,
}) {
  return (
    <div
      className={`hfl-mode-line ${
        active ? 'is-active' : ''
      }`}
    >
      <span
        className={`hfl-mode-mark ${
          active ? 'is-active' : ''
        }`}
      >
        {active ? '✓' : ''}
      </span>

      <span>
        {title} <small>{subtitle}</small>
      </span>

      {active && badge && (
        <strong className="hfl-mode-badge">
          {badge}
        </strong>
      )}
    </div>
  );
}

// ============================================================
// INVOICE PRINT PAGE
// ============================================================

const HFL_FEE_LABELS = {
  'Warehouse Fee': 'ថ្លៃឃ្លាំង / 仓储费',
  'Other Fee': 'ថ្លៃផ្សេងៗ / 其他费用',
  'Local Delivery Fee': 'ថ្លៃដឹកក្នុងស្រុក / 本地配送',
  'China Tax Refund Fee': 'ថ្លៃដកពន្ធនៅចិន / 报关退税',
  'Cambodia Crane Fee': 'ឡានស្ទូចនៅខ្មែរ / 金边吊车',
  'China Pickup Fee': 'ថ្លៃទៅយកទំនិញនៅចិន / 提货费',
  'Wood Crating Fee': 'ថ្លៃវាយកេះឈើ / 打木架',

  'China Document Review Fee': 'ថ្លៃពិនិត្យឯកសារនៅចិន / 中国文件审核费',};

const HFL_FEE_PRINT_ORDER = [
  'Local Delivery Fee',
  'Cambodia Crane Fee',
  'Warehouse Fee',
  'Wood Crating Fee',
  'China Tax Refund Fee',
  'China Pickup Fee',
  'China Document Review Fee',
  'Other Fee',
];

const hflFeePrintIndex = (fee) => {
  const name = String(fee?.description || '').trim();

  const index = HFL_FEE_PRINT_ORDER.findIndex(
    (key) =>
      name === key ||
      name === HFL_FEE_LABELS[key] ||
      name.startsWith(key + ' /')
  );

  return index >= 0 ? index : 100;
};

export default function InvoicePrintView() {
  const { t, language } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      // Staff may lack billing.settings permission.
      // The invoice should still load and be printable.
      const [invoiceResult, settingsResult] =
        await Promise.allSettled([
          getInvoice(id),
          apiClient.get('/billing/settings'),
        ]);

      if (!active) return;

      if (invoiceResult.status === 'rejected') {
        setError(
          invoiceResult.reason?.message ||
          'Unable to load invoice.'
        );

        setInvoice(null);
      } else {
        setInvoice(unwrap(invoiceResult.value));

        setSettings(
          settingsResult.status === 'fulfilled'
            ? unwrap(settingsResult.value)
            : {}
        );
      }

      setLoading(false);
    }

    load();

    return () => {
      active = false;
    };
  }, [id, refreshKey]);

  const items = useMemo(
    () => (
      Array.isArray(invoice?.items)
        ? invoice.items
        : []
    ),
    [invoice]
  );

  const meta =
    invoice?.meta &&
    typeof invoice.meta === 'object'
      ? invoice.meta
      : {};

  // Product/shipping lines in the main table.
  const shippingRows = items.filter(
    row =>
      String(row?.type || '').toLowerCase() !== 'fee'
  );

  // Additional charges appear in the bottom-right area.
  const feeRows = items.filter(
    row =>
      String(row?.type || '').toLowerCase() === 'fee'
  );

  const fallbackFees = [
    ['Delivery Fee / 本地配送', meta.delivery_fee],
    ['Handling Fee / 搬运费', meta.handling_fee],
    ['Warehouse Fee', meta.warehouse_fee],
    ['ថ្លៃផ្សេងៗ / 其他费用', meta.other_fee],
    ['Local Delivery Fee', meta.local_delivery_fee],
    ['China Tax Refund Fee', meta.china_tax_refund_fee],
    ['Cambodia Crane Fee', meta.cambodia_crane_fee],
    ['China Pickup Fee', meta.china_pickup_fee],
    ['China Document Review Fee', meta.china_document_review_fee],
    ['Wood Crating Fee', meta.wood_crating_fee],
  ]
    .filter(([, amount]) => num(amount) > 0)
    .map(([description, amount]) => ({
      description,
      amount,
    }));

  const fees = feeRows.length
    ? feeRows
    : fallbackFees;

  const invoiceNo = text(
    invoice?.invoice_no ??
    invoice?.invoiceNo
  );

  const grandTotal = num(
    invoice?.grand_total ??
    invoice?.grandTotal
  );

  const discount = num(invoice?.discount);
  const tax = num(invoice?.tax);

  const status = String(
    invoice?.status || ''
  ).toLowerCase();

  const isVoided = [
    'void',
    'voided',
    'cancelled',
  ].includes(status);

  const isDraft = status === 'draft';

  const canPrint =
    !loading &&
    !error &&
    invoice &&
    !isVoided &&
    !isDraft;

  // Determine shipping mode from actual invoice data.
  const rawMode = String(
    meta.shipping_method ||
    meta.shipping_mode ||
    invoice?.pricing_snapshot?.shipping_mode ||
    ''
  ).toUpperCase();

  const mode =
    /LAND|ROAD|TRUCK/.test(rawMode)
      ? 'LAND'
      : /SEA|OCEAN/.test(rawMode)
        ? 'SEA'
        : /AIR/.test(rawMode)
          ? 'AIR'
          : 'OTHER';

  const pricingType = String(
    meta.pricing_type ||
    invoice?.pricing_snapshot?.pricing_type ||
    ''
  ).toUpperCase();

  const origin = text(meta.origin);
  const destination = text(meta.destination);

  const date = printDate(
    meta.bill_date ||
    invoice?.invoice_date ||
    invoice?.created_at
  );

  const container = text(
    meta.container_number ||
    shippingRows.find(
      row => row.container_number
    )?.container_number
  );

  // Show at least 3 rows like the sample invoice.
  const rowsToShow = Math.max(
    3,
    shippingRows.length
  );

  const gridRows = Array.from(
    { length: rowsToShow },
    (_, i) => shippingRows[i] || null
  );

  // Bank values are loaded from Laravel billing settings.
  const bankAccount =
    settings.khr_account ||
    settings.aba_account ||
    '';

  const bankName =
    settings.account_name ||
    '';


  const displayFeeLabel = (description) => {
    const name = String(description ?? '').trim();

    const matched = HFL_FEE_PRINT_ORDER.find(
      key =>
        name === key ||
        name === HFL_FEE_LABELS[key]
    );

    if (matched) {
      return t(matched);
    }

    if (
      name === 'Delivery Fee' ||
      name === 'Delivery Fee / 本地配送'
    ) {
      return t('Delivery Fee');
    }

    if (
      name === 'Handling Fee' ||
      name === 'Handling Fee / 搬运费'
    ) {
      return t('Handling Fee');
    }

    return text(description);
  };

  // ----------------------------------------------------------
  // LOADING / ERROR
  // ----------------------------------------------------------

  if (loading) {
    return (
      <div className="hfl-print-message">
        {t("Loading invoice...")}
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="hfl-print-message hfl-print-error">
        {t(error || "Invoice not found.")}
      </div>
    );
  }

  // ==========================================================
  // RENDER INVOICE
  // ==========================================================

  return (
    <div className="hfl-print-root">
      {/* PRINT TOOLBAR — hidden on paper */}
      <div className="hfl-print-toolbar">
        <button
          type="button"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} />
          {t("Back")}
        </button>

        <button
          type="button"
          onClick={() =>
            setRefreshKey(value => value + 1)
          }
        >
          <RefreshCw size={16} />
          {t("Refresh")}
        </button>

        <button
          type="button"
          className="primary"
          onClick={() => window.print()}
          disabled={!canPrint}
        >
          <Printer size={16} />

          {isVoided
            ? t("Voided Invoice")
            : isDraft
              ? t("Confirm Rate First")
              : t("Print Invoice")}
        </button>
      </div>

      {/* PRINTABLE PAPER */}
      <main className="hfl-print-sheet">
        {/* ============================================= */}
        {/* COMPANY HEADER                                */}
        {/* ============================================= */}

        <header className="hfl-print-header">
          {/* LOGO */}
          <div className="hfl-print-logo">
            <img
              src={`${import.meta.env.BASE_URL}img/profile.jpg`}
              alt={t("HFL Logistics logo")}
            />

            <strong>
              HIGH FAST LOGISTICS
            </strong>

            <small>
              海发国际物流
            </small>
          </div>

          {/* COMPANY NAME */}
          <div className="hfl-print-company">
            <div className="kh">
              ក្រុមហ៊ុនដឹកជញ្ជូនពីចិនមកខ្មែរ
            </div>

            <div className="en">
              HFL LOGISTICS CO., LTD.
            </div>

            <div className="zh">
              海发物流有限公司
            </div>
          </div>

          {/* INVOICE TITLE */}
          <div className="hfl-print-heading">
            <strong>{t("INVOICE")}</strong>
          </div>
        </header>

        {/* ============================================= */}
        {/* CUSTOMER + SHIPPING + BANK                    */}
        {/* ============================================= */}

        <div className="hfl-print-top">
          {/* CUSTOMER INFORMATION */}
          <div className="hfl-customer-box">
            <div>
              <span>{t("Customer Name")}:</span>

              <strong>
                {text(
                  invoice.customer_name ??
                  invoice.customerName
                )}
              </strong>
            </div>

            <div>
              <span>{t("Customer ID")}:</span>

              <strong className="blue">
                {text(
                  invoice.customer_id ??
                  invoice.customerId
                )}
              </strong>
            </div>

            <div>
              <span>{t("Container No")}:</span>

              <strong className="hfl-chip">
                {container}
              </strong>
            </div>

            <div>
              <span>{t("Route Corridor")}:</span>

              <strong className="blue">
                {origin} → {destination}
              </strong>
            </div>

            <div>
              <span>{t("Invoice Date")}:</span>

              <strong>{date}</strong>
            </div>
          </div>

          {/* SHIPPING MODE */}
          <div className="hfl-mode-box">
            <div className="hfl-mode-title">
              {t("SHIPPING MODE")}
            </div>

            <ShippingOption
              active={mode === 'LAND'}
              title={t("Land")}
              subtitle=""
              badge={pricingType}
            />

            <ShippingOption
              active={mode === 'SEA'}
              title={t("Sea")}
              subtitle=""
              badge={pricingType}
            />

            <ShippingOption
              active={mode === 'AIR'}
              title={t("Air")}
              subtitle=""
              badge={pricingType}
            />

            <ShippingOption
              active={mode === 'OTHER'}
              title={t("Other")}
              subtitle=""
              badge={pricingType}
            />
          </div>

          {/* INVOICE NUMBER / ABA */}
          <div className="hfl-bank-box">
            <div className="hfl-invoice-label">
              {t("INVOICE NUMBER")}:
            </div>

            <strong className="hfl-invoice-number">
              {invoiceNo}
            </strong>

            <div className="hfl-bank-title">
              ▣ ABA Bank (KHR)
            </div>

            <div className="hfl-bank-row">
              <div className="hfl-bank-details">
                <span>{t("A/C Number")}:</span>

                <strong className="hfl-account-number">
                  {bankAccount || '—'}
                </strong>

                <span>{t("Account Name")}:</span>

                <strong className="hfl-account-name">
                  {bankName || '—'}
                </strong>
              </div>

            </div>
          </div>
        </div>

        {/* ============================================= */}
        {/* SHIPPING ITEM TABLE                           */}
        {/* ============================================= */}

        <table className="hfl-products-table">
          <colgroup>
            <col style={{ width: '6%' }} />
            <col style={{ width: '21%' }} />
            <col style={{ width: '23%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '7%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '7%' }} />
            <col style={{ width: '6%' }} />
            <col style={{ width: '6%' }} />
          </colgroup>

          <thead>
            <tr>
              <th>
                {t("NO")}
              </th>

              <th>
                {t("Tracking No.")}
              </th>

              <th>
                {t("China Waybill")}
              </th>

              <th>
                {t("Description")}
              </th>

              <th>
                {t("Qty")}
              </th>

              <th>
                {t("Volume")}
                <br />
                CBM
              </th>

              <th>
                {t("Weight")}
                <br />
                KG
              </th>

              <th>
                {t("Rate")}
              </th>

              <th>
                {t("Amount")}
              </th>
            </tr>
          </thead>

          <tbody>
            {gridRows.map((item, i) => (
              <tr
                key={
                  item?.package_id ??
                  `empty-${i}`
                }
              >
                <td>{i + 1}</td>

                <td>
                  {item
                    ? text(
                        item.tracking_number ||
                        item.hfl_package_code ||
                        item.package_number ||
                        meta.tracking_number
                      )
                    : '—'}
                </td>

                <td>
                  {item
                    ? text(
                        item.china_waybill_number ||
                        meta.china_waybill_number
                      )
                    : '—'}
                </td>

                <td className="description">
                  {item
                    ? text(
                        item.product_name ||
                        item.description
                      )
                    : '—'}
                </td>

                <td>
                  {item
                    ? text(item.quantity ?? 1)
                    : '—'}
                </td>

                <td>
                  {item
                    ? decimal(item.cbm, 3)
                    : '—'}
                </td>

                <td>
                  {item
                    ? decimal(item.weight, 2)
                    : '—'}
                </td>

                <td>
                  {item
                    ? money(item.unit_price)
                    : '—'}
                </td>

                <td>
                  {item
                    ? money(item.amount)
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* ============================================= */}
        {/* TERMS / EXTRA CHARGES / GRAND TOTAL           */}
        {/* ============================================= */}

        <section className="hfl-bill-bottom">
          {/* TERMS */}
          <div className="hfl-terms">
            <strong>
              ⚒ {t("Terms & Conditions")}
            </strong>

            {language === "en" ? (
              <>
                <p><b>Note:</b> Before receiving the goods, please check their weight, volume and price carefully. Once receipt has been signed, the company is not responsible for unreported shortages.</p>
                <p>Note: Before receiving the goods, please carefully check their weight, volume and price. Verify the goods against the invoice before signing for receipt.</p>
                <p>The company is not responsible for fragile or damage-prone goods that have not been properly packed.</p>
                <p>The company accepts no responsibility for damage to fragile or damage-prone goods caused by improper packaging.</p>
              </>
            ) : (
              <>
<p>
              <b>ចំណាំ៖</b> មុនទទួលទំនិញ សូមពិនិត្យទម្ងន់
              ទំហំ និងតម្លៃឱ្យបានត្រឹមត្រូវ។
              ទំនិញដែលបានចុះហត្ថលេខាទទួលរួច
              ក្រុមហ៊ុនមិនទទួលខុសត្រូវចំពោះការខ្វះខាត
              ដែលមិនបានរាយការណ៍នោះទេ។
            </p>

            <p>
              注意：在收货前，请仔细检查货物的重量、
              体积和价格。签收前应根据发票核对货物信息。
            </p>

            <p>
              ក្រុមហ៊ុនមិនទទួលខុសត្រូវចំពោះទំនិញងាយបែកបាក់
              ឬខូចខាត ដែលមិនបានវេចខ្ចប់ត្រឹមត្រូវ។
            </p>

            <p>
              公司不对包装不当造成的易碎、
              易损货物损坏承担责任。
            </p>
              </>
            )}
          </div>

          {/* FEES */}
          <div className="hfl-fees">
            <div className="hfl-fee-lines">
              {[...fees].sort((a, b) => hflFeePrintIndex(a) - hflFeePrintIndex(b)).map((fee, i) => (
                <div
                  key={`${fee.description}-${i}`}
                >
                  <span>
                    {displayFeeLabel(fee.description)}
                  </span>

                  <strong>
                    {money(fee.amount)}
                  </strong>
                </div>
              ))}

              {discount > 0 && (
                <div>
                  <span>
                    {t("Discount")}
                  </span>

                  <strong>
                    −{money(discount)}
                  </strong>
                </div>
              )}

              {tax > 0 && (
                <div>
                  <span>
                    {t("Tax")}
                  </span>

                  <strong>
                    {money(tax)}
                  </strong>
                </div>
              )}

              {!fees.length &&
                discount === 0 &&
                tax === 0 && (
                  <div>
                    <span>
                      {t("Shipping")}
                    </span>

                    <strong>
                      {money(
                        invoice.subtotal ??
                        grandTotal
                      )}
                    </strong>
                  </div>
                )}
            </div>

            {/* GRAND TOTAL */}
            <div className="hfl-grand">
              <span>
                {t("Total Payable")}
              </span>

              <strong>
                {money(grandTotal)}
              </strong>
            </div>
          </div>
        </section>

        {/* ============================================= */}
        {/* SIGNATURES                                   */}
        {/* ============================================= */}

        <section className="hfl-signatures">
          <div>
            <strong>
              {t("Invoice Issued By")}
            </strong>

            <div className="sign-line" />

            <span>
              {t("Date")}: ____ / ____ / ______
            </span>
          </div>

          <div>
            <strong>
              {t("Customer Signature")}
            </strong>

            <div className="sign-line" />

            <span>
              {t("Date")}: ____ / ____ / ______
            </span>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="hfl-print-footer">
          {t("Official HFL Logistics invoice — Please keep for your records.")}
        </footer>
      </main>
    </div>
  );
}
