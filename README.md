# Chitra (चित्र) — Indian Miniature Painting Generator

A full-stack AI studio for generating **Mughal** and **Kangra** Indian miniature paintings. It pairs a **React + Vite** web interface (**Chitra · Indian Miniature Painting Studio**) with a serverless **Modal** inference backend running 4-bit quantized **FLUX.1-dev** and style-specific LoRA adapters.

---

## Features

- **Two Painting Traditions:** Generate artwork in **Mughal** (`flux_mughal_lora_v2.safetensors`) or **Kangra** (`kangra_flux_lora_v1.safetensors`) miniature styles using LoRA weights from [`abhilashab1/indian-painting-loras`](https://huggingface.co/abhilashab1/indian-painting-loras).
- **Interactive Studio (`Create`):**
  - Prompt editor with character counter and pre-filled Mughal miniature example prompt.
  - Style selector cards for **Mughal** and **Kangra** traditions.
  - Collapsible **Advanced Settings** for inference **Steps** (`1–50`, UI default `25`), **Guidance** (`1.0–10.0`, default `3.5`), and **LoRA Strength** (`0.0–2.0`, default `1.0`).
  - **Resolution** presets (`512 × 512`, `768 × 768`, `1024 × 1024`) and custom width/height controls (`256–1536` px).
  - Live generation preview with **Download PNG**, **Open Fullscreen**, **Generate Again**, and active generation parameter chips.
- **Session Gallery (`Gallery`):** Persistent in-session history of generated paintings with click-to-preview and removal support.
- **Research & Project Showcase (`Resources`, `Timeline`, `About`):**
  - Links to curated Kangra, Ragamala, and Mughal datasets and the accompanying research paper.
  - Project development timeline (`Jan 2026` – `Jun 2026`) and research team credits.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, Oxlint (`frontend/`) |
| **Backend** | Python 3.11, Modal, FastAPI (`backend/modal_app.py`) |
| **ML / Inference** | `black-forest-labs/FLUX.1-dev`, Diffusers, Transformers, PyTorch, PEFT, BitsAndBytes (NF4 4-bit quantization on NVIDIA L4 GPU) |

---

## Project Structure

```text
indian-miniature-painting-generator/
├── backend/
│   ├── .gitignore
│   ├── modal_app.py          # Modal app & FastAPI endpoint for FLUX.1-dev + LoRA inference
│   └── requirements.txt      # Python ML and API dependencies
└── frontend/
    ├── .env                  # VITE_API_URL endpoint configuration
    ├── .gitignore
    ├── .oxlintrc.json        # Oxlint configuration
    ├── index.html
    ├── package.json
    ├── vite.config.js        # Vite config with /api dev proxy
    ├── public/
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── assets/
        ├── components/
        │   ├── AdvancedSettings.jsx
        │   ├── Gallery.jsx
        │   ├── GenerateButton.jsx
        │   ├── Header.jsx
        │   ├── ImagePreview.jsx
        │   ├── PromptEditor.jsx
        │   ├── ResolutionSelector.jsx
        │   └── StyleSelector.jsx
        └── services/
            └── imageGeneration.js
```

---

## Getting Started

### Prerequisites

- **Node.js** and **npm** for the frontend.
- **Python 3.11+** and a **[Modal](https://modal.com/)** account/CLI if deploying your own backend instance.
- A Modal secret named `huggingface-secret` configured with a Hugging Face token that has access to [`black-forest-labs/FLUX.1-dev`](https://huggingface.co/black-forest-labs/FLUX.1-dev).

### 1. Frontend Setup

```bash
cd frontend
npm install
```

Configure the backend endpoint in `frontend/.env`:

```env
VITE_API_URL=https://abhilashab461--flux-indian-painting-api-generate-image.modal.run
```

> If `VITE_API_URL` is omitted, `frontend/src/services/imageGeneration.js` falls back to `/api`, which `frontend/vite.config.js` proxies to the Modal endpoint above during development.

Start the development server:

```bash
npm run dev
```

Available npm scripts in `frontend/package.json`:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production bundle |
| `npm run lint` | Run Oxlint checks |
| `npm run preview` | Preview the production build locally |

### 2. Backend Setup (Modal)

The serverless inference service is defined in `backend/modal_app.py` (`modal.App("flux-indian-painting-api")`), configured to run on an NVIDIA `L4` GPU with `scaledown_window=300` and `timeout=1200`.

Install Python dependencies locally if needed:

```bash
cd backend
pip install -r requirements.txt
pip install modal
```

Authenticate and deploy to Modal (with your `huggingface-secret` created in Modal):

```bash
modal setup
modal deploy modal_app.py
```

> **Note:** `backend/modal_app.py` exposes a synchronous `POST /` FastAPI endpoint returning `image/png`, whereas `frontend/src/services/imageGeneration.js` expects an async job submission returning `{ "call_id": "..." }` followed by polling `GET /result/{call_id}`. Ensure your deployed endpoint matches the client polling contract if deploying a custom backend.

---

## API Reference (`backend/modal_app.py`)

### `POST /`

Request body (JSON):

| Field | Type | Required | Default | Constraints / Notes |
| --- | --- | --- | --- | --- |
| `prompt` | `string` | Yes | — | Text description of the scene |
| `style` | `string` | No | `"kangra"` | `"kangra"` or `"mughal"` |
| `steps` | `integer` | No | `20` | `1` to `50` (`25` default in frontend) |
| `guidance` | `number` | No | `3.5` | Guidance scale (`1.0–10.0` in frontend) |
| `width` | `integer` | No | `768` | `256` to `1536` |
| `height` | `integer` | No | `768` | `256` to `1536` |
| `lora_scale` | `number` | No | `1.0` | `0` to `2` |

Returns a generated `image/png` response (or a JSON `{ "error": "..." }` message on validation errors).

---

## Datasets & Research Paper

Links referenced in the application's **Resources** section (`frontend/src/App.jsx`):

- **Kangra Miniature Paintings (300+ paintings):** [Google Drive](https://drive.google.com/drive/folders/1-pSuH-dF6UNfgSzvSwoWf1gkencivM04?usp=sharing)
- **Ragamala Miniature Paintings (40+ paintings):** [Google Drive](https://drive.google.com/drive/folders/1BuUJI5i_xTsipJh5x6uqR3Qh85uTCf12)
- **Mughal Miniature Paintings (450+ metadata & annotations):** [Google Drive](https://drive.google.com/drive/folders/1FA1C4KFiZeWXwwk_Z7ESb4JlkslVKoG6)
- **Research Paper:** *Cultural Lenses and Computational Canvases: Rearticulating Mughal and Kangra Miniature Paintings through Artificial Intelligence* — [Read Paper](https://drive.google.com/file/d/1Wt8YXoVCGpWTTsxnwt71g-ObIoLMA1WC/view?usp=drive_link)

---

## Team

- **Priyadarshi Patnaik** — Supervisor
- **Ankit Kumar** — Research & AI
- **Pratik Shinde** — Research & Development
- **Abhilash A B** — Research & Development
- **Soham Mondal** — Research & Development
