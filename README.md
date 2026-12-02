<p align="center"><a href="https://formsaathi-two.vercel.app"><img src="docs/images/cover.png" width="100%" alt="FormSaathi — bilingual form guidance with page-level evidence"></a></p>

# FormSaathi

**A bilingual, field-aware Generative AI assistant for evidence-grounded form guidance and application review.**

“मेरी उम्र 17 साल है। हस्ताक्षर कौन करेगा?” A student filling out a scholarship application needs to know who should sign. FormSaathi connects that question to the selected field, explains the sample form’s age rule in Hindi or English, and opens the page containing the original instruction.

**[Open the public demo ↗](https://formsaathi-two.vercel.app)** &nbsp; · &nbsp; [Run the local AI version](docs/LOCAL_SETUP.md) &nbsp; · &nbsp; [Explore the retrieval code](backend/rag.py)

## A one-minute walkthrough

![Animated illustration of the scholarship review, from selecting the signature field to checking the source and reviewing missing details](docs/images/review-walkthrough.gif)

1. Open **Try a sample** and choose **Signature / signatory name** as the question context.
2. Switch to **हिन्दी** and ask **“मेरी उम्र 17 साल है। हस्ताक्षर कौन करेगा?”**
3. Open the **page 2 citation** to see the highlighted instruction. The scholarship sample requires a parent or legal guardian to sign for an applicant under 18.
4. Open **समीक्षा / Review**. Enter the missing annual income, then revisit the checklist to see the finding disappear.

The demo includes fictional scholarship, hostel admission, and internship NOC applications. You can also upload your own searchable PDF or text file.

## Choose how to run it

| Capability | Public browser demo | Local Python application |
| --- | --- | --- |
| Hindi and English interface, editable fields, review export | Included | Included |
| Searchable PDF and TXT imports | In-browser parser | In-browser parser |
| Answers and citations | Built-in sample guidance and retrieved source passages | Local LLM generation with citation checks when models are available |
| Retrieval | Field and keyword matching | BGE-M3 multilingual embeddings plus lexical matching |
| Image-only PDF import | Requires a searchable copy | Tesseract OCR with installed language packs |
| Setup | Open the demo in a browser | Python, Ollama and model downloads |

The review stores field edits in the browser on the device being used. Review exports include those field values. A typed name in the review is a prompt to check the signature on the original application.

## Inside the local AI workflow

```mermaid
flowchart TD
    Q["Question and selected field"] --> R["Retrieve source passages"]
    P["Form pages"] --> R
    R --> E{"Evidence available?"}
    E -->|No| A["Ask for relevant instructions"]
    E -->|Yes| G["Generate bilingual answer"]
    G --> V["Check exact quote and page"]
    V --> C["Assess support for the answer"]
    C -->|Supported| O["Show answer with citations"]
    C -->|Unsupported| A
```

LangChain constructs the prompt and calls the Ollama model. LangGraph controls retrieval, generation and verification. Each citation must match text on its stated page. A second model call assesses whether those quotations support the answer. If model generation is unavailable, the service can return source excerpts. The interface labels the response mode.

## Run locally on Windows

Install Python 3.11 or 3.12 and Ollama. Download the default models once:

```powershell
ollama pull qwen2.5:3b
ollama pull bge-m3
```

Download or clone this repository, then double-click **START_FORMSAATHI.bat**. The launcher creates a virtual environment and serves the app at **http://127.0.0.1:8765**. The setup guide covers Linux/macOS, Hindi OCR, automated tests, and the live model check.

[Read the setup and verification guide](docs/LOCAL_SETUP.md)

## Explore the source

| File | What to look for |
| --- | --- |
| [Browser interface](dist/app.js) | Bilingual navigation, field selection, page highlighting and review export |
| [Evidence reader and sample forms](dist/engine.js) | Demo instructions, rule checks and responses when evidence is missing |
| [Document extraction](backend/documents.py) | PDF pages, field coordinates and OCR |
| [Local RAG workflow](backend/rag.py) | Multilingual retrieval, conditional routing and grounded answer verification |
| [API and tests](backend/test_service.py) | Tests for file handling, retrieval and citation rejection |
| [Model smoke test](backend/model_check.py) | Check a real Hindi question against the locally installed models |

Developed by **[Alok Raj](https://github.com/Mind-Twister-Wizard)** as an M.Tech Computer Science and Engineering project for Generative AI.
