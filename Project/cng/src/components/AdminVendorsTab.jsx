import React, { useMemo, useState } from "react";
import {
  Store,
  Search,
  Plus,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  X,
  Save,
  CheckCircle2,
  XCircle,
  Mail,
  Phone,
  KeyRound,
  Building2,
  UserCircle2,
} from "lucide-react";
import { useApp } from "../context/AppContext";

export default function AdminVendorsTab() {
  const {
    vendors,
    adminAddVendor,
    adminUpdateVendor,
    adminToggleVendorStatus,
    adminDeleteVendor,
  } = useApp();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [companyFilter, setCompanyFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest"); // newest | oldest | name | username
  const [visiblePasswords, setVisiblePasswords] = useState({});

  const [viewingVendor, setViewingVendor] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    phone: "",
    company: "",
    password: "",
    status: "Active",
  });
  const [formErr, setFormErr] = useState("");

  const companyOptions = useMemo(() => {
    const set = new Set();
    vendors.forEach((v) => {
      if (v.company && v.company.trim()) set.add(v.company.trim());
    });
    return ["All", ...Array.from(set).sort()];
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = vendors.filter((v) => {
      const st = v.status === "Inactive" ? "Inactive" : "Active";
      if (statusFilter !== "All" && st !== statusFilter) return false;
      if (companyFilter !== "All" && (v.company || "").trim() !== companyFilter) {
        return false;
      }
      if (!q) return true;
      return `${v.name} ${v.username} ${v.email || ""} ${v.phone || ""} ${v.company || ""}`
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortBy === "name") return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "username") return (a.username || "").localeCompare(b.username || "");
      if (sortBy === "oldest") return new Date(a.createdAt) - new Date(b.createdAt);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [vendors, search, statusFilter, companyFilter, sortBy]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== "All" ||
    companyFilter !== "All" ||
    sortBy !== "newest";

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
    setCompanyFilter("All");
    setSortBy("newest");
  }

  function togglePass(id) {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function openAdd() {
    setEditingId(null);
    setForm({
      name: "",
      username: "",
      email: "",
      phone: "",
      company: "",
      password: "",
      status: "Active",
    });
    setFormErr("");
    setModalOpen(true);
  }

  function openEdit(v) {
    setEditingId(v.id);
    setForm({
      name: v.name || "",
      username: v.username || "",
      email: v.email || "",
      phone: v.phone || "",
      company: v.company || "",
      password: v.password || "",
      status: v.status === "Inactive" ? "Inactive" : "Active",
    });
    setFormErr("");
    setModalOpen(true);
  }

  function handleSave(e) {
    e.preventDefault();
    setFormErr("");
    if (editingId) {
      const res = adminUpdateVendor(editingId, form);
      if (!res.ok) {
        setFormErr(res.error);
        return;
      }
    } else {
      const res = adminAddVendor(form);
      if (!res.ok) {
        setFormErr(res.error);
        return;
      }
    }
    setModalOpen(false);
  }

  function handleDelete(v) {
    if (window.confirm(`Delete vendor "${v.name}" (@${v.username}) permanently?`)) {
      adminDeleteVendor(v.id);
      if (viewingVendor?.id === v.id) setViewingVendor(null);
    }
  }

  return (
    <section className="card">
      <div
        className="card-header"
        style={{ flexWrap: "wrap", gap: 10, marginBottom: 14 }}
      >
        <h2 className="card-title">
          <Store size={19} color="#0b6e4f" />
          <span>Vendors Management ({filteredVendors.length})</span>
        </h2>
        <button
          type="button"
          className="btn-sm btn-sm-primary"
          style={{ padding: "8px 14px" }}
          onClick={openAdd}
        >
          <Plus size={14} /> Add Vendor
        </button>
      </div>

      {/* Filters */}
      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          marginBottom: 14,
          alignItems: "center",
        }}
      >
        <div style={{ position: "relative", flex: "1 1 240px" }}>
          <Search
            size={15}
            color="#64748b"
            style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)" }}
          />
          <input
            type="text"
            className="input"
            style={{ paddingLeft: 34 }}
            placeholder="Search vendor name, username, company, mobile…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-pills">
          {["All", "Active", "Inactive"].map((st) => (
            <button
              key={st}
              type="button"
              className={`pill ${statusFilter === st ? "active" : ""}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
        <select
          className="select"
          style={{ width: "auto", minWidth: 160 }}
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          aria-label="Filter by company"
        >
          {companyOptions.map((c) => (
            <option key={c} value={c}>
              {c === "All" ? "All Companies" : c}
            </option>
          ))}
        </select>
        <select
          className="select"
          style={{ width: "auto", minWidth: 145 }}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort vendors"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="name">Name A–Z</option>
          <option value="username">Username A–Z</option>
        </select>
        {hasActiveFilters && (
          <button type="button" className="btn-sm" onClick={clearFilters}>
            <X size={13} /> Clear
          </button>
        )}
      </div>

      {filteredVendors.length === 0 ? (
        <div className="empty-state">
          No vendors added yet. Click <strong>Add Vendor</strong> to add vendor details.
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="txn-table">
            <thead>
              <tr>
                <th>Vendor Name</th>
                <th>Username</th>
                <th>Company / Station</th>
                <th>Mobile / Email</th>
                <th>Password</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredVendors.map((v) => {
                const isActive = v.status !== "Inactive";
                const showPwd = Boolean(visiblePasswords[v.id]);
                return (
                  <tr key={v.id}>
                    <td>
                      <strong>{v.name}</strong>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        {new Date(v.createdAt).toLocaleDateString("en-IN")}
                      </div>
                    </td>
                    <td>
                      <code style={{ fontSize: 12.5, background: "#ecfdf5", color: "#047857", padding: "2px 7px", borderRadius: 6 }}>
                        @{v.username}
                      </code>
                    </td>
                    <td>{v.company || "—"}</td>
                    <td>
                      <div>{v.phone ? `+91 ${v.phone}` : "—"}</div>
                      <div style={{ fontSize: 11.5, color: "#64748b" }}>{v.email || ""}</div>
                    </td>
                    <td>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <code style={{ fontSize: 12, background: "#f1f5f9", padding: "2px 6px", borderRadius: 6 }}>
                          {showPwd ? v.password || "—" : "••••••••"}
                        </code>
                        {v.password && (
                          <button
                            type="button"
                            onClick={() => togglePass(v.id)}
                            title={showPwd ? "Hide password" : "Show password"}
                            style={{ border: "none", background: "none", cursor: "pointer", color: "#475569", padding: 2 }}
                          >
                            {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        )}
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => adminToggleVendorStatus(v.id)}
                        className={`badge ${isActive ? "badge-green" : "badge-red"}`}
                        style={{ border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                        title="Click to toggle Active / Inactive"
                      >
                        {isActive ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                        {isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "nowrap" }}>
                        <button
                          type="button"
                          className="btn-sm"
                          title="View Vendor"
                          onClick={() => setViewingVendor(v)}
                        >
                          <Eye size={13} /> View
                        </button>
                        <button
                          type="button"
                          className="btn-sm"
                          title="Edit Vendor"
                          onClick={() => openEdit(v)}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn-sm"
                          title="Delete Vendor"
                          style={{ color: "#b91c1c", borderColor: "#fecaca", background: "#fef2f2" }}
                          onClick={() => handleDelete(v)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW VENDOR MODAL */}
      {viewingVendor && (
        <div className="modal-backdrop" onClick={() => setViewingVendor(null)}>
          <div
            className="modal-card"
            style={{ maxWidth: 480, width: "100%", padding: 22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18 }}>{viewingVendor.name}</h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>ID: {viewingVendor.id}</span>
              </div>
              <button type="button" className="btn-sm" onClick={() => setViewingVendor(null)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                  <UserCircle2 size={12} /> Username
                </div>
                <strong style={{ fontSize: 13 }}>@{viewingVendor.username}</strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                  <Building2 size={12} /> Company / Station
                </div>
                <strong style={{ fontSize: 13 }}>{viewingVendor.company || "—"}</strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                  <Mail size={12} /> Email
                </div>
                <strong style={{ fontSize: 13, wordBreak: "break-all" }}>
                  {viewingVendor.email || "—"}
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                  <Phone size={12} /> Mobile
                </div>
                <strong style={{ fontSize: 13 }}>
                  {viewingVendor.phone ? `+91 ${viewingVendor.phone}` : "—"}
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                  <KeyRound size={12} /> Password
                </div>
                <strong style={{ fontSize: 13 }}>{viewingVendor.password || "—"}</strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b" }}>Status</div>
                <span className={`badge ${viewingVendor.status !== "Inactive" ? "badge-green" : "badge-red"}`}>
                  {viewingVendor.status !== "Inactive" ? "Active" : "Inactive"}
                </span>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <button
                type="button"
                className="btn-sm btn-sm-primary"
                onClick={() => {
                  const v = viewingVendor;
                  setViewingVendor(null);
                  openEdit(v);
                }}
              >
                <Pencil size={13} /> Edit Vendor
              </button>
              <button type="button" className="btn-sm" onClick={() => setViewingVendor(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT VENDOR MODAL */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: 480, width: "100%", padding: 22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>
                {editingId ? "Edit Vendor Details" : "Add New Vendor"}
              </h3>
              <button type="button" className="btn-sm" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="two-col">
                <div className="field">
                  <label>Vendor Name *</label>
                  <input
                    className="input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Suresh Kumar"
                  />
                </div>
                <div className="field">
                  <label>Username *</label>
                  <input
                    className="input"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="e.g. suresh_cng"
                  />
                </div>
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Company / Station</label>
                  <input
                    className="input"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="e.g. Torrent Gas Anna Nagar"
                  />
                </div>
                <div className="field">
                  <label>Mobile (+91)</label>
                  <input
                    className="input"
                    maxLength={10}
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value.replace(/\D/g, "") })
                    }
                    placeholder="9876543210"
                  />
                </div>
              </div>

              <div className="field">
                <label>Email Address</label>
                <input
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="vendor@example.com"
                />
              </div>

              <div className="two-col">
                <div className="field">
                  <label>Password</label>
                  <input
                    type="text"
                    className="input"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Vendor password"
                  />
                </div>
                <div className="field">
                  <label>Status</label>
                  <select
                    className="select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {formErr && <div className="error-banner">{formErr}</div>}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10 }}>
                <button type="button" className="btn-sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-sm btn-sm-primary" style={{ padding: "8px 16px" }}>
                  <Save size={14} /> {editingId ? "Save Changes" : "Create Vendor"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
