# FarmPlotter

Interactive 2D farm plot layout and crop planning web application (React + Konva + Zustand + Flask + Pydantic v2).

## Run Backend (Port 5000)

```bash
cd farmplotter/backend
.venv/bin/python3 -m flask --app app run --port 5000
```

Run backend tests:

```bash
cd farmplotter/backend
.venv/bin/pytest -v
```

## Run Frontend (Port 5173)

```bash
cd farmplotter/frontend
npm run dev
```

Run frontend tests and production build:

```bash
cd farmplotter/frontend
npm test
npm run build
```
