function buildDefaultRoutes(env = process.env) {
  return [
    {
      name: 'authentication-service',
      prefix: '/api/auth',
      target: env.AUTH_SERVICE_URL || 'http://authentication-service:3001',
      publicMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    },
    {
      name: 'user-service',
      prefix: '/api/users',
      target: env.USER_SERVICE_URL || 'http://user-service:3002',
      publicMethods: [],
    },
    {
      name: 'product-service',
      prefix: '/api/products',
      target: env.PRODUCT_SERVICE_URL || 'http://product-service:3003',
      publicMethods: ['GET', 'HEAD'],
    },
    {
      name: 'catalog-service',
      prefix: '/api/catalog',
      target: env.CATALOG_SERVICE_URL || 'http://catalog-service:3004',
      publicMethods: ['GET', 'HEAD'],
    },
    {
      name: 'inventory-service',
      prefix: '/api/inventory',
      target: env.INVENTORY_SERVICE_URL || 'http://inventory-service:3005',
      publicMethods: [],
    },
    {
      name: 'cart-service',
      prefix: '/api/cart',
      target: env.CART_SERVICE_URL || 'http://cart-service:3006',
      publicMethods: [],
    },
    {
      name: 'order-service',
      prefix: '/api/orders',
      target: env.ORDER_SERVICE_URL || 'http://order-service:3007',
      publicMethods: [],
    },
    {
      name: 'payment-service',
      prefix: '/api/payments',
      target: env.PAYMENT_SERVICE_URL || 'http://payment-service:3008',
      publicMethods: [],
    },
    {
      name: 'shipping-service',
      prefix: '/api/shipping',
      target: env.SHIPPING_SERVICE_URL || 'http://shipping-service:3009',
      publicMethods: [],
    },
    {
      name: 'notification-service',
      prefix: '/api/notifications',
      target: env.NOTIFICATION_SERVICE_URL || 'http://notification-service:3010',
      publicMethods: [],
    },
    {
      name: 'review-service',
      prefix: '/api/reviews',
      target: env.REVIEW_SERVICE_URL || 'http://review-service:3011',
      publicMethods: ['GET', 'HEAD'],
    },
    {
      name: 'wishlist-service',
      prefix: '/api/wishlist',
      target: env.WISHLIST_SERVICE_URL || 'http://wishlist-service:3012',
      publicMethods: [],
    },
    {
      name: 'search-service',
      prefix: '/api/search',
      target: env.SEARCH_SERVICE_URL || 'http://search-service:3013',
      publicMethods: ['GET', 'HEAD'],
    },
    {
      name: 'coupon-service',
      prefix: '/api/coupons',
      target: env.COUPON_SERVICE_URL || 'http://coupon-service:3014',
      publicMethods: [],
    },
    {
      name: 'pricing-service',
      prefix: '/api/pricing',
      target: env.PRICING_SERVICE_URL || 'http://pricing-service:3015',
      publicMethods: ['GET', 'HEAD'],
    },
    {
      name: 'return-refund-service',
      prefix: '/api/returns',
      target: env.RETURN_REFUND_SERVICE_URL || 'http://return-refund-service:3016',
      publicMethods: [],
    },
    {
      name: 'return-refund-service-refunds',
      prefix: '/api/refunds',
      target: env.RETURN_REFUND_SERVICE_URL || 'http://return-refund-service:3016',
      publicMethods: [],
    },
    {
      name: 'analytics-service',
      prefix: '/api/analytics',
      target: env.ANALYTICS_SERVICE_URL || 'http://analytics-service:3017',
      publicMethods: [],
    },
  ];
}

function matchRoute(pathname, routes) {
  return (
    routes.find(
      (route) => pathname === route.prefix || pathname.startsWith(`${route.prefix}/`)
    ) || null
  );
}

function isPublicRequest(route, method) {
  if (!route) return false;
  return Array.isArray(route.publicMethods) && route.publicMethods.includes(String(method).toUpperCase());
}

module.exports = {
  buildDefaultRoutes,
  matchRoute,
  isPublicRequest,
};
