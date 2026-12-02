/* Read documents locally. A scanned page can use the FormSaathi server's OCR. */
(() => {
  "use strict";

  const moduleBase = new URL("./vendor/pdfjs/", document.currentScript?.src || document.baseURI);
  const maxBytes = 12 * 1024 * 1024;
  const maxPages = 30;
  const maxCharacters = 180_000;
  const errors = {
    empty: "This file is empty. Choose a form with readable text.",
    size: "Choose a file up to 12 MB.",
    pages: "Choose a document with 30 pages or fewer.",
    length: "This document exceeds 180,000 characters. Upload a shorter section.",
    format: "Choose a PDF (.pdf) or plain text file (.txt).",
    binary: "This file is not readable plain text. Save it as UTF-8 text or PDF.",
    locked: "This PDF is password protected. Upload an unlocked copy.",
    invalid: "This PDF could not be read. Open it in a PDF reader and export a new copy."
  };

  function checkPages(pages) {
    if (pages.length > maxPages) throw new Error(errors.pages);
    const count = pages.reduce((sum, page) => sum + page.text.length, 0);
    if (count > maxCharacters) throw new Error(errors.length);
    if (!pages.some(page => page.text.trim())) throw new Error(errors.empty);
  }

  function readText(bytes) {
    const utf16le = bytes[0] === 0xff && bytes[1] === 0xfe;
    const utf16be = bytes[0] === 0xfe && bytes[1] === 0xff;
    let text;
    try {
      text = new TextDecoder(utf16le ? "utf-16le" : utf16be ? "utf-16be" : "utf-8", {fatal: true}).decode(bytes);
    } catch {
      throw new Error(errors.binary);
    }
    if (/[\u0000-\u0008\u000e-\u001f]/u.test(text)) throw new Error(errors.binary);
    const pages = text.replace(/\r\n?/g, "\n").split("\f").map((part, i) => ({number: i + 1, text: part.trim()}));
    checkPages(pages);
    return {pages, fields: []};
  }

  let localPdf;
  async function pdfLibrary() {
    localPdf ??= import(new URL("pdf.min.mjs", moduleBase).href).then(pdf => {
      pdf.GlobalWorkerOptions.workerSrc = new URL("pdf.worker.min.mjs", moduleBase).href;
      return pdf;
    }).catch(() => {
      localPdf = undefined;
      throw new Error("The PDF reader could not load. Open FormSaathi in a modern browser through its website or local launcher.");
    });
    return localPdf;
  }

  function textLines(items) {
    const lines = [];
    let line = "";
    for (const item of items) {
      if (typeof item.str !== "string") continue;
      line += item.str;
      if (item.hasEOL) {
        lines.push(line.trim());
        line = "";
      } else if (line && !/\s$/u.test(line)) {
        line += " ";
      }
    }
    if (line.trim()) lines.push(line.trim());
    return lines.join("\n").trim();
  }

  function fieldFromAnnotation(annotation, page, viewport) {
    if (annotation.subtype !== "Widget" || annotation.pushButton) return null;
    const label = String(annotation.alternativeText || annotation.fieldName || "").trim();
    if (!label) return null;
    const field = {label, page, required: Boolean(annotation.required)};
    if (annotation.checkBox || annotation.radioButton) {
      const expected = annotation.exportValue || annotation.buttonValue;
      const selected = annotation.fieldValue && annotation.fieldValue !== "Off";
      field.value = selected && (!expected || expected === annotation.fieldValue) ? String(annotation.fieldValue) : "";
    } else if (typeof annotation.fieldValue === "string") {
      field.value = annotation.fieldValue;
    } else if (Array.isArray(annotation.fieldValue)) {
      field.value = annotation.fieldValue.join(", ");
    }
    if (Array.isArray(annotation.rect) && annotation.rect.length === 4) {
      const [x1, y1, x2, y2] = viewport.convertToViewportRectangle(annotation.rect);
      field.rect = [
        Math.min(x1, x2) / viewport.width, Math.min(y1, y2) / viewport.height,
        Math.max(x1, x2) / viewport.width, Math.max(y1, y2) / viewport.height
      ].map(n => Math.max(0, Math.min(1, n)));
    }
    return field;
  }

  async function readScanned(file, scannedPages) {
    const list = scannedPages.join(", ");
    const offline = "Page(s) " + list + " contain images without readable text. Upload a searchable PDF or run the local FormSaathi app with Tesseract OCR.";
    let health;
    try {
      const response = await fetch("/api/health", {signal: AbortSignal.timeout(3500)});
      health = response.ok ? await response.json() : null;
    } catch { /* The standalone website has no OCR service. */ }
    if (health?.service !== "FormSaathi") throw new Error(offline);
    const body = new FormData();
    body.append("file", file);
    let response;
    try {
      response = await fetch("/api/import", {method: "POST", body});
    } catch {
      throw new Error("The local OCR service is unreachable. Restart the local app and try again.");
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof result.detail === "string" ? result.detail : offline);
    const missing = scannedPages.filter(n => !result.pages?.find(p => p.number === n)?.text?.trim());
    if (missing.length) throw new Error("OCR could not read page(s) " + missing.join(", ") + ". Upload a clearer scan or searchable PDF.");
    checkPages(result.pages);
    return result;
  }

  async function readPdf(file, bytes) {
    const pdf = await pdfLibrary();
    const task = pdf.getDocument({data: bytes, isEvalSupported: false, useSystemFonts: true});
    const pages = [], fields = [], scanned = [];
    let characters = 0;
    try {
      const document = await task.promise;
      if (document.numPages > maxPages) throw new Error(errors.pages);
      for (let number = 1; number <= document.numPages; number++) {
        const page = await document.getPage(number);
        const content = await page.getTextContent();
        const text = textLines(content.items);
        characters += text.length;
        if (characters > maxCharacters) throw new Error(errors.length);
        pages.push({number, text});
        const viewport = page.getViewport({scale: 1});
        for (const annotation of await page.getAnnotations()) {
          const field = fieldFromAnnotation(annotation, number, viewport);
          if (field) fields.push(field);
        }
        if (!text.trim()) {
          const operations = await page.getOperatorList();
          const imageOps = [pdf.OPS.paintImageXObject, pdf.OPS.paintInlineImageXObject,
                            pdf.OPS.paintImageMaskXObject, pdf.OPS.paintImageXObjectRepeat];
          if (operations.fnArray.some(op => imageOps.includes(op))) scanned.push(number);
        }
        page.cleanup();
      }
    } catch (error) {
      if (error.name === "PasswordException") throw new Error(errors.locked);
      if (error.name === "InvalidPDFException" || error.name === "UnknownErrorException") throw new Error(errors.invalid);
      throw error;
    } finally {
      await task.destroy();
    }
    if (scanned.length) return readScanned(file, scanned);
    // Some interactive PDFs consist solely of widgets. Their labels are source evidence.
    for (const page of pages) {
      const labels = fields.filter(field => field.page === page.number && !page.text.includes(field.label)).map(field => field.label);
      if (labels.length) page.text = [page.text, ...labels].filter(Boolean).join("\n");
    }
    checkPages(pages);
    return {pages, fields};
  }

  globalThis.parseFormFile = async function parseFormFile(file) {
    if (!file || !file.size) throw new Error(errors.empty);
    if (file.size > maxBytes) throw new Error(errors.size);
    const extension = file.name.toLowerCase().split(".").pop();
    if (!["pdf", "txt"].includes(extension)) throw new Error(errors.format);
    const bytes = new Uint8Array(await file.arrayBuffer());
    return extension === "txt" ? readText(bytes) : readPdf(file, bytes);
  };
})();
