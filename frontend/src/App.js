// frontend/src/App.js
import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  ShoppingCart,
  Package,
  CreditCard,
  X,
  AlertTriangle,
  Loader,
  CheckCircle,
} from "lucide-react";

/**
 * Simple, robust App.js for Vibe Mock Cart frontend
 *
 * Notes:
 * - Uses explicit Tailwind classes (no dynamic className templates)
 * - Matches the backend shapes:
 *    GET /api/products -> array
 *    GET /api/cart -> { items: [...], total: number }
 * - After any mutating request we re-fetch the cart to ensure consistency.
 */

// Configure API base (override with REACT_APP_API_URL if desired)
const API_BASE = (process.env.REACT_APP_API_URL || "http://localhost:5000") + "/api";

// Helpers
const formatPrice = (v) => {
  // backend returns numbers like 1499 — treat as full rupees (not cents)
  const n = Number(v || 0);
  // show two decimals
  return `₹${n.toFixed(2)}`;
};

// fetch with simple retry
const fetchWithRetry = async (url, opts = {}, retries = 2) => {
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, opts);
      const text = await res.text();
      let data;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = text;
      }
      if (!res.ok) {
        // Provide useful error message
        const msg = typeof data === "string" ? data : JSON.stringify(data);
        throw new Error(`HTTP ${res.status}: ${msg}`);
      }
      return data;
    } catch (err) {
      if (i === retries) throw err;
      // wait exponentially
      await new Promise((r) => setTimeout(r, 200 * 2 ** i));
    }
  }
};

/* -------------------------
   UI Helper Components
   ------------------------- */

