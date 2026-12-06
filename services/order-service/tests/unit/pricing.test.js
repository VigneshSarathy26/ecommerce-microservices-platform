const {
  calculateOrderTotals,
  ValidationError,
} = require('../../src/models/order.model');

describe('Order Pricing Calculations', () => {
  test('should cap discount at subtotal and compute tax on discounted amount', () => {
    const totals = calculateOrderTotals(
      [{ productId: 'p1', price: 50, quantity: 2 }],
      { discount: 150, taxRate: 0.1, shippingFee: 10 }
    );

    expect(totals.subtotal).toBe(100);
    expect(totals.discountAmount).toBe(100);
    expect(totals.taxAmount).toBe(0);
    expect(totals.shippingFee).toBe(10);
    expect(totals.totalAmount).toBe(10);
  });

  test('should reject negative item price or non-integer quantity', () => {
    expect(() =>
      calculateOrderTotals([{ productId: 'p1', price: -5, quantity: 1 }])
    ).toThrow(ValidationError);

    expect(() =>
      calculateOrderTotals([{ productId: 'p1', price: 10, quantity: 1.5 }])
    ).toThrow(ValidationError);
  });

  test('should reject invalid tax rate', () => {
    expect(() =>
      calculateOrderTotals([{ productId: 'p1', price: 10, quantity: 1 }], { taxRate: 1.5 })
    ).toThrow(ValidationError);
  });
});
