import { downloadAllCustomersExcel } from '../services/customerExcelExport.mjs';
import { useLanguage } from "../i18n/LanguageContext.jsx";
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  UserRound,
  Users,
  Crown,
  X,
  UserX,
  Save,
  BarChart3,
} from 'lucide-react';

import {
  createCustomer,
  deleteCustomer,
  listCustomerPage,
  updateCustomer,
  getSalesOwners,
  getCurrentUser,
  getCustomerIdPrefixes,
  addCustomerIdPrefix,
  getCustomerEditHistory,
} from '../services/customerApi.js';

const cn = (...items) => items.filter(Boolean).join(' ');

const input =
  'mt-1 w-full h-10 border border-slate-200 rounded-lg px-3 text-sm outline-none bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400';

const textarea =
  'mt-1 w-full min-h-[90px] border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none bg-white focus:ring-2 focus:ring-blue-100 focus:border-blue-400';

const empty = {
  customerIdPrefix: 'HFL',
  customerIdNumber: '',
  changeCustomerId: false,
  fullName: '',
  companyName: '',
  username: '',
  password: '',
  phone: '',
  telegram: '',
  email: '',
  address: '',
  province: '',
  customerGroup: 'General',
  salesOwnerId: '',
  status: 'Active',
  notes: '',
};

function generatePassword(length = 8) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const values = new Uint32Array(length);
  window.crypto.getRandomValues(values);
  return Array.from(values, (v) => chars[v % chars.length]).join('');
}

function unwrap(response) {
  return response?.data ?? response;
}

function normalizeCustomer(customer) {
  return {
    ...customer,

    id: customer?.id,

    customerCode: customer?.customerCode ?? customer?.customer_code ?? null,
    customerId:
      customer?.customerId ??
      customer?.customer_id ??
      '',

    username:
      customer?.username ??
      '',

    fullName:
      customer?.fullName ??
      customer?.full_name ??
      '',

    companyName:
      customer?.companyName ??
      customer?.company_name ??
      '',

    phone:
      customer?.phone ??
      '',

    telegram:
      customer?.telegram ??
      '',

    email:
      customer?.email ??
      '',

    address:
      customer?.address ??
      '',

    province:
      customer?.province ??
      '',

    customerGroup:
      customer?.customerGroup ??
      customer?.customer_group ??
      'General',

    salesOwnerId:
      customer?.salesOwnerId ??
      customer?.sales_owner_id ??
      customer?.salesOwner?.id ??
      '',

    salesOwner:
      customer?.salesOwner ??
      customer?.sales_owner ??
      '',

    status:
      customer?.status ??
      'Active',

    notes:
      customer?.notes ??
      '',

    registrationDate:
      customer?.registrationDate ??
      customer?.registration_date ??
      '',

    createdBy:
      customer?.createdBy ??
      customer?.created_by_user ??
      (customer?.created_by &&
      typeof customer.created_by === 'object'
        ? customer.created_by
        : null),
  };
}

const CUSTOMER_PREFIX_PATTERN = /^[A-Z0-9]{2,8}$/;
const CUSTOMER_SUFFIX_PATTERN = /^[A-Z0-9]{1,12}$/;

function splitRegisteredCustomerId(value, prefixes) {
  const customerId = String(value || '');
  const matchingPrefix = [...prefixes]
    .filter((prefix) => typeof prefix === 'string' && CUSTOMER_PREFIX_PATTERN.test(prefix))
    .sort((a, b) => b.length - a.length)
    .find((prefix) => customerId.startsWith(prefix) && CUSTOMER_SUFFIX_PATTERN.test(customerId.slice(prefix.length)));
  return matchingPrefix
    ? { prefix: matchingPrefix, suffix: customerId.slice(matchingPrefix.length) }
    : null;
}

function customerToForm(customer, prefixes = ['HFL', 'SDL']) {
  const c = normalizeCustomer(customer);
  const parsedId = splitRegisteredCustomerId(c.customerId || c.customerCode, prefixes);

  return {
    customerIdPrefix: parsedId?.prefix || 'HFL',
    customerIdNumber: parsedId?.suffix || '',
    changeCustomerId: false,
    fullName: c.fullName,
    companyName: c.companyName,
    username: c.username || '',
    password: '',
    phone: c.phone,
    telegram: c.telegram,
    email: c.email,
    address: c.address,
    province: c.province,
    customerGroup: c.customerGroup || 'General',
    salesOwnerId: c.salesOwnerId
      ? String(c.salesOwnerId)
      : '',
    registrationDate: c.registrationDate || '',
    status: c.status || 'Active',
    notes: c.notes,
  };
}

function getSalesOwnerName(customer) {
  const owner = customer?.salesOwner;

  if (owner && typeof owner === 'object') {
    return owner.name || '';
  }

  return String(
    owner ||
      customer?.sales_owner ||
      ''
  );
}