const Alert = ({ message, type = "error", onClose }) => {
  if (!message) return null;
  const bg =
    type === "error"
      ? "bg-red-100 border border-red-400 text-red-700"
      : "bg-green-100 border border-green-400 text-green-700";
  return (
    <div
      className={`fixed top-4 right-4 z-50 p-3 rounded-lg shadow-md flex items-center ${bg}`}
      role="alert"
    >
      {type === "error" ? (
        <AlertTriangle className="w-5 h-5 mr-2" />
      ) : (
        <CheckCircle className="w-5 h-5 mr-2" />
      )}
      <div className="text-sm">{message}</div>
      <button
        onClick={onClose}
        className="ml-3 text-gray-700 hover:text-gray-900"
        aria-label="Close"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

const Modal = ({ open, title, onClose, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg">
        <div className="flex justify-between items-center p-4 border-b">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-900">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
};

/* -------------------------
   Subviews: Products, Cart, Checkout, Receipt
   ------------------------- */

const ProductsView = ({ products, loading, onAdd }) => {
  if (loading) {
    return (
      <div className="py-16 text-center text-gray-600">
        <Loader className="w-6 h-6 inline-block animate-spin mr-2" />
        Loading products...
      </div>
    );
  }
  if (!products || products.length === 0) {
    return <div className="py-16 text-center text-gray-600">No products available.</div>;
  }
  return (
    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {products.map((p) => (
        <div key={p.id} className="bg-white rounded-xl p-5 shadow-md flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">{p.name}</h3>
            <p className="text-sm text-gray-500 mt-2">{p.description || "High quality item."}</p>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="text-2xl font-extrabold text-lime-700">{formatPrice(p.price)}</div>
            <button
              onClick={() => onAdd(p.id)}
              className="ml-3 inline-flex items-center px-3 py-2 bg-lime-600 hover:bg-lime-700 text-white rounded-lg shadow"
            >
              <ShoppingCart className="w-4 h-4 mr-2" />
              Add
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

const CartView = ({ items, total, onInc, onDec, onRemove, onCheckoutClick }) => {
  if (!items || items.length === 0) {
    return (
      <div className="p-8 text-center bg-white rounded-xl shadow-inner">
        <ShoppingCart className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <div className="text-lg text-gray-700">Your cart is empty</div>
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="mt-4 inline-flex items-center text-lime-600 hover:text-lime-800"
        >
          <Package className="w-4 h-4 mr-1" />
          Continue shopping
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl shadow divide-y">
        {items.map((it) => (
          <div key={it.id} className="p-4 flex items-center justify-between">
            <div className="min-w-0">
              <div className="font-semibold text-gray-800 truncate">{it.name}</div>
              <div className="text-sm text-gray-500">{formatPrice(it.price)} each</div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center border rounded-lg overflow-hidden">
                <button
                  onClick={() => onDec(it.id)}
                  disabled={it.qty <= 1}
                  className="px-3 py-1 hover:bg-gray-100 disabled:opacity-50"
                >
                  -
                </button>
                <div className="px-4 font-medium">{it.qty}</div>
                <button onClick={() => onInc(it.id)} className="px-3 py-1 hover:bg-gray-100">
                  +
                </button>
              </div>

              <div className="text-right w-28 font-bold text-gray-800">{formatPrice(it.price * it.qty)}</div>

              <button
                onClick={() => onRemove(it.id)}
                className="p-2 rounded-full text-red-600 hover:bg-red-50"
                aria-label={`Remove ${it.name}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-yellow-100 p-4 rounded-xl shadow">
        <div className="flex justify-between items-center">
          <div className="text-lg font-bold">Total</div>
          <div className="text-2xl font-extrabold text-lime-700">{formatPrice(total)}</div>
        </div>

        <div className="mt-4">
          <button
            onClick={onCheckoutClick}
            className="w-full inline-flex items-center justify-center px-4 py-3 bg-lime-600 hover:bg-lime-700 text-white rounded-lg"
          >
            <CreditCard className="w-4 h-4 mr-2" />
            Checkout
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------
   App main
   ------------------------- */

export default function App() {
  const [products, setProducts] = useState([]);
  const [cartItems, setCartItems] = useState([]); // from backend: { id, productId, name, price, qty }
  const [cartTotal, setCartTotal] = useState(0);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [alert, setAlert] = useState({ msg: "", type: "error" });

  // modals / receipt
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const data = await fetchWithRetry(`${API_BASE}/products`);
      // backend returns an array
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("products error", err);
      setAlert({ msg: `Failed to load products: ${err.message}`, type: "error" });
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  // Fetch cart
  const fetchCart = useCallback(async () => {
    try {
      const data = await fetchWithRetry(`${API_BASE}/cart`);
      // expected shape: { items: [...], total: number }
      const items = Array.isArray(data.items) ? data.items : [];
      // compute subtotal on client
      const withSubtotal = items.map((it) => ({
        ...it,
        subtotal: (it.price || 0) * (it.qty || 0),
      }));
      setCartItems(withSubtotal);
      setCartTotal(typeof data.total === "number" ? data.total : withSubtotal.reduce((s, it) => s + (it.price * it.qty), 0));
    } catch (err) {
      console.error("cart error", err);
      // don't show fatal error for cart; it may be empty
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchCart();
  }, [fetchProducts, fetchCart]);

  // Add to cart
  const addToCart = async (productId) => {
    try {
      await fetchWithRetry(`${API_BASE}/cart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, qty: 1 }),
      });
      await fetchCart();
      setAlert({ msg: "Added to cart", type: "success" });
    } catch (err) {
      console.error("add error", err);
      setAlert({ msg: `Failed to add: ${err.message}`, type: "error" });
    }
  };

  // Update qty (PUT)
  const changeQty = async (cartId, newQty) => {
    if (newQty < 1) return removeItem(cartId);
    try {
      await fetchWithRetry(`${API_BASE}/cart/${cartId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qty: newQty }),
      });
      await fetchCart();
      setAlert({ msg: "Cart updated", type: "success" });
    } catch (err) {
      console.error("update qty error", err);
      setAlert({ msg: `Failed to update: ${err.message}`, type: "error" });
      await fetchCart();
    }
  };

  // Remove item
  const removeItem = async (cartId) => {
    try {
      await fetchWithRetry(`${API_BASE}/cart/${cartId}`, { method: "DELETE" });
      await fetchCart();
      setAlert({ msg: "Removed from cart", type: "success" });
    } catch (err) {
      console.error("remove error", err);
      setAlert({ msg: `Failed to remove: ${err.message}`, type: "error" });
      await fetchCart();
    }
  };

  // Checkout
  const handleCheckout = async (name, email) => {
    // build payload from cartItems
    const payload = {
      cartItems: cartItems.map((it) => ({ productId: it.productId, qty: it.qty })),
      name,
      email,
    };
    try {
      const data = await fetchWithRetry(`${API_BASE}/cart/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      // backend returns { receipt: {...} }
      setReceipt(data?.receipt || null);
      setCheckoutOpen(false);
      // refresh cart (should be cleared by server)
      await fetchCart();
      setAlert({ msg: "Checkout successful", type: "success" });
    } catch (err) {
      console.error("checkout error", err);
      setAlert({ msg: `Checkout failed: ${err.message}`, type: "error" });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="sticky top-0 bg-white shadow z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <h1 className="text-2xl font-extrabold text-lime-700">Vibe Mock Cart</h1>
            <span className="text-sm text-gray-500">Demo</span>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="px-3 py-2 rounded-md text-sm text-gray-700 hover:bg-gray-100"
            >
              Products
            </button>

            <button
              onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" })}
              className="relative px-3 py-2 rounded-md text-sm text-gray-700 hover:bg-gray-100 flex items-center"
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              Cart
              {cartItems.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">
                  {cartItems.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl mx-auto py-8 px-4">
        {/* Products */}
        <section id="products" className="mb-10">
          <h2 className="text-2xl font-bold mb-4">Products</h2>
          <ProductsView products={products} loading={loadingProducts} onAdd={addToCart} />
        </section>

        {/* Cart */}
        <section id="cart" className="mb-10">
          <h2 className="text-2xl font-bold mb-4">Cart</h2>
          <CartView
            items={cartItems}
            total={cartTotal}
            onInc={(id) => {
              const item = cartItems.find((i) => i.id === id);
              changeQty(id, (item?.qty || 1) + 1);
            }}
            onDec={(id) => {
              const item = cartItems.find((i) => i.id === id);
              changeQty(id, Math.max(1, (item?.qty || 1) - 1));
            }}
            onRemove={removeItem}
            onCheckoutClick={() => setCheckoutOpen(true)}
          />
        </section>
      </main>

      {/* Alert */}
      <Alert
        message={alert.msg}
        type={alert.type}
        onClose={() => setAlert({ msg: "", type: "error" })}
      />

      {/* Checkout Modal */}
      <Modal open={checkoutOpen} title="Checkout" onClose={() => setCheckoutOpen(false)}>
        <CheckoutForm onComplete={handleCheckout} onCancel={() => setCheckoutOpen(false)} />
      </Modal>

      {/* Receipt Modal */}
      <Modal open={!!receipt} title="Receipt" onClose={() => setReceipt(null)}>
        {receipt ? (
          <div>
            <div className="text-center">
              <CheckCircle className="w-12 h-12 text-lime-600 mx-auto mb-2" />
              <h3 className="text-lg font-semibold">Thank you!</h3>
            </div>

            <div className="mt-4 bg-gray-50 p-3 rounded">
              <div className="text-sm text-gray-600 mb-2">
                <strong>Receipt ID:</strong> <span className="font-mono">{receipt.id}</span>
              </div>
              <div className="text-sm text-gray-600">
                <strong>Total:</strong> <span className="font-medium">{formatPrice(receipt.total)}</span>
              </div>
              <div className="text-sm text-gray-600 mt-2">
                <strong>Date:</strong> {new Date(receipt.timestamp).toLocaleString()}
              </div>
              {receipt.name && <div className="text-sm text-gray-600 mt-1"><strong>Name:</strong> {receipt.name}</div>}
            </div>

            <div className="mt-4">
              <button onClick={() => setReceipt(null)} className="w-full inline-flex justify-center py-2 bg-lime-600 text-white rounded">
                Close
              </button>
            </div>
          </div>
        ) : (
          <div>No receipt available</div>
        )}
      </Modal>
    </div>
  );
}

/* -------------------------
   CheckoutForm component placed after export for clarity
   (could be moved above)
   ------------------------- */

function CheckoutForm({ onComplete, onCancel }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (!name || !email) {
      setErr("Please enter name and email");
      return;
    }
    setLoading(true);
    try {
      await onComplete(name, email);
    } catch (ex) {
      setErr(ex.message || "Checkout failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {err && <div className="p-2 bg-red-100 text-red-700 rounded">{err}</div>}
      <div>
        <label className="block text-sm font-medium text-gray-700">Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 block w-full border rounded p-2" />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700">Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 block w-full border rounded p-2" />
      </div>

      <div className="flex space-x-2">
        <button type="submit" disabled={loading} className="flex-1 inline-flex items-center justify-center py-2 bg-lime-600 text-white rounded">
          {loading ? <><Loader className="w-4 h-4 mr-2 animate-spin" /> Processing...</> : "Place order"}
        </button>
        <button type="button" onClick={onCancel} className="flex-1 py-2 border rounded">
          Cancel
        </button>
      </div>
    </form>
  );
}
