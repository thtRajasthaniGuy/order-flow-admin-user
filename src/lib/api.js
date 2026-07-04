import { supabase } from "./supabase";

// ─── Helper: resolve slug OR seller_id → full seller row ──────────
async function resolveSellerBySlugOrId(slugOrId) {
  // Try slug first, then seller_id
  const { data, error } = await supabase
    .from("sellers")
    .select("*")
    .or(`slug.eq.${slugOrId},seller_id.eq.${slugOrId}`)
    .maybeSingle();
  if (error || !data) return null;
  return data;
}

// ─── Sellers / Config ────────────────────────────────────────────
export async function getConfig(slugOrId) {
  const row = await resolveSellerBySlugOrId(slugOrId);
  if (!row) return { success: false, error: "Store not found" };
  return {
    success: true,
    store_name: row.store_name,
    tagline: row.tagline,
    currency: row.currency || "₹",
    primary_color: row.primary_color || "#B8860B",
    whatsapp: row.whatsapp,
    instagram: row.instagram,
    seller_id: row.seller_id,
  };
}

export async function validateSeller(slugOrId, apiKey) {
  const row = await resolveSellerBySlugOrId(slugOrId);
  if (!row) return { valid: false, error: "Invalid credentials." };
  if (row.api_key !== apiKey)
    return { valid: false, error: "Invalid credentials." };
  if (row.is_active === false || row.is_active === "no") {
    return { valid: false, error: "Your account has been deactivated." };
  }
  if (new Date(row.plan_expiry) < new Date()) {
    return { valid: false, error: "Your plan has expired. Please renew." };
  }
  return {
    valid: true,
    config: {
      sellerId: row.seller_id,
      sellerName: row.seller_name,
      storeName: row.store_name,
      whatsapp: row.whatsapp,
      instagram: row.instagram,
      currency: row.currency || "₹",
      primaryColor: row.primary_color || "#B8860B",
      planExpiry: row.plan_expiry,
      tagline: row.tagline,
    },
  };
}

// ─── Orders ──────────────────────────────────────────────────────
export async function placeOrder(payload) {
  const {
    sellerId: slugOrId,
    customerName,
    customerEmail,
    customerWhatsapp,
    customerInstagram,
    address,
    items,
    paymentMethod,
  } = payload;

  if (!slugOrId) return { success: false, error: "Seller ID required" };
  if (!customerName) return { success: false, error: "Name required" };
  if (!items?.length) return { success: false, error: "Add at least one item" };
  if (!["COD", "Online"].includes(paymentMethod))
    return { success: false, error: "Invalid payment method" };
  if (
    !address?.line1 ||
    !address?.city ||
    !address?.state ||
    !address?.pincode
  ) {
    return { success: false, error: "Complete address required" };
  }

  // Resolve slug → real seller_id
  const row = await resolveSellerBySlugOrId(slugOrId);
  if (!row) return { success: false, error: "Store not found" };
  const sellerId = row.seller_id;

  const orderId = "ORD-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
  const totalQty = items.reduce((s, i) => s + (parseInt(i.qty) || 1), 0);

  const { error } = await supabase.from("orders").insert({
    seller_id: sellerId,
    order_id: orderId,
    customer_name: customerName,
    customer_email: customerEmail || "",
    customer_whatsapp: customerWhatsapp || "",
    customer_instagram: customerInstagram || "",
    address,
    items,
    total_qty: totalQty,
    payment_method: paymentMethod,
    status: "new",
    payment_status: "pending",
    notes: "",
    amount: 0,
  });

  if (error) return { success: false, error: error.message };
  return { success: true, orderId, message: "Order placed successfully!" };
}

const PAGE_SIZE = 50;

export async function getOrders(
  slugOrId,
  apiKey,
  page = 1,
  filter = "all",
  search = "",
) {
  const auth = await validateSeller(slugOrId, apiKey);
  if (!auth.valid) return { success: false, error: auth.error };

  // Always query by real seller_id
  const realSellerId = auth.config.sellerId;

  let query = supabase
    .from("orders")
    .select("*", { count: "exact" })
    .eq("seller_id", realSellerId)
    .order("created_at", { ascending: false });

  if (filter && filter !== "all") query = query.eq("status", filter);

  if (search) {
    const q = search.toLowerCase();
    query = query.or(
      `customer_name.ilike.%${q}%,order_id.ilike.%${q}%,customer_whatsapp.ilike.%${q}%,customer_instagram.ilike.%${q}%`,
    );
  }

  const from = (page - 1) * PAGE_SIZE;
  query = query.range(from, from + PAGE_SIZE - 1);

  const { data, error, count } = await query;
  if (error) return { success: false, error: error.message };

  return {
    success: true,
    orders: data || [],
    total: count || 0,
    page,
    totalPages: Math.ceil((count || 0) / PAGE_SIZE),
    config: auth.config,
  };
}

