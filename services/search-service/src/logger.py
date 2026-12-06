import logging
import os
import sys
from pathlib import Path


def resolve_log_path(service_name: str) -> str:
    if os.getenv("LOG_FILE"):
        return os.environ["LOG_FILE"]
    log_dir = os.getenv("LOG_DIR", "/var/log/ecommerce")
    return str(Path(log_dir) / f"{service_name}.log")


def configure_logger(service_name: str) -> logging.Logger:
    logger = logging.getLogger(service_name)
    if logger.handlers:
        return logger

    level_name = os.getenv("LOG_LEVEL", "INFO").upper()
    logger.setLevel(getattr(logging, level_name, logging.INFO))
    formatter = logging.Formatter(
        fmt="%(asctime)s %(levelname)s [%(name)s] %(message)s",
        datefmt="%Y-%m-%dT%H:%M:%S",
    )

    stream_handler = logging.StreamHandler(sys.stdout)
    stream_handler.setFormatter(formatter)
    logger.addHandler(stream_handler)

    is_test = bool(os.getenv("PYTEST_CURRENT_TEST"))
    explicit_log = bool(os.getenv("LOG_FILE") or os.getenv("LOG_DIR"))
    if not is_test or explicit_log:
        log_path = resolve_log_path(service_name)
        try:
            Path(log_path).parent.mkdir(parents=True, exist_ok=True)
            file_handler = logging.FileHandler(log_path, encoding="utf-8")
            file_handler.setFormatter(formatter)
            logger.addHandler(file_handler)
        except OSError:
            pass

    logger.propagate = False
    return logger