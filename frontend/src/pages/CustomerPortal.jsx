import React, { useEffect, useState } from 'react';
import {
  LogIn,
  LogOut,
  Package,
  Truck,
  Wallet,
  UserRound,
  Bell,
  LifeBuoy,
} from 'lucide-react';

import { API_URL } from '../api/apiClient.js';
import {
  createCustomerPortalAuth,
} from '../services/customerPortalAuth.mjs';

const auth = createCustomerPortalAuth({
  apiUrl: API_URL,
  storage: window.sessionStorage,
});

const Card = ({ children, className = '' }) => (
  <div className={`bg-white border border-slate-200 rounded-xl p-4 shadow-sm ${className}`}>
    {children}
  </div>
);

function errorMessage(error) {
  if (error?.status === 401) {
    return 'Invalid credentials or expired customer session.';
  }

  if (error?.status === 403) {
    return 'Customer access is not permitted.';
  }

  if (error?.status === 422) {
    return 'Please check your login information.';
  }

  if (error?.status === 429) {
    return 'Too many requests. Please try again later.';
  }

  return 'Customer service is unavailable. Please try again.';
}

export default function CustomerPortal() {
  const [customer, setCustomer] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const account = await auth.me();

        if (active) {
          setCustomer(account);
        }
      } catch (err) {
        if (active) {
          setCustomer(null);
          setError(errorMessage(err));
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(event) {
    event.preventDefault();

    if (busy || checking) return;

    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const account = await auth.login(username, password);
      setCustomer(account);
    } catch (err) {
      setCustomer(null);
      setError(errorMessage(err));
    } finally {
      setPassword('');
      setBusy(false);
    }
  }

  async function handleLogout() {
    if (busy) return;

    setBusy(true);
    setError('');
    setCustomer(null);
    setPassword('');
    setUsername('');

    try {
      await auth.logout();
    } catch {
      setError(
        'Signed out locally, but server token revocation could not be confirmed.'
      );
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return (
      <div className="min-h-[620px] flex items-center justify-center">
        <p role="status" className="text-slate-500">
          Checking customer session...
        </p>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-[620px] flex items-center justify-center">
        <Card className="w-full max-w-md p-7">
          <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto">
            <LogIn size={28} />
          </div>

          <h1 className="text-2xl font-bold text-center mt-4">
            HFL Customer Portal
          </h1>

          <p className="text-sm text-slate-500 text-center mt-1">
            Login with your HFL username and password.
          </p>

          {error && (
            <div role="alert" className="mt-4 bg-red-50 text-red-600 border border-red-100 rounded-lg p-3 text-sm">
              {error}
            </div>
          )}

          <form
            className="mt-5 space-y-4"
            onSubmit={handleLogin}
          >
            <label className="block text-sm font-semibold">
              Username
              <input
                className="mt-1 w-full h-11 border rounded-lg px-3"
                value={username}
                onChange={event => setUsername(event.target.value)}
                autoComplete="username"
                placeholder="Enter your HFL username"
                required
                disabled={busy}
              />
            </label>

            <label className="block text-sm font-semibold">
              Password
              <input
                type="password"
                className="mt-1 w-full h-11 border rounded-lg px-3"
                value={password}
                onChange={event => setPassword(event.target.value)}
                autoComplete="current-password"
                required
                disabled={busy}
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-semibold inline-flex items-center justify-center gap-2"
            >
              <LogIn size={17} />
              {busy ? 'Please wait...' : 'Login'}
            </button>
          </form>

          <p className="text-xs text-slate-400 mt-4 text-center">
            Use your registered HFL customer account.
          </p>
        </Card>
      </div>
    );
  }

  const displayName =
    customer.full_name ||
    customer.company_name ||
    customer.username ||
    'Customer';

  const stats = [
    ['Total Packages', Package, 'bg-blue-50 text-blue-600'],
    ['Total CBM', Truck, 'bg-purple-50 text-purple-600'],
    ['Total Paid', Wallet, 'bg-emerald-50 text-emerald-600'],
    ['Outstanding', Wallet, 'bg-orange-50 text-orange-600'],
  ];

  const menu = [
    [Package, 'My Packages'],
    [Truck, 'Tracking'],
    [Package, 'Shipments'],
    [Wallet, 'Bills / Invoices'],
    [Wallet, 'Payments'],
    [UserRound, 'Profile'],
    [LifeBuoy, 'Support'],
    [Bell, 'Notifications'],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Customer Portal
          </h1>
          <p className="text-sm text-slate-500">
            Welcome, {displayName}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={busy}
          className="h-10 px-4 border rounded-lg text-sm font-semibold inline-flex items-center gap-2"
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {stats.map(([title, Icon, style]) => (
          <Card key={title}>
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${style}`}>
                <Icon size={23} />
              </div>
              <div>
                <div className="text-sm text-slate-500">
                  {title}
                </div>
                <div className="text-xl font-bold text-slate-900">
                  —
                </div>
                <div className="text-xs text-slate-400">
                  Not connected yet
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <h3 className="font-bold">My Account</h3>

          <div className="grid md:grid-cols-2 gap-4 mt-4 text-sm">
            <p><b>Customer ID:</b> {customer.customer_id || '—'}</p>
            <p><b>Username:</b> {customer.username || '—'}</p>
            <p><b>Full Name:</b> {customer.full_name || '—'}</p>
            <p><b>Company:</b> {customer.company_name || '—'}</p>
            <p><b>Phone:</b> {customer.phone || '—'}</p>
            <p><b>Email:</b> {customer.email || '—'}</p>
          </div>
        </Card>

        <Card>
          <h3 className="font-bold">Portal Menu</h3>

          <p className="text-xs text-slate-500 mt-2">
            These features require verified API integration.
          </p>

          <div className="mt-3 space-y-2">
            {menu.map(([Icon, label]) => (
              <button
                key={label}
                type="button"
                disabled
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-left opacity-50 cursor-not-allowed"
              >
                <Icon size={17} className="text-blue-600" />
                {label}
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
