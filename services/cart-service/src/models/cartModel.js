function roundCurrency(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function calculateCartTotals(items = [], { taxRate = 0 } = {}) {
  const normalizedItems = items.map((item) => {
    const unitPrice = roundCurrency(item.unitPrice ?? item.price);
    const quantity = Number.parseInt(item.quantity, 10);
    const lineTotal = roundCurrency(unitPrice * quantity);
    return {
      productId: String(item.productId),
      sku: item.sku ? String(item.sku) : null,
      name: String(item.name || ''),
      unitPrice,
      quantity,
      lineTotal,
      imageUrl: item.imageUrl || null,
    };
  });

  const itemCount = normalizedItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = roundCurrency(
    normalizedItems.reduce((sum, item) => sum + item.lineTotal, 0)
  );
  const tax = roundCurrency(subtotal * taxRate);
  const total = roundCurrency(subtotal + tax);

  return {
    items: normalizedItems,
    itemCount,
    uniqueItemCount: normalizedItems.length,
    subtotal,
    tax,
    total,
  };
}

function createEmptyCart(userId, currency = 'USD') {
  return {
    userId: String(userId),
    items: [],
    itemCount: 0,
    uniqueItemCount: 0,
    subtotal: 0,
    tax: 0,
    total: 0,
    currency,
    updatedAt: new Date().toISOString(),
  };
}

module.exports = {
  roundCurrency,
  calculateCartTotals,
  createEmptyCart,
};
