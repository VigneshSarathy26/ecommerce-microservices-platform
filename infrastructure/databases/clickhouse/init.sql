CREATE DATABASE IF NOT EXISTS analytics_db;

CREATE TABLE IF NOT EXISTS analytics_db.order_events
(
    event_id UUID,
    event_type LowCardinality(String),
    order_id UUID,
    user_id UUID,
    currency LowCardinality(String),
    total_amount Decimal(12, 2),
    item_count UInt32,
    payment_method LowCardinality(String),
    country LowCardinality(String),
    occurred_at DateTime64(3, 'UTC')
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(occurred_at)
ORDER BY (occurred_at, event_type, order_id);

CREATE TABLE IF NOT EXISTS analytics_db.sales_daily
(
    sales_date Date,
    currency LowCardinality(String),
    country LowCardinality(String),
    order_count UInt64,
    gross_revenue Decimal(18, 2),
    refunded_amount Decimal(18, 2)
)
ENGINE = SummingMergeTree()
PARTITION BY toYYYYMM(sales_date)
ORDER BY (sales_date, currency, country);
