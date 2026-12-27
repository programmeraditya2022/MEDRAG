from pathlib import Path
import json

from huggingface_hub import snapshot_download
from sentence_transformers import SentenceTransformer


MODEL_NAME = (
    "sentence-transformers/"
    "paraphrase-multilingual-MiniLM-L12-v2"
)

REVISION = "8d6b950845285729817bf8e1af1861502c2fed0c"

ROOT = Path(__file__).resolve().parents[1]

MODEL_DIR = ROOT / "retrieval_cache" / "model"


def main():
    MODEL_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    print("Downloading multilingual embedding model...")

    snapshot_download(
        repo_id=MODEL_NAME,
        revision=REVISION,
        local_dir=str(MODEL_DIR),
        allow_patterns=[
            "config.json",
            "config_sentence_transformers.json",
            "modules.json",
            "sentence_bert_config.json",
            "sentencepiece.bpe.model",
            "special_tokens_map.json",
            "tokenizer.json",
            "tokenizer_config.json",
            "model.safetensors",
            "1_Pooling/config.json",
        ],
        max_workers=2,
    )

    model = SentenceTransformer(
        str(MODEL_DIR),
        device="cpu",
        local_files_only=True,
        trust_remote_code=False,
    )

    dimensions = model.get_sentence_embedding_dimension()

    assert dimensions == 384

    metadata = {
        "model": MODEL_NAME,
        "revision": REVISION,
        "dimensions": dimensions,
        "device": "cpu",
        "max_sequence_length": model.max_seq_length,
    }

    metadata_path = (
        ROOT / "retrieval_cache" / "model_metadata.json"
    )

    metadata_path.write_text(
        json.dumps(metadata, indent=2),
        encoding="utf-8",
    )

    print("MODEL DOWNLOAD SUCCESSFUL")
    print("Dimensions:", dimensions)
    print("Location:", MODEL_DIR)


if __name__ == "__main__":
    main()