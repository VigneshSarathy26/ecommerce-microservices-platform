const fs = require('fs');
const path = require('path');

function resolveLogPath(serviceName, options = {}) {
  if (options.logFile) return options.logFile;
  if (process.env.LOG_FILE) return process.env.LOG_FILE;
  const logDir = options.logDir || process.env.LOG_DIR || '/var/log/ecommerce';
  return path.join(logDir, `${serviceName}.log`);
}

function createLogger(serviceName, options = {}) {
  const isTest = process.env.NODE_ENV === 'test' || Boolean(process.env.JEST_WORKER_ID);
  const enableFile = options.enableFile ?? (!isTest || Boolean(options.logFile || options.logDir || process.env.LOG_FILE));
  const logPath = resolveLogPath(serviceName, options);
  let stream = null;

  if (enableFile) {
    try {
      fs.mkdirSync(path.dirname(logPath), { recursive: true });
      stream = fs.createWriteStream(logPath, { flags: 'a' });
      stream.on('error', () => {
        stream = null;
      });
    } catch {
      stream = null;
    }
  }

  function write(level, message, meta = {}) {
    const entry = JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      service: serviceName,
      message,
      ...meta,
    });

    if (level === 'error') {
      console.error(entry);
    } else if (!isTest) {
      console.log(entry);
    }

    if (stream && !stream.destroyed) {
      stream.write(`${entry}\n`);
    }
  }

  function middleware(req, res, next) {
    const startedAt = Date.now();
    res.on('finish', () => {
      write('info', 'http_request', {
        method: req.method,
        path: req.originalUrl || req.url,
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt,
        correlationId: req.headers['x-correlation-id'] || undefined,
      });
    });
    next();
  }

  return {
    logPath,
    info: (msg, meta) => write('info', msg, meta),
    warn: (msg, meta) => write('warn', msg, meta),
    error: (msg, meta) => write('error', msg, meta),
    middleware,
    close: () => {
      if (stream && !stream.destroyed) {
        stream.end();
      }
    },
  };
}

module.exports = { createLogger, resolveLogPath };