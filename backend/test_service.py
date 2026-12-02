import unittest
from unittest.mock import patch

import pymupdf
from fastapi.testclient import TestClient
from .app import app
from .rag import answer, grounded_draft, verify_node

client = TestClient(app)


class FormServiceTest(unittest.TestCase):
    def test_pdf_coordinates(self):
        with pymupdf.open() as doc:
            page = doc.new_page()
            page.insert_text((60, 90), "A parent must sign for applicants under 18.")
            widget = pymupdf.Widget()
            widget.field_name = "Guardian signature"
            widget.field_type = pymupdf.PDF_WIDGET_TYPE_TEXT
            widget.field_flags = 2
            widget.rect = pymupdf.Rect(60, 150, 250, 185)
            page.add_widget(widget)
            data = doc.tobytes()
        result = client.post("/api/import", files={"file": ("application.pdf", data)}).json()
        self.assertIn("under 18", result["pages"][0]["text"])
        field = result["fields"][0]
        self.assertEqual(field["label"], "Guardian signature")
        self.assertTrue(field["required"])
        self.assertTrue(all(0 < x < 1 for x in field["rect"]))

    def test_cross_language_retrieval_and_missing_evidence(self):
        pages = [{"number": 2, "text": "A parent must sign for applicants under 18."}]
        with patch("backend.rag.graph", side_effect=ImportError):
            result = answer("हस्ताक्षर कौन करेगा?", "hi", "", pages)
            self.assertEqual(result["citations"][0]["page"], 2)
            self.assertIn("अपने", result["answer"])
            result = answer("Does this include transport?", "en", "", pages)
            self.assertEqual(result["mode"], "insufficient-evidence")

    def test_reject_bad_citation(self):
        evidence = [{"page": 2, "quote": "The student must sign."}]
        self.assertIsNone(grounded_draft({"answer":"Answer", "citations":[{"page":3, "quote":"student"}]}, evidence))
        self.assertIsNone(grounded_draft({"answer":"Answer", "citations":[{"page":2, "quote":"father"}]}, evidence))
        with patch("backend.rag.ask_model", return_value={"supported":False}):
            result = verify_node({"question":"Who signs?", "language":"en", "matches":evidence,
                                  "draft":{"answer":"A parent signs.", "citations":evidence}})
        self.assertEqual(result["result"]["mode"], "insufficient-evidence")

    def test_file_errors(self):
        for name, data, code in [("x.pdf", b"invalid", 422), ("x.txt", b"", 422), ("x.doc", b"x", 415)]:
            self.assertEqual(client.post("/api/import", files={"file":(name, data)}).status_code, code)

    def test_question_and_upload(self):
        result = client.post("/api/import", files={"file":("d.txt", "Student name: _____\fAttach an income certificate.".encode())}).json()
        self.assertEqual(result["fields"][0]["label"], "Student name")
        with patch("backend.rag.graph", side_effect=ImportError):
            response = client.post("/api/ask", json={"question":"What certificate?", "field": "", "pages":result["pages"]})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["citations"][0]["page"], 2)
        self.assertEqual(client.post("/api/ask", json={"question":"   ", "pages":result["pages"]}).status_code, 422)


if __name__ == "__main__":
    unittest.main()
