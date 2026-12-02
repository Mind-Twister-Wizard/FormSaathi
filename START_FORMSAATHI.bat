@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  py -3.12 -m venv .venv || py -3.11 -m venv .venv || goto :failed
)
if not exist ".venv\formsaathi-ready-v1" (
  ".venv\Scripts\python.exe" -m pip install -r backend\requirements.txt || goto :failed
  echo ready>".venv\formsaathi-ready-v1"
)
echo FormSaathi workspace: http://127.0.0.1:8765
start "" /b cmd /c "timeout /t 3 /nobreak >nul & start http://127.0.0.1:8765"
".venv\Scripts\python.exe" -m uvicorn backend.app:app --host 127.0.0.1 --port 8765
if errorlevel 1 goto :failed
exit /b 0
:failed
echo Unable to start. Check Python 3.11 or 3.12 and the error above.
pause
exit /b 1
