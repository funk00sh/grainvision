# GrainVision

A professional web application for automated grain segmentation and granulometric analysis. Built on top of [segmenteverygrain](https://github.com/zsylvester/segmenteverygrain), GrainVision provides an interactive browser-based interface for segmenting, editing, measuring, and exporting grain data from sediment images and micro-CT scans.

---

## Features

### Segmentation Methods

| Method | Best For | Model |
|--------|----------|-------|
| **Segment Every Grain + SAM 2.1** | Color photographs of sediment grains (thin sections, beach sand, etc.) | U-Net first pass + SAM 2.1 refinement |
| **Cellpose** | Grayscale micro-CT images | CellposeModel (cpsam) with auto-diameter detection |

Users select the segmentation method on the upload screen before processing.

### Interactive Grain Editing

- **Add grains** — Click to place positive/negative prompt points, then confirm with Enter or right-click (uses SAM 2.1 for mask prediction)
- **Delete grains** — Click individual grains or bulk-delete selections
- **Merge grains** — Select 2+ grains, press Enter or M to merge into one
- **Undo** — Full undo history (Ctrl+Z)

### Visualization Options

- **Grain overlay** — Semi-transparent colored masks over the image
- **Mask-only mode** — View grain masks on a dark background (no image)
- **Radii overlay** — Major/minor axis half-lines from centroid to grain boundary
- **Color modes** — Multi-color palette (default) or choose a uniform mask color

### Measurements & Statistics

- **Scale calibration** — Draw a scale bar on the image and enter the real-world length in any unit (mm, cm, m, etc.)
- **Grain properties** — Area, perimeter, major/minor axis, aspect ratio, circularity, orientation
- **Summary statistics** — Grain count, mean/median area, D10/D50/D90, sorting coefficient
- **Histogram** — Interactive grain size distribution chart
- **Data table** — Sortable table of all grain measurements

### Export

- **CSV** — All grain measurements with physical units
- **Overlay PNG** — Image with colored grain outlines
- **Mask PNG** — Binary segmentation mask

---

## Requirements

- **Python** 3.10+ (3.11 recommended)
- **Node.js** 18+
- **GPU** — CUDA-capable NVIDIA GPU recommended (works on CPU but slower)
- **Disk space** — ~1 GB for model files

---

## Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/grainvision.git
cd grainvision
```

### 2. Set up Python environment

```bash
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

pip install -r backend/requirements.txt
```

> **Note:** If you plan to use Cellpose for grayscale CT images, also install it:
> ```bash
> pip install cellpose
> ```

### 3. Download model files

Create a `models/` directory and place the following files in it:

| Model | Size | Source |
|-------|------|--------|
| `seg_model.keras` | ~25 MB | [segmenteverygrain releases](https://github.com/zsylvester/segmenteverygrain) |
| `sam2.1_hiera_large.pt` | ~857 MB | [Meta AI](https://dl.fbaipublicfiles.com/segment_anything_2/092824/sam2.1_hiera_large.pt) |

```bash
mkdir models
# SAM 2.1 will auto-download on first run if not present
# U-Net model must be downloaded manually from the segmenteverygrain repo
```

### 4. Install frontend dependencies

```bash
cd frontend
npm install
cd ..
```

### 5. Run the application

**Windows (easiest):**
```
start.bat
```

**Manual start (any OS):**

Open two terminals:

```bash
# Terminal 1 — Backend (port 8000)
venv/Scripts/activate   # or source venv/bin/activate
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000

# Terminal 2 — Frontend (port 5173)
cd frontend
npm run dev
```

Then open **http://localhost:5173** in your browser.

---

## Docker

```bash
docker-compose up --build
```

Place model files in `models/` before building. The app will be available at **http://localhost:3000**.

---

## Usage Guide

### Step 1: Upload an Image

Drag and drop or click to upload a grain image (JPG, PNG, or TIFF).

### Step 2: Select Segmentation Method

After uploading, choose the method that matches your image type:

- **Color Photographs** — For optical microscope images, thin sections, beach sand photos. Uses the Segment Every Grain pipeline (U-Net + SAM 2.1).
- **Grayscale CT** — For micro-CT scan images. Uses Cellpose with auto-diameter detection.

### Step 3: Configure and Run

Optionally expand **Advanced Settings** to adjust:

| Parameter | Method | Description |
|-----------|--------|-------------|
| Min Grain Area | Both | Minimum area in pixels to keep a grain (default: 400) |
| Patch Size | SEG only | Image patch size for tiled processing (default: 2000) |
| Grain Diameter | Cellpose only | Average grain diameter in pixels, or auto-detect |

Click **Run Segmentation** and wait for processing to complete.

### Step 4: Edit Results

Use the toolbar or keyboard shortcuts to refine the segmentation:

| Tool | Shortcut | Description |
|------|----------|-------------|
| Select | `V` | Click to select grains. Shift+click for multi-select. |
| Add Grain | `A` | Click to place positive points, Shift+click for negative. Press **Enter** or right-click to confirm. |
| Delete | `X` | Click a grain to delete it. Or select grains and press `D`/`Delete`. |
| Merge | `M` | Click grains to select them, then press **Enter** or `M` to merge. |
| Scale Bar | `S` | Click two points to draw a reference line, enter the real-world length. |
| Pan | `H` | Click and drag to move the canvas. Also works with middle-click in any mode. |
| Undo | `Ctrl+Z` | Undo the last edit. |
| Escape | `Esc` | Cancel current action / deselect all. |
| Zoom | `Scroll` | Zoom in/out at cursor position. |

### Step 5: Visualize

Toggle visualization options in the toolbar:

| Button | Description |
|--------|-------------|
| Eye icon | Show/hide grain overlay masks |
| Layers icon | Mask-only mode (hides the image, shows masks on dark background) |
| Spline icon | Show/hide major/minor axis radii lines |
| Palette icon | Change mask color — multi-color (default) or pick a single uniform color |

### Step 6: Analyze

The right panel shows:
- **Summary cards** — Grain count, mean area, D50, sorting coefficient
- **Histogram** — Grain size distribution
- **Scale panel** — Current scale calibration
- **Data table** — All grains with sortable columns

### Step 7: Export

Click the export button to download:
- **CSV** — Grain measurement spreadsheet
- **Overlay** — Annotated image with grain outlines
- **Mask** — Binary segmentation mask

---

## Project Structure

```
grainvision/
├── backend/                    # FastAPI Python backend
│   ├── core/                   # Configuration and session management
│   ├── models/                 # Pydantic request/response schemas
│   ├── routers/                # API endpoints (upload, segment, grains, scale, export)
│   ├── services/               # Business logic (segmentation, models, grains, export)
│   ├── utils/                  # Image processing and polygon utilities
│   ├── main.py                 # FastAPI application entry point
│   └── requirements.txt        # Python dependencies
├── frontend/                   # React + TypeScript frontend
│   ├── src/
│   │   ├── api/                # HTTP client and SSE (Server-Sent Events)
│   │   ├── components/         # React components (canvas, layout, stats, upload, export)
│   │   ├── lib/                # Utility functions (colors, polygon math)
│   │   ├── stores/             # Zustand state management
│   │   └── types/              # TypeScript type definitions
│   ├── package.json
│   └── vite.config.ts          # Vite dev server with API proxy
├── models/                     # ML model files (not tracked by git)
├── examples/                   # Sample grain images and reference CSVs
├── docker-compose.yml          # Docker deployment
├── start.bat                   # Windows one-click launcher
├── LICENSE                     # MIT License
└── README.md
```

---

## API Reference

The backend exposes a RESTful API with SSE for progress streaming.

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/upload` | POST | Upload an image file |
| `/api/segment/{id}` | POST | Start segmentation (accepts `method`, `min_area`, `patch_size`, `cellpose_diameter`) |
| `/api/segment/{id}/progress` | GET (SSE) | Stream segmentation progress events |
| `/api/segment/{id}/result` | GET | Get segmentation results (grain features as GeoJSON-like) |
| `/api/grains/{id}/add` | POST | Add a grain using point prompts (SAM 2.1) |
| `/api/grains/{id}` | DELETE | Delete grains by ID |
| `/api/grains/{id}/merge` | POST | Merge multiple grains into one |
| `/api/scale/{id}` | POST | Set scale calibration |
| `/api/export/{id}/{format}` | GET | Export results (csv, mask, overlay) |
| `/api/health` | GET | Health check (models loaded, device, cellpose availability) |

Interactive API docs available at **http://localhost:8000/docs** when the backend is running.

---

## Technology Stack

**Backend:**
- [FastAPI](https://fastapi.tiangolo.com/) — High-performance async web framework
- [segmenteverygrain](https://github.com/zsylvester/segmenteverygrain) — U-Net grain detection
- [SAM 2.1](https://github.com/facebookresearch/sam2) — Segment Anything Model for mask refinement
- [Cellpose](https://github.com/MouseLand/cellpose) — Cell/grain segmentation for grayscale images
- [PyTorch](https://pytorch.org/) + [Keras](https://keras.io/) — Deep learning frameworks

**Frontend:**
- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) — UI framework
- [Vite](https://vite.dev/) — Build tool and dev server
- [Zustand](https://zustand.docs.pmnd.rs/) — Lightweight state management
- [Tailwind CSS](https://tailwindcss.com/) — Utility-first styling
- [Recharts](https://recharts.org/) — Data visualization
- [Lucide](https://lucide.dev/) — Icon library

---

## Acknowledgments

GrainVision is built on the excellent [segmenteverygrain](https://github.com/zsylvester/segmenteverygrain) library by Zoltán Sylvester. If you use this tool in your research, please cite:

> Sylvester, Z. (2024). segmenteverygrain: A Python package for grain segmentation. *GitHub repository.* https://github.com/zsylvester/segmenteverygrain

---

## License

[MIT](LICENSE)
