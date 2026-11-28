"""
VoiceScribe - User Acceptance Testing (UAT) Suite
Validates all user-requested capabilities end-to-end:
1. Health check & API metadata
2. Database initialization and CRUD operations (Create, Read, Update, Delete)
3. Audio transcription input validation (empty files, unsupported formats)
4. Multilingual transcription flow (Hindi + English / Hinglish speech simulation)
5. CORS policy headers
"""

import io
import sys
import os
import unittest
from unittest.mock import patch, AsyncMock

# Ensure UTF-8 output on Windows consoles
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi.testclient import TestClient
from app.main import app
from app.database import init_db

class TestVoiceScribeUAT(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        """Initialize database before running tests."""
        init_db()
        cls.client = TestClient(app)
        cls.test_user_id = "uat-user-12345"

    def test_01_api_health_and_info(self):
        """UAT-01: Health check and root information."""
        resp = self.client.get("/")
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data.get("name"), "Shrota AI API")
        self.assertEqual(data.get("version"), "1.0.0")

        health_resp = self.client.get("/api/health")
        self.assertEqual(health_resp.status_code, 200)
        self.assertEqual(health_resp.json(), {"status": "healthy"})
        print("  ✓ UAT-01 Passed: Root and Health check endpoints operational.")

    def test_02_crud_lifecycle(self):
        """UAT-02: Full CRUD operations for a user."""
        # 1. CREATE
        payload = {
            "user_id": self.test_user_id,
            "text": "नमस्ते, this is a test speech transcription in mixed Hindi and English.",
            "language": "hi",
            "duration": 4.5,
        }
        create_resp = self.client.post("/api/transcriptions/", json=payload)
        self.assertEqual(create_resp.status_code, 201)
        created_data = create_resp.json()
        self.assertIn("id", created_data)
        self.assertEqual(created_data["text"], payload["text"])
        trans_id = created_data["id"]

        # 2. READ (List)
        list_resp = self.client.get(f"/api/transcriptions/?user_id={self.test_user_id}")
        self.assertEqual(list_resp.status_code, 200)
        items = list_resp.json()
        self.assertTrue(any(item["id"] == trans_id for item in items))

        # 3. READ (Single)
        get_resp = self.client.get(f"/api/transcriptions/{trans_id}")
        self.assertEqual(get_resp.status_code, 200)
        self.assertEqual(get_resp.json()["text"], payload["text"])

        # 4. UPDATE
        updated_text = "Updated: Yeh Hindi aur English dono ka perfect transcription hai."
        put_resp = self.client.put(
            f"/api/transcriptions/{trans_id}",
            json={"text": updated_text},
        )
        self.assertEqual(put_resp.status_code, 200)
        self.assertEqual(put_resp.json()["text"], updated_text)

        # 5. DELETE
        del_resp = self.client.delete(f"/api/transcriptions/{trans_id}")
        self.assertEqual(del_resp.status_code, 200)
        self.assertEqual(del_resp.json(), {"message": "Transcription deleted successfully"})

        # 6. VERIFY NOT FOUND
        verify_resp = self.client.get(f"/api/transcriptions/{trans_id}")
        self.assertEqual(verify_resp.status_code, 404)
        print("  ✓ UAT-02 Passed: Full CRUD lifecycle verified successfully.")

    def test_03_audio_upload_validation(self):
        """UAT-03: Audio file format and empty content validation."""
        # Unsupported format (e.g., .txt)
        fake_txt = io.BytesIO(b"Not an audio file")
        resp = self.client.post(
            "/api/transcriptions/transcribe",
            data={"user_id": self.test_user_id},
            files={"file": ("notes.txt", fake_txt, "text/plain")},
        )
        self.assertEqual(resp.status_code, 400)
        self.assertIn("Unsupported audio format", resp.json()["detail"])

        # Empty audio file
        empty_wav = io.BytesIO(b"")
        resp_empty = self.client.post(
            "/api/transcriptions/transcribe",
            data={"user_id": self.test_user_id},
            files={"file": ("recording.wav", empty_wav, "audio/wav")},
        )
        self.assertEqual(resp_empty.status_code, 400)
        self.assertIn("Uploaded file is empty", resp_empty.json()["detail"])
        print("  ✓ UAT-03 Passed: Audio validation rejects invalid/empty files.")

    @patch("app.routers.transcriptions.transcribe_audio")
    def test_04_multilingual_audio_transcription(self, mock_transcribe):
        """UAT-04: Multilingual speech translated to English-only written text."""
        # Mock successful Groq Whisper translation response (Hindi speech translated to English)
        mock_transcribe.return_value = {
            "text": "How is the weather today, can you please tell me?",
            "language": "en",
            "duration": 3.8,
        }

        fake_audio = io.BytesIO(b"RIFF....WAVEfmt ....data....")
        resp = self.client.post(
            "/api/transcriptions/transcribe",
            data={"user_id": self.test_user_id},
            files={"file": ("recording.webm", fake_audio, "audio/webm")},
        )
        self.assertEqual(resp.status_code, 201)
        data = resp.json()
        self.assertIn("id", data)
        self.assertEqual(data["text"], "How is the weather today, can you please tell me?")
        self.assertEqual(data["language"], "en")
        self.assertEqual(data["duration"], 3.8)
        self.assertIn("created_at", data)
        print("  ✓ UAT-04 Passed: Multilingual audio speech translated into English-only text.")

    def test_05_cors_headers(self):
        """UAT-05: CORS headers for frontend integration."""
        headers = {
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        }
        resp = self.client.options("/api/transcriptions/", headers=headers)
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.headers.get("access-control-allow-origin"), "http://localhost:5173")
        print("  ✓ UAT-05 Passed: CORS preflight headers properly configured.")

    def test_06_hinglish_prompt_optimization(self):
        """UAT-06: Validates Hinglish prompt construction, Devanagari detection, and token limits."""
        from app.services.groq_service import (
            build_hinglish_prompt,
            is_devanagari,
            extract_last_sentences,
            BASE_HINGLISH_PROMPT,
            WHISPER_TURBO_MODEL,
        )

        # 1. Base Prompt Verification: Romanized script + domain vocabulary
        self.assertFalse(is_devanagari(BASE_HINGLISH_PROMPT))
        self.assertIn("Haan bhai", BASE_HINGLISH_PROMPT)
        self.assertIn("Shrota AI", BASE_HINGLISH_PROMPT)
        self.assertIn("FastAPI", BASE_HINGLISH_PROMPT)
        self.assertIn("React", BASE_HINGLISH_PROMPT)
        self.assertIn("MySQL", BASE_HINGLISH_PROMPT)
        self.assertIn("Groq", BASE_HINGLISH_PROMPT)

        # 2. Devanagari Detection & Anti-Drift
        self.assertTrue(is_devanagari("क्या हाल है bhai?"))
        self.assertFalse(is_devanagari("kya haal hai bhai?"))
        # Devanagari previous chunk must fall back to clean base prompt
        prompt_with_devanagari = build_hinglish_prompt("क्या हाल है? सब ठीक है.")
        self.assertEqual(prompt_with_devanagari, BASE_HINGLISH_PROMPT)

        # 3. Dynamic Rolling Prompt Continuity with Romanized Hinglish
        clean_prev = "Meeting start ho gayi hai. Budget approve kar diya hai."
        rolling_prompt = build_hinglish_prompt(clean_prev)
        self.assertIn("Budget approve kar diya hai.", rolling_prompt)
        self.assertIn("Thanks help ke liye", rolling_prompt)

        # 4. Strict Word / Token Limit (under 130 words, strictly within 224 tokens)
        long_prev = " ".join([f"Sentence {i} ho gaya hai." for i in range(100)])
        bounded_prompt = build_hinglish_prompt(long_prev)
        word_count = len(bounded_prompt.split())
        self.assertLessEqual(word_count, 130)

        # 5. Model Verification
        self.assertEqual(WHISPER_TURBO_MODEL, "whisper-large-v3-turbo")

        print("  ✓ UAT-06 Passed: Hinglish prompt mimicry, Devanagari filtering, and token limit verified.")

if __name__ == "__main__":
    print("\n" + "=" * 60)
    print(" VoiceScribe UAT - Automated Test Suite")
    print("=" * 60)
    suite = unittest.TestLoader().loadTestsFromTestCase(TestVoiceScribeUAT)
    runner = unittest.TextTestRunner(verbosity=1)
    result = runner.run(suite)
    if result.wasSuccessful():
        print("\n" + "=" * 60)
        print(" ALL UAT TESTS PASSED (100% SUCCESS)!")
        print("=" * 60)
        sys.exit(0)
    else:
        print("\n" + "=" * 60)
        print(" UAT TESTS FAILED!")
        print("=" * 60)
        sys.exit(1)
