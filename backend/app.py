"""Run with python -m uvicorn backend.app:app --host 127.0.0.1."""
from pathlib import Path
from typing import Literal
from starlette.concurrency import run_in_threadpool
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, model_validator
from .documents import MAX_PAGES, MAX_TEXT, extract_pdf, extract_text
from .rag import answer

app = FastAPI(title="FormSaathi", version="1.0.0")


class Page(BaseModel):
    number: int = Field(ge=1)
    text: str = Field(max_length=MAX_TEXT)


class Ask(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    language: Literal["en", "hi"] = "en"
    field: str | dict | None = None
    pages: list[Page] = Field(min_length=1, max_length=MAX_PAGES)

    @model_validator(mode="after")
    def check_input(self):
        if not self.question.strip():
            raise ValueError("Enter a question.")
        if len(set(p.number for p in self.pages)) != len(self.pages):
            raise ValueError("Each source page needs a unique number.")
        if sum(len(p.text) for p in self.pages) > MAX_TEXT:
            raise ValueError("The document exceeds the text limit.")
        return self


@app.get("/api/health")
def health():
    return {"service": "FormSaathi", "status": "ok"}


@app.post("/api/import")
async def import_form(file: UploadFile = File(...)):
    data = await file.read(12 * 1024 * 1024 + 1)
    if len(data) > 12 * 1024 * 1024:
        raise HTTPException(413, "Choose a file under 12 MiB.")
    suffix = Path(file.filename or "").suffix.lower()
    parser = {".pdf": extract_pdf, ".txt": extract_text}.get(suffix)
    if not parser:
        raise HTTPException(415, "Choose a PDF or UTF-8 TXT file.")
    try:
        return await run_in_threadpool(parser, data)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@app.post("/api/ask")
def ask(body: Ask):
    field = body.field or ""
    if isinstance(field, dict):
        field = str(field.get("label") or field.get("name") or field.get("id") or "")
    return answer(body.question.strip(), body.language, field[:300], [p.model_dump() for p in body.pages])


assets = Path(__file__).resolve().parents[1] / "dist"
if assets.is_dir():
    app.mount("/", StaticFiles(directory=assets, html=True), name="workspace")