export async function updateOrderStatus(
  sellerId,
  apiKey,
  orderId,
  newStatus,
  notes = "",
) {
  const auth = await validateSeller(sellerId, apiKey);
  if (!auth.valid) return { success: false, error: auth.error };

  const realSellerId = auth.config.sellerId;
  const validStatuses = [
    "new",
    "confirmed",
    "packed",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
  ];
  if (!validStatuses.includes(newStatus))
    return { success: false, error: "Invalid status" };

  const { data: existing } = await supabase
    .from("orders")
    .select("notes")
    .eq("order_id", orderId)
    .eq("seller_id", realSellerId)
    .single();

  const ts = new Date().toLocaleString("en-IN");
  const newNote = `[${ts}] Status → ${newStatus}${notes ? " | " + notes : ""}`;
  const updatedNotes = existing?.notes
    ? existing.notes + "\n" + newNote
    : newNote;

  const { error } = await supabase
    .from("orders")
    .update({ status: newStatus, notes: updatedNotes })
    .eq("order_id", orderId)
    .eq("seller_id", realSellerId);

  if (error) return { success: false, error: error.message };
  return { success: true, message: "Status updated to " + newStatus };
}

export async function updatePaymentStatus(
  sellerId,
  apiKey,
  orderId,
  paymentStatus,
) {
  const auth = await validateSeller(sellerId, apiKey);
  if (!auth.valid) return { success: false, error: auth.error };

  const realSellerId = auth.config.sellerId;
  if (!["pending", "received"].includes(paymentStatus))
    return { success: false, error: "Invalid payment status" };

  const { data: existing } = await supabase
    .from("orders")
    .select("notes")
    .eq("order_id", orderId)
    .eq("seller_id", realSellerId)
    .single();

  const ts = new Date().toLocaleString("en-IN");
  const note = `[${ts}] Payment marked as ${paymentStatus}`;
  const updatedNotes = existing?.notes ? existing.notes + "\n" + note : note;

  const { error } = await supabase
    .from("orders")
    .update({ payment_status: paymentStatus, notes: updatedNotes })
    .eq("order_id", orderId)
    .eq("seller_id", realSellerId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function updateNotes(sellerId, apiKey, orderId, notes) {
  const auth = await validateSeller(sellerId, apiKey);
  if (!auth.valid) return { success: false, error: auth.error };

  const realSellerId = auth.config.sellerId;

  const { error } = await supabase
    .from("orders")
    .update({ notes })
    .eq("order_id", orderId)
    .eq("seller_id", realSellerId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function updateAmount(sellerId, apiKey, orderId, amount) {
  const auth = await validateSeller(sellerId, apiKey);
  if (!auth.valid) return { success: false, error: auth.error };

  const realSellerId = auth.config.sellerId;

  const { data: existing } = await supabase
    .from("orders")
    .select("notes")
    .eq("order_id", orderId)
    .eq("seller_id", realSellerId)
    .single();

  const ts = new Date().toLocaleString("en-IN");
  const note = `[${ts}] Amount updated to ${auth.config.currency}${amount}`;
  const updatedNotes = existing?.notes ? existing.notes + "\n" + note : note;

  const { error } = await supabase
    .from("orders")
    .update({ amount, notes: updatedNotes })
    .eq("order_id", orderId)
    .eq("seller_id", realSellerId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

// ─── Analytics ───────────────────────────────────────────────────
export async function getAnalytics(slugOrId, apiKey, filter = "week") {
  const auth = await validateSeller(slugOrId, apiKey);
  if (!auth.valid) return { success: false, error: auth.error };

  const realSellerId = auth.config.sellerId;

  const { data: orders, error } = await supabase
    .from("orders")
    .select("*")
    .eq("seller_id", realSellerId);

  if (error) return { success: false, error: error.message };

  const now = new Date();
  const dayOfWeek = now.getDay();
  const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const thisMonday = new Date(now);
  thisMonday.setDate(now.getDate() + diffToMon);
  thisMonday.setHours(0, 0, 0, 0);
  const thisSunday = new Date(thisMonday);
  thisSunday.setDate(thisMonday.getDate() + 6);
  thisSunday.setHours(23, 59, 59, 999);
  const lastMonday = new Date(thisMonday);
  lastMonday.setDate(thisMonday.getDate() - 7);
  const lastSunday = new Date(thisMonday);
  lastSunday.setDate(thisMonday.getDate() - 1);
  lastSunday.setHours(23, 59, 59, 999);

  let filterStart = null;
  if (filter === "today") {
    filterStart = new Date(now);
    filterStart.setHours(0, 0, 0, 0);
  } else if (filter === "month") {
    filterStart = new Date(now.getFullYear(), now.getMonth(), 1);
  } else {
    filterStart = thisMonday;
  }

  let totalRevenue = 0,
    totalOrders = 0;
  let thisWeekRevenue = 0,
    thisWeekOrders = 0;
  let lastWeekRevenue = 0,
    lastWeekOrders = 0;
  let maxOrderAmount = 0;
  const statusCounts = {};
  let paymentReceivedCount = 0,
    paymentReceivedAmount = 0;
  let paymentPendingCount = 0,
    paymentPendingAmount = 0;
  const dailyCounts = [0, 0, 0, 0, 0, 0, 0];
  const dailyRevenue = [0, 0, 0, 0, 0, 0, 0];
  const dayOrderCount = {},
    dayRevenueMap = {};
  let earliestDate = null;

  for (const row of orders || []) {
    const ts = new Date(row.created_at);
    if (isNaN(ts.getTime())) continue;
    const amount = parseFloat(row.amount) || 0;
    const status = (row.status || "new").toLowerCase();
    const payStatus = (row.payment_status || "pending").toLowerCase();

    totalOrders++;
    totalRevenue += amount;
    if (amount > maxOrderAmount) maxOrderAmount = amount;
    if (!earliestDate || ts < earliestDate) earliestDate = ts;

    statusCounts[status] = (statusCounts[status] || 0) + 1;

    if (payStatus === "received") {
      paymentReceivedCount++;
      paymentReceivedAmount += amount;
    } else {
      paymentPendingCount++;
      paymentPendingAmount += amount;
    }

    if (ts >= filterStart && ts <= now) {
      thisWeekOrders++;
      thisWeekRevenue += amount;
      const dow = (ts.getDay() + 6) % 7;
      dailyCounts[dow]++;
      dailyRevenue[dow] += amount;
    }
    if (ts >= lastMonday && ts <= lastSunday) {
      lastWeekOrders++;
      lastWeekRevenue += amount;
    }

    const dateStr = ts.toDateString();
    dayOrderCount[dateStr] = (dayOrderCount[dateStr] || 0) + 1;
    dayRevenueMap[dateStr] = (dayRevenueMap[dateStr] || 0) + amount;
  }

  let busiestDay = { date: null, orders: 0, revenue: 0 };
  for (const d in dayOrderCount) {
    if (dayOrderCount[d] > busiestDay.orders)
      busiestDay = {
        date: d,
        orders: dayOrderCount[d],
        revenue: dayRevenueMap[d] || 0,
      };
  }

  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const daysSinceStart = earliestDate
    ? Math.max(1, Math.ceil((now - earliestDate) / 86400000))
    : 1;
  const dailyAvgEarnings = totalRevenue / daysSinceStart;
  const pctChange = (c, p) =>
    p === 0 ? (c > 0 ? 100 : 0) : Math.round(((c - p) / p) * 100);
  const filterLabel =
    filter === "today"
      ? "Today"
      : filter === "month"
        ? "This Month"
        : "This Week";

  return {
    success: true,
    filterLabel,
    totalOrders,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    avgOrderValue: Math.round(avgOrderValue * 100) / 100,
    maxOrder: Math.round(maxOrderAmount * 100) / 100,
    dailyAvgEarnings: Math.round(dailyAvgEarnings * 100) / 100,
    busiestDay,
    thisWeekOrders,
    thisWeekRevenue: Math.round(thisWeekRevenue * 100) / 100,
    lastWeekOrders,
    lastWeekRevenue: Math.round(lastWeekRevenue * 100) / 100,
    weekOrdersPct: pctChange(thisWeekOrders, lastWeekOrders),
    weekRevenuePct: pctChange(thisWeekRevenue, lastWeekRevenue),
    statusCounts,
    paymentReceivedCount,
    paymentReceivedAmount: Math.round(paymentReceivedAmount * 100) / 100,
    paymentPendingCount,
    paymentPendingAmount: Math.round(paymentPendingAmount * 100) / 100,
    weeklyOrders: dailyCounts,
    weeklyRevenue: dailyRevenue.map((v) => Math.round(v * 100) / 100),
    currency: auth.config.currency,
  };
}

// ─── Reviews ─────────────────────────────────────────────────────
export async function getReviews(slugOrId, apiKey) {
  const auth = await validateSeller(slugOrId, apiKey);
  if (!auth.valid) return { success: false, error: auth.error };

  const realSellerId = auth.config.sellerId;

  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("seller_id", realSellerId)
    .order("created_at", { ascending: false });

  if (error) return { success: false, error: error.message };

  const reviews = data || [];
  const totalReviews = reviews.length;
  const totalRating = reviews.reduce(
    (s, r) => s + (parseInt(r.rating) || 0),
    0,
  );
  const avgRating =
    totalReviews > 0 ? Math.round((totalRating / totalReviews) * 10) / 10 : 0;
  const fiveStarCount = reviews.filter((r) => r.rating === 5).length;
  const criticalCount = reviews.filter((r) => r.rating <= 2).length;

  return {
    success: true,
    avgRating,
    totalReviews,
    fiveStarCount,
    criticalCount,
    fiveStarPct:
      totalReviews > 0 ? Math.round((fiveStarCount / totalReviews) * 100) : 0,
    reviews,
  };
}

export async function submitReview(slugOrId, customerName, rating, message) {
  if (!slugOrId || !customerName || !message)
    return { success: false, error: "All fields required" };

  const row = await resolveSellerBySlugOrId(slugOrId);
  if (!row) return { success: false, error: "Store not found" };

  const { error } = await supabase.from("reviews").insert({
    seller_id: row.seller_id,
    customer_name: customerName,
    rating: Math.min(5, Math.max(1, parseInt(rating) || 3)),
    message,
    is_public: true,
  });

  if (error) return { success: false, error: error.message };
  return { success: true, message: "Thank you for your review!" };
}

// ─── Admin ───────────────────────────────────────────────────────
export async function adminLogin(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) return { success: false, error: error.message };
  return { success: true, token: data.session.access_token };
}

export async function adminLogout() {
  await supabase.auth.signOut();
}

export function validateAdminToken(token) {
  return !!token;
}

export async function adminGetSellers(token) {
  if (!validateAdminToken(token))
    return { success: false, error: "Unauthorised" };
  const { data, error } = await supabase
    .from("sellers")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return { success: false, error: error.message };

  const now = new Date();
  const sellers = (data || []).map((row) => {
    const expiry = new Date(row.plan_expiry);
    const isActive = row.is_active !== false && row.is_active !== "no";
    const daysLeft = Math.ceil((expiry - now) / 86400000);
    let status = "active";
    if (!isActive) status = "deactivated";
    else if (daysLeft < 0) status = "expired";
    else if (daysLeft <= 7) status = "expiring_soon";
    return {
      sellerId: row.seller_id,
      sellerName: row.seller_name,
      sellerEmail: row.seller_email,
      whatsapp: row.whatsapp,
      storeName: row.store_name,
      planExpiry: row.plan_expiry,
      isActive: isActive ? "yes" : "no",
      currency: row.currency || "₹",
      primaryColor: row.primary_color || "#B8860B",
      daysLeft,
      status,
      apiKey: row.api_key,
      slug: row.slug || row.seller_id,
    };
  });

  sellers.sort((a, b) => {
    const order = { expiring_soon: 0, active: 1, expired: 2, deactivated: 3 };
    return (
      (order[a.status] || 99) - (order[b.status] || 99) ||
      a.daysLeft - b.daysLeft
    );
  });

  return { success: true, sellers, total: sellers.length };
}

export async function adminGetStats(token) {
  if (!validateAdminToken(token))
    return { success: false, error: "Unauthorised" };
  const { data, error } = await supabase
    .from("sellers")
    .select("is_active, plan_expiry");
  if (error) return { success: false, error: error.message };

  const now = new Date();
  let total = 0,
    active = 0,
    expired = 0,
    deactivated = 0,
    expiringSoon = 0;
  for (const row of data || []) {
    total++;
    const isActive = row.is_active !== false && row.is_active !== "no";
    if (!isActive) {
      deactivated++;
      continue;
    }
    const daysLeft = Math.ceil((new Date(row.plan_expiry) - now) / 86400000);
    if (daysLeft < 0) expired++;
    else {
      active++;
      if (daysLeft <= 7) expiringSoon++;
    }
  }
  return { success: true, total, active, expired, deactivated, expiringSoon };
}

function generateUUID() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function generateApiKey() {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  return Array.from(
    { length: 32 },
    () => chars[Math.floor(Math.random() * chars.length)],
  ).join("");
}

function generateSlug(storeName) {
  const base = (storeName || "store")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .substring(0, 20)
    .replace(/-+$/, "");
  const suffix = Math.random().toString(36).substring(2, 6);
  return `${base}-${suffix}`;
}

export async function adminCreateSeller(token, sellerData) {
  if (!validateAdminToken(token))
    return { success: false, error: "Unauthorised" };
  const newSellerId = generateUUID();
  const newApiKey = generateApiKey();
  const slug = generateSlug(sellerData.storeName);
  const planExpiry = new Date();
  planExpiry.setMonth(
    planExpiry.getMonth() + (parseInt(sellerData.planMonths) || 1),
  );

  const { error } = await supabase.from("sellers").insert({
    seller_id: newSellerId,
    seller_name: sellerData.sellerName || "",
    seller_email: sellerData.sellerEmail || "",
    whatsapp: sellerData.whatsapp || "",
    instagram: sellerData.instagram || "",
    api_key: newApiKey,
    plan_expiry: planExpiry.toISOString(),
    currency: sellerData.currency || "₹",
    store_name: sellerData.storeName || "",
    tagline: sellerData.tagline || "",
    primary_color: sellerData.primaryColor || "#B8860B",
    is_active: true,
    slug,
  });

  if (error) return { success: false, error: error.message };

  const base = window.location.origin;
  return {
    success: true,
    sellerId: newSellerId,
    apiKey: newApiKey,
    slug,
    planExpiry: planExpiry.toDateString(),
    customerUrl: `${base}/o/${slug}`,
    sellerUrl: `${base}/d/${slug}?key=${newApiKey}`,
    reviewUrl: `${base}/r/${slug}`,
  };
}

export async function adminExtendPlan(token, sellerId, months) {
  if (!validateAdminToken(token))
    return { success: false, error: "Unauthorised" };
  const { data, error } = await supabase
    .from("sellers")
    .select("plan_expiry")
    .eq("seller_id", sellerId)
    .single();
  if (error) return { success: false, error: error.message };

  let expiry = new Date(data.plan_expiry);
  if (isNaN(expiry.getTime()) || expiry < new Date()) expiry = new Date();
  expiry.setMonth(expiry.getMonth() + (parseInt(months) || 1));

  const { error: updErr } = await supabase
    .from("sellers")
    .update({ plan_expiry: expiry.toISOString(), is_active: true })
    .eq("seller_id", sellerId);

  if (updErr) return { success: false, error: updErr.message };
  return { success: true, newExpiry: expiry.toDateString() };
}

export async function adminSetActive(token, sellerId, active) {
  if (!validateAdminToken(token))
    return { success: false, error: "Unauthorised" };
  const { error } = await supabase
    .from("sellers")
    .update({ is_active: !!active })
    .eq("seller_id", sellerId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function adminSetExpiry(token, sellerId, isoDate) {
  if (!validateAdminToken(token))
    return { success: false, error: "Unauthorised" };
  const { error } = await supabase
    .from("sellers")
    .update({ plan_expiry: isoDate })
    .eq("seller_id", sellerId);
  if (error) return { success: false, error: error.message };
  return { success: true, newExpiry: new Date(isoDate).toDateString() };
}

// ─── CSV Export ───────────────────────────────────────────────────
export async function exportOrdersCSV(slugOrId, apiKey) {
  const auth = await validateSeller(slugOrId, apiKey);
  if (!auth.valid) return { success: false, error: auth.error };

  const realSellerId = auth.config.sellerId;

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("seller_id", realSellerId)
    .order("created_at", { ascending: false });
  if (error) return { success: false, error: error.message };

  const headers = [
    "Order ID",
    "Created At",
    "Customer Name",
    "Email",
    "WhatsApp",
    "Instagram",
    "Address",
    "Items",
    "Total Qty",
    "Payment Method",
    "Status",
    "Payment Status",
    "Notes",
    "Amount",
  ];
  const rows = (data || []).map((r) =>
    [
      r.order_id,
      r.created_at,
      r.customer_name,
      r.customer_email,
      r.customer_whatsapp,
      r.customer_instagram,
      JSON.stringify(r.address),
      JSON.stringify(r.items),
      r.total_qty,
      r.payment_method,
      r.status,
      r.payment_status,
      r.notes,
      r.amount,
    ]
      .map((c) => `"${String(c || "").replace(/"/g, '""')}"`)
      .join(","),
  );

  return { success: true, csv: [headers.join(","), ...rows].join("\n") };
}
