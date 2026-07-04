import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
  adminLogin,
  adminGetSellers,
  adminGetStats,
  adminCreateSeller,
  adminExtendPlan,
  adminSetActive,
  adminSetExpiry,
  validateAdminToken,
} from "../lib/api";
import { useAdminStore, restoreAdminSession } from "../stores/auth";
import Spinner from "../components/Spinner";

function Badge({ status }) {
  const map = {
    active: "bg-green-500/10 text-green-400 border-green-500/20",
    expiring_soon: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    expired: "bg-red-500/10 text-red-400 border-red-500/20",
    deactivated: "bg-white/5 text-[#475569] border-white/7",
  };
  const labels = {
    active: "● Active",
    expiring_soon: "⚠ Expiring",
    expired: "✕ Expired",
    deactivated: "○ Deactivated",
  };
  return (
    <span
      className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${map[status] || map.deactivated}`}
    >
      {labels[status] || status}
    </span>
  );
}

function StatBox({ num, label, colorClass }) {
  return (
    <div className="bg-[#141d2e] border border-white/7 rounded-xl p-4 relative overflow-hidden">
      <div
        className={`absolute top-0 left-0 right-0 h-0.5 rounded-t-xl ${colorClass}`}
      />
      <div className="font-syne font-black text-3xl text-[#E2E8F0]">
        {num ?? "—"}
      </div>
      <div className="text-[11px] uppercase tracking-widest text-[#94A3B8] mt-1">
        {label}
      </div>
    </div>
  );
}

function NewSellerModal({ token, onClose, onCreated }) {
  const [form, setForm] = useState({
    storeName: "",
    sellerName: "",
    sellerEmail: "",
    whatsapp: "",
    instagram: "",
    currency: "₹",
    tagline: "",
    primaryColor: "#B8860B",
    planMonths: "12",
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleCreate = async () => {
    if (!form.storeName || !form.sellerName) {
      toast.error("Store name and owner name required");
      return;
    }
    setLoading(true);
    const r = await adminCreateSeller(token, form);
    setLoading(false);
    if (r.success) {
      setResult(r);
      onCreated();
    } else toast.error(r.error || "Failed to create seller");
  };

  const copyAll = () => {
    if (!result) return;
    const text = `ORDERFLOW SELLER DETAILS\n========================\nStore: ${form.storeName}\nSeller ID: ${result.sellerId}\nAPI Key: ${result.apiKey}\nPlan Expiry: ${result.planExpiry}\n\nCustomer URL:\n${result.customerUrl}\n\nDashboard URL:\n${result.sellerUrl}\n\nReview URL:\n${result.reviewUrl}`;
    navigator.clipboard
      .writeText(text)
      .then(() => toast.success("Copied!"))
      .catch(() => toast.error("Copy failed"));
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-[900] flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-[#111827] border border-white/12 rounded-2xl p-7 w-full max-w-[560px] max-h-[90vh] overflow-y-auto animate-pop-in">
        <div className="flex justify-between items-center mb-6">
          <span className="font-syne font-black text-xl text-[#FFB800]">
            + New Seller
          </span>
          <button
            onClick={onClose}
            className="text-[#94A3B8] hover:text-red-400 text-xl transition-colors"
          >
            ✕
          </button>
        </div>

        {result ? (
          <div>
            <div className="text-center mb-5">
              <div className="text-4xl mb-2">✅</div>
              <div className="font-syne font-black text-lg text-[#FFB800]">
                Seller Created!
              </div>
            </div>
            <div className="bg-[#0a0e17] border border-white/7 rounded-xl divide-y divide-white/7">
              {[
                ["Seller ID", result.sellerId],
                ["API Key", result.apiKey],
                ["Plan Expiry", result.planExpiry],
                ["Customer URL", result.customerUrl],
                ["Dashboard URL", result.sellerUrl],
                ["Review URL", result.reviewUrl],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between items-center px-4 py-2.5 gap-3"
                >
                  <span className="text-xs font-semibold text-[#94A3B8] flex-shrink-0">
                    {k}
                  </span>
                  <span className="text-xs font-mono text-[#E2E8F0] text-right break-all">
                    {v}
                  </span>
                </div>
              ))}
            </div>
            <button
              onClick={copyAll}
              className="w-full mt-4 py-2.5 border border-[#FFB800] bg-[#FFB800]/10 rounded-xl text-[#FFB800] text-sm font-semibold hover:bg-[#FFB800]/20 transition-all"
            >
              📋 Copy All Details
            </button>
            <button
              onClick={() => setResult(null)}
              className="w-full mt-2 py-2.5 border border-white/7 rounded-xl text-[#94A3B8] text-sm hover:border-[#FFB800] hover:text-[#FFB800] transition-all"
            >
              + Create Another
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {[
                {
                  label: "Store Name *",
                  key: "storeName",
                  ph: "My Awesome Store",
                },
                { label: "Owner Name *", key: "sellerName", ph: "Full name" },
                {
                  label: "Email",
                  key: "sellerEmail",
                  ph: "seller@example.com",
                  type: "email",
                },
                { label: "WhatsApp", key: "whatsapp", ph: "+919876543210" },
                { label: "Instagram", key: "instagram", ph: "@mystore" },
                { label: "Currency", key: "currency", ph: "₹" },
              ].map(({ label, key, ph, type }) => (
                <div key={key}>
                  <label className="block text-[11px] uppercase tracking-widest text-[#94A3B8] font-semibold mb-1">
                    {label}
                  </label>
                  <input
                    type={type || "text"}
                    placeholder={ph}
                    value={form[key]}
                    onChange={(e) => set(key, e.target.value)}
                    className="w-full px-3 py-2 bg-[#0a0e17] border border-white/7 rounded-lg text-[#E2E8F0] text-sm outline-none focus:border-[#FFB800] transition-all placeholder:text-[#475569]"
                  />
                </div>
              ))}
              <div className="col-span-2">
                <label className="block text-[11px] uppercase tracking-widest text-[#94A3B8] font-semibold mb-1">
                  Tagline
                </label>
                <input
                  placeholder="Quality products, delivered with love"
                  value={form.tagline}
                  onChange={(e) => set("tagline", e.target.value)}
                  className="w-full px-3 py-2 bg-[#0a0e17] border border-white/7 rounded-lg text-[#E2E8F0] text-sm outline-none focus:border-[#FFB800] transition-all placeholder:text-[#475569]"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[#94A3B8] font-semibold mb-1">
                  Brand Color
                </label>
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={(e) => set("primaryColor", e.target.value)}
                  className="w-full h-10 px-1 py-1 bg-[#0a0e17] border border-white/7 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[#94A3B8] font-semibold mb-1">
                  Plan Duration
                </label>
                <select
                  value={form.planMonths}
                  onChange={(e) => set("planMonths", e.target.value)}
                  className="w-full px-3 py-2 bg-[#0a0e17] border border-white/7 rounded-lg text-[#E2E8F0] text-sm outline-none focus:border-[#FFB800] transition-all cursor-pointer"
                >
                  {[
                    ["1", "1 Month"],
                    ["2", "2 Months"],
                    ["3", "3 Months"],
                    ["6", "6 Months"],
                    ["12", "12 Months"],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              onClick={handleCreate}
              disabled={loading}
              className="w-full py-3 rounded-xl font-bold text-[#1A1000] text-sm transition-all hover:-translate-y-0.5 disabled:opacity-60"
              style={{ background: "linear-gradient(135deg,#FFB800,#FFD060)" }}
            >
              {loading ? "Creating..." : "Create Seller & Get URLs"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function SellerRow({ seller, token, onUpdated }) {
  const [expanded, setExpanded] = useState(false);
  const [extendMonths, setExtendMonths] = useState("1");
  const [expiryDate, setExpiryDate] = useState("");

  const base = window.location.origin;
  const custUrl = `${base}/order/${seller.sellerId}`;
  const dashUrl = `${base}/dashboard?seller=${seller.sellerId}&key=${seller.apiKey}`;
  const revUrl = `${base}/review/${seller.sellerId}`;

  const expiryDisplay = (() => {
    try {
      return new Date(seller.planExpiry).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return seller.planExpiry;
    }
  })();

  const avatarColor =
    {
      active: "#065F46",
      expiring_soon: "#7C2D12",
      expired: "#450A0A",
      deactivated: "#1E293B",
    }[seller.status] || "#374151";

  const copy = (text) =>
    navigator.clipboard
      .writeText(text)
      .then(() => toast.success("Copied!"))
      .catch(() => toast.error("Copy failed"));

  const doAction = async (fn, msg) => {
    const r = await fn();
    if (r.success) {
      toast.success(msg);
      onUpdated();
    } else toast.error(r.error || "Failed");
  };

  return (
    <div
      className={`bg-[#141d2e] border rounded-xl transition-all ${expanded ? "border-[#FFB800]/40" : "border-white/7 hover:border-[#FFB800]/20"}`}
    >
      <div
        className="flex items-center gap-3 p-4 cursor-pointer"
        onClick={() => setExpanded((e) => !e)}
      >
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center font-syne font-black text-base text-white flex-shrink-0"
          style={{ background: avatarColor }}
        >
          {(
            (seller.storeName || seller.sellerName || "?")[0] || "?"
          ).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[#E2E8F0] text-sm mb-1">
            {seller.storeName || "—"}
            <span className="text-xs text-[#94A3B8] font-normal ml-1.5">
              ({seller.sellerName})
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 items-center">
            <Badge status={seller.status} />
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 border border-white/7 text-[#94A3B8]">
              {seller.currency}
            </span>
            {seller.whatsapp && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-green-500/10 text-green-400">
                📱 {seller.whatsapp}
              </span>
            )}
            <span className="text-[11px] text-[#475569]">
              Expires {expiryDisplay}
            </span>
          </div>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          {seller.isActive !== "no" ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (confirm("Deactivate this seller?"))
                  doAction(
                    () => adminSetActive(token, seller.sellerId, false),
                    "Deactivated",
                  );
              }}
              className="px-3 py-1.5 border border-white/7 rounded-lg text-xs text-[#94A3B8] hover:border-red-500 hover:text-red-400 transition-all"
            >
              Deactivate
            </button>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                doAction(
                  () => adminSetActive(token, seller.sellerId, true),
                  "Activated",
                );
              }}
              className="px-3 py-1.5 border border-green-500 bg-green-500/10 rounded-lg text-xs text-green-400 hover:bg-green-500/20 transition-all"
            >
              Activate
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 border-t border-white/7 pt-4 animate-fade-in">
          {/* Detail grid */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              ["Seller ID", seller.sellerId, true],
              ["Email", seller.sellerEmail || "—", false],
              [`Plan Expiry (${seller.daysLeft}d)`, expiryDisplay, false],
            ].map(([label, val, mono]) => (
              <div key={label} className="bg-[#111827] rounded-lg p-3">
                <div className="text-[10px] uppercase tracking-widest text-[#475569] mb-1">
                  {label}
                </div>
                <div
                  className={`text-xs text-[#E2E8F0] break-all ${mono ? "font-mono" : ""}`}
                >
                  {val}
                </div>
              </div>
            ))}
          </div>

          {/* URLs */}
          <div className="space-y-2 mb-4">
            {[
              ["Customer", custUrl],
              ["Dashboard", dashUrl],
              ["Review", revUrl],
            ].map(([label, url]) => (
              <div
                key={label}
                className="flex items-center gap-2 bg-[#111827] rounded-lg px-3 py-2"
              >
                <span className="text-xs font-semibold text-[#94A3B8] w-20 flex-shrink-0">
                  {label}
                </span>
                <span className="text-xs text-[#475569] font-mono flex-1 truncate">
                  {url}
                </span>
                <button
                  onClick={() => copy(url)}
                  className="px-2.5 py-1 border border-white/7 rounded text-[11px] text-[#94A3B8] hover:border-[#FFB800] hover:text-[#FFB800] transition-all flex-shrink-0"
                >
                  Copy
                </button>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="flex gap-2 flex-wrap items-center">
            <span className="text-xs text-[#94A3B8] font-semibold">
              Extend Plan:
            </span>
            <select
              value={extendMonths}
              onChange={(e) => setExtendMonths(e.target.value)}
              className="px-3 py-1.5 bg-[#111827] border border-white/7 rounded-lg text-[#E2E8F0] text-xs outline-none focus:border-[#FFB800] cursor-pointer"
            >
              {[
                ["1", "+1 Month"],
                ["2", "+2 Months"],
                ["3", "+3 Months"],
                ["6", "+6 Months"],
                ["12", "+12 Months"],
              ].map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <button
              onClick={() =>
                doAction(
                  () => adminExtendPlan(token, seller.sellerId, extendMonths),
                  `Plan extended by ${extendMonths}mo`,
                )
              }
              className="px-3 py-1.5 rounded-lg font-bold text-[#1A1000] text-xs transition-all hover:-translate-y-0.5"
              style={{ background: "linear-gradient(135deg,#FFB800,#FFD060)" }}
            >
              Extend
            </button>
            <span className="text-xs text-[#94A3B8] font-semibold ml-2">
              Set Date:
            </span>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="px-3 py-1.5 bg-[#111827] border border-white/7 rounded-lg text-[#E2E8F0] text-xs outline-none focus:border-[#FFB800] transition-all"
            />
            <button
              onClick={() => {
                if (!expiryDate) {
                  toast.error("Pick a date first");
                  return;
                }
                doAction(
                  () =>
                    adminSetExpiry(
                      token,
                      seller.sellerId,
                      new Date(expiryDate).toISOString(),
                    ),
                  "Expiry updated",
                );
              }}
              className="px-3 py-1.5 border border-white/7 rounded-lg text-xs text-[#94A3B8] hover:border-[#FFB800] hover:text-[#FFB800] transition-all"
            >
              Set
            </button>
          </div>

          <div className="flex gap-2 mt-3">
            {seller.isActive !== "no" ? (
              <button
                onClick={() =>
                  doAction(
                    () => adminSetActive(token, seller.sellerId, false),
                    "Deactivated",
                  )
                }
                className="px-4 py-2 border border-red-500 bg-red-500/10 rounded-lg text-xs text-red-400 hover:bg-red-500/20 transition-all"
              >
                ⛔ Deactivate
              </button>
            ) : (
              <button
                onClick={() =>
                  doAction(
                    () => adminSetActive(token, seller.sellerId, true),
                    "Activated",
                  )
                }
                className="px-4 py-2 border border-green-500 bg-green-500/10 rounded-lg text-xs text-green-400 hover:bg-green-500/20 transition-all"
              >
                ✅ Activate
              </button>
            )}
            <button
              onClick={() =>
                copy(
                  `Store: ${seller.storeName}\nCustomer URL: ${custUrl}\nReview URL: ${revUrl}`,
                )
              }
              className="px-4 py-2 border border-white/7 rounded-lg text-xs text-[#94A3B8] hover:border-[#FFB800] hover:text-[#FFB800] transition-all"
            >
              📋 Copy All URLs
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  const { token, setToken, logout } = useAdminStore();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [stats, setStats] = useState(null);
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);

  const isAuthed = token && validateAdminToken(token);

  const loadAll = async () => {
    setLoading(true);
    const [sRes, stRes] = await Promise.all([
      adminGetSellers(token),
      adminGetStats(token),
    ]);
    if (sRes.success) setSellers(sRes.sellers || []);
    if (stRes.success) setStats(stRes);
    setLoading(false);
  };

  useEffect(() => {
    if (token) {
      restoreAdminSession(token).then((valid) => {
        if (!valid) logout();
      });
    }
  }, []);

  useEffect(() => {
    if (isAuthed) loadAll();
  }, [isAuthed]);

  const handleLogin = async () => {
    if (!username || !password) {
      setLoginErr("Enter email and password");
      return;
    }
    setLoginLoading(true);
    const r = await adminLogin(username, password);
    if (r.success) {
      setToken(r.token);
      setLoginErr("");
    } else setLoginErr(r.error || "Invalid credentials");
    setLoginLoading(false);
  };

  const getFiltered = () => {
    const q = search.toLowerCase();
    return sellers.filter((s) => {
      if (filter !== "all" && s.status !== filter) return false;
      if (!q) return true;
      return (
        (s.sellerName || "").toLowerCase().includes(q) ||
        (s.sellerEmail || "").toLowerCase().includes(q) ||
        (s.storeName || "").toLowerCase().includes(q) ||
        (s.whatsapp || "").toLowerCase().includes(q) ||
        (s.sellerId || "").toLowerCase().includes(q)
      );
    });
  };

  if (!isAuthed) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%,rgba(255,184,0,0.08) 0%,transparent 70%),#0a0e17",
        }}
      >
        <div className="w-full max-w-[400px] bg-[#141d2e] border border-white/12 rounded-2xl p-10 shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
          <div className="font-syne font-black text-2xl text-[#FFB800] text-center mb-1">
            ⚡ OrderFlow
          </div>
          <p className="text-center text-[#475569] text-xs uppercase tracking-widest mb-8">
            Admin Control Panel
          </p>
          {[
            {
              label: "Email",
              val: username,
              set: setUsername,
              type: "text",
              ph: "admin",
            },
            {
              label: "Password",
              val: password,
              set: setPassword,
              type: "password",
              ph: "••••••••",
            },
          ].map(({ label, val, set, type, ph }) => (
            <div key={label} className="mb-4">
              <label className="block text-[11px] uppercase tracking-widest text-[#94A3B8] font-semibold mb-1.5">
                {label}
              </label>
              <input
                type={type}
                value={val}
                onChange={(e) => set(e.target.value)}
                placeholder={ph}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                className="w-full px-3.5 py-3 bg-[#111827] border border-white/7 rounded-lg text-[#E2E8F0] text-sm outline-none focus:border-[#FFB800] transition-all placeholder:text-[#475569]"
              />
            </div>
          ))}
          {loginErr && (
            <p className="text-red-400 text-xs text-center mb-3">{loginErr}</p>
          )}
          <button
            onClick={handleLogin}
            disabled={loginLoading}
            className="w-full py-3.5 rounded-lg font-bold text-[#1A1000] text-sm transition-all hover:-translate-y-0.5 disabled:opacity-60"
            style={{ background: "linear-gradient(135deg,#FFB800,#FFD060)" }}
          >
            {loginLoading ? "Signing in..." : "Sign In →"}
          </button>
        </div>
      </div>
    );
  }

  const filtered = getFiltered();

  return (
    <div className="min-h-screen bg-[#0a0e17]">
      {showNewModal && (
        <NewSellerModal
          token={token}
          onClose={() => setShowNewModal(false)}
          onCreated={loadAll}
        />
      )}

      <nav className="sticky top-0 z-50 bg-[#0a0e17]/95 backdrop-blur-xl border-b border-white/7 flex items-center px-6 h-[58px] gap-3">
        <span className="font-syne font-black text-xl text-[#FFB800] mr-auto">
          ⚡ OrderFlow
        </span>
        <span className="text-[11px] bg-red-500/10 text-red-400 border border-red-500/25 px-2 py-1 rounded-full font-semibold tracking-widest">
          ADMIN
        </span>
        <button
          onClick={() => {
            logout();
            setSellers([]);
            setStats(null);
          }}
          className="px-3 py-1.5 border border-white/7 rounded-lg text-xs text-[#94A3B8] hover:border-red-500 hover:text-red-400 transition-all"
        >
          Sign Out
        </button>
      </nav>

      <div className="max-w-[1200px] mx-auto px-4 py-7">
        {/* Stats */}
        <div className="grid grid-cols-5 gap-3 mb-7">
          <StatBox
            num={stats?.total}
            label="Total Sellers"
            colorClass="bg-gradient-to-r from-blue-500 to-purple-500"
          />
          <StatBox
            num={stats?.active}
            label="Active"
            colorClass="bg-gradient-to-r from-green-500 to-emerald-400"
          />
          <StatBox
            num={stats?.expiringSoon}
            label="Expiring in 7 Days"
            colorClass="bg-gradient-to-r from-orange-500 to-[#FFB800]"
          />
          <StatBox
            num={stats?.expired}
            label="Expired"
            colorClass="bg-gradient-to-r from-red-500 to-pink-500"
          />
          <StatBox
            num={stats?.deactivated}
            label="Deactivated"
            colorClass="bg-gradient-to-r from-[#475569] to-[#94A3B8]"
          />
        </div>

        {/* Toolbar */}
        <div className="flex gap-3 mb-5 flex-wrap items-center">
          <div className="relative flex-1 min-w-[220px]">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]">
              🔍
            </span>
            <input
              className="w-full pl-9 pr-4 py-2.5 bg-[#141d2e] border border-white/7 rounded-lg text-[#E2E8F0] text-sm outline-none focus:border-[#FFB800] transition-all placeholder:text-[#475569]"
              placeholder="Search by name, email, store, WhatsApp..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-1.5">
            {[
              ["all", "All"],
              ["active", "Active"],
              ["expiring_soon", "Expiring"],
              ["expired", "Expired"],
              ["deactivated", "Deactivated"],
            ].map(([k, l]) => (
              <button
                key={k}
                onClick={() => setFilter(k)}
                className={`px-3.5 py-2 rounded-full border text-xs font-medium transition-all whitespace-nowrap ${filter === k ? "bg-[#FFB800] border-[#FFB800] text-[#1A1000] font-bold" : "border-white/7 text-[#94A3B8] hover:border-[#FFB800] hover:text-[#FFB800]"}`}
              >
                {l}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowNewModal(true)}
            className="px-4 py-2 rounded-lg font-bold text-[#1A1000] text-sm transition-all hover:-translate-y-0.5 whitespace-nowrap"
            style={{ background: "linear-gradient(135deg,#FFB800,#FFD060)" }}
          >
            + New Seller
          </button>
        </div>

        {/* Sellers list */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner size={40} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-[#475569]">
            <div className="text-4xl mb-3">🔍</div>
            <div className="text-[#94A3B8]">No sellers found</div>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((s) => (
              <SellerRow
                key={s.sellerId}
                seller={s}
                token={token}
                onUpdated={loadAll}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
