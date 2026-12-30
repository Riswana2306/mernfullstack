import React, { useMemo, useState } from "react";
import {
  Users,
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
  Car,
  KeyRound,
  Calendar,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { formatINR } from "../utils/helpers";

export default function AdminUsersTab() {
  const {
    users,
    bookings,
    adminAddUser,
    adminUpdateUser,
    adminToggleUserStatus,
    adminDeleteUser,
  } = useApp();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [vehicleFilter, setVehicleFilter] = useState("All"); // All | With | Without
  const [sortBy, setSortBy] = useState("newest"); // newest | oldest | name
  const [visiblePasswords, setVisiblePasswords] = useState({});

  // View Modal
  const [viewingUser, setViewingUser] = useState(null);

  // Add / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    vehicleNumber: "",
    password: "",
    status: "Active",
  });
  const [formErr, setFormErr] = useState("");

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.filter((u) => {
      const st = u.status === "Inactive" ? "Inactive" : "Active";
      if (statusFilter !== "All" && st !== statusFilter) return false;
      const hasVehicle = Boolean(u.vehicleNumber && u.vehicleNumber.trim());
      if (vehicleFilter === "With" && !hasVehicle) return false;
      if (vehicleFilter === "Without" && hasVehicle) return false;
      if (!q) return true;
      return `${u.name} ${u.email} ${u.phone} ${u.vehicleNumber || ""}`
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortBy === "name") return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "oldest") return new Date(a.createdAt) - new Date(b.createdAt);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [users, search, statusFilter, vehicleFilter, sortBy]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== "All" ||
    vehicleFilter !== "All" ||
    sortBy !== "newest";

  function clearFilters() {
    setSearch("");
    setStatusFilter("All");
    setVehicleFilter("All");
    setSortBy("newest");
  }

  function togglePass(id) {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function openAdd() {
    setEditingId(null);
    setForm({
      name: "",
      email: "",
      phone: "",
      vehicleNumber: "",
      password: "",
      status: "Active",
    });
    setFormErr("");
    setModalOpen(true);
  }

  function openEdit(u) {
    setEditingId(u.id);
    setForm({
      name: u.name || "",
      email: u.email || "",
      phone: u.phone || "",
      vehicleNumber: u.vehicleNumber || "",
      password: u.password || "",
      status: u.status === "Inactive" ? "Inactive" : "Active",
    });
    setFormErr("");
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormErr("");
    if (editingId) {
      const res = await adminUpdateUser(editingId, form);
      if (!res.ok) {
        setFormErr(res.error);
        return;
      }
    } else {
      const res = await adminAddUser(form);
      if (!res.ok) {
        setFormErr(res.error);
        return;
      }
    }
    setModalOpen(false);
  }

  function handleDelete(u) {
    if (window.confirm(`Delete user "${u.name}" (${u.email}) permanently?`)) {
      adminDeleteUser(u.id);
      if (viewingUser?.id === u.id) setViewingUser(null);
    }
  }

  const viewingBookings = useMemo(() => {
    if (!viewingUser) return [];
    const em = (viewingUser.email || "").toLowerCase();
    const ph = (viewingUser.phone || "").replace(/\D/g, "");
    return bookings.filter(
      (b) =>
        (em && (b.email || "").toLowerCase() === em) ||
        (ph && (b.phone || "").replace(/\D/g, "") === ph)
    );
  }, [viewingUser, bookings]);

  return (
    <section className="card">
      <div
        className="card-header"
        style={{ flexWrap: "wrap", gap: 10, marginBottom: 14 }}
      >
        <h2 className="card-title">
          <Users size={19} color="#0b6e4f" />
          <span>Users Management ({filteredUsers.length})</span>
        </h2>
        <button
          type="button"
          className="btn-sm btn-sm-primary"
          style={{ padding: "8px 14px" }}
          onClick={openAdd}
        >
          <Plus size={14} /> Add User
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
            placeholder="Search name, email, mobile, vehicle…"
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
          style={{ width: "auto", minWidth: 145 }}
          value={vehicleFilter}
          onChange={(e) => setVehicleFilter(e.target.value)}
          aria-label="Filter by vehicle"
        >
          <option value="All">All Vehicles</option>
          <option value="With">With Vehicle</option>
          <option value="Without">No Vehicle</option>
        </select>
        <select
          className="select"
          style={{ width: "auto", minWidth: 135 }}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort users"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
          <option value="name">Name A–Z</option>
        </select>
        {hasActiveFilters && (
          <button type="button" className="btn-sm" onClick={clearFilters}>
            <X size={13} /> Clear
          </button>
        )}
      </div>

      {filteredUsers.length === 0 ? (
        <div className="empty-state">
          No users found. Click <strong>Add User</strong> to create one.
        </div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="txn-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Password</th>
                <th>Mobile</th>
                <th>Vehicle</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => {
                const isActive = u.status !== "Inactive";
                const showPwd = Boolean(visiblePasswords[u.id]);
                return (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.name}</strong>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        {new Date(u.createdAt).toLocaleDateString("en-IN")}
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <code style={{ fontSize: 12, background: "#f1f5f9", padding: "2px 6px", borderRadius: 6 }}>
                          {showPwd ? u.password || "Hashed (Edit to set)" : "••••••••"}
                        </code>
                        <button
                          type="button"
                          onClick={() => togglePass(u.id)}
                          title={showPwd ? "Hide password" : "Show password"}
                          style={{ border: "none", background: "none", cursor: "pointer", color: "#475569", padding: 2 }}
                        >
                          {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </td>
                    <td>{u.phone ? `+91 ${u.phone}` : "—"}</td>
                    <td>{u.vehicleNumber || "—"}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => adminToggleUserStatus(u.id)}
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
                          title="View User"
                          onClick={() => setViewingUser(u)}
                        >
                          <Eye size={13} /> View
                        </button>
                        <button
                          type="button"
                          className="btn-sm"
                          title="Edit User"
                          onClick={() => openEdit(u)}
                        >
                          <Pencil size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn-sm"
                          title="Delete User"
                          style={{ color: "#b91c1c", borderColor: "#fecaca", background: "#fef2f2" }}
                          onClick={() => handleDelete(u)}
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

      {/* VIEW USER MODAL */}
      {viewingUser && (
        <div className="modal-backdrop" onClick={() => setViewingUser(null)}>
          <div
            className="modal-card"
            style={{ maxWidth: 540, width: "100%", padding: 22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18 }}>{viewingUser.name}</h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>ID: {viewingUser.id}</span>
              </div>
              <button type="button" className="btn-sm" onClick={() => setViewingUser(null)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                  <Mail size={12} /> Email
                </div>
                <strong style={{ fontSize: 13, wordBreak: "break-all" }}>{viewingUser.email}</strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                  <Phone size={12} /> Mobile
                </div>
                <strong style={{ fontSize: 13 }}>
                  {viewingUser.phone ? `+91 ${viewingUser.phone}` : "—"}
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                  <KeyRound size={12} /> Password
                </div>
                <strong style={{ fontSize: 13 }}>
                  {viewingUser.password || "Hashed (Edit to set)"}
                </strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                  <Car size={12} /> Vehicle
                </div>
                <strong style={{ fontSize: 13 }}>{viewingUser.vehicleNumber || "—"}</strong>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b" }}>Status</div>
                <span className={`badge ${viewingUser.status !== "Inactive" ? "badge-green" : "badge-red"}`}>
                  {viewingUser.status !== "Inactive" ? "Active" : "Inactive"}
                </span>
              </div>
              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 11, color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}>
                  <Calendar size={12} /> Joined
                </div>
                <strong style={{ fontSize: 13 }}>
                  {new Date(viewingUser.createdAt).toLocaleDateString("en-IN")}
                </strong>
              </div>
            </div>

            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 12 }}>
              <strong style={{ fontSize: 13 }}>User Bookings ({viewingBookings.length})</strong>
              {viewingBookings.length === 0 ? (
                <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 6 }}>
                  No bookings for this user yet.
                </div>
              ) : (
                <div style={{ display: "grid", gap: 6, marginTop: 8, maxHeight: 180, overflowY: "auto" }}>
                  {viewingBookings.map((b) => (
                    <div
                      key={b.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: 12.5,
                        padding: "8px 10px",
                        borderRadius: 8,
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <span>
                        <strong>{b.stationShort}</strong> · {b.date} · {b.time}
                      </span>
                      <span>
                        <span className="badge badge-green" style={{ marginRight: 6 }}>{b.status}</span>
                        <strong>{formatINR(b.bill?.total || 0)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
              <button
                type="button"
                className="btn-sm btn-sm-primary"
                onClick={() => {
                  const u = viewingUser;
                  setViewingUser(null);
                  openEdit(u);
                }}
              >
                <Pencil size={13} /> Edit User
              </button>
              <button type="button" className="btn-sm" onClick={() => setViewingUser(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT USER MODAL */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div
            className="modal-card"
            style={{ maxWidth: 480, width: "100%", padding: 22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>
                {editingId ? "Edit User Details" : "Add New User"}
              </h3>
              <button type="button" className="btn-sm" onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="two-col">
                <div className="field">
                  <label>Full Name *</label>
                  <input
                    className="input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Karthik Raja"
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
                <label>Email Address *</label>
                <input
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="user@example.com"
                />
              </div>

              <div className="two-col">
                <div className="field">
                  <label>{editingId ? "Password (leave blank to keep)" : "Password *"}</label>
                  <input
                    type="text"
                    className="input"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Min 4 characters"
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

              <div className="field">
                <label>Vehicle Number</label>
                <input
                  className="input"
                  value={form.vehicleNumber}
                  onChange={(e) =>
                    setForm({ ...form, vehicleNumber: e.target.value.toUpperCase() })
                  }
                  placeholder="TN 01 AB 1234"
                />
              </div>

              {formErr && <div className="error-banner">{formErr}</div>}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10 }}>
                <button type="button" className="btn-sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-sm btn-sm-primary" style={{ padding: "8px 16px" }}>
                  <Save size={14} /> {editingId ? "Save Changes" : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
