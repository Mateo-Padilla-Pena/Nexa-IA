@echo off
cd /d "%~dp0"
if not exist .venv (
  python -m venv .venv
)
call .venv\Scripts\activate.bat
pip install -r requirements.txt
set ENGINE_PORT=3013
uvicorn main:app --host 127.0.0.1 --port 3013
