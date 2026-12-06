const { PricingService } = require('../../src/services/pricing.service');
const { InMemoryPricingRepository } = require('../../src/repositories/pricing.repository');
const { ValidationError } = require('../../src/models/pricing.model');

describe('Pricing Service', () => {
  let pricingRepository;
  let pricingService;

  beforeEach(() => {
    pricingRepository = new InMemoryPricingRepository();
    pricingService = new PricingService({ pricingRepository });
  });

  test('should calculate dynamic category discount, regional tax, and shipping', async () => {
    await pricingService.createRule({
      name: 'Electronics 10% Off',
      ruleType: 'DISCOUNT',
      calculationType: 'PERCENTAGE',
      value: 10,
      scope: 'CATEGORY',
      targetId: 'electronics',
    });

    await pricingService.createRule({
      name: 'US Sales Tax',
      ruleType: 'TAX',
      calculationType: 'PERCENTAGE',
      value: 8,
      region: 'US',
    });

    await pricingService.createRule({
      name: 'US Standard Shipping',
      ruleType: 'SHIPPING',
      calculationType: 'FIXED',
      value: 15,
      freeShippingThreshold: 200,
      region: 'US',
    });

    const quote = await pricingService.calculatePrice({
      region: 'US',
      couponDiscount: 10,
      items: [
        { productId: 'p1', category: 'electronics', unitPrice: 100, quantity: 1 },
        { productId: 'p2', category: 'books', unitPrice: 50, quantity: 1 },
      ],
    });

    expect(quote.subtotal).toBe(150);
    expect(quote.ruleDiscount).toBe(10);
    expect(quote.couponDiscount).toBe(10);
    expect(quote.discountedSubtotal).toBe(130);
    expect(quote.taxAmount).toBe(10.4);
    expect(quote.shippingFee).toBe(15);
    expect(quote.totalAmount).toBe(155.4);
  });

  test('should apply free shipping when discountedSubtotal meets threshold', async () => {
    await pricingService.createRule({
      name: 'Free Shipping Over 100',
      ruleType: 'SHIPPING',
      calculationType: 'FIXED',
      value: 12,
      freeShippingThreshold: 100,
    });

    const quote = await pricingService.calculatePrice({
      items: [{ productId: 'p1', unitPrice: 120, quantity: 1 }],
    });

    expect(quote.shippingFee).toBe(0);
    expect(quote.totalAmount).toBe(120);
  });

  test('should reject empty items or invalid pricing rule', async () => {
    await expect(pricingService.calculatePrice({ items: [] })).rejects.toThrow(
      ValidationError
    );

    await expect(
      pricingService.createRule({
        name: 'Bad Category Rule',
        ruleType: 'DISCOUNT',
        calculationType: 'FIXED',
        value: 10,
        scope: 'CATEGORY',
      })
    ).rejects.toThrow(ValidationError);
  });
});
