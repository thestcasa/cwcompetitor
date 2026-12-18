"""Materialize the public, derived review snapshot (no original full text)."""
import gzip
import pathlib

root=pathlib.Path(__file__).resolve().parents[1]
output=root/"data/reviews.sqlite"
if output.exists():
    print(f"{output.name} exists; leaving unchanged.")
else:
    output.write_bytes(gzip.decompress((root/"data/pilot.sqlite.gz").read_bytes()))
    print(f"Restored {output.name}")
