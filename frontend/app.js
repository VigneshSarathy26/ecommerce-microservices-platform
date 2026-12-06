(() => {
  'use strict';

  // Fallback catalog aligned with tests/test-data/products.json + Amazon-style extras
  const DEMO_PRODUCTS = [
    {
      id: 'prod-101',
      sku: 'SKU-LAPTOP-001',
      name: 'ProBook 15 Laptop (16GB RAM, 512GB NVMe SSD, 15.6" IPS)',
      category: 'Electronics',
      brand: 'TechCorp',
      price: 1299.99,
      listPrice: 1499.99,
      stock: 50,
      rating: 4.8,
      reviewCount: 412,
      prime: true,
      deal: 'Limited time deal',
      description: 'Ultra-thin aluminum workstation laptop engineered for cloud development, creative workflows, and all-day battery life.',
    },
    {
      id: 'prod-102',
      sku: 'SKU-HEADPHONES-002',
      name: 'Studio Wireless Headphones with Adaptive Noise Cancellation',
      category: 'Audio',
      brand: 'SoundWave',
      price: 249.99,
      listPrice: 299.99,
      stock: 120,
      rating: 4.7,
      reviewCount: 1284,
      prime: true,
      deal: 'Best Seller',
      description: '40-hour battery life, multipoint Bluetooth 5.3, and studio-calibrated acoustic drivers for crystal-clear audio.',
    },
    {
      id: 'prod-103',
      sku: 'SKU-KEYBOARD-003',
      name: 'Mechanical Keyboard RGB Hot-Swappable Tactile Switches',
      category: 'Accessories',
      brand: 'KeyCraft',
      price: 149.50,
      listPrice: 179.99,
      stock: 75,
      rating: 4.6,
      reviewCount: 689,
      prime: true,
      deal: '',
      description: 'CNC aluminum frame, per-key RGB lighting, PBT keycaps, and wired/wireless tri-mode connectivity.',
    },
    {
      id: 'prod-104',
      sku: 'SKU-MONITOR-004',
      name: 'UltraSharp 27" 4K USB-C Hub Monitor (90W Power Delivery)',
      category: 'Electronics',
      brand: 'TechCorp',
      price: 449.00,
      listPrice: 549.00,
      stock: 28,
      rating: 4.8,
      reviewCount: 530,
      prime: true,
      deal: 'Save 18%',
      description: 'Factory-calibrated 4K IPS panel with built-in KVM switch, RJ45 Ethernet, and single-cable laptop charging.',
    },
    {
      id: 'prod-105',
      sku: 'SKU-EARBUDS-005',
      name: 'Pulse Pro True Wireless Earbuds with Spatial Audio',
      category: 'Audio',
      brand: 'SoundWave',
      price: 129.99,
      listPrice: 169.99,
      stock: 94,
      rating: 4.5,
      reviewCount: 918,
      prime: true,
      deal: 'Limited time deal',
      description: 'IPX5 sweat-resistant wireless earbuds with active noise cancellation and wireless charging case.',
    },
    {
      id: 'prod-106',
      sku: 'SKU-MOUSE-006',
      name: 'ErgoTrack Wireless Precision Mouse with MagSpeed Scroll',
      category: 'Accessories',
      brand: 'KeyCraft',
      price: 89.99,
      listPrice: 99.99,
      stock: 140,
      rating: 4.9,
      reviewCount: 2150,
      prime: true,
      deal: 'Amazon\'s Choice',
      description: 'Sculpted ergonomic mouse tracking on glass with 8000 DPI sensor and quiet magnetic scroll wheel.',
    },
    {
      id: 'prod-107',
      sku: 'SKU-COFFEE-007',
      name: 'BaristaSmart Espresso & Pour-Over Coffee Station',
      category: 'Home & Kitchen',
      brand: 'HomeCraft',
      price: 219.00,
      listPrice: 279.00,
      stock: 19,
      rating: 4.4,
      reviewCount: 345,
      prime: true,
      deal: 'Save 22%',
      description: '15-bar thermal block espresso machine with built-in conical burr grinder and precision steam wand.',
    },
    {
      id: 'prod-108',
      sku: 'SKU-WATCH-008',
      name: 'Apex Fit GPS Smartwatch (AMOLED, 14-Day Battery)',
      category: 'Wearables',
      brand: 'PulseTech',
      price: 199.95,
      listPrice: 249.95,
      stock: 42,
      rating: 4.5,
      reviewCount: 774,
      prime: true,
      deal: '',
      description: 'Dual-band GPS, continuous heart rate & SpO2 tracking, 5ATM water resistance, and offline music storage.',
    },
    {
      id: 'prod-109',
      sku: 'SKU-SSD-009',
      name: 'HyperDrive 2TB Portable NVMe SSD (2000MB/s USB 3.2)',
      category: 'Electronics',
      brand: 'TechCorp',
      price: 164.99,
      listPrice: 219.99,
      stock: 65,
      rating: 4.8,
      reviewCount: 1520,
      prime: true,
      deal: 'Best Seller',
      description: 'Rugged IP65 pocket SSD with hardware AES-256 encryption for fast 4K video and backup workflows.',
    },
    {
      id: 'prod-110',
      sku: 'SKU-WEBCAM-010',
      name: 'StreamCam 4K HDR Studio Webcam with Dual Stereo Mics',
      category: 'Accessories',
      brand: 'KeyCraft',
      price: 119.00,
      listPrice: 149.00,
      stock: 52,
      rating: 4.3,
      reviewCount: 289,
      prime: false,
      deal: '',
      description: 'Sony STARVIS sensor, auto-framing AI, and built-in privacy shutter for crisp remote meetings.',
    },
    {
      id: 'prod-111',
      sku: 'SKU-AIRPURIFIER-011',
      name: 'PureAir HEPA H13 Smart Room Purifier (Covers 900 sq ft)',
      category: 'Home & Kitchen',
      brand: 'HomeCraft',
      price: 159.99,
      listPrice: 199.99,
      stock: 8,
      rating: 4.7,
      reviewCount: 641,
      prime: true,
      deal: 'Only 8 left',
      description: 'Whisper-quiet 22dB sleep mode, real-time PM2.5 air quality ring, and voice assistant compatibility.',
    },
    {
      id: 'prod-112',
      sku: 'SKU-SPEAKER-012',
      name: 'EchoSphere 360 Hi-Fi Smart Speaker with Dolby Atmos',
      category: 'Audio',
      brand: 'SoundWave',
      price: 179.00,
      listPrice: 229.00,
      stock: 37,
      rating: 4.6,
      reviewCount: 492,
      prime: true,
      deal: 'Save 22%',
      description: 'Room-filling spatial audio speaker with automatic room acoustics calibration and multi-room sync.',
    },
  ];

  const HERO_SLIDES = [
    {
      eyebrow: 'PRIME TECH EVENT',
      title: 'Up to 35% off Laptops, Audio & Smart Gear',
      subtitle: 'Powered by 18 cloud-native microservices with real-time inventory, saga orders, and instant tracking.',
      filter: 'Deals',
    },
    {
      eyebrow: 'NEW ARRIVALS',
      title: 'Upgrade Your Home Office & Studio Setup',
      subtitle: '4K USB-C monitors, hot-swappable RGB keyboards, and noise-cancelling studio headphones.',
      filter: 'Accessories',
    },
    {
      eyebrow: 'MEMBER PERKS',
      title: 'Extra Savings with SAVE10 & WELCOME20',
      subtitle: 'Apply promo codes right inside your Shopping Cart via Coupon & Pricing microservices.',
      filter: 'All',
    },
  ];

  const state = {
    products: [...DEMO_PRODUCTS],
    cart: loadLocal('sz_cart', []),
    wishlist: loadLocal('sz_wishlist', []),
    orders: loadLocal('sz_orders', []),
    reviewsByProduct: loadLocal('sz_reviews', {
      'prod-101': [
        { author: 'Alex M.', rating: 5, comment: 'Blazing fast compile times and crisp 15.6" screen.', createdAt: '2026-11-18' },
        { author: 'Priya K.', rating: 5, comment: 'Lightweight aluminum chassis, battery easily lasts 11 hours.', createdAt: '2026-11-22' },
      ],
      'prod-102': [
        { author: 'Jordan T.', rating: 5, comment: 'ANC blocks out office chatter completely. Super comfortable.', createdAt: '2026-11-29' },
      ],
    }),
    user: loadLocal('sz_user', null),
    token: loadLocal('sz_token', null),
    coupon: null,
    filters: {
      category: 'All',
      query: '',
      minRating: 0,
      maxPrice: 99999,
      primeOnly: false,
      inStockOnly: true,
      sort: 'featured',
    },
    heroIndex: 0,
    authMode: 'login',
    activeProductId: null,
  };

  function loadLocal(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }

  async function apiFetch(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };
    if (state.token) {
      headers.Authorization = `Bearer ${state.token}`;
    }
    const response = await fetch(path, { ...options, headers });
    const text = await response.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }
    return { ok: response.ok, status: response.status, data };
  }

  function formatMoney(amount) {
    return `$${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function splitPrice(amount) {
    const fixed = Number(amount || 0).toFixed(2);
    const [whole, cents] = fixed.split('.');
    return {
      whole: Number(whole).toLocaleString('en-US'),
      cents,
    };
  }

  function renderStars(rating) {
    const full = Math.round(Number(rating || 4.5));
    return '★'.repeat(Math.min(5, full)) + '☆'.repeat(Math.max(0, 5 - full));
  }

  function productArtSvg(category) {
    const icons = {
      Electronics: '<rect x="18" y="20" width="84" height="54" rx="4" fill="#232f3e"/><rect x="24" y="26" width="72" height="42" fill="#4aa3df"/><path d="M10 78h100l-8 10H18z" fill="#8d99ae"/>',
      Audio: '<path d="M30 62v-10a30 30 0 0 1 60 0v10" fill="none" stroke="#232f3e" stroke-width="7"/><rect x="22" y="56" width="14" height="28" rx="6" fill="#ff9900"/><rect x="84" y="56" width="14" height="28" rx="6" fill="#ff9900"/>',
      Accessories: '<rect x="16" y="34" width="88" height="44" rx="6" fill="#232f3e"/><rect x="24" y="42" width="10" height="8" rx="1" fill="#febd69"/><rect x="38" y="42" width="10" height="8" rx="1" fill="#4aa3df"/><rect x="52" y="42" width="10" height="8" rx="1" fill="#2ecc71"/><rect x="66" y="42" width="10" height="8" rx="1" fill="#ff6b6b"/><rect x="80" y="42" width="16" height="8" rx="1" fill="#febd69"/><rect x="28" y="56" width="64" height="10" rx="2" fill="#e6e6e6"/>',
      'Home & Kitchen': '<rect x="34" y="24" width="52" height="62" rx="6" fill="#37475a"/><circle cx="60" cy="52" r="16" fill="#febd69"/><circle cx="60" cy="52" r="8" fill="#232f3e"/>',
      Wearables: '<rect x="44" y="16" width="32" height="88" rx="8" fill="#37475a"/><rect x="36" y="34" width="48" height="52" rx="12" fill="#131921"/><circle cx="60" cy="60" r="14" fill="none" stroke="#00a8e1" stroke-width="4"/>',
    };
    return `<svg viewBox="0 0 120 110" width="130" height="115" aria-hidden="true">${icons[category] || icons.Electronics}</svg>`;
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.add('hidden'), 3200);
  }

  // Gateway & Live Catalog Hydration
  async function checkGatewayAndLoadCatalog() {
    const dot = document.getElementById('gatewayStatusDot');
    const txt = document.getElementById('gatewayStatusText');
    try {
      const health = await apiFetch('/health');
      if (health.ok) {
        dot.classList.add('online');
        dot.classList.remove('offline');
        txt.textContent = 'API Gateway Online (18 Microservices)';
      } else {
        throw new Error('Unhealthy');
      }

      const prodRes = await apiFetch('/api/products');
      const liveItems = Array.isArray(prodRes.data)
        ? prodRes.data
        : prodRes.data?.data || prodRes.data?.products || [];
      if (liveItems.length > 0) {
        const mapped = liveItems.map((p, idx) => ({
          id: p.id || p._id || `live-${idx}`,
          sku: p.sku || `SKU-${idx + 1}`,
          name: p.name,
          category: p.category || 'Electronics',
          brand: p.brand || 'ShopZone',
          price: Number(p.price || 99.99),
          listPrice: Number(p.listPrice || (Number(p.price || 99.99) * 1.15).toFixed(2)),
          stock: p.stock ?? p.initial_stock ?? 25,
          rating: Number(p.rating || 4.6),
          reviewCount: Number(p.reviewCount || 120),
          prime: p.prime !== false,
          deal: p.deal || '',
          description: p.description || `${p.name} — fulfilled directly via ShopZone microservices.`,
        }));
        const existingSkus = new Set(mapped.map((m) => m.sku));
        state.products = [...mapped, ...DEMO_PRODUCTS.filter((d) => !existingSkus.has(d.sku))];
        renderProducts();
      }
    } catch {
      dot.classList.add('offline');
      dot.classList.remove('online');
      txt.textContent = 'Standalone Demo Mode (Gateway Offline)';
    }
  }

  // Filtering & Rendering Products
  function getFilteredProducts() {
    const { category, query, minRating, maxPrice, primeOnly, inStockOnly, sort } = state.filters;
    const q = query.trim().toLowerCase();

    let items = state.products.filter((p) => {
      if (category === 'Deals' && !p.deal) return false;
      if (category !== 'All' && category !== 'Deals' && p.category !== category) return false;
      if (q && !(`${p.name} ${p.brand} ${p.category} ${p.sku}`.toLowerCase().includes(q))) return false;
      if (p.rating < minRating) return false;
      if (p.price > maxPrice) return false;
      if (primeOnly && !p.prime) return false;
      if (inStockOnly && p.stock <= 0) return false;
      return true;
    });

    if (sort === 'price-asc') items.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') items.sort((a, b) => b.price - a.price);
    else if (sort === 'rating') items.sort((a, b) => b.rating - a.rating);

    return items;
  }

  function renderProducts() {
    const grid = document.getElementById('productGrid');
    const summary = document.getElementById('resultsSummary');
    const items = getFilteredProducts();

    const qText = state.filters.query ? ` for "${state.filters.query}"` : '';
    const catText = state.filters.category !== 'All' ? ` in ${state.filters.category}` : '';
    summary.textContent = `Showing ${items.length} result${items.length === 1 ? '' : 's'}${qText}${catText}`;

    if (items.length === 0) {
      grid.innerHTML = `
        <div class="product-card" style="grid-column: 1 / -1; text-align:center; padding: 36px;">
          <h3>No matching products found</h3>
          <p>Try clearing your search or adjusting the department/price filters.</p>
          <button type="button" class="btn-amz-primary" id="resetFiltersBtn">Reset Filters</button>
        </div>
      `;
      document.getElementById('resetFiltersBtn')?.addEventListener('click', resetFilters);
      return;
    }

    grid.innerHTML = items.map((p) => {
      const priceParts = splitPrice(p.price);
      const isWishlisted = state.wishlist.some((w) => w.id === p.id);
      return `
        <article class="product-card" data-id="${p.id}">
          <div>
            <div class="product-thumb" data-open-product="${p.id}">
              ${p.deal ? `<span class="deal-badge">${p.deal}</span>` : ''}
              ${productArtSvg(p.category)}
            </div>
            <div class="product-brand">${p.brand} &middot; ${p.category}</div>
            <h3 class="product-title" data-open-product="${p.id}">${p.name}</h3>
            <div class="product-rating">
              <span class="stars" aria-label="${p.rating} out of 5 stars">${renderStars(p.rating)}</span>
              <span class="review-count">(${p.reviewCount.toLocaleString()})</span>
            </div>
            <div class="product-price-block">
              <span class="price-whole">$${priceParts.whole}</span><span class="price-cents">${priceParts.cents}</span>
              ${p.listPrice > p.price ? `<span class="price-list">${formatMoney(p.listPrice)}</span>` : ''}
            </div>
            <div class="product-delivery">
              ${p.prime ? '<span class="prime-badge">✓prime</span> FREE delivery <strong>Tomorrow</strong>' : 'Standard FREE shipping'}
            </div>
            <div class="product-stock ${p.stock <= 10 ? 'low' : ''}">
              ${p.stock <= 10 ? `Only ${p.stock} left in stock - order soon` : 'In Stock'}
            </div>
          </div>
          <div class="product-actions">
            <div class="product-action-row">
              <button type="button" class="btn-amz-primary" data-add-cart="${p.id}">Add to Cart</button>
              <button type="button" class="btn-amz-orange" data-buy-now="${p.id}">Buy Now</button>
            </div>
            <button type="button" class="btn-amz-light" data-toggle-wish="${p.id}">
              ${isWishlisted ? '♥ Saved in Wishlist' : '♡ Add to Wishlist'}
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  function resetFilters() {
    state.filters = {
      category: 'All',
      query: '',
      minRating: 0,
      maxPrice: 99999,
      primeOnly: false,
      inStockOnly: true,
      sort: 'featured',
    };
    document.getElementById('searchInput').value = '';
    document.getElementById('searchCategory').value = 'All';
    document.getElementById('sortSelect').value = 'featured';
    document.getElementById('primeOnlyToggle').checked = false;
    document.getElementById('inStockOnlyToggle').checked = true;
    syncFilterHighlights();
    renderProducts();
  }

  function syncFilterHighlights() {
    document.querySelectorAll('#categoryNav .amz-subnav-link').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.category === state.filters.category);
    });
    document.querySelectorAll('#sidebarCategories .filter-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.category === state.filters.category);
    });
  }

  // Cart & Checkout
  async function addToCart(productId, quantity = 1) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;

    const existing = state.cart.find((c) => c.productId === product.id);
    if (existing) {
      existing.quantity += quantity;
    } else {
      state.cart.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        price: product.price,
        quantity,
      });
    }
    saveLocal('sz_cart', state.cart);
    renderCart();
    showToast(`Added "${product.name.slice(0, 32)}..." to Cart`);

    if (state.token && state.user) {
      apiFetch('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({
          userId: state.user.id || state.user.email,
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity,
        }),
      }).catch(() => {});
    }
  }

  function computeCartTotals() {
    const subtotal = state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    let discount = 0;
    if (state.coupon) {
      if (state.coupon.type === 'PERCENTAGE') {
        discount = subtotal * (state.coupon.value / 100);
        if (state.coupon.maxDiscount) discount = Math.min(discount, state.coupon.maxDiscount);
      } else if (subtotal >= (state.coupon.minOrder || 0)) {
        discount = state.coupon.value;
      }
    }
    discount = Math.min(subtotal, Number(discount.toFixed(2)));
    const afterDiscount = Math.max(0, subtotal - discount);
    const shipping = afterDiscount === 0 || afterDiscount >= 35 ? 0 : 6.99;
    const tax = Number((afterDiscount * 0.08).toFixed(2));
    const total = Number((afterDiscount + shipping + tax).toFixed(2));
    return { subtotal, discount, shipping, tax, total };
  }

  function renderCart() {
    const totalQty = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartCount').textContent = totalQty;

    const listEl = document.getElementById('cartItemsList');
    if (state.cart.length === 0) {
      listEl.innerHTML = '<p style="color:#565959;">Your ShopZone Cart is empty. Add items from the catalog to get started.</p>';
    } else {
      listEl.innerHTML = state.cart.map((item) => `
        <div class="cart-item">
          <div>
            <div class="cart-item-title">${item.name}</div>
            <div style="font-size:12px; color:#565959;">SKU: ${item.sku}</div>
            <div class="cart-item-controls">
              <button type="button" class="qty-btn" data-qty-dec="${item.productId}">-</button>
              <span>${item.quantity}</span>
              <button type="button" class="qty-btn" data-qty-inc="${item.productId}">+</button>
              <button type="button" class="link-danger" data-remove-cart="${item.productId}">Delete</button>
            </div>
          </div>
          <div style="font-weight:700; white-space:nowrap;">${formatMoney(item.price * item.quantity)}</div>
        </div>
      `).join('');
    }

    const totals = computeCartTotals();
    document.getElementById('summarySubtotal').textContent = formatMoney(totals.subtotal);
    document.getElementById('summaryDiscount').textContent = `-${formatMoney(totals.discount)}`;
    document.getElementById('summaryShipping').textContent = totals.shipping === 0 ? 'FREE' : formatMoney(totals.shipping);
    document.getElementById('summaryTax').textContent = formatMoney(totals.tax);
    document.getElementById('summaryTotal').textContent = formatMoney(totals.total);
  }

  async function applyCoupon() {
    const code = document.getElementById('couponInput').value.trim().toUpperCase();
    const feedback = document.getElementById('couponFeedback');
    const totals = computeCartTotals();

    if (!code) return;

    // Try live coupon-service first if signed in
    if (state.token) {
      try {
        const res = await apiFetch('/api/coupons/validate', {
          method: 'POST',
          body: JSON.stringify({ code, orderAmount: totals.subtotal }),
        });
        if (res.ok && res.data.valid !== false) {
          state.coupon = {
            code,
            type: res.data.discountType || 'FIXED',
            value: Number(res.data.discountValue || res.data.discountAmount || 10),
          };
          feedback.style.color = '#007600';
          feedback.textContent = `Applied promo code ${code}!`;
          renderCart();
          return;
        }
      } catch {
        // Fallback below
      }
    }

    const demoCoupons = {
      SAVE10: { code: 'SAVE10', type: 'PERCENTAGE', value: 10, maxDiscount: 150, minOrder: 0 },
      WELCOME20: { code: 'WELCOME20', type: 'FIXED', value: 20, minOrder: 100 },
    };

    const match = demoCoupons[code];
    if (!match) {
      state.coupon = null;
      feedback.style.color = '#b12704';
      feedback.textContent = 'Invalid coupon. Try SAVE10 or WELCOME20.';
    } else if (totals.subtotal < match.minOrder) {
      state.coupon = null;
      feedback.style.color = '#b12704';
      feedback.textContent = `${code} requires a minimum subtotal of ${formatMoney(match.minOrder)}.`;
    } else {
      state.coupon = match;
      feedback.style.color = '#007600';
      feedback.textContent = `Applied ${code}!`;
    }
    renderCart();
  }

  async function placeOrder() {
    if (state.cart.length === 0) {
      showToast('Your cart is empty.');
      return;
    }
    const totals = computeCartTotals();
    const orderId = `ORD-${Date.now().toString().slice(-6)}`;
    const street = document.getElementById('shipStreet').value.trim() || '100 Market St';
    const city = document.getElementById('shipCity').value.trim() || 'San Francisco';
    const stateAddr = document.getElementById('shipState').value.trim() || 'CA';
    const postalCode = document.getElementById('shipZip').value.trim() || '94105';
    const method = document.getElementById('payMethod').value;

    let trackingNumber = `TRK${Math.floor(100000000 + Math.random() * 900000000)}`;
    let liveSynced = false;

    if (state.token) {
      try {
        for (const item of state.cart) {
          await apiFetch('/api/inventory/reserve', {
            method: 'POST',
            body: JSON.stringify({ order_id: orderId, sku: item.sku, quantity: item.quantity }),
          });
        }
        const orderRes = await apiFetch('/api/orders', {
          method: 'POST',
          body: JSON.stringify({
            orderId,
            items: state.cart.map((i) => ({
              productId: i.productId,
              sku: i.sku,
              quantity: i.quantity,
              price: i.price,
            })),
            totalAmount: totals.total,
          }),
        });
        await apiFetch('/api/payments', {
          method: 'POST',
          body: JSON.stringify({
            orderId: orderRes.data?.id || orderId,
            amount: totals.total,
            method,
            simulateSuccess: true,
          }),
        });
        const shipRes = await apiFetch('/api/shipping', {
          method: 'POST',
          body: JSON.stringify({
            order_id: orderRes.data?.id || orderId,
            user_id: state.user?.email || 'guest@example.com',
            carrier: 'FedEx',
            address: { street, city, state: stateAddr, postal_code: postalCode, country: 'US' },
          }),
        });
        if (shipRes.ok && shipRes.data?.tracking_number) {
          trackingNumber = shipRes.data.tracking_number;
        }
        liveSynced = true;
      } catch {
        // Fallback to local order record if any backend service is offline
      }
    }

    const orderRecord = {
      id: orderId,
      createdAt: new Date().toISOString(),
      items: [...state.cart],
      total: totals.total,
      status: 'CONFIRMED',
      shipmentStatus: 'IN_TRANSIT',
      trackingNumber,
      address: `${street}, ${city}, ${stateAddr} ${postalCode}`,
      liveSynced,
    };

    state.orders.unshift(orderRecord);
    saveLocal('sz_orders', state.orders);
    state.cart = [];
    state.coupon = null;
    saveLocal('sz_cart', state.cart);
    document.getElementById('checkoutPanel').classList.add('hidden');
    closeDrawers();
    renderCart();
    openOrdersModal();
    showToast(`Order ${orderId} placed! Tracking: ${trackingNumber}`);
  }

  // Wishlist
  function toggleWishlist(productId) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;
    const idx = state.wishlist.findIndex((w) => w.id === productId);
    if (idx >= 0) {
      state.wishlist.splice(idx, 1);
      showToast('Removed from Wishlist');
    } else {
      state.wishlist.push(product);
      showToast(`Saved "${product.name.slice(0, 28)}..." to Wishlist`);
    }
    saveLocal('sz_wishlist', state.wishlist);
    renderWishlist();
    renderProducts();
  }

  function renderWishlist() {
    document.getElementById('wishlistCount').textContent = state.wishlist.length;
    const el = document.getElementById('wishlistItemsList');
    if (state.wishlist.length === 0) {
      el.innerHTML = '<p style="color:#565959;">Your Wishlist is empty. Save products you want to buy later.</p>';
      return;
    }
    el.innerHTML = state.wishlist.map((item) => `
      <div class="cart-item">
        <div>
          <div class="cart-item-title">${item.name}</div>
          <div style="font-weight:700; margin-top:4px;">${formatMoney(item.price)}</div>
          <div class="cart-item-controls">
            <button type="button" class="btn-amz-primary" data-wish-to-cart="${item.id}">Move to Cart</button>
            <button type="button" class="link-danger" data-toggle-wish="${item.id}">Remove</button>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Auth
  function updateAuthUI() {
    const greeting = document.getElementById('accountGreeting');
    const promoTitle = document.getElementById('promoCardTitle');
    const promoBtn = document.getElementById('promoSignInBtn');
    const authForm = document.getElementById('authForm');
    const signedInPanel = document.getElementById('signedInPanel');

    if (state.user) {
      const name = state.user.firstName || state.user.email.split('@')[0];
      greeting.textContent = `Hello, ${name}`;
      promoTitle.textContent = `Welcome back, ${name}`;
      promoBtn.textContent = 'View Orders & Account';
      authForm.classList.add('hidden');
      signedInPanel.classList.remove('hidden');
      document.getElementById('signedInEmail').textContent = state.user.email;
    } else {
      greeting.textContent = 'Hello, Sign in';
      promoTitle.textContent = 'Sign in for the best experience';
      promoBtn.textContent = 'Sign in securely';
      authForm.classList.remove('hidden');
      signedInPanel.classList.add('hidden');
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value;
    const firstName = document.getElementById('authFirstName').value.trim() || 'Shopper';
    const lastName = document.getElementById('authLastName').value.trim() || 'User';
    const errEl = document.getElementById('authError');
    errEl.classList.add('hidden');

    try {
      if (state.authMode === 'register') {
        const reg = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password, firstName, lastName }),
        });
        if (!reg.ok && reg.status !== 409) {
          throw new Error(reg.data?.error?.message || 'Registration failed');
        }
      }
      const login = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (login.ok && (login.data.token || login.data.accessToken)) {
        state.token = login.data.token || login.data.accessToken;
        state.user = login.data.user || { id: email, email, firstName };
      } else if (!login.ok && login.status !== 401) {
        // Offline demo login fallback
        state.token = null;
        state.user = { id: email, email, firstName };
      } else {
        throw new Error(login.data?.error?.message || 'Invalid email or password');
      }
    } catch (err) {
      if (err.message.includes('Failed to fetch')) {
        state.user = { id: email, email, firstName };
      } else {
        errEl.textContent = err.message;
        errEl.classList.remove('hidden');
        return;
      }
    }

    saveLocal('sz_user', state.user);
    saveLocal('sz_token', state.token);
    updateAuthUI();
    closeModals();
    showToast(`Signed in as ${state.user.email}`);
  }

  // Product Detail & Reviews Modal
  function openProductModal(productId) {
    const p = state.products.find((item) => item.id === productId);
    if (!p) return;
    state.activeProductId = productId;

    document.getElementById('detailMedia').innerHTML = productArtSvg(p.category);
    document.getElementById('detailBrand').textContent = `Visit the ${p.brand} Store · SKU ${p.sku}`;
    document.getElementById('detailTitle').textContent = p.name;
    document.getElementById('detailRating').innerHTML = `<span class="stars">${renderStars(p.rating)}</span> ${p.rating} (${p.reviewCount} ratings)`;

    const savePct = p.listPrice > p.price ? Math.round(((p.listPrice - p.price) / p.listPrice) * 100) : 0;
    document.getElementById('detailDiscount').textContent = savePct > 0 ? `-${savePct}%` : '';
    document.getElementById('detailPrice').textContent = formatMoney(p.price);
    document.getElementById('detailListPrice').textContent = p.listPrice > p.price ? `List Price: ${formatMoney(p.listPrice)}` : '';
    document.getElementById('detailStock').textContent = p.stock > 0 ? `In Stock (${p.stock} available)` : 'Currently unavailable';
    document.getElementById('detailDesc').textContent = p.description;

    renderProductReviews(productId);
    document.getElementById('productModal').classList.remove('hidden');
  }

  function renderProductReviews(productId) {
    const list = state.reviewsByProduct[productId] || [];
    const container = document.getElementById('reviewsList');
    if (list.length === 0) {
      container.innerHTML = '<p style="color:#565959;">No customer reviews yet. Be the first to review this product.</p>';
      return;
    }
    container.innerHTML = list.map((r) => `
      <div class="review-card">
        <div><strong>${r.author}</strong> &middot; <span class="stars">${renderStars(r.rating)}</span></div>
        <div style="font-size:12px; color:#565959; margin-bottom:4px;">Verified Purchase &middot; ${r.createdAt}</div>
        <div>${r.comment}</div>
      </div>
    `).join('');
  }

  // Orders & Returns Modal
  function openOrdersModal() {
    const el = document.getElementById('ordersList');
    if (state.orders.length === 0) {
      el.innerHTML = '<p style="color:#565959;">You have not placed any orders yet.</p>';
    } else {
      el.innerHTML = state.orders.map((o) => `
        <div class="order-card">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <div><strong>Order #${o.id}</strong> &middot; ${new Date(o.createdAt).toLocaleString()}</div>
            <div><strong>Total: ${formatMoney(o.total)}</strong></div>
          </div>
          <div style="font-size:13px; margin-bottom:6px;">
            Status: <strong style="color:#007600;">${o.status}</strong> &middot;
            Shipment: <strong>${o.shipmentStatus}</strong> &middot;
            Tracking: <code>${o.trackingNumber}</code>
          </div>
          <div style="font-size:12px; color:#565959; margin-bottom:8px;">Ship to: ${o.address}</div>
          <div style="font-size:13px; margin-bottom:8px;">
            ${o.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
          </div>
          ${o.status !== 'RETURN_REQUESTED' ? `<button type="button" class="btn-amz-light" data-return-order="${o.id}">Return or replace items</button>` : '<span style="color:#b12704; font-size:13px; font-weight:600;">Return Requested (Refund Initiated)</span>'}
        </div>
      `).join('');
    }
    document.getElementById('ordersModal').classList.remove('hidden');
  }

  // Drawers & Modals helpers
  function openCartDrawer() {
    closeDrawers();
    document.getElementById('drawerBackdrop').classList.remove('hidden');
    document.getElementById('cartDrawer').classList.remove('hidden');
  }

  function openWishlistDrawer() {
    closeDrawers();
    document.getElementById('drawerBackdrop').classList.remove('hidden');
    document.getElementById('wishlistDrawer').classList.remove('hidden');
  }

  function closeDrawers() {
    document.getElementById('drawerBackdrop').classList.add('hidden');
    document.getElementById('cartDrawer').classList.add('hidden');
    document.getElementById('wishlistDrawer').classList.add('hidden');
  }

  function closeModals() {
    document.getElementById('authModal').classList.add('hidden');
    document.getElementById('productModal').classList.add('hidden');
    document.getElementById('ordersModal').classList.add('hidden');
  }

  function renderHero() {
    const slide = HERO_SLIDES[state.heroIndex];
    document.getElementById('heroEyebrow').textContent = slide.eyebrow;
    document.getElementById('heroTitle').textContent = slide.title;
    document.getElementById('heroSubtitle').textContent = slide.subtitle;
    document.getElementById('heroVisual').innerHTML = productArtSvg(slide.filter === 'Accessories' ? 'Accessories' : 'Electronics');
  }

  // Event Wiring
  function bindEvents() {
    document.getElementById('searchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      state.filters.query = document.getElementById('searchInput').value;
      state.filters.category = document.getElementById('searchCategory').value;
      syncFilterHighlights();
      renderProducts();
    });

    document.getElementById('categoryNav').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      state.filters.category = btn.dataset.category;
      syncFilterHighlights();
      renderProducts();
    });

    document.getElementById('sidebarCategories').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      state.filters.category = btn.dataset.category;
      syncFilterHighlights();
      renderProducts();
    });

    document.getElementById('ratingFilters').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-rating]');
      if (!btn) return;
      state.filters.minRating = Number(btn.dataset.rating);
      document.querySelectorAll('#ratingFilters .filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderProducts();
    });

    document.getElementById('priceFilters').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-maxprice]');
      if (!btn) return;
      state.filters.maxPrice = Number(btn.dataset.maxprice);
      document.querySelectorAll('#priceFilters .filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderProducts();
    });

    document.getElementById('primeOnlyToggle').addEventListener('change', (e) => {
      state.filters.primeOnly = e.target.checked;
      renderProducts();
    });

    document.getElementById('inStockOnlyToggle').addEventListener('change', (e) => {
      state.filters.inStockOnly = e.target.checked;
      renderProducts();
    });

    document.getElementById('sortSelect').addEventListener('change', (e) => {
      state.filters.sort = e.target.value;
      renderProducts();
    });

    document.querySelectorAll('[data-filter]').forEach((el) => {
      el.addEventListener('click', () => {
        state.filters.category = el.dataset.filter;
        syncFilterHighlights();
        renderProducts();
        document.getElementById('productGrid').scrollIntoView({ behavior: 'smooth' });
      });
    });

    document.getElementById('heroPrev').addEventListener('click', () => {
      state.heroIndex = (state.heroIndex - 1 + HERO_SLIDES.length) % HERO_SLIDES.length;
      renderHero();
    });

    document.getElementById('heroNext').addEventListener('click', () => {
      state.heroIndex = (state.heroIndex + 1) % HERO_SLIDES.length;
      renderHero();
    });

    document.getElementById('heroShopBtn').addEventListener('click', () => {
      state.filters.category = HERO_SLIDES[state.heroIndex].filter;
      syncFilterHighlights();
      renderProducts();
      document.getElementById('productGrid').scrollIntoView({ behavior: 'smooth' });
    });

    document.getElementById('heroPromoBtn').addEventListener('click', () => {
      navigator.clipboard?.writeText('SAVE10').catch(() => {});
      document.getElementById('couponInput').value = 'SAVE10';
      showToast('Copied promo code SAVE10');
    });

    document.getElementById('productGrid').addEventListener('click', (e) => {
      const openEl = e.target.closest('[data-open-product]');
      if (openEl) return openProductModal(openEl.dataset.openProduct);

      const addBtn = e.target.closest('[data-add-cart]');
      if (addBtn) return addToCart(addBtn.dataset.addCart, 1);

      const buyBtn = e.target.closest('[data-buy-now]');
      if (buyBtn) {
        addToCart(buyBtn.dataset.buyNow, 1);
        openCartDrawer();
        document.getElementById('checkoutPanel').classList.remove('hidden');
        return;
      }

      const wishBtn = e.target.closest('[data-toggle-wish]');
      if (wishBtn) return toggleWishlist(wishBtn.dataset.toggleWish);
    });

    document.getElementById('cartBtn').addEventListener('click', openCartDrawer);
    document.getElementById('footerCartBtn').addEventListener('click', openCartDrawer);
    document.getElementById('closeCartBtn').addEventListener('click', closeDrawers);
    document.getElementById('wishlistBtn').addEventListener('click', openWishlistDrawer);
    document.getElementById('footerWishlistBtn').addEventListener('click', openWishlistDrawer);
    document.getElementById('closeWishlistBtn').addEventListener('click', closeDrawers);
    document.getElementById('drawerBackdrop').addEventListener('click', closeDrawers);

    document.getElementById('cartItemsList').addEventListener('click', (e) => {
      const inc = e.target.closest('[data-qty-inc]');
      if (inc) {
        const item = state.cart.find((c) => c.productId === inc.dataset.qtyInc);
        if (item) item.quantity += 1;
        saveLocal('sz_cart', state.cart);
        return renderCart();
      }
      const dec = e.target.closest('[data-qty-dec]');
      if (dec) {
        const idx = state.cart.findIndex((c) => c.productId === dec.dataset.qtyDec);
        if (idx >= 0) {
          if (state.cart[idx].quantity > 1) state.cart[idx].quantity -= 1;
          else state.cart.splice(idx, 1);
        }
        saveLocal('sz_cart', state.cart);
        return renderCart();
      }
      const rem = e.target.closest('[data-remove-cart]');
      if (rem) {
        state.cart = state.cart.filter((c) => c.productId !== rem.dataset.removeCart);
        saveLocal('sz_cart', state.cart);
        renderCart();
      }
    });

    document.getElementById('wishlistItemsList').addEventListener('click', (e) => {
      const moveBtn = e.target.closest('[data-wish-to-cart]');
      if (moveBtn) {
        addToCart(moveBtn.dataset.wishToCart, 1);
        toggleWishlist(moveBtn.dataset.wishToCart);
        return;
      }
      const remBtn = e.target.closest('[data-toggle-wish]');
      if (remBtn) toggleWishlist(remBtn.dataset.toggleWish);
    });

    document.getElementById('applyCouponBtn').addEventListener('click', applyCoupon);
    document.getElementById('checkoutToggleBtn').addEventListener('click', () => {
      if (state.cart.length === 0) return showToast('Add items to your cart before checking out.');
      document.getElementById('checkoutPanel').classList.toggle('hidden');
    });
    document.getElementById('placeOrderBtn').addEventListener('click', placeOrder);

    document.getElementById('accountBtn').addEventListener('click', () => {
      document.getElementById('authModal').classList.remove('hidden');
    });
    document.getElementById('promoSignInBtn').addEventListener('click', () => {
      if (state.user) openOrdersModal();
      else document.getElementById('authModal').classList.remove('hidden');
    });
    document.getElementById('closeAuthBtn').addEventListener('click', closeModals);

    document.getElementById('tabSignIn').addEventListener('click', () => {
      state.authMode = 'login';
      document.getElementById('tabSignIn').classList.add('active');
      document.getElementById('tabRegister').classList.remove('active');
      document.getElementById('registerFields').classList.add('hidden');
      document.getElementById('authModalTitle').textContent = 'Sign in';
      document.getElementById('authSubmitBtn').textContent = 'Login';
    });

    document.getElementById('tabRegister').addEventListener('click', () => {
      state.authMode = 'register';
      document.getElementById('tabRegister').classList.add('active');
      document.getElementById('tabSignIn').classList.remove('active');
      document.getElementById('registerFields').classList.remove('hidden');
      document.getElementById('authModalTitle').textContent = 'Create account';
      document.getElementById('authSubmitBtn').textContent = 'Create your ShopZone account';
    });

    document.getElementById('authForm').addEventListener('submit', handleAuthSubmit);
    document.getElementById('logoutBtn').addEventListener('click', () => {
      state.user = null;
      state.token = null;
      saveLocal('sz_user', null);
      saveLocal('sz_token', null);
      updateAuthUI();
      closeModals();
      showToast('Signed out');
    });

    document.getElementById('ordersBtn').addEventListener('click', openOrdersModal);
    document.getElementById('footerOrdersBtn').addEventListener('click', openOrdersModal);
    document.getElementById('closeOrdersBtn').addEventListener('click', closeModals);
    document.getElementById('closeProductBtn').addEventListener('click', closeModals);

    document.getElementById('ordersList').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-return-order]');
      if (!btn) return;
      const order = state.orders.find((o) => o.id === btn.dataset.returnOrder);
      if (!order) return;
      order.status = 'RETURN_REQUESTED';
      saveLocal('sz_orders', state.orders);
      if (state.token) {
        apiFetch('/api/returns', {
          method: 'POST',
          body: JSON.stringify({ orderId: order.id, reason: 'Customer requested return via Storefront UI' }),
        }).catch(() => {});
      }
      openOrdersModal();
      showToast(`Return initiated for ${order.id}`);
    });

    document.getElementById('detailAddCartBtn').addEventListener('click', () => {
      const qty = Number(document.getElementById('detailQty').value || 1);
      addToCart(state.activeProductId, qty);
    });
    document.getElementById('detailBuyNowBtn').addEventListener('click', () => {
      const qty = Number(document.getElementById('detailQty').value || 1);
      addToCart(state.activeProductId, qty);
      closeModals();
      openCartDrawer();
      document.getElementById('checkoutPanel').classList.remove('hidden');
    });
    document.getElementById('detailWishlistBtn').addEventListener('click', () => {
      toggleWishlist(state.activeProductId);
    });

    document.getElementById('reviewForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const rating = Number(document.getElementById('reviewRating').value);
      const comment = document.getElementById('reviewComment').value.trim();
      if (!comment || !state.activeProductId) return;

      const list = state.reviewsByProduct[state.activeProductId] || [];
      list.unshift({
        author: state.user?.firstName || 'ShopZone Customer',
        rating,
        comment,
        createdAt: new Date().toISOString().slice(0, 10),
      });
      state.reviewsByProduct[state.activeProductId] = list;
      saveLocal('sz_reviews', state.reviewsByProduct);
      document.getElementById('reviewComment').value = '';
      renderProductReviews(state.activeProductId);

      if (state.token) {
        apiFetch('/api/reviews', {
          method: 'POST',
          body: JSON.stringify({ productId: state.activeProductId, rating, comment }),
        }).catch(() => {});
      }
      showToast('Thank you! Your review has been posted.');
    });

    document.getElementById('deliverBtn').addEventListener('click', () => {
      const loc = prompt('Enter delivery city & ZIP:', document.getElementById('deliverLocation').textContent);
      if (loc && loc.trim()) {
        document.getElementById('deliverLocation').textContent = loc.trim();
      }
    });
  }

  // Init
  bindEvents();
  renderHero();
  renderProducts();
  renderCart();
  renderWishlist();
  updateAuthUI();
  checkGatewayAndLoadCatalog();
})();
