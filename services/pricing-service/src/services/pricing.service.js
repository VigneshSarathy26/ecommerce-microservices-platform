const {
  RULE_TYPES,
  CALCULATION_TYPES,
  RULE_SCOPES,
  ValidationError,
  NotFoundError,
  roundCurrency,
  createPricingRuleRecord,
  normalizeItems,
} = require('../models/pricing.model');

class PricingService {
  constructor({ pricingRepository, metrics = null }) {
    this.pricingRepository = pricingRepository;
    this.metrics = metrics;
  }

  async createRule(payload) {
    const rule = createPricingRuleRecord(payload);
    return this.pricingRepository.createRule(rule);
  }

  async listRules(filters = {}) {
    return this.pricingRepository.findAllRules(filters);
  }

  async getRuleById(id) {
    const rule = await this.pricingRepository.findRuleById(id);
    if (!rule) {
      throw new NotFoundError(`Pricing rule ${id} not found`);
    }
    return rule;
  }

  async updateRule(id, updates) {
    await this.getRuleById(id);
    const allowed = {};
    if (updates.name !== undefined) allowed.name = String(updates.name).trim();
    if (updates.value !== undefined) {
      const val = Number(updates.value);
      if (!Number.isFinite(val) || val < 0) {
        throw new ValidationError('value must be a non-negative number');
      }
      allowed.value = roundCurrency(val);
    }
    if (updates.minOrderAmount !== undefined) {
      allowed.minOrderAmount = roundCurrency(Number(updates.minOrderAmount));
    }
    if (updates.freeShippingThreshold !== undefined) {
      allowed.freeShippingThreshold =
        updates.freeShippingThreshold === null
          ? null
          : roundCurrency(Number(updates.freeShippingThreshold));
    }
    if (updates.priority !== undefined) {
      allowed.priority = Number(updates.priority);
    }
    if (updates.isActive !== undefined) {
      allowed.isActive = Boolean(updates.isActive);
    }
    return this.pricingRepository.updateRule(id, allowed);
  }

  async deleteRule(id) {
    const deleted = await this.pricingRepository.deleteRule(id);
    if (!deleted) {
      throw new NotFoundError(`Pricing rule ${id} not found`);
    }
    return { deleted: true, id };
  }

  static ruleMatchesRegion(rule, region) {
    if (!rule.region) return true;
    if (!region) return false;
    return rule.region === String(region).trim().toUpperCase();
  }

  static computeDiscountForRule(rule, items, subtotal) {
    if (subtotal < rule.minOrderAmount) return 0;

    let baseAmount = 0;
    if (rule.scope === RULE_SCOPES.GLOBAL) {
      baseAmount = subtotal;
    } else if (rule.scope === RULE_SCOPES.CATEGORY) {
      baseAmount = items
        .filter((i) => i.category && i.category === rule.targetId)
        .reduce((sum, i) => sum + i.lineSubtotal, 0);
    } else if (rule.scope === RULE_SCOPES.PRODUCT) {
      baseAmount = items
        .filter((i) => i.productId === rule.targetId)
        .reduce((sum, i) => sum + i.lineSubtotal, 0);
    }

    if (baseAmount <= 0) return 0;

    if (rule.calculationType === CALCULATION_TYPES.PERCENTAGE) {
      return roundCurrency((baseAmount * rule.value) / 100);
    }
    return roundCurrency(Math.min(baseAmount, rule.value));
  }

  async calculatePrice(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new ValidationError('Pricing payload must be an object');
    }

    const items = normalizeItems(payload.items);
    const region = payload.region ? String(payload.region).trim().toUpperCase() : null;
    const currency = String(payload.currency || 'USD').toUpperCase();
    const couponDiscount = roundCurrency(Math.max(0, Number(payload.couponDiscount || 0)));

    const subtotal = roundCurrency(
      items.reduce((sum, item) => sum + item.lineSubtotal, 0)
    );

    const activeRules = await this.pricingRepository.findAllRules({
      isActive: true,
      region,
    });

    const appliedRules = [];
    let ruleDiscount = 0;

