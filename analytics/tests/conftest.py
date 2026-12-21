import os

# The app module builds settings at import time; give it a synthetic token before any import.
os.environ.setdefault("ANALYTICS_SERVICE_TOKEN", "test-token-0123456789abcdef0123456789")
