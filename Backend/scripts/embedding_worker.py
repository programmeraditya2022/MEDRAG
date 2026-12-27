import os

os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TOKENIZERS_PARALLELISM"] = "false"

import sys
import json
import hashlib
from pathlib import Path

import torch
import faiss
import numpy as np

from sentence_transformers import SentenceTransformer


ROOT = Path(__file__).resolve().parents[1]

MODEL_DIR = ROOT / "retrieval_cache" / "model"

DIMENSION = 384

torch.set_num_threads(4)
faiss.omp_set_num_threads(4)


class EmbeddingEngine:
    def __init__(self):
        self.model = SentenceTransformer(
            str(MODEL_DIR),
            device="cpu",
            local_files_only=True,
            trust_remote_code=False,
        )

        if self.model.get_sentence_embedding_dimension() != DIMENSION:
            raise ValueError("Unexpected embedding dimensions")

        self.indexes = {}

    def encode(self, texts):
        tokens = self.model.tokenizer(
            texts,
            truncation=False,
            add_special_tokens=True,
        )

        if any(
            len(ids) > self.model.max_seq_length
            for ids in tokens["input_ids"]
        ):
            raise ValueError("Input exceeds model token limit")

        vectors = self.model.encode(
            texts,
            batch_size=8,
            convert_to_numpy=True,
            normalize_embeddings=True,
            show_progress_bar=False,
        )

        vectors = np.ascontiguousarray(
            vectors,
            dtype=np.float32,
        )

        if vectors.shape != (len(texts), DIMENSION):
            raise ValueError("Invalid vector shape")

        if not np.isfinite(vectors).all():
            raise ValueError("Invalid vector values")

        norms = np.linalg.norm(vectors, axis=1)

        if not np.allclose(norms, 1.0, atol=0.001):
            raise ValueError("Embedding normalization failed")

        return vectors

    def prepare_index(self, documents, scope):
        serialized = json.dumps(
            documents,
            ensure_ascii=False,
            sort_keys=True,
            separators=(",", ":"),
        )

        digest = hashlib.sha256(
            serialized.encode("utf-8")
        ).hexdigest()

        cached = self.indexes.get(scope)

        if cached and cached["digest"] == digest:
            return cached, False

        vectors = self.encode([
            document["text"]
            for document in documents
        ])

        index = faiss.IndexFlatIP(DIMENSION)

        index.add(vectors)

        if index.ntotal != len(documents):
            raise ValueError("Index population failed")

        result = {
            "index": index,
            "digest": digest,
            "ids": [
                document["id"]
                for document in documents
            ],
        }

        self.indexes[scope] = result

        return result, True

    def search(self, request):
        documents = request["documents"]
        query = request["query"]
        top_k = request["top_k"]
        scope = request["scope"]

        if not documents:
            return {
                "hits": [],
                "indexed": 0,
                "rebuilt": False,
                "digest": None,
            }

        if len(documents) > 10000:
            raise ValueError("Development index limit exceeded")

        cache, rebuilt = self.prepare_index(
            documents,
            scope,
        )

        query_vector = self.encode([query])

        k = min(top_k, len(documents))

        scores, positions = cache["index"].search(
            query_vector,
            k,
        )

        hits = []

        for position, score in zip(
            positions[0],
            scores[0],
        ):
            if position < 0:
                continue

            hits.append({
                "id": cache["ids"][int(position)],
                "score": float(score),
            })

        return {
            "hits": hits,
            "indexed": len(documents),
            "rebuilt": rebuilt,
            "digest": cache["digest"],
        }


def self_test(engine):
    request = {
        "query": "Medicine for fever",
        "top_k": 2,
        "scope": "self-test",
        "documents": [
            {
                "id": 1,
                "text": "Medicine for fever",
            },
            {
                "id": 2,
                "text": "A bicycle has two wheels",
            },
        ],
    }

    result = engine.search(request)

    assert result["hits"][0]["id"] == 1
    assert result["hits"][0]["score"] > 0.99
    assert result["indexed"] == 2

    repeated = engine.search(request)

    assert not repeated["rebuilt"]

    print("FAISS SELF TEST PASSED")
    print("Dimensions:", DIMENSION)
    print("Indexed vectors:", result["indexed"])
    print("Cache reuse: PASSED")


def main():
    engine = EmbeddingEngine()

    if "--self-test" in sys.argv:
        self_test(engine)
        return

    for line in sys.stdin:
        try:
            request = json.loads(line)
            result = engine.search(request)

            output = {
                "ok": True,
                "result": result,
            }

        except Exception as exc:
            output = {
                "ok": False,
                "error": type(exc).__name__,
            }

            print(
                type(exc).__name__,
                file=sys.stderr,
                flush=True,
            )

        print(
            json.dumps(output, ensure_ascii=True),
            flush=True,
        )


if __name__ == "__main__":
    main()