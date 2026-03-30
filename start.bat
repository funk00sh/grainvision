@echo off
echo ==========================================
echo    GrainVision - Starting Application
echo ==========================================
echo.

REM Check for model files
if not exist "models\seg_model.keras" (
    echo [WARNING] U-Net model not found at models\seg_model.keras
    echo Download it from the segmenteverygrain repository.
    echo.
)

if not exist "models\sam2.1_hiera_large.pt" (
    echo [WARNING] SAM 2.1 model not found at models\sam2.1_hiera_large.pt
    echo Downloading from Meta AI...
    mkdir models 2>nul
    python -c "import urllib.request; urllib.request.urlretrieve('https://dl.fbaipublicfiles.com/segment_anything_2/092824/sam2.1_hiera_large.pt', 'models/sam2.1_hiera_large.pt')"
    echo Download complete.
    echo.
)

echo Starting backend (port 8000)...
start "GrainVision Backend" cmd /k "cd /d %~dp0 && venv\Scripts\activate && python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000"

echo Starting frontend (port 5173)...
start "GrainVision Frontend" cmd /k "cd /d %~dp0\frontend && npm run dev"

echo.
echo ==========================================
echo  Backend:  http://localhost:8000
echo  Frontend: http://localhost:5173
echo  API Docs: http://localhost:8000/docs
echo ==========================================
echo.
echo Both servers are running in separate windows.
echo Close the windows to stop the servers.
pause
