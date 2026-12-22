import os


def pytest_collection_modifyitems(config, items):
    """BREZH_SHARD=i/n keeps every n-th test, so n processes cover the whole suite together."""
    shard = os.environ.get("BREZH_SHARD")
    if shard:
        i, n = map(int, shard.split("/"))
        items[:] = items[i::n]
