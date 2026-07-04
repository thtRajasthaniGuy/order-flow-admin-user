import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  getOrders,
  updateOrderStatus,
  updatePaymentStatus,
  updateNotes,
  updateAmount,
  getAnalytics,
} from "../lib/api";
import { useSellerStore } from "../stores/auth";
import { timeAgo, fmt, STATUS_LABELS, STATUS_COLORS } from "../lib/utils";
import Spinner from "../components/Spinner";
import AnalyticsPanel from "../components/AnalyticsPanel";
import ReviewsPanel from "../components/ReviewsPanel";

// ── Login Card ────────────────────────────────────────────────────
function LoginCard({ onLogin }) {
  const [sid, setSid] = useState("");
  const [key, setKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const handleLogin = async () => {
    if (!sid || !key) {
      setErr("Enter both Seller ID and API Key");
      return;
    }
    setLoading(true);
    const result = await onLogin(sid, key);
    if (!result.success) {
      setErr(result.error || "Invalid credentials");
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{
        background:
          "radial-gradient(ellipse at 60% 30%,rgba(255,184,0,0.07) 0%,transparent 60%),radial-gradient(ellipse at 20% 80%,rgba(124,58,237,0.07) 0%,transparent 60%),#0d1117",
      }}
    >
      <div className="w-full max-w-[420px] bg-[#1a2133] border border-white/7 rounded-2xl p-9 shadow-[0_24px_80px_rgba(0,0,0,0.5)]">
        <div className="font-syne font-black text-3xl text-[#FFB800] text-center mb-1.5">
          ⚡ OrderFlow
        </div>
        <p className="text-center text-[#8B949E] text-sm mb-8">
          Seller Dashboard — Sign In
        </p>
        {[
          {
            label: "Seller ID",
            val: sid,
            set: setSid,
            type: "text",
            ph: "xxxxxxxx-xxxx-4xxx-xxxx",
          },
          {
            label: "API Key",
            val: key,
            set: setKey,
            type: "password",
            ph: "Your 32-character API key",
          },
        ].map(({ label, val, set, type, ph }) => (
          <div key={label} className="mb-4">
            <label className="block text-[11px] uppercase tracking-widest text-[#8B949E] font-semibold mb-1.5">
              {label}
            </label>
            <input
              type={type}
              value={val}
              onChange={(e) => set(e.target.value)}
              placeholder={ph}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              className="w-full px-3.5 py-3 bg-[#111827] border border-white/7 rounded-lg text-[#E6EDF3] font-grotesk text-sm outline-none focus:border-[#FFB800] focus:ring-2 focus:ring-[#FFB800]/10 transition-all placeholder:text-[#4D5566]"
            />
          </div>
        ))}
        {err && <p className="text-red-400 text-xs text-center mb-3">{err}</p>}
        <button
          onClick={handleLogin}
          disabled={loading}
          className="w-full py-3.5 rounded-lg font-bold text-[#1A1000] text-sm transition-all hover:-translate-y-0.5 disabled:opacity-60"
          style={{ background: "linear-gradient(135deg,#FFB800,#FFD060)" }}
        >
          {loading ? "Signing in..." : "Sign In →"}
        </button>
      </div>
    </div>
  );
}

// ── Order Card ────────────────────────────────────────────────────
function OrderCard({ order, config, onUpdated, apiKey }) {
  const [expanded, setExpanded] = useState(false);
  const [status, setStatus] = useState(order.status || "new");
  const [notes, setNotes] = useState(order.notes || "");
  const [amount, setAmount] = useState(order.amount || 0);
  const [saving, setSaving] = useState(false);

  const address = order.address || {};
  const items = order.items || [];
  const addrStr = [
    address.line1,
    address.line2,
    `${address.city || ""}, ${address.state || ""}${address.pincode ? " — " + address.pincode : ""}`,
    address.country,
  ]
    .filter(Boolean)
    .join(", ");

  const phone = order.customer_whatsapp;
  const waMsg = encodeURIComponent(
    `Hi ${order.customer_name}! Your order ${order.order_id} has been updated to: ${STATUS_LABELS[order.status] || order.status}. Thank you!`,
  );
  const waLink = phone
    ? `https://wa.me/${String(phone).replace(/\D/g, "")}?text=${waMsg}`
    : null;

  const doUpdate = async (fn, successMsg) => {
    setSaving(true);
    const r = await fn();
    setSaving(false);
    if (r.success) {
      toast.success(successMsg);
      onUpdated();
    } else toast.error(r.error || "Failed");
  };

  return (
    <div
      className={`bg-[#1a2133] border rounded-xl mb-3 transition-all overflow-hidden ${expanded ? "border-[#FFB800]/30" : "border-white/7 hover:border-[#FFB800]/20 hover:-translate-y-0.5"}`}
    >
      <div
        className="flex items-start gap-3 p-4 cursor-pointer"
        onClick={() => setExpanded((e) => !e)}
      >
        <div className="w-10 h-10 rounded-full bg-[#FFB800]/10 flex items-center justify-center font-syne font-black text-[#FFB800] flex-shrink-0">
          {(order.customer_name || "?")[0].toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[#E6EDF3] text-sm mb-1">
            {order.customer_name || "—"}
          </div>
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#111827] text-[#8B949E] border border-white/7 font-mono">
              {order.order_id}
            </span>
            {phone && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-green-500/10 text-green-400">
                📱 {phone}
              </span>
            )}
            {order.customer_instagram && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-pink-500/10 text-pink-400">
                📸 {order.customer_instagram}
              </span>
            )}
            <span className="text-[11px] text-[#4D5566]">
              {timeAgo(order.created_at)}
            </span>
          </div>
        </div>
        <span
          className={`text-[11px] px-2.5 py-1 rounded-full font-semibold whitespace-nowrap ${STATUS_COLORS[order.status] || "bg-white/5 text-white/50"}`}
        >
          {STATUS_LABELS[order.status] || order.status}
        </span>
      </div>

      {expanded && (
        <div className="px-4 pb-4 border-t border-white/7 pt-4 animate-fade-in">
          <div className="grid grid-cols-1 gap-4 mb-4">
            <div>
              <p className="text-[11px] uppercase tracking-widest text-[#4D5566] mb-1">
                📍 Address
              </p>
              <p className="text-sm text-[#E6EDF3]">{addrStr || "—"}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-[#4D5566] mb-2">
                🛍️ Items
              </p>
              <ul className="space-y-1">
                {items.map((it, i) => (
                  <li
                    key={i}
                    className="flex justify-between gap-3 bg-[#111827] rounded-lg px-3 py-2 text-sm"
                  >
                    <span className="text-[#E6EDF3]">
                      {it.description || ""}
                    </span>
                    <span className="text-[#FFB800] font-semibold whitespace-nowrap">
                      ×{it.qty}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-[#4D5566] mb-1">
                💳 Payment
              </p>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-[#E6EDF3]">
                  {order.payment_method || "—"}
                </span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${order.payment_status === "received" ? "bg-green-500/10 text-green-400" : "bg-white/5 text-[#8B949E]"}`}
                >
                  {order.payment_status === "received"
                    ? "✓ Received"
                    : "Pending"}
                </span>
              </div>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-[#4D5566] mb-2">
                💰 Amount
              </p>
              <div className="flex gap-2 items-center">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min="0"
                  step="1"
                  className="w-36 px-3 py-2 bg-[#111827] border border-white/7 rounded-lg text-[#E6EDF3] text-sm outline-none focus:border-[#FFB800] transition-all"
                />
                <span className="text-[#8B949E] text-sm">
                  {config?.currency || "₹"}
                </span>
                <button
                  onClick={() =>
                    doUpdate(
                      () =>
                        updateAmount(
                          order.seller_id,
                          apiKey,
                          order.order_id,
                          amount,
                        ),
                      `Amount updated ✓`,
                    )
                  }
                  className="px-3 py-2 border border-white/7 rounded-lg text-xs text-[#8B949E] hover:border-[#FFB800] hover:text-[#FFB800] transition-all"
                >
                  Update
                </button>
              </div>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-widest text-[#4D5566] mb-2">
                📝 Notes
              </p>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 bg-[#111827] border border-white/7 rounded-lg text-[#E6EDF3] text-sm outline-none focus:border-[#FFB800] resize-y min-h-[70px] transition-all placeholder:text-[#4D5566]"
                placeholder="Add internal notes..."
              />
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="flex-1 min-w-[160px] px-3 py-2 bg-[#111827] border border-white/7 rounded-lg text-[#E6EDF3] text-sm outline-none focus:border-[#FFB800] cursor-pointer"
            >
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <button
              onClick={() =>
                doUpdate(
                  () =>
                    updateOrderStatus(
                      order.seller_id,
                      apiKey,
                      order.order_id,
                      status,
                      notes,
                    ),
                  "Status updated ✓",
                )
              }
              className="px-3 py-2 border border-white/7 rounded-lg text-xs text-[#8B949E] hover:border-[#FFB800] hover:text-[#FFB800] transition-all"
            >
              Update Status
            </button>
            {order.payment_status !== "received" ? (
              <button
                onClick={() =>
                  doUpdate(
                    () =>
                      updatePaymentStatus(
                        order.seller_id,
                        apiKey,
                        order.order_id,
                        "received",
                      ),
                    "Marked as paid ✓",
                  )
                }
                className="px-3 py-2 border border-green-500 bg-green-500/10 rounded-lg text-xs text-green-400 hover:bg-green-500/20 transition-all"
              >
                ✓ Mark Paid
              </button>
            ) : (
              <button
                onClick={() =>
                  doUpdate(
                    () =>
                      updatePaymentStatus(
                        order.seller_id,
                        apiKey,
                        order.order_id,
                        "pending",
                      ),
                    "Marked pending",
                  )
                }
                className="px-3 py-2 border border-white/7 rounded-lg text-xs text-[#8B949E] hover:border-[#FFB800] hover:text-[#FFB800] transition-all"
              >
                ↩ Mark Pending
              </button>
            )}
            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 border rounded-lg text-xs transition-all"
                style={{
                  borderColor: "#25D366",
                  color: "#25D366",
                  background: "rgba(37,211,102,0.08)",
                }}
              >
                💬 WhatsApp
              </a>
            )}
            <button
              onClick={() =>
                doUpdate(
                  () =>
                    updateNotes(order.seller_id, apiKey, order.order_id, notes),
                  "Notes saved ✓",
                )
              }
              className="px-3 py-2 border border-white/7 rounded-lg text-xs text-[#8B949E] hover:border-[#FFB800] hover:text-[#FFB800] transition-all"
            >
              Save Notes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────
export default function DashboardPage() {
  const [searchParams] = useSearchParams();
  const { slug: routeSlug } = useParams(); // from /d/:slug route
  const { sellerId, apiKey, config, setSeller, logout } = useSellerStore();
  const [hydrated, setHydrated] = useState(false);
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [miniStats, setMiniStats] = useState(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const [lastUpdated, setLastUpdated] = useState("Just now");
  const searchTimer = useRef(null);

  // Support both /d/:slug?key=... and /dashboard?seller=...&key=...
  const urlSeller = routeSlug || searchParams.get("seller");
  const urlKey = searchParams.get("key");

  const doLogin = async (sid, key) => {
    const result = await getOrders(sid, key, 1, "all", "");
    if (result.success) {
      setSeller(sid, key, result.config);
      return { success: true };
    }
    return { success: false, error: result.error };
  };

  // Wait for Zustand persist to rehydrate from localStorage
  useEffect(() => {
    const unsub = useSellerStore.persist.onFinishHydration(() =>
      setHydrated(true),
    );
    if (useSellerStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);

  // Auto-login from URL params — only after store has hydrated
  useEffect(() => {
    if (!hydrated) return;
    if (urlSeller && urlKey && (!sellerId || !apiKey)) {
      doLogin(urlSeller, urlKey);
    }
  }, [hydrated]);

  const loadOrders = useCallback(async () => {
    if (!sellerId || !apiKey) return;
    setLoadingOrders(true);
    const result = await getOrders(sellerId, apiKey, page, filter, search);
    setLoadingOrders(false);
    if (result.success) {
      setOrders(result.orders);
      setTotal(result.total);
      setTotalPages(result.totalPages);
      setLastUpdated("Just now");
    } else {
      toast.error(result.error || "Failed to load orders");
    }
  }, [sellerId, apiKey, page, filter, search]);

  const loadMiniStats = useCallback(async () => {
    if (!sellerId || !apiKey) return;
    const r = await getAnalytics(sellerId, apiKey, "week");
    if (r.success) setMiniStats(r);
  }, [sellerId, apiKey]);

  useEffect(() => {
    if (sellerId && apiKey) {
      loadOrders();
      loadMiniStats();
    }
  }, [sellerId, apiKey, page, filter]);

  useEffect(() => {
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(1);
      loadOrders();
    }, 300);
  }, [search]);

  // Auto-refresh every hour
  useEffect(() => {
    const t = setInterval(() => loadOrders(), 3600000);
    return () => clearInterval(t);
  }, [loadOrders]);

  const statusGroups = ["packed", "shipped", "out_for_delivery", "delivered"];
  const pipelineCounts = statusGroups.reduce((acc, s) => {
    acc[s] = orders.filter((o) => o.status === s).length;
    return acc;
  }, {});

  const filterTabs = [
    ["all", "All"],
    ["new", "New"],
    ["confirmed", "Confirmed"],
    ["packed", "Packed"],
    ["shipped", "Shipped"],
    ["out_for_delivery", "Out for Delivery"],
    ["delivered", "Delivered"],
    ["cancelled", "Cancelled"],
  ];

  // Show spinner while Zustand rehydrates — prevents flash of login page
  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#0d1117] flex items-center justify-center">
        <Spinner size={40} />
      </div>
    );
  }

  if (!sellerId || !apiKey) {
    return <LoginCard onLogin={doLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#0d1117]">
      {showAnalytics && (
        <AnalyticsPanel
          sellerId={sellerId}
          apiKey={apiKey}
          onClose={() => setShowAnalytics(false)}
        />
      )}
      {showReviews && (
        <ReviewsPanel
          sellerId={sellerId}
          apiKey={apiKey}
          onClose={() => setShowReviews(false)}
        />
      )}

      {/* Navbar */}
      <nav className="sticky top-0 z-[200] bg-[#0d1117]/92 backdrop-blur-xl border-b border-white/7 flex items-center px-6 h-[60px] gap-2">
        <span className="font-syne font-black text-xl text-[#FFB800] mr-2">
          ⚡
        </span>
        <span className="text-sm text-[#8B949E] mr-auto truncate">
          {config?.storeName || "Your Store"}
        </span>
        {[
          {
            label: "📋 Orders",
            active: !showAnalytics && !showReviews,
            onClick: () => {
              setShowAnalytics(false);
              setShowReviews(false);
            },
          },
          {
            label: "📊 Analytics",
            active: showAnalytics,
            onClick: () => {
              setShowAnalytics(true);
              setShowReviews(false);
            },
          },
          {
            label: "⭐ Reviews",
            active: showReviews,
            onClick: () => {
              setShowReviews(true);
              setShowAnalytics(false);
            },
          },
        ].map(({ label, active, onClick }) => (
          <button
            key={label}
            onClick={onClick}
            className={`px-3 py-2 rounded-lg border text-xs font-medium transition-all ${active ? "bg-[#FFB800]/10 border-[#FFB800] text-[#FFB800]" : "border-white/7 text-[#8B949E] hover:border-[#FFB800] hover:text-[#FFB800]"}`}
          >
            {label}
          </button>
        ))}
        <div className="flex items-center gap-1.5 text-[11px] text-green-400 bg-green-400/10 border border-green-400/20 px-2.5 py-1 rounded-full ml-1">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          LIVE
        </div>
        <button
          onClick={logout}
          className="px-3 py-1.5 border border-white/7 rounded-lg text-xs text-[#8B949E] hover:border-red-500 hover:text-red-500 transition-all ml-1"
        >
          Sign Out
        </button>
      </nav>

      <div className="max-w-[1200px] mx-auto px-4 py-6">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {[
            {
              label: `Revenue — ${miniStats?.filterLabel || "This Week"}`,
              val: `${miniStats?.currency || "₹"}${fmt(miniStats?.thisWeekRevenue || 0)}`,
              pct: miniStats?.weekRevenuePct,
              color: "gold",
            },
            {
              label: `Orders — ${miniStats?.filterLabel || "This Week"}`,
              val: String(miniStats?.thisWeekOrders || 0),
              pct: miniStats?.weekOrdersPct,
              color: "purple",
            },
          ].map(({ label, val, pct, color }) => (
            <div
              key={label}
              className="bg-[#1a2133] border border-white/7 rounded-xl p-5 relative overflow-hidden"
            >
              <div
                className={`absolute top-0 left-0 right-0 h-0.5 rounded-t-xl ${color === "gold" ? "bg-gradient-to-r from-[#FFB800] to-[#FFD060]" : "bg-gradient-to-r from-[#7C3AED] to-[#A78BFA]"}`}
              />
              <div className="text-[11px] uppercase tracking-widest text-[#8B949E] mb-2">
                {label}
              </div>
              <div className="font-syne font-black text-3xl text-[#E6EDF3]">
                {val}
              </div>
              {pct !== undefined && (
                <div
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full mt-2 ${pct >= 0 ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}
                >
                  {pct >= 0 ? "▲" : "▼"} {Math.abs(pct)}% vs last week
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Pipeline */}
        <div className="flex gap-2.5 mb-6 overflow-x-auto pb-1 no-scrollbar">
          {statusGroups.map((s) => (
            <div
              key={s}
              onClick={() => {
                setFilter(s);
                setPage(1);
              }}
              className={`flex-1 min-w-[110px] border rounded-lg px-4 py-3 cursor-pointer transition-all text-center ${filter === s ? "bg-[#FFB800]/10 border-[#FFB800]" : "bg-[#1a2133] border-white/7 hover:border-[#FFB800]"}`}
            >
              <div className="font-syne font-black text-xl text-[#E6EDF3]">
                {pipelineCounts[s] || 0}
              </div>
              <div className="text-[11px] text-[#8B949E] mt-0.5">
                {STATUS_LABELS[s]}
              </div>
            </div>
          ))}
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-1.5 mb-4 overflow-x-auto no-scrollbar pb-1">
          {filterTabs.map(([val, lbl]) => (
            <button
              key={val}
              onClick={() => {
                setFilter(val);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-medium transition-all whitespace-nowrap ${filter === val ? "bg-[#FFB800] border-[#FFB800] text-[#1A1000] font-bold" : "border-white/7 text-[#8B949E] hover:border-[#FFB800] hover:text-[#FFB800]"}`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-5">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4D5566]">
            🔍
          </span>
          <input
            className="w-full pl-9 pr-4 py-3 bg-[#1a2133] border border-white/7 rounded-xl text-[#E6EDF3] text-sm outline-none focus:border-[#FFB800] transition-all placeholder:text-[#4D5566]"
            placeholder="Search by name, order ID, WhatsApp, Instagram..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Orders */}
        {loadingOrders ? (
          <div className="flex justify-center py-20">
            <Spinner size={40} />
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-16 text-[#4D5566]">
            <div className="text-5xl mb-3">📭</div>
            <div className="text-[#8B949E] font-medium mb-1">
              No orders{" "}
              {filter !== "all" ? `with status "${STATUS_LABELS[filter]}"` : ""}
            </div>
            <div className="text-sm">
              {search
                ? `No results for "${search}"`
                : "Orders appear here once customers start ordering."}
            </div>
          </div>
        ) : (
          <>
            {orders.map((order) => (
              <OrderCard
                key={order.order_id || order.id}
                order={order}
                config={config}
                onUpdated={loadOrders}
                apiKey={apiKey}
              />
            ))}
            {totalPages > 1 && (
              <div className="flex gap-2 justify-center mt-5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="px-4 py-2 border border-white/7 rounded-lg bg-[#1a2133] text-[#8B949E] text-sm hover:border-[#FFB800] hover:text-[#FFB800] transition-all disabled:opacity-40"
                >
                  ‹
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const p = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`px-4 py-2 rounded-lg text-sm transition-all border ${p === page ? "bg-[#FFB800] border-[#FFB800] text-[#1A1000] font-bold" : "border-white/7 bg-[#1a2133] text-[#8B949E] hover:border-[#FFB800]"}`}
                    >
                      {p}
                    </button>
                  );
                })}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-4 py-2 border border-white/7 rounded-lg bg-[#1a2133] text-[#8B949E] text-sm hover:border-[#FFB800] hover:text-[#FFB800] transition-all disabled:opacity-40"
                >
                  ›
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* FAB */}
      <button
        onClick={loadOrders}
        className="fixed bottom-6 right-6 w-13 h-13 rounded-full border border-[#FFB800] bg-[#1a2133] text-[#FFB800] text-xl flex items-center justify-center transition-all hover:scale-110 hover:rotate-30 shadow-[0_4px_16px_rgba(255,184,0,0.2)] z-50"
        style={{ width: 52, height: 52 }}
        title="Refresh"
      >
        ↻
      </button>
    </div>
  );
}
