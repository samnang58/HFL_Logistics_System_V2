import React, { useEffect, useState } from "react";
import {
  Pencil,
  Plus,
  Warehouse,
  Phone,
  MapPin,
  Globe2,
  Save,
  X,
  RefreshCw,
} from "lucide-react";

import {
  listAllWarehouses,
  createWarehouse,
  updateWarehouse,
} from "../services/warehouseApi.js";

const emptyForm = {
  code: "",
  name: "",
  country: "China",
  shipping_mode: "LAND",
  address: "",
  contact_name: "",
  phone: "",
  receiving_requirement: "",
  status: "active",
};

export default function WarehouseManagement() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await listAllWarehouses();
      setWarehouses(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e?.message || "Failed to load warehouses.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setForm({ ...emptyForm });
    setFormError("");
    setModal("add");
  };

  const openEdit = (warehouse) => {
    setForm({
      id: warehouse.id,
      code: warehouse.code || "",
      name: warehouse.name || "",
      country: warehouse.country || "",
      shipping_mode: warehouse.shipping_mode || "LAND",
      address: warehouse.address || "",
      contact_name: warehouse.contact_name || "",
      phone: warehouse.phone || "",
      receiving_requirement: warehouse.receiving_requirement || "",
      status: warehouse.status || "active",
    });

    setModal("edit");
    setFormError("");
  };

  const closeModal = () => {
    if (saving) return;
    setModal(null);
    setForm({ ...emptyForm });
    setFormError("");
  };

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const save = async (event) => {
    event.preventDefault();
    if (saving) return;
    setFormError("");
    if (!form.name.trim() || !form.country.trim() || (modal === "add" && !form.code.trim())) {
      setFormError("Warehouse code, name and country are required.");
      return;
    }
    if (modal === "edit" && !form.id) {
      setFormError("Warehouse record is required.");
      return;
    }
    const payload = {
      name: form.name.trim(),
      country: form.country.trim(),
      shipping_mode: form.shipping_mode,
      address: form.address.trim() || null,
      contact_name: form.contact_name.trim() || null,
      phone: form.phone.trim() || null,
      receiving_requirement: form.receiving_requirement.trim() || null,
      status: form.status,
    };
    setSaving(true);
    try {
      if (modal === "add") {
        await createWarehouse({ ...payload, code: form.code.trim() });
      } else {
        await updateWarehouse(form.id, payload);
      }
      setModal(null);
      setForm({ ...emptyForm });
      await load();
    } catch (e) {
      if (e?.status === 403) {
        setFormError("You do not have permission to manage warehouses.");
      } else if (e?.status === 422) {
        const messages = Object.values(e.errors || {}).flat().filter(v => typeof v === "string");
        setFormError(messages.join(" ") || "Please check the warehouse fields.");
      } else {
        setFormError("Unable to confirm save. Check the warehouse list before retrying.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center">
            <Warehouse size={26} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Warehouse Management
            </h1>

            <p className="text-sm text-slate-500">
              Manage warehouse addresses, phone numbers and receiving
              information.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={openAdd} disabled={saving}
            className="h-10 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold flex items-center gap-2 hover:bg-blue-700 disabled:opacity-60">
            <Plus size={16} /> Add Warehouse
          </button>
          <button
            onClick={load}
            className="h-10 px-4 rounded-lg border border-slate-200 bg-white text-sm font-semibold flex items-center gap-2 hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
          {error}
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-sm text-slate-500">
            Total Warehouses
          </div>

          <div className="text-2xl font-bold text-slate-900 mt-1">
            {warehouses.length}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-sm text-slate-500">
            Active Warehouses
          </div>

          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {
              warehouses.filter(
                (w) =>
                  String(w.status).toLowerCase() === "active"
              ).length
            }
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-sm text-slate-500">
            Inactive Warehouses
          </div>

          <div className="text-2xl font-bold text-red-500 mt-1">
            {
              warehouses.filter(
                (w) =>
                  String(w.status).toLowerCase() !== "active"
              ).length
            }
          </div>
        </div>
      </div>

      {/* Warehouse List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-800">
            Warehouse List
          </h2>

          <p className="text-xs text-slate-400 mt-1">
            Data is loaded from Laravel API and MySQL.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            Loading warehouses...
          </div>
        ) : warehouses.length === 0 ? (
          <div className="p-10 text-center text-slate-400">
            <p>No warehouses found.</p>
            {!error && <button type="button" onClick={openAdd} className="mt-3 text-blue-600 font-semibold hover:underline">Add your first warehouse</button>}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {warehouses.map((warehouse) => (
              <div
                key={warehouse.id}
                className="p-5 hover:bg-slate-50"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="flex gap-4">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Warehouse size={22} />
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-slate-900">
                          {warehouse.name}
                        </h3>

                        <span className="px-2 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold">
                          {warehouse.code}
                        </span>

                        <span
                          className={
                            String(warehouse.status).toLowerCase() ===
                            "active"
                              ? "px-2 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold"
                              : "px-2 py-1 rounded-full bg-red-50 text-red-600 text-xs font-semibold"
                          }
                        >
                          {warehouse.status}
                        </span>
                      </div>

                      <div className="mt-3 space-y-2 text-sm text-slate-600">
                        <div className="flex gap-2">
                          <Globe2
                            size={16}
                            className="text-blue-600 mt-0.5 shrink-0"
                          />
                          <span>{warehouse.country}</span>
                        </div>

                        <div className="flex gap-2">
                          <MapPin
                            size={16}
                            className="text-blue-600 mt-0.5 shrink-0"
                          />
                          <span>
                            {warehouse.address || "No address"}
                          </span>
                        </div>

                        <div className="text-sm">Shipping Mode: {warehouse.shipping_mode || "—"}</div>
                        {warehouse.contact_name && <div className="text-sm">Contact: {warehouse.contact_name}</div>}
                        <div className="flex gap-2">
                          <Phone
                            size={16}
                            className="text-blue-600 mt-0.5 shrink-0"
                          />
                          <span>
                            {warehouse.phone || "No phone"}
                          </span>
                        </div>
                      </div>

                      {warehouse.receiving_requirement && (
                        <div className="mt-3 bg-amber-50 border border-amber-100 rounded-lg p-3 text-sm text-amber-800">
                          <b>Receiving Requirement:</b>{" "}
                          {warehouse.receiving_requirement}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 lg:shrink-0">
                    <button
                      onClick={() => openEdit(warehouse)}
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-sm font-semibold flex items-center gap-2 hover:bg-slate-50"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="warehouse-modal-title" className="bg-white rounded-2xl w-full max-w-2xl shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b flex items-center justify-between">
              <div>
                <h3 id="warehouse-modal-title" className="font-bold text-lg">
                  {modal === "add" ? "Add Warehouse" : "Edit Warehouse Location"}
                </h3>

                <p className="text-xs text-slate-400 mt-1">
                  {modal === "add" ? "Create a warehouse location." : "Update location details. The existing warehouse code is preserved."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close"
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 grid gap-4">
              {formError && <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">{formError}</div>}
              <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium">Warehouse Code *
                  <input required={modal === "add"} maxLength={100} readOnly={modal === "edit"}
                    className="mt-1 w-full h-11 border border-slate-200 rounded-lg px-3 read-only:bg-slate-100"
                    value={form.code} onChange={e => updateField("code", e.target.value)} placeholder="e.g. CN-GZ-LAND" />
                </label>
                <label className="text-sm font-medium">Warehouse Name *
                  <input required maxLength={255} className="mt-1 w-full h-11 border border-slate-200 rounded-lg px-3"
                    value={form.name} onChange={e => updateField("name", e.target.value)} placeholder="Warehouse name" />
                </label>
                <label className="text-sm font-medium">Country *
                  <input required maxLength={100} className="mt-1 w-full h-11 border border-slate-200 rounded-lg px-3"
                    value={form.country} onChange={e => updateField("country", e.target.value)} />
                </label>
                <label className="text-sm font-medium">Shipping Mode *
                  <select className="mt-1 w-full h-11 border border-slate-200 rounded-lg px-3" value={form.shipping_mode} onChange={e => updateField("shipping_mode", e.target.value)}>
                    <option value="LAND">Land / 陆运</option><option value="SEA">Sea / 海运</option><option value="AIR">Air / 空运</option>
                  </select>
                </label>
                <label className="text-sm font-medium sm:col-span-2">Warehouse Address / 仓库地址
                  <textarea className="mt-1 w-full min-h-28 border border-slate-200 rounded-lg px-3 py-2" value={form.address} onChange={e => updateField("address", e.target.value)} placeholder="Warehouse address" />
                </label>
                <label className="text-sm font-medium">Contact Name / 收货人
                  <input maxLength={255} className="mt-1 w-full h-11 border border-slate-200 rounded-lg px-3" value={form.contact_name} onChange={e => updateField("contact_name", e.target.value)} />
                </label>
                <label className="text-sm font-medium">Warehouse Phone / 电话
                  <input type="tel" maxLength={100} className="mt-1 w-full h-11 border border-slate-200 rounded-lg px-3" value={form.phone} onChange={e => updateField("phone", e.target.value)} />
                </label>
                <label className="text-sm font-medium sm:col-span-2">Receiving Requirement / 收货要求
                  <textarea className="mt-1 w-full min-h-24 border border-slate-200 rounded-lg px-3 py-2" value={form.receiving_requirement} onChange={e => updateField("receiving_requirement", e.target.value)} />
                </label>
                <label className="text-sm font-medium">Status
                  <select className="mt-1 w-full h-11 border border-slate-200 rounded-lg px-3" value={form.status} onChange={e => updateField("status", e.target.value)}>
                    <option value="active">Active</option><option value="inactive">Inactive</option>
                  </select>
                </label>
              </fieldset>
            </div>

            <div className="p-5 border-t flex justify-end gap-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="h-10 px-4 rounded-lg border border-slate-200 bg-white text-sm font-semibold"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="h-10 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
              >
                <Save size={16} />
                {saving ? "Saving..." : modal === "add" ? "Save Warehouse" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
