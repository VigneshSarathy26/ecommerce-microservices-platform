function createMetricsTracker(serviceName) {
  const startTime = Date.now();
  const counters = {
    requestsTotal: 0,
    errorsTotal: 0,
    byStatus: new Map(),
    byMethod: new Map(),
  };

  function middleware(req, res, next) {
    res.on('finish', () => {
      counters.requestsTotal += 1;
      if (res.statusCode >= 400) {
        counters.errorsTotal += 1;
      }
      const statusKey = String(res.statusCode);
      counters.byStatus.set(statusKey, (counters.byStatus.get(statusKey) || 0) + 1);
      counters.byMethod.set(req.method, (counters.byMethod.get(req.method) || 0) + 1);
    });
    next();
  }

  function renderPrometheus() {
    const lines = [
      `# HELP http_requests_total Total number of HTTP requests`,
      `# TYPE http_requests_total counter`,
      `http_requests_total{service="${serviceName}"} ${counters.requestsTotal}`,
      `# HELP http_request_errors_total Total number of HTTP 4xx/5xx responses`,
      `# TYPE http_request_errors_total counter`,
      `http_request_errors_total{service="${serviceName}"} ${counters.errorsTotal}`,
      `# HELP process_uptime_seconds Process uptime in seconds`,
      `# TYPE process_uptime_seconds gauge`,
      `process_uptime_seconds{service="${serviceName}"} ${((Date.now() - startTime) / 1000).toFixed(3)}`,
      `# HELP process_resident_memory_bytes Resident memory size in bytes`,
      `# TYPE process_resident_memory_bytes gauge`,
      `process_resident_memory_bytes{service="${serviceName}"} ${process.memoryUsage().rss}`,
    ];

    for (const [status, count] of counters.byStatus.entries()) {
      lines.push(`http_responses_by_status_total{service="${serviceName}",status="${status}"} ${count}`);
    }

    return `${lines.join('\n')}\n`;
  }

  return { middleware, renderPrometheus };
}

module.exports = { createMetricsTracker };