function StatusBadge({ status }) {
  const { t } = useLanguage();
  const active =
    String(status).toLowerCase() === 'active';

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold',
        active
          ? 'bg-emerald-50 text-emerald-600'
          : 'bg-red-50 text-red-600'
      )}
    >
      {t(active ? 'Active' : 'Inactive')}
    </span>
  );
}

function Button({
  children,
  onClick,
  type = 'button',
  variant = 'default',
  disabled = false,
  className = '',
}) {
  const variants = {
    default:
      'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50',

    primary:
      'bg-blue-600 text-white hover:bg-blue-700',

    danger:
      'bg-red-600 text-white hover:bg-red-700',

    ghost:
      'text-slate-600 hover:bg-slate-100',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant] || variants.default,
        className
      )}
    >
      {children}
    </button>
  );
}

function Field({
  label,
  required = false,
  children,
}) {
  const { t } = useLanguage();
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-600">
        {t(label)}
        {required ? ' *' : ''}
      </span>

      {children}
    </label>
  );
}

function CustomerIdPrefixPicker({
  value, onChange, prefixes, newPrefix, onNewPrefixChange,
  onAddPrefix, prefixSaving, prefixError,
}) {
  const { t } = useLanguage();
  return (
    <div>
      <Field label="Customer ID Prefix" required>
        <select
          className={input}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          {prefixes.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </Field>
      <div className="mt-2 flex gap-2">
        <input
          className={input + ' min-w-0 mt-0'}
          value={newPrefix}
          maxLength={8}
          aria-label={t("New customer ID prefix")}
          placeholder={t("New prefix, e.g. VIP2")}
          onChange={(event) => onNewPrefixChange(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
        />
        <button
          type="button"
          className="h-10 rounded-lg border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-700 whitespace-nowrap disabled:opacity-50"
          disabled={prefixSaving || !CUSTOMER_PREFIX_PATTERN.test(newPrefix)}
          onClick={onAddPrefix}
        >
          {t(prefixSaving ? 'Saving...' : '+ Add Prefix')}
        </button>
      </div>
      <p className="mt-1 text-[11px] text-slate-500">Super Admin only. Prefix: 2–8 letters/numbers; cannot overlap an existing prefix.</p>
      {prefixError && <p className="mt-1 text-xs text-red-600" role="alert">{prefixError}</p>}
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
  width = 'max-w-3xl',
}) {
  const { t } = useLanguage();
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className={cn(
          'w-full bg-white rounded-2xl shadow-2xl overflow-hidden',
          width
        )}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">
            {t(title)}
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-slate-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function CustomerManagement() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pageInfo, setPageInfo] = useState({ total: 0, last_page: 1 });
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, companies: 0 });
  const [groups, setGroups] = useState([]);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [listError, setListError] = useState('');
  const [salesUsers, setSalesUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [exportingCustomers, setExportingCustomers] = useState(false);
  const exportBusyRef = React.useRef(false);

  async function exportCustomers() {
    if (exportBusyRef.current || currentUser?.role !== 'Super Admin') return;
    exportBusyRef.current = true;
    setExportingCustomers(true);
    setErrorMessage('');
    try {
      await downloadAllCustomersExcel();
    } catch (error) {
      setErrorMessage(error?.status === 422
        ? 'Customer export exceeds the supported size. No partial file was downloaded.'
        : error?.status === 429
          ? 'Too many customer exports. Please try again shortly.'
          : 'Customer Excel export failed. Please try again.');
    } finally {
      exportBusyRef.current = false;
      setExportingCustomers(false);
    }
  }
  const [customerPrefixes, setCustomerPrefixes] = useState(['HFL', 'SDL']);
  const [newCustomerPrefix, setNewCustomerPrefix] = useState('');
  const [prefixSaving, setPrefixSaving] = useState(false);
  const [prefixError, setPrefixError] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [search, setSearch] = useState('');
  const [group, setGroup] =
    useState('All Groups');

  const [status, setStatus] =
    useState('All Status');

  const [salesOwner, setSalesOwner] =
    useState('All Sales');

  const [modal, setModal] =
    useState(null);

  const [form, setForm] =
    useState(empty);

  const [selected, setSelected] =
    useState(null);

  const [customerEditHistory, setCustomerEditHistory] = useState([]);
  const [customerHistoryLoading, setCustomerHistoryLoading] = useState(false);
  const [customerHistoryError, setCustomerHistoryError] = useState('');

  const [message, setMessage] =
    useState('');

  const [errorMessage, setErrorMessage] =
    useState('');


  useEffect(() => {
    let cancelled = false;

    if (modal !== 'view' || !selected?.id) {
      setCustomerEditHistory([]);
      setCustomerHistoryLoading(false);
      setCustomerHistoryError('');
      return () => {
        cancelled = true;
      };
    }

    setCustomerEditHistory([]);
    setCustomerHistoryLoading(true);
    setCustomerHistoryError('');

    getCustomerEditHistory(selected.id)
      .then((history) => {
        if (!cancelled) {
          setCustomerEditHistory(history);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCustomerHistoryError('Unable to load customer edit history.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCustomerHistoryLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [modal, selected?.id]);

  // A refresh after any mutation re-reads the first filtered page and global totals.
  function loadData() {
    setLoading(true);
    setPage(1);
    setRefreshVersion((version) => version + 1);
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setListError('');
    const timer = setTimeout(async () => {
      try {
        const result = await listCustomerPage({ search, group, status, salesOwner, page });
        if (cancelled) return;
        if (page > result.last_page) {
          setPage(result.last_page);
          return;
        }
        setRows(result.data.map(normalizeCustomer));
        setPageInfo({ total: result.total, last_page: result.last_page });
        setStats(result.stats);
        setGroups(result.groups);
        setLoading(false);
      } catch (error) {
        if (cancelled) return;
        setRows([]);
        setPageInfo({ total: 0, last_page: 1 });
        setListError(error?.message || 'Failed to load customer data.');
        setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, group, status, salesOwner, page, refreshVersion]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getSalesOwners(), getCurrentUser()])
      .then(([salesResponse, meResponse]) => {
        if (cancelled) return;
        const salesData = unwrap(salesResponse);
        setSalesUsers(Array.isArray(salesData) ? salesData : []);
        setCurrentUser(meResponse || null);
      })
      .catch((error) => {
        if (!cancelled) setErrorMessage(error?.message || 'Failed to load sales owners.');
      });
    getCustomerIdPrefixes()
      .then((data) => {
        if (cancelled) return;
        const prefixes = data.filter((p) => typeof p === 'string' && CUSTOMER_PREFIX_PATTERN.test(p));
        if (prefixes.length) setCustomerPrefixes(prefixes);
      })
      .catch(() => {
        if (!cancelled) setPrefixError('Could not load saved prefixes. Please refresh or ask an administrator.');
      });
    return () => { cancelled = true; };
  }, []);

  async function registerCustomerPrefix() {
    const prefix = newCustomerPrefix.trim().toUpperCase();
    if (!CUSTOMER_PREFIX_PATTERN.test(prefix)) {
      setPrefixError('Use 2–8 English letters or numbers (A–Z, 0–9).');
      return;
    }
    if (customerPrefixes.includes(prefix)) {
      setPrefixError('This prefix already exists. Select it above.');
      return;
    }
    if (customerPrefixes.some((registered) => registered.startsWith(prefix) || prefix.startsWith(registered))) {
      setPrefixError('Prefix overlaps an existing prefix. Choose a distinct prefix.');
      return;
    }
    try {
      setPrefixSaving(true);
      setPrefixError('');
      await addCustomerIdPrefix(prefix);
      const refreshed = await getCustomerIdPrefixes();
      setCustomerPrefixes(refreshed);
      setForm((current) => ({ ...current, customerIdPrefix: prefix }));
      setNewCustomerPrefix('');
    } catch (error) {
      setPrefixError(error?.errors?.prefix?.[0] || 'Could not save prefix. Only Super Admin may add prefixes.');
    } finally {
      setPrefixSaving(false);
    }
  }

  const salesOwners = salesUsers;
  const filteredRows = rows; // Already filtered and paginated by the API.

  function openCreate() {
    setShowPassword(false);
    setSelected(null);
    setNewCustomerPrefix('');
    setPrefixError('');
    setForm({
      ...empty,
    });
    setMessage('');
    setErrorMessage('');
    setModal('form');
  }

  function openEdit(customer) {
    setShowPassword(false);
    setNewCustomerPrefix('');
    setPrefixError('');
    setSelected(customer);
    setForm(
      customerToForm(customer, customerPrefixes)
    );
    setMessage('');
    setErrorMessage('');
    setModal('form');
  }

  function openView(customer) {
    setSelected(customer);
    setModal('view');
  }

  function closeModal() {
    if (saving) return;

    setModal(null);
    setSelected(null);
    setForm({
      ...empty,
    });
  }

  function handleChange(
    field,
    value
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function saveCustomer(event) {
    event.preventDefault();

    setMessage('');
    setErrorMessage('');

    if (!form.fullName.trim()) {
      setErrorMessage(
        'Full Name is required.'
      );
      return;
    }

    if (!selected || form.changeCustomerId) {
      const prefix = form.customerIdPrefix;
      const number = String(form.customerIdNumber || '');
      if (!customerPrefixes.includes(prefix) || !CUSTOMER_SUFFIX_PATTERN.test(number)) {
        setErrorMessage('Select a registered prefix and enter 1–12 letters/numbers for the Customer ID.');
        return;
      }

      // The server validates uniqueness across all customers, not just this page.
    }

    if (!form.salesOwnerId) {
      setErrorMessage(
        'Please select a Sales Owner.'
      );
      return;
    }

    if (!selected && String(form.password || '').length < 6) {
      setErrorMessage(
        'Password is required (at least 6 characters) so the customer can sign in.'
      );
      return;
    }

    if (selected && form.password && String(form.password).length < 6) {
      setErrorMessage(
        'New password must be at least 6 characters.'
      );
      return;
    }

    try {
      setSaving(true);

      if (selected) {
        await updateCustomer(
          selected.id,
          form
        );

        setMessage(
          'Customer updated successfully.'
        );
      } else {
        const created =
          await createCustomer(form);

        const customer =
          normalizeCustomer(
            unwrap(created)
          );

        setMessage(
          `Customer created successfully${
            customer.customerId
              ? `: ${customer.customerId}`
              : ''
          }`
        );
      }

      await loadData();

      setModal(null);
      setSelected(null);
      setForm({
        ...empty,
      });
    } catch (error) {
      console.error(
        'Save customer error:',
        error
      );

      const validationErrors =
        error?.errors || {};

      const firstValidationError =
        Object.values(
          validationErrors
        )?.[0];

      setErrorMessage(
        Array.isArray(
          firstValidationError
        )
          ? firstValidationError[0]
          : error?.message ||
              'Failed to save customer.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(customer) {
    const nextStatus =
      String(customer.status)
        .toLowerCase() === 'active'
        ? 'Inactive'
        : 'Active';

    const action =
      nextStatus === 'Inactive'
        ? 'disable'
        : 'activate';

    const confirmed =
      window.confirm(
        `${action === 'disable' ? 'Disable' : 'Activate'} ${
          customer.customerId ||
          customer.fullName
        }?`
      );

    if (!confirmed) return;

    try {
      setErrorMessage('');

      await updateCustomer(
        customer.id,
        {
          ...customerToForm(customer, customerPrefixes),
          status: nextStatus,
        }
      );

      await loadData();
    } catch (error) {
      console.error(
        'Status update error:',
        error
      );

      setErrorMessage(
        error?.message ||
          'Failed to update customer status.'
      );
    }
  }

  async function removeCustomer(
    customer
  ) {
    const confirmed =
      window.confirm(
        `Delete ${
          customer.customerId ||
          customer.fullName
        } permanently?`
      );

    if (!confirmed) return;

    try {
      setErrorMessage('');

      await deleteCustomer(
        customer.id
      );

      await loadData();

      setMessage(
        'Customer deleted successfully.'
      );
    } catch (error) {
      console.error(
        'Delete customer error:',
        error
      );

      setErrorMessage(
        error?.message ||
          'Failed to delete customer.'
      );
    }
  }

  function resetFilters() {
    setPage(1);
    setSearch('');
    setGroup('All Groups');
    setStatus('All Status');
    setSalesOwner('All Sales');
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-[1600px] mx-auto">

        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                <Users size={22} />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {t("Customer Management")}
                </h1>

                <p className="text-sm text-slate-500">
                  {t("Manage customers, Sales Owners and customer accounts")}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {currentUser?.role === 'Super Admin' && (
              <button
                type="button"
                onClick={exportCustomers}
                disabled={exportingCustomers}
                aria-busy={exportingCustomers}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3v12m-5-5 5 5 5-5M5 16v4h14v-4" />
                </svg>
                {t(exportingCustomers ? 'Exporting Excel...' : 'Export Excel')}
              </button>
            )}
            <Button variant="primary" onClick={openCreate}>
              <Plus size={17} />
              {t("Add Customer")}
            </Button>
          </div>
        </div>

        {/* Messages */}
        {errorMessage && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {t(errorMessage)}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {t(message)}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {t("Total Customers")}
                </p>

                <p className="text-2xl font-bold text-slate-900 mt-2">
                  {stats.total}
                </p>
              </div>

              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users size={19} />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {t("Active Customers")}
                </p>

                <p className="text-2xl font-bold text-emerald-600 mt-2">
                  {stats.active}
                </p>
              </div>

              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <UserRound size={19} />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {t("Inactive Customers")}
                </p>

                <p className="text-2xl font-bold text-red-600 mt-2">
                  {stats.inactive}
                </p>
              </div>

              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <UserX size={19} />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {t("Company Customers")}
                </p>

                <p className="text-2xl font-bold text-purple-600 mt-2">
                  {stats.companies}
                </p>
              </div>

              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <BarChart3 size={19} />
              </div>
            </div>
          </div>

        </div>

        {/* Filters */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-5">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">

            <div className="xl:col-span-2 relative">
              <Search
                size={17}
                className="absolute left-3 top-[13px] text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => {
                  setPage(1);
                  setSearch(event.target.value);
                }}
                placeholder={t("Search customer, ID, phone, email...")}
                className={cn(
                  input,
                  'pl-10'
                )}
              />
            </div>

            <select
              value={group}
              onChange={(event) => {
                setPage(1);
                setGroup(event.target.value);
              }}
              className={input}
            >
              <option value="All Groups">{t("All Groups")}</option>

              {groups.map((item) => (
                <option
                  key={item}
                  value={item}
                >
                  {t(item)}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value);
              }}
              className={input}
            >
              <option value="All Status">{t("All Status")}</option>
              <option value="Active">
                {t("Active")}
              </option>
              <option value="Inactive">
                {t("Inactive")}
              </option>
            </select>

            <select
              value={salesOwner}
              onChange={(event) => {
                setPage(1);
                setSalesOwner(event.target.value);
              }}
              className={input}
            >
              <option value="All Sales">
                {t("All Sales")}
              </option>

              {salesOwners.map(
                (sales) => (
                  <option
                    key={sales.id}
                    value={sales.id}
                  >
                    {sales.name}
                  </option>
                )
              )}
            </select>

          </div>

          <div className="flex justify-end mt-3">
            <Button
              variant="ghost"
              onClick={resetFilters}
            >
              <RotateCcw size={15} />
              {t("Reset Filters")}
            </Button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">

          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">
                {t("Customers")}
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                {t("Showing")} {filteredRows.length} {t("of")} {pageInfo.total} {t("customers")}
              </p>
            </div>

            {loading && (
              <div className="text-xs text-slate-500">
                {t("Loading...")}
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px]">

              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="text-left px-5 py-3 text-[11px] font-bold text-slate-500 uppercase">
                    {t("Customer")}
                  </th>

                  <th className="text-left px-5 py-3 text-[11px] font-bold text-slate-500 uppercase">
                    {t("Company")}
                  </th>

                  <th className="text-left px-5 py-3 text-[11px] font-bold text-slate-500 uppercase">
                    {t("Phone")}
                  </th>

                  <th className="text-left px-5 py-3 text-[11px] font-bold text-slate-500 uppercase">
                    {t("Sales Owner")}
                  </th>

                  <th className="text-left px-5 py-3 text-[11px] font-bold text-slate-500 uppercase">
                    {t("Group")}
                  </th>

                  <th className="text-left px-5 py-3 text-[11px] font-bold text-slate-500 uppercase">
                    {t("Status")}
                  </th>

                  <th className="text-right px-5 py-3 text-[11px] font-bold text-slate-500 uppercase">
                    {t("Actions")}
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan="7"
                      className="px-5 py-16 text-center text-sm text-slate-500"
                    >
                      {t("Loading customers...")}
                    </td>
                  </tr>
                ) : listError ? (
                  <tr><td colSpan="7" className="px-5 py-8 text-center text-red-700">
                    <p>{t(listError)}</p>
                    <Button onClick={loadData}>{t("Retry")}</Button>
                  </td></tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan="7"
                      className="px-5 py-16 text-center"
                    >
                      <Users
                        size={34}
                        className="mx-auto text-slate-300"
                      />

                      <p className="mt-3 text-sm font-semibold text-slate-600">
                        {t("No customers found")}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {t("Try changing your search or filters.")}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredRows.map(
                    (customer) => {
                      const ownerName =
                        getSalesOwnerName(
                          customer
                        );

                      return (
                        <tr
                          key={customer.id}
                          className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-4">{customer?.customerCode && customer.customerCode !== customer.customerId ? (<div data-hfl-customer-code="new" className="text-xs font-semibold text-indigo-700">{t("New HFL:")} {customer.customerCode}</div>) : null}
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                <UserRound
                                  size={17}
                                />
                              </div>

                              <div>
                                <p className="text-sm font-semibold text-slate-900">
                                  {customer.fullName ||
                                    customer.companyName ||
                                    t("Unnamed Customer")}
                                </p>

                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  {customer.customerId ||
                                    '-'}
                                </p>

                                {customer.username && (
                                  <p className="text-[10px] text-slate-400">
                                    @{customer.username}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            {customer.companyName ||
                              '-'}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            {customer.phone ||
                              '-'}
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <Crown
                                size={14}
                                className="text-amber-500"
                              />

                              <span className="text-sm text-slate-700">
                                {ownerName ||
                                  t("Not assigned")}
                              </span>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span className="inline-flex px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                              {t(customer.customerGroup || 'General')}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge
                              status={
                                customer.status
                              }
                            />
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-1">

                              <button
                                type="button"
                                title={t("View")}
                                onClick={() =>
                                  openView(
                                    customer
                                  )
                                }
                                className="w-9 h-9 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 flex items-center justify-center"
                              >
                                <Eye
                                  size={16}
                                />
                              </button>

                              <button
                                type="button"
                                title={t("Customer 360")}
                                onClick={() =>
                                  navigate(`/customer/${encodeURIComponent(customer.id)}`)
                                }
                                className="w-9 h-9 rounded-lg text-slate-500 hover:bg-violet-50 hover:text-violet-600 flex items-center justify-center"
                              >
                                <BarChart3 size={16} />
                              </button>

                              <button
                                type="button"
                                title={t("Edit")}
                                onClick={() =>
                                  openEdit(
                                    customer
                                  )
                                }
                                className="w-9 h-9 rounded-lg text-slate-500 hover:bg-amber-50 hover:text-amber-600 flex items-center justify-center"
                              >
                                <Pencil
                                  size={16}
                                />
                              </button>

                              <button
                                type="button"
                                title={
                                  String(
                                    customer.status
                                  ).toLowerCase() ===
                                  'active'
                                    ? 'Disable'
                                    : 'Activate'
                                }
                                onClick={() =>
                                  toggleStatus(
                                    customer
                                  )
                                }
                                className={cn(
                                  'w-9 h-9 rounded-lg flex items-center justify-center',
                                  String(
                                    customer.status
                                  ).toLowerCase() ===
                                    'active'
                                    ? 'text-red-500 hover:bg-red-50'
                                    : 'text-emerald-500 hover:bg-emerald-50'
                                )}
                              >
                                <UserX
                                  size={16}
                                />
                              </button>

                            </div>
                          </td>
                        </tr>
                      );
                    }
                  )
                )}
              </tbody>

            </table>
          </div>
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <Button disabled={loading || Boolean(listError) || page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}>
              {t("Previous")}
            </Button>
            <span className="text-sm text-slate-600">{t("Page")} {page} / {pageInfo.last_page}</span>
            <Button disabled={loading || Boolean(listError) || page >= pageInfo.last_page}
              onClick={() => setPage((value) => value + 1)}>
              {t("Next")}
            </Button>
          </div>
        </div>

      </div>

      {/* Create / Edit Modal */}
      {modal === 'form' && (
        <Modal
          title={
            selected
              ? 'Edit Customer'
              : 'Add Customer'
          }
          onClose={closeModal}
        >
          <form
            onSubmit={saveCustomer}
            className="p-6"
          >

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              {!selected ? (
                <div className="md:col-span-2 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <CustomerIdPrefixPicker
                      value={form.customerIdPrefix}
                      onChange={(value) => handleChange('customerIdPrefix', value)}
                      prefixes={customerPrefixes}
                      newPrefix={newCustomerPrefix}
                      onNewPrefixChange={setNewCustomerPrefix}
                      onAddPrefix={registerCustomerPrefix}
                      prefixSaving={prefixSaving}
                      prefixError={prefixError}
                    />
                    <Field label="Customer ID Suffix (Letters / Numbers)" required>
                      <input
                        className={input}
                        type="text"
                        inputMode="text"
                        pattern="[A-Z0-9]{1,12}"
                        maxLength={12}
                        value={form.customerIdNumber}
                        onChange={(event) => handleChange(
                          'customerIdNumber',
                          event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)
                        )}
                        placeholder="e.g. 0001 or AB12"
                        autoComplete="off"
                        required
                      />
                    </Field>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-blue-800">
                    {t("Customer ID:")} {form.customerIdNumber
                      ? `${form.customerIdPrefix}${form.customerIdNumber}`
                      : t("Enter letters or numbers")}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t("Manual ID only. Leading zeros are preserved; no automatic numbering.")}
                  </p>
                </div>
              ) : (
                <div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="text-sm font-semibold text-slate-700">
                    {t("Current Customer ID:")} {selected.customerId || selected.customerCode || '-'}
                  </div>
                  <label className="mt-3 flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.changeCustomerId)}
                      onChange={(event) => handleChange('changeCustomerId', event.target.checked)}
                    />
                    {t("Change this existing Customer ID (registered prefix + letters/numbers)")}
                  </label>
                  {form.changeCustomerId && (
                    <div className="mt-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <CustomerIdPrefixPicker
                          value={form.customerIdPrefix}
                          onChange={(value) => handleChange('customerIdPrefix', value)}
                          prefixes={customerPrefixes}
                          newPrefix={newCustomerPrefix}
                          onNewPrefixChange={setNewCustomerPrefix}
                          onAddPrefix={registerCustomerPrefix}
                          prefixSaving={prefixSaving}
                          prefixError={prefixError}
                        />
                        <Field label="Customer ID Suffix (Letters / Numbers)" required>
                          <input
                            className={input}
                            type="text"
                            inputMode="text"
                            pattern="[A-Z0-9]{1,12}"
                            maxLength={12}
                            value={form.customerIdNumber}
                            onChange={(event) => handleChange(
                              'customerIdNumber',
                              event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12)
                            )}
                            placeholder="e.g. 2078 or AB12"
                            required
                          />
                        </Field>
                      </div>
                      <p className="mt-3 text-sm font-semibold text-blue-800">
                        {t("New Customer ID:")} {form.customerIdNumber
                          ? `${form.customerIdPrefix}${form.customerIdNumber}`
                          : t("Enter letters or numbers")}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        If shipments or finance records use the old ID, saving the new ID is blocked to protect those records.
                      </p>
                    </div>
                  )}
                  <p className="mt-2 text-xs text-slate-500">
                    {t("Username stays unchanged unless you edit the Username field below.")}
                  </p>
                </div>
              )}

              <Field
                label="Full Name"
                required
              >
                <input
                  className={input}
                  value={form.fullName}
                  onChange={(event) =>
                    handleChange(
                      'fullName',
                      event.target.value
                    )
                  }
                  placeholder={t("Enter full name")}
                />
              </Field>

              <Field
                label={selected ? 'Username' : 'Username (leave blank to use Customer ID)'}
              >
                <input
                  className={input}
                  value={form.username}
                  autoComplete="off"
                  onChange={(event) =>
                    handleChange(
                      'username',
                      event.target.value
                    )
                  }
                  placeholder="e.g. sokha168"
                />
              </Field>

              <div className="md:col-span-2">
                <Field
                  label={selected ? 'New Password (leave blank to keep current)' : 'Password'}
                  required={!selected}
                >
                  <div className="flex gap-2">
                    <input
                      className={input}
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      autoComplete="new-password"
                      onChange={(event) =>
                        handleChange(
                          'password',
                          event.target.value
                        )
                      }
                      placeholder={t("At least 6 characters")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="mt-1 h-10 px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 whitespace-nowrap"
                    >
                      {t(showPassword ? 'Hide' : 'Show')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleChange('password', generatePassword());
                        setShowPassword(true);
                      }}
                      className="mt-1 h-10 px-3 rounded-lg border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 whitespace-nowrap"
                    >
                      {t("Generate")}
                    </button>
                  </div>
                  <span className="mt-1 block text-[11px] text-slate-400">
                    The customer signs in to the app with this Username + Password. The password is stored encrypted and cannot be viewed later, so copy it now.
                  </span>
                </Field>
              </div>

              <Field label="Phone">
                <input
                  className={input}
                  value={form.phone}
                  onChange={(event) =>
                    handleChange(
                      'phone',
                      event.target.value
                    )
                  }
                  placeholder={t("Enter phone number")}
                />
              </Field>

              <Field label="Telegram">
                <input
                  className={input}
                  value={form.telegram}
                  onChange={(event) =>
                    handleChange(
                      'telegram',
                      event.target.value
                    )
                  }
                  placeholder="@username"
                />
              </Field>

              <Field label="Email">
                <input
                  type="email"
                  className={input}
                  value={form.email}
                  onChange={(event) =>
                    handleChange(
                      'email',
                      event.target.value
                    )
                  }
                  placeholder="customer@example.com"
                />
              </Field>

              <Field label="Province">
                <input
                  className={input}
                  value={form.province}
                  onChange={(event) =>
                    handleChange(
                      'province',
                      event.target.value
                    )
                  }
                  placeholder={t("Enter province")}
                />
              </Field>

              <Field label="Customer Group">
                <select
                  className={input}
                  value={
                    form.customerGroup
                  }
                  onChange={(event) =>
                    handleChange(
                      'customerGroup',
                      event.target.value
                    )
                  }
                >
                  <option value="General">
                    {t("General")}
                  </option>

                  <option value="VIP">
                    {t("VIP")}
                  </option>

                  <option value="Business">
                    {t("Business")}
                  </option>

                  <option value="Wholesale">
                    {t("Wholesale")}
                  </option>
                </select>
              </Field>

              <Field
                label={selected ? "Original Sales Owner (locked)" : "Sales Owner"}
                required
              >
                <select
                  className={input}
                  disabled={Boolean(selected)}
                  value={
                    form.salesOwnerId || ''
                  }
                  onChange={(event) =>
                    handleChange(
                      'salesOwnerId',
                      event.target.value
                    )
                  }
                >
                  <option value="">
                    {t("Select Sales Owner")}
                  </option>

                  {salesOwners.map(
                    (sales) => (
                      <option
                        key={sales.id}
                        value={sales.id}
                      >
                        {sales.name}
                      </option>
                    )
                  )}
                </select>

                {salesOwners.length === 0 && (
                  <span className="text-[11px] text-red-600 mt-1 block">
                    {t("No Sales users found in the system.")}
                  </span>
                )}
              </Field>

              <Field label="Status">
                <select
                  className={input}
                  value={form.status}
                  onChange={(event) =>
                    handleChange(
                      'status',
                      event.target.value
                    )
                  }
                >
                  <option value="Active">
                    {t("Active")}
                  </option>

                  <option value="Inactive">
                    {t("Inactive")}
                  </option>
                </select>
              </Field>

              <Field label="Address">
                <input
                  className={input}
                  value={form.address}
                  onChange={(event) =>
                    handleChange(
                      'address',
                      event.target.value
                    )
                  }
                  placeholder={t("Enter address")}
                />
              </Field>

            </div>

            <div className="mt-5">
              <Field label="Notes">
                <textarea
                  className={textarea}
                  value={form.notes}
                  onChange={(event) =>
                    handleChange(
                      'notes',
                      event.target.value
                    )
                  }
                  placeholder={t("Additional notes...")}
                />
              </Field>
            </div>

            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="text-xs font-semibold text-slate-600">
                {t("Created By")}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900">
                {selected?.createdBy?.name || currentUser?.name || t("Current logged-in user")}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {t("Automatically recorded from the logged-in user. This field cannot be edited.")}
              </div>
            </div>

            {errorMessage && (
              <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {t(errorMessage)}
              </div>
            )}

            <div className="flex justify-end gap-3 mt-6 pt-5 border-t border-slate-100">
              <Button
                onClick={closeModal}
                disabled={saving}
              >
                {t("Cancel")}
              </Button>

              <Button
                type="submit"
                variant="primary"
                disabled={saving}
              >
                <Save size={16} />

                {t(saving ? 'Saving...' : selected ? 'Update Customer' : 'Create Customer')}
              </Button>
            </div>

          </form>
        </Modal>
      )}

      {/* View Modal */}
      {modal === 'view' &&
        selected && (
          <Modal
            title={t("Customer Details")}
            onClose={closeModal}
          >
            <div className="p-6">

              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <UserRound size={26} />
                </div>

                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {selected.fullName ||
                      selected.companyName ||
                      t("Unnamed Customer")}
                  </h3>

                  <p className="text-sm text-slate-500">
                    {selected.customerId ||
                      '-'}
                  </p>
                </div>

                <div className="ml-auto">
                  <StatusBadge
                    status={
                      selected.status
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                <Info
                  label="Customer ID"
                  value={
                    (selected.customerCode && selected.customerCode !== selected.customerId ? selected.customerCode + " (Old: " + selected.customerId + ")" : (selected.customerCode || selected.customerId))
                  }
                />

                <Info
                  label="Username"
                  value={
                    selected.username
                  }
                />

                <Info
                  label="Full Name"
                  value={
                    selected.fullName
                  }
                />

                <Info
                  label="Company"
                  value={
                    selected.companyName
                  }
                />

                <Info
                  label="Phone"
                  value={
                    selected.phone
                  }
                />

                <Info
                  label="Telegram"
                  value={
                    selected.telegram
                  }
                />

                <Info
                  label="Email"
                  value={
                    selected.email
                  }
                />

                <Info
                  label="Province"
                  value={
                    selected.province
                  }
                />

                <Info
                  label="Customer Group"
                  value={
                    selected.customerGroup
                  }
                />

                <Info
                  label="Sales Owner"
                  value={
                    getSalesOwnerName(
                      selected
                    )
                  }
                />

                <Info
                  label="Registration Date"
                  value={
                    selected.registrationDate
                  }
                />

                <Info
                  label="Status"
                  value={
                    selected.status
                  }
                />

              </div>

              <div className="mt-4">
                <Info
                  label="Address"
                  value={
                    selected.address
                  }
                />
              </div>

              <div className="mt-4">
                <Info
                  label="Notes"
                  value={
                    selected.notes
                  }
                />
              </div>

              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="text-xs font-semibold text-slate-600">
                  {t("Customer Ownership")}
                </div>
                <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Info
                    label="Created By"
                    value={selected.createdBy?.name || t("Not available")}
                  />
                  <Info
                    label="Original Sales Owner (locked)"
                    value={getSalesOwnerName(selected)}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Updating customer details does not transfer Sales ownership.
                  For existing customers, historical original ownership has
                  not been independently verified.
                </p>
              </div>

              <section className="mt-5 rounded-lg border border-slate-200 p-4">
                <h4 className="font-semibold text-slate-900">
                  {t("Customer Edit History")}
                </h4>
                <p className="mt-1 text-xs text-slate-500">
                  {t("Recent recorded changes. Private field values are not shown.")}
                </p>

                {customerHistoryLoading ? (
                  <p className="mt-3 text-sm text-slate-500">{t("Loading history...")}</p>
                ) : customerHistoryError ? (
                  <p className="mt-3 text-sm text-red-600">
                    {t(customerHistoryError)}
                  </p>
                ) : customerEditHistory.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    {t("No detailed edit history recorded yet.")}
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {customerEditHistory.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-3"
                      >
                        <div className="flex flex-wrap justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-800">
                            {entry.user_name || t("System")}
                          </span>
                          <span className="text-xs text-slate-500">
                            {entry.created_at
                              ? new Intl.DateTimeFormat('en-GB', {
                                  timeZone: 'Asia/Phnom_Penh',
                                  year: 'numeric',
                                  month: 'short',
                                  day: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                }).format(new Date(entry.created_at))
                              : t("Date unavailable")}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {(entry.changed_fields || []).map((field) => (
                            <span
                              key={field}
                              className="rounded bg-white px-2 py-1 text-xs text-slate-600 border border-slate-200"
                            >
                              {field.replaceAll('_', ' ')}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <div className="flex justify-end gap-3 mt-6 pt-5 border-t border-slate-100">
                <Button
                  onClick={() =>
                    openEdit(selected)
                  }
                >
                  <Pencil size={15} />
                  {t("Edit")}
                </Button>

                <Button
                  variant="primary"
                  onClick={closeModal}
                >
                  {t("Close")}
                </Button>
              </div>

            </div>
          </Modal>
        )}

    </div>
  );
}

function Info({
  label,
  value,
}) {
  const { t } = useLanguage();
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {t(label)}
      </p>

      <p className="text-sm font-medium text-slate-700 mt-1 break-words">
        {value || '-'}
      </p>
    </div>
  );
}
