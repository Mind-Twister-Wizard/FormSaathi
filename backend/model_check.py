"""Run manually against the user's two installed Ollama models."""
import json
from .rag import answer, embedder

if __name__ == "__main__":
    vector = embedder().embed_query("हस्ताक्षर")
    print(f"Embedding model returned {len(vector)} dimensions.")
    result = answer("मैं 17 साल का हूँ। किसके हस्ताक्षर चाहिए?", "hi", "Guardian signature", [
        {"number": 1, "text": "Guardian signature: _____"},
        {"number": 2, "text": "An applicant younger than 18 must obtain the signature of a parent or guardian."},
    ])
    print(json.dumps(result, indent=2, ensure_ascii=False))
    if result["mode"] != "generated":
        raise SystemExit("The assistant did not return a verified generated answer. Check Ollama and the result above.")
