# FormSaathi

**A Bilingual, Field-Aware Generative AI Assistant for Evidence-Grounded Form Guidance and Application Review**

Run the workspace locally to use a Hindi/English language model, multilingual retrieval, and optional OCR on your own computer. The browser interface includes sample forms and document review. The local model service reads the selected field, question, and source pages supplied by the interface.

## Launch on Windows 11

1. Extract the complete project ZIP to a folder, for example `C:\Users\User\Desktop\Development\FormSaathi`. Keep `dist` and `backend` together.
2. Install 64-bit Python 3.12 or 3.11 with the Windows Python launcher. Confirm with `py -3.12 --version` or `py -3.11 --version`.
3. For generative answers, install [Ollama](https://ollama.com/download), launch its desktop app, and run these commands once in PowerShell. Allow sufficient disk space, RAM, and time for the model downloads. The CPU can handle layers that do not fit in GPU memory. First response time depends on the laptop.
   
   ```powershell
   ollama pull qwen2.5:3b
   ollama pull bge-m3
   ollama list
   ```

4. Double-click **START_FORMSAATHI.bat**. The first launch creates an isolated Python environment and installs requirements from PyPI, so it needs internet access. Open **http://127.0.0.1:8765**. Keep its console open during the demo. Subsequent launches reuse the environment and installed model files.
5. To process image-only PDFs, install Tesseract OCR with English and Hindi language packs and add its executable directory to PATH. Verify that `tesseract --list-langs` contains `eng` and `hin`. Text PDFs, PDF widgets and TXT files work without OCR.

For macOS/Linux or manual launch, from the project directory:

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.app:app --host 127.0.0.1 --port 8765
```

On Windows use `.venv\Scripts\python.exe` instead of activating. Close the console or press Ctrl+C to stop the server. The launcher uses the loopback interface.

## Demonstration

- Open one of the included sample applications. Select a field and ask a question about its instructions in English or Hindi. Inspect the cited page and compare the answer with the original wording.
- Modify an application field, then re-run the checklist to show how review findings change.
- Upload a text PDF or TXT file containing a short form and a separate instruction page. For instance, make the first page say “Guardian signature: _____” and the second say “Applicants under 18 must obtain a guardian signature.” Ask “I am 17. Who signs?” and inspect the second-page evidence.
- Remove the instruction sentence and repeat. Examine whether the assistant withholds the answer or only returns relevant excerpts. Use independently prepared questions for project evaluation.

## How the local AI pipeline works

1. **Page and field extraction.** PyMuPDF reads PDF text and interactive widget metadata. A printed-label heuristic finds likely fields on pages without widgets. Coordinates for widget and printed text boxes are normalized to the displayed page. For an image-only page, a local Tesseract process attempts text extraction. OCR labels may lack coordinates, and handwriting and unusual layouts need human checking.
2. **Field-aware retrieval.** A question and selected field are embedded with Ollama's multilingual BGE-M3 model. Cosine similarity is combined with a weighted token-overlap score. Embedded passages keep their original page numbers and unmodified quotations. For long documents, candidate sampling bounds the number of embeddings per query.
3. **Agent workflow.** LangGraph routes a request through retrieval, answer generation, and verification. Empty retrieval follows a separate branch that asks for the relevant instructions. LangChain composes the instruction prompt and invokes the local Ollama chat model.
4. **Evidence checks.** A deterministic check verifies every quotation and page against the retrieved passages. A second model call assesses the proposed answer against the quotations. Failed checks suppress the proposed answer. This second call shares the generator's model and may share its errors.
5. **Graceful operation.** If the embedding model is unavailable, bilingual token retrieval can supply candidate passages. If the chat model is unavailable, the service returns source excerpts or an insufficient-evidence response. Excerpt mode preserves the language of the original quotation.
6. **Application checks.** The browser performs field-level review and presents relevant findings for the application being edited. People remain responsible for confirming the official instructions and signing/submitting their application.

## Files and local API

- `dist/` contains the browser application, built-in sample content, and assets.
- `backend/documents.py` extracts pages and fields.
- `backend/rag.py` contains retrieval, model invocation, routing, and evidence checks.
- `backend/app.py` serves the workspace and local API.
- `backend/test_service.py` covers PDF fields, input validation, missing evidence, bilingual lexical retrieval, and citation rejection.

| Endpoint | Input | Result |
| --- | --- | --- |
| `GET /api/health` | None | Service status |
| `POST /api/import` | Multipart field `file` with a PDF or UTF-8 TXT | Pages, candidate fields, and extraction warnings |
| `POST /api/ask` | JSON with `question`, `language` (`en` or `hi`), `field`, and `pages` | Answer, page quotations, and mode |
| `GET /docs` | None | Interactive FastAPI API reference |

Documents may contain up to 30 pages, 12 MiB, and 180,000 extracted characters. A form-feed character separates pages in plain-text files. The service processes uploads in memory. Temporary OCR images are removed on completion. Questions and document contents go to the configured Ollama URL, which defaults to the local machine.

## Checking the installation

With the environment active, run:

```sh
python -m pip install httpx
python -m unittest -v backend.test_service
```

The tests do not download model weights. To exercise the two actual models, start Ollama, run the following from the project directory with the environment active, and inspect the returned answer, mode and citation. Cold starts can take several minutes on CPU.

```sh
python -m backend.model_check
```

The generative result uses mode `generated`. Other possible modes are `source-excerpts` and `insufficient-evidence`. A model may decline a supported question. For another installed model, configure `FORMSAATHI_CHAT_MODEL` or `FORMSAATHI_EMBED_MODEL` before launching. `FORMSAATHI_OLLAMA_URL` changes the model server address.

## Proposed college evaluation

Create a held-out set of English, Hindi, and cross-language questions covering field interpretation, missing instructions and ambiguous requirements. Independently label the answer, supporting page and whether an answer is possible. Run each question with field context and then with an empty field. Record answer correctness, cited-page accuracy, unsupported answers on unanswerable questions, answer language, and response time. Report results for generated answers and excerpt-only responses separately. These are suggested experiments; no benchmark scores are claimed.
