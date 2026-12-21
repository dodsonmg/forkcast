"""Optional CPU benchmark. Only reads the public fixture manifest."""
import hashlib
import json
from pathlib import Path
from rapidocr_onnxruntime import RapidOCR

engine = RapidOCR(intra_op_num_threads=2, inter_op_num_threads=1)
output = {}
for receipt in json.loads(Path("fixtures.json").read_text()):
    image = Path(receipt["file"])
    rows, _ = engine(str(image))
    output[receipt["id"]] = {
        "image": hashlib.sha256(image.read_bytes()).hexdigest(),
        "text": "\n".join(row[1] for row in rows or []),
    }
print(json.dumps(output, ensure_ascii=False, indent=2))