    // Apply DISCOUNT rules in priority order
    const discountRules = activeRules.filter((r) => r.ruleType === RULE_TYPES.DISCOUNT);
    for (const rule of discountRules) {
      const amount = PricingService.computeDiscountForRule(rule, items, subtotal);
      if (amount > 0) {
        ruleDiscount = roundCurrency(ruleDiscount + amount);
        appliedRules.push({
          ruleId: rule.id,
          name: rule.name,
          ruleType: rule.ruleType,
          amount,
        });
      }
    }

    const totalDiscount = roundCurrency(Math.min(subtotal, ruleDiscount + couponDiscount));
    const discountedSubtotal = roundCurrency(Math.max(0, subtotal - totalDiscount));

    // Apply TAX rule (region-specific preferred over global; or explicit taxRate override)
    let taxAmount = 0;
    let taxRateApplied = 0;
    if (payload.taxRate !== undefined && payload.taxRate !== null) {
      const overrideRate = Number(payload.taxRate);
      if (!Number.isFinite(overrideRate) || overrideRate < 0 || overrideRate > 1) {
        throw new ValidationError('taxRate must be between 0 and 1');
      }
      taxRateApplied = overrideRate;
      taxAmount = roundCurrency(discountedSubtotal * overrideRate);
    } else {
      const taxRules = activeRules
        .filter((r) => r.ruleType === RULE_TYPES.TAX && PricingService.ruleMatchesRegion(r, region))
        .sort((a, b) => (b.region ? 1 : 0) - (a.region ? 1 : 0) || a.priority - b.priority);

      if (taxRules.length > 0) {
        const taxRule = taxRules[0];
        if (taxRule.calculationType === CALCULATION_TYPES.PERCENTAGE) {
          taxRateApplied = roundCurrency(taxRule.value / 100);
          taxAmount = roundCurrency((discountedSubtotal * taxRule.value) / 100);
        } else {
          taxAmount = roundCurrency(taxRule.value);
        }
        appliedRules.push({
          ruleId: taxRule.id,
          name: taxRule.name,
          ruleType: taxRule.ruleType,
          amount: taxAmount,
        });
      }
    }

    // Apply SHIPPING rule (region-specific preferred over global; or explicit shippingFee override)
    let shippingFee = 0;
    if (payload.shippingFee !== undefined && payload.shippingFee !== null) {
      const overrideShipping = Number(payload.shippingFee);
      if (!Number.isFinite(overrideShipping) || overrideShipping < 0) {
        throw new ValidationError('shippingFee must be non-negative');
      }
      shippingFee = roundCurrency(overrideShipping);
    } else {
      const shippingRules = activeRules
        .filter(
          (r) =>
            r.ruleType === RULE_TYPES.SHIPPING && PricingService.ruleMatchesRegion(r, region)
        )
        .sort((a, b) => (b.region ? 1 : 0) - (a.region ? 1 : 0) || a.priority - b.priority);

      if (shippingRules.length > 0) {
        const shippingRule = shippingRules[0];
        const qualifiesFree =
          shippingRule.freeShippingThreshold !== null &&
          discountedSubtotal >= shippingRule.freeShippingThreshold;

        shippingFee = qualifiesFree
          ? 0
          : shippingRule.calculationType === CALCULATION_TYPES.PERCENTAGE
            ? roundCurrency((discountedSubtotal * shippingRule.value) / 100)
            : roundCurrency(shippingRule.value);

        appliedRules.push({
          ruleId: shippingRule.id,
          name: shippingRule.name,
          ruleType: shippingRule.ruleType,
          amount: shippingFee,
          freeShippingApplied: qualifiesFree,
        });
      }
    }

    const totalAmount = roundCurrency(discountedSubtotal + taxAmount + shippingFee);

    if (this.metrics) {
      this.metrics.priceCalculationsTotal += 1;
    }

    return {
      currency,
      region,
      items,
      subtotal,
      ruleDiscount: roundCurrency(Math.min(subtotal, ruleDiscount)),
      couponDiscount,
      totalDiscount,
      discountedSubtotal,
      taxAmount,
      taxRateApplied,
      shippingFee,
      totalAmount,
      appliedRules,
    };
  }
}

module.exports = { PricingService };
