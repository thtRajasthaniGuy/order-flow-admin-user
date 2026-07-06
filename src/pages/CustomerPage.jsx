import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { getConfig, placeOrder, submitReview } from "../lib/api";
import Spinner from "../components/Spinner";

const TOTAL_STEPS = 5;

function ProgressBar({ step }) {
  if (step === 0 || step >= TOTAL_STEPS) return null;
  const pct = (step / (TOTAL_STEPS - 1)) * 100;
  return (
    <div className="w-full max-w-[500px] py-3">
      <div className="w-full h-1 bg-[#E8DCC8] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${pct}%`,
            background: "linear-gradient(90deg,#B8860B,#D4A017)",
          }}
        />
      </div>
      <div className="flex justify-between mt-2">
        {Array.from({ length: TOTAL_STEPS - 1 }).map((_, i) => (
          <div
            key={i}
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              i < step - 1
                ? "bg-[#D4A017]"
                : i === step - 1
                  ? "bg-[#B8860B] scale-125"
                  : "bg-[#E8DCC8]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function Card({ children, className = "" }) {
  return (
    <div
      className={`w-full max-w-[500px] bg-white rounded-2xl p-7 border border-[#E8DCC8] shadow-lg animate-slide-up ${className}`}
      style={{ boxShadow: "0 4px 24px rgba(184,134,11,0.10)" }}
    >
      {children}
    </div>
  );
}

function Field({ label, required, hint, error, children }) {
  return (
    <div className="mb-4">
      <label className="block text-xs font-semibold uppercase tracking-wide text-[#6B5C45] mb-1.5">
        {label} {required && <span className="text-[#B8860B]">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-[#A08C6E] mt-1">{hint}</p>}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  );
}

function Input({ dark, error, className = "", ...props }) {
  return (
    <input
      className={`w-full px-3.5 py-3 border-[1.5px] rounded-xl font-[inherit] text-[15px] outline-none transition-all focus:ring-2 focus:ring-[#B8860B]/20 focus:border-[#B8860B] ${
        dark
          ? "bg-[#1C1508] border-[#2E250F] text-[#F5EDD8] placeholder:text-[#7A6540]"
          : "bg-[#FDFAF4] border-[#E8DCC8] text-[#1A1410] placeholder:text-[#A08C6E]"
      } ${error ? "!border-red-400 ring-2 ring-red-100" : ""} ${className}`}
      {...props}
    />
  );
}

function GoldBtn({ children, className = "", ...props }) {
  return (
    <button
      className={`w-full py-3.5 rounded-xl font-semibold text-white text-[15px] transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      style={{
        background: "linear-gradient(135deg,#B8860B,#D4A017)",
        boxShadow: "0 4px 16px rgba(184,134,11,0.35)",
      }}
      {...props}
    >
      {children}
    </button>
  );
}

// Step 0 – Welcome
function WelcomeStep({ config, gold, onNext, dark, onToggleDark }) {
  return (
    <Card>
      <div className="text-center">
        <div className="text-5xl mb-4">👋</div>
        <h1 className="font-playfair font-bold text-3xl text-[#1A1410] mb-2">
          {config.store_name || "Welcome!"}
        </h1>
        <div
          className="w-12 h-0.5 mx-auto my-3 rounded-full"
          style={{ background: `linear-gradient(90deg,${gold},#D4A017)` }}
        />
        <p className="text-[#A08C6E] text-[15px] mb-8 leading-relaxed">
          {config.tagline || "Quality products, delivered with care"}
        </p>
        <GoldBtn onClick={onNext}>Start Ordering ✨</GoldBtn>
      </div>
    </Card>
  );
}

// Step 1 – Contact
function ContactStep({ state, onChange, onNext, onBack }) {
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!state.name.trim()) e.name = "Please enter your name";
    if (state.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email.trim()))
      e.email = "Invalid email address";
    if (
      state.whatsapp &&
      !/^[0-9]{7,14}$/.test(state.whatsapp.replace(/[\s\-\(\)\+]/g, ""))
    )
      e.whatsapp = "Invalid phone number";
    if (!state.whatsapp && !state.instagram)
      e.contact = "Provide at least WhatsApp or Instagram";
    setErrors(e);
    const firstError = Object.values(e)[0];
    if (firstError) toast.error(firstError);
    return Object.keys(e).length === 0;
  };

  return (
    <Card>
      <h2 className="font-playfair font-bold text-xl text-[#1A1410] mb-1">
        👤 Your Contact Details
      </h2>
      <p className="text-[#A08C6E] text-sm mb-5">
        We'll use this to confirm and update your order.
      </p>
      <Field label="Full Name" required error={errors.name}>
        <Input
          value={state.name}
          onChange={(e) => onChange("name", e.target.value)}
          placeholder="Your full name"
          autoComplete="name"
          error={!!errors.name}
        />
      </Field>
      <Field
        label="Email"
        hint="For delivery updates (optional)"
        error={errors.email}
      >
        <Input
          type="email"
          value={state.email}
          onChange={(e) => onChange("email", e.target.value)}
          placeholder="email@example.com"
          error={!!errors.email}
        />
      </Field>
      <Field
        label="WhatsApp Number"
        hint="Include country code (e.g. +91)"
        error={errors.whatsapp || errors.contact}
      >
        <Input
          type="tel"
          value={state.whatsapp}
          onChange={(e) => onChange("whatsapp", e.target.value)}
          placeholder="+91 98765 43210"
          error={!!(errors.whatsapp || errors.contact)}
        />
      </Field>
      <Field label="Instagram Handle">
        <Input
          value={state.instagram}
          onChange={(e) => onChange("instagram", e.target.value)}
          placeholder="@yourhandle"
          error={!!errors.contact}
        />
      </Field>
      <div className="flex gap-3 mt-6">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-[#E8DCC8] rounded-xl text-[#6B5C45] hover:border-[#B8860B] hover:text-[#B8860B] transition-all text-sm font-medium"
        >
          ←
        </button>
        <GoldBtn className="flex-1" onClick={() => validate() && onNext()}>
          Next →
        </GoldBtn>
      </div>
    </Card>
  );
}

// Step 2 – Address
function AddressStep({ state, onChange, onNext, onBack }) {
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!state.line1.trim()) e.line1 = "Required";
    if (!state.city.trim()) e.city = "Required";
    if (!state.state.trim()) e.state = "Required";
    if (
      !state.pincode.trim() ||
      !/^[0-9A-Za-z\-\s]{3,10}$/.test(state.pincode.trim())
    )
      e.pincode = "Enter a valid pincode";
    setErrors(e);
    const firstError = Object.values(e)[0];
    if (firstError) toast.error(firstError);
    return Object.keys(e).length === 0;
  };

  return (
    <Card>
      <h2 className="font-playfair font-bold text-xl text-[#1A1410] mb-1">
        📍 Delivery Address
      </h2>
      <p className="text-[#A08C6E] text-sm mb-5">
        Enter your complete delivery address.
      </p>
      <Field label="Country">
        <Input
          value={state.country}
          onChange={(e) => onChange("country", e.target.value)}
          placeholder="India"
        />
      </Field>
      <Field label="Address Line 1" required error={errors.line1}>
        <Input
          value={state.line1}
          onChange={(e) => onChange("line1", e.target.value)}
          placeholder="House/Flat, Street"
          error={!!errors.line1}
        />
      </Field>
      <Field label="Address Line 2">
        <Input
          value={state.line2}
          onChange={(e) => onChange("line2", e.target.value)}
          placeholder="Landmark (optional)"
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="City" required error={errors.city}>
          <Input
            value={state.city}
            onChange={(e) => onChange("city", e.target.value)}
            placeholder="City"
            error={!!errors.city}
          />
        </Field>
        <Field label="State" required error={errors.state}>
          <Input
            value={state.state}
            onChange={(e) => onChange("state", e.target.value)}
            placeholder="State"
            error={!!errors.state}
          />
        </Field>
      </div>
      <Field label="Pincode / ZIP" required error={errors.pincode}>
        <Input
          value={state.pincode}
          onChange={(e) => onChange("pincode", e.target.value)}
          placeholder="400001"
          inputMode="numeric"
          error={!!errors.pincode}
        />
      </Field>
      <div className="flex gap-3 mt-6">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-[#E8DCC8] rounded-xl text-[#6B5C45] hover:border-[#B8860B] hover:text-[#B8860B] transition-all text-sm font-medium"
        >
          ←
        </button>
        <GoldBtn className="flex-1" onClick={() => validate() && onNext()}>
          Next →
        </GoldBtn>
      </div>
    </Card>
  );
}

// Step 3 – Items
function ItemsStep({ items, onUpdate, onAdd, onRemove, onNext, onBack }) {
  const [errors, setErrors] = useState([]);

  const validate = () => {
    const e = items.map((it) =>
      it.description.trim() ? "" : "Please describe this item",
    );
    setErrors(e);
    const firstError = e.find((v) => v);
    if (firstError) toast.error(firstError);
    return e.every((v) => !v);
  };

  return (
    <Card>
      <h2 className="font-playfair font-bold text-xl text-[#1A1410] mb-1">
        🛒 What Would You Like?
      </h2>
      <p className="text-[#A08C6E] text-sm mb-5">
        Add product links or describe what you want.
      </p>

      {items.map((item, idx) => (
        <div
          key={idx}
          className="border border-[#E8DCC8] rounded-xl p-4 mb-3 bg-[#FDFAF4]"
        >
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#B8860B]">
              Item {idx + 1}
            </span>
            {items.length > 1 && (
              <button
                onClick={() => onRemove(idx)}
                className="text-[#A08C6E] hover:text-red-500 transition-colors text-lg px-1"
              >
                ✕
              </button>
            )}
          </div>

          <textarea
            className={`w-full px-3.5 py-3 border-[1.5px] rounded-xl bg-[#FDFAF4] text-[#1A1410] placeholder:text-[#A08C6E] font-[inherit] text-[15px] outline-none resize-y min-h-[90px] transition-all focus:ring-2 focus:ring-[#B8860B]/20 focus:border-[#B8860B] ${
              errors[idx]
                ? "!border-red-400 ring-2 ring-red-100"
                : "border-[#E8DCC8]"
            }`}
            placeholder="Paste product link or describe item"
            value={item.description}
            onChange={(e) => onUpdate(idx, "description", e.target.value)}
          />

          {errors[idx] && (
            <p className="text-xs text-red-600 mt-1">{errors[idx]}</p>
          )}
          <div className="flex items-center gap-3 mt-3">
            <span className="text-sm text-[#6B5C45] font-medium">Qty:</span>
            <div className="flex items-center border border-[#E8DCC8] rounded-lg overflow-hidden">
              <button
                onClick={() => onUpdate(idx, "qty", Math.max(1, item.qty - 1))}
                className="w-9 h-9 flex items-center justify-center text-[#6B5C45] hover:bg-[#FBF4E3] hover:text-[#B8860B] transition-colors font-bold text-lg"
              >
                −
              </button>
              <span className="w-11 h-9 flex items-center justify-center font-semibold text-[#1A1410] border-x border-[#E8DCC8]">
                {item.qty}
              </span>
              <button
                onClick={() => onUpdate(idx, "qty", Math.min(99, item.qty + 1))}
                className="w-9 h-9 flex items-center justify-center text-[#6B5C45] hover:bg-[#FBF4E3] hover:text-[#B8860B] transition-colors font-bold text-lg"
              >
                +
              </button>
            </div>
          </div>
        </div>
      ))}

      <button
        onClick={onAdd}
        className="w-full py-3 border-[1.5px] border-dashed border-[#B8860B] rounded-xl text-[#B8860B] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#FBF4E3] transition-all"
      >
        + Add Another Product
      </button>

      <div className="flex gap-3 mt-5">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-[#E8DCC8] rounded-xl text-[#6B5C45] hover:border-[#B8860B] hover:text-[#B8860B] transition-all text-sm font-medium"
        >
          ←
        </button>
        <GoldBtn className="flex-1" onClick={() => validate() && onNext()}>
          Next →
        </GoldBtn>
      </div>
    </Card>
  );
}

// Step 4 – Payment
function PaymentStep({ selected, onSelect, onNext, onBack, loading }) {
  const [error, setError] = useState("");
  return (
    <Card>
      <h2 className="font-playfair font-bold text-xl text-[#1A1410] mb-1">
        💳 Select Payment
      </h2>
      <p className="text-[#A08C6E] text-sm mb-5">
        No payment needed now. We'll confirm the amount with you.
      </p>

      <div className="grid grid-cols-2 gap-3 mb-1">
        {[
          {
            val: "COD",
            icon: "🚚",
            name: "Cash on Delivery",
            desc: "Pay when you receive",
          },
          {
            val: "Online",
            icon: "✨",
            name: "Online Payment",
            desc: "UPI, Card, Net Banking",
          },
        ].map((opt) => (
          <div
            key={opt.val}
            onClick={() => {
              onSelect(opt.val);
              setError("");
            }}
            className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all text-center ${
              selected === opt.val
                ? "border-[#B8860B] bg-[#FBF4E3] shadow-[0_0_0_3px_rgba(184,134,11,0.15)]"
                : "border-[#E8DCC8] hover:border-[#B8860B] bg-[#FDFAF4]"
            }`}
          >
            {selected === opt.val && (
              <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#B8860B] flex items-center justify-center text-white text-[11px]">
                ✓
              </div>
            )}
            <div className="text-3xl mb-2">{opt.icon}</div>
            <div className="font-semibold text-[#1A1410] text-sm mb-1">
              {opt.name}
            </div>
            <div className="text-[11px] text-[#A08C6E] leading-tight">
              {opt.desc}
            </div>
          </div>
        ))}
      </div>
      {error && <p className="text-xs text-red-600 mb-2">{error}</p>}

      <div className="flex gap-3 mt-5">
        <button
          onClick={onBack}
          className="px-6 py-3 border border-[#E8DCC8] rounded-xl text-[#6B5C45] hover:border-[#B8860B] hover:text-[#B8860B] transition-all text-sm font-medium"
        >
          ←
        </button>
        <GoldBtn
          className="flex-1"
          disabled={loading}
          onClick={() => {
            if (!selected) {
              setError("Please select a payment method");
              toast.error("Please select a payment method");
              return;
            }
            onNext();
          }}
        >
          {loading ? "Placing order..." : "Confirm & Submit 🎉"}
        </GoldBtn>
      </div>
    </Card>
  );
}

// Step 5 – Success
function SuccessStep({ state, orderId, storeConfig, gold }) {
  const waNum = (storeConfig.whatsapp || "").replace(/\D/g, "");
  const items = state.items || [];
  const lines = items
    .map((it, i) => `${i + 1}. ${it.description} (x${it.qty})`)
    .join("\n");
  const waMsg = encodeURIComponent(
    `Hi! I just placed an order\nOrder ID: ${orderId}\nItems:\n${lines}\nPayment: ${state.paymentMethod}\nPlease confirm. Thank you!`,
  );
  const waLink = waNum ? `https://wa.me/${waNum}?text=${waMsg}` : null;
  const a = state.address || {};
  const addrStr = [
    a.line1,
    a.line2,
    `${a.city}, ${a.state}${a.pincode ? " — " + a.pincode : ""}`,
    a.country,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Card className="text-center">
      <div
        className="w-18 h-18 mx-auto mb-4 rounded-full border-2 border-green-400/40 bg-green-400/10 flex items-center justify-center animate-pop-in"
        style={{ width: 72, height: 72 }}
      >
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <polyline
            points="6,17 13,24 26,10"
            stroke="#27AE60"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <h2 className="font-playfair font-bold text-2xl text-[#1A1410] mb-2">
        Order Confirmed!
      </h2>
      <p className="text-[#A08C6E] text-sm mb-5 leading-relaxed">
        Thank you, {state.name}!<br />
        We'll reach out shortly to confirm.
      </p>

      <div className="inline-block bg-[#FBF4E3] border border-[#E8DCC8] rounded-full px-6 py-2 mb-5">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#A08C6E] mb-0.5">
          Order ID
        </div>
        <div className="font-mono font-bold text-[#B8860B] text-base tracking-wide">
          {orderId}
        </div>
      </div>

      <div className="text-left bg-[#FDFAF4] border border-[#E8DCC8] rounded-xl overflow-hidden mb-5">
        <div className="px-4 py-2.5 bg-[#E8DCC8]">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#6B5C45]">
            📍 Delivery Address
          </span>
        </div>
        <div className="px-4 py-3 text-sm text-[#1A1410] leading-7">
          {addrStr}
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 mb-5">
        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        <span className="text-sm text-[#A08C6E]">
          Order received — confirmation coming soon
        </span>
      </div>

      {waLink && (
        <a
          href={waLink}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl text-white font-semibold mb-2 transition-all hover:-translate-y-0.5"
          style={{
            background: "#25D366",
            boxShadow: "0 4px 16px rgba(37,211,102,0.35)",
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z" />
            <path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.553 4.116 1.522 5.849L.057 23.486a.5.5 0 00.609.61l5.701-1.457A11.95 11.95 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22a9.95 9.95 0 01-5.073-1.389l-.362-.214-3.762.962.994-3.688-.235-.38A9.953 9.953 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" />
          </svg>
          Continue on WhatsApp
        </a>
      )}
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────
export default function CustomerPage() {
  const { sellerId } = useParams();
  const [step, setStep] = useState(0);
  const [config, setConfig] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dark, setDark] = useState(
    () => localStorage.getItem("darkMode") === "true",
  );
  const [orderId, setOrderId] = useState("");

  const [contact, setContact] = useState({
    name: "",
    email: "",
    whatsapp: "",
    instagram: "",
  });
  const [address, setAddress] = useState({
    country: "India",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [items, setItems] = useState([{ description: "", qty: 1 }]);
  const [paymentMethod, setPaymentMethod] = useState("");

  const gold = config.primary_color || "#B8860B";

  useEffect(() => {
    if (!sellerId) {
      setLoading(false);
      return;
    }
    getConfig(sellerId).then((r) => {
      if (r.success) {
        setConfig(r);
        document.title = (r.store_name || "Store") + " — Order";
      }
      setLoading(false);
    });
  }, [sellerId]);

  const handleSubmit = async () => {
    setSubmitting(true);
    const result = await placeOrder({
      sellerId,
      customerName: contact.name,
      customerEmail: contact.email,
      customerWhatsapp: contact.whatsapp,
      customerInstagram: contact.instagram,
      address,
      items,
      paymentMethod,
    });
    setSubmitting(false);
    if (result.success) {
      setOrderId(result.orderId);
      setStep(5);
    } else toast.error(result.error || "Failed to place order");
  };

  if (loading) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${dark ? "bg-[#16120C]" : "bg-[#FDFAF4]"}`}
      >
        <Spinner size={40} />
      </div>
    );
  }

  const steps = [
    <WelcomeStep
      config={config}
      gold={gold}
      dark={dark}
      onToggleDark={() => setDark((d) => !d)}
      onNext={() => setStep(1)}
    />,
    <ContactStep
      state={contact}
      onChange={(k, v) => setContact((c) => ({ ...c, [k]: v }))}
      onNext={() => setStep(2)}
      onBack={() => setStep(0)}
    />,
    <AddressStep
      state={address}
      onChange={(k, v) => setAddress((a) => ({ ...a, [k]: v }))}
      onNext={() => setStep(3)}
      onBack={() => setStep(1)}
    />,
    <ItemsStep
      items={items}
      onUpdate={(idx, k, v) =>
        setItems((its) =>
          its.map((it, i) => (i === idx ? { ...it, [k]: v } : it)),
        )
      }
      onAdd={() => setItems((its) => [...its, { description: "", qty: 1 }])}
      onRemove={(idx) => setItems((its) => its.filter((_, i) => i !== idx))}
      onNext={() => setStep(4)}
      onBack={() => setStep(2)}
    />,
    <PaymentStep
      selected={paymentMethod}
      onSelect={setPaymentMethod}
      onNext={handleSubmit}
      onBack={() => setStep(3)}
      loading={submitting}
    />,
    <SuccessStep
      state={{ ...contact, address, items, paymentMethod }}
      orderId={orderId}
      storeConfig={config}
      gold={gold}
    />,
  ];

  return (
    <div
      className={`min-h-screen flex flex-col items-center px-4 pb-10 transition-colors duration-300 font-dm ${dark ? "bg-[#16120C]" : "bg-[#FDFAF4]"}`}
    >
      <div className="w-full max-w-[500px] flex justify-end pt-4">
        <button
          onClick={() => {
            setDark((d) => !d);
            localStorage.setItem("darkMode", String(!dark));
          }}
          className={`w-9 h-9 rounded-full border flex items-center justify-center text-base transition-all hover:scale-110 ${dark ? "border-[#2E250F] bg-[#221C12] text-[#F5EDD8]" : "border-[#E8DCC8] bg-white text-[#1A1410]"}`}
        >
          {dark ? "☀" : "🌙"}
        </button>
      </div>
      <ProgressBar step={step} />
      <div className="w-full flex flex-col items-center">{steps[step]}</div>
      <p className="mt-5 text-[11px] text-[#A08C6E]">Powered by OrderFlow</p>
    </div>
  );
}
