# StrainLab

## Stress–Strain Curve Construction + Interpolation + Material Properties Extraction

StrainLab is a production-quality, web-based application for analyzing stress-strain data from material testing experiments. It provides comprehensive tools for data preprocessing, curve interpolation, and mechanical properties extraction.

![StrainLab](https://via.placeholder.com/800x400?text=StrainLab+Screenshot)

## Features

### 🔬 Data Processing
- **File Upload**: Support for CSV and Excel files (XLSX, XLS)
- **Auto-Detection**: Automatic detection of strain and stress columns
- **Unit Conversion**: Handle different strain (mm/mm, %) and stress (MPa, GPa, Pa) units
- **Preprocessing**: NaN removal, duplicate handling, smoothing filters (Moving Average, Savitzky-Golay)
- **Range Cropping**: Select specific strain ranges for analysis

### 📈 Interpolation Methods
- **Linear Interpolation**: Simple and fast
- **Polynomial Interpolation**: Newton/Lagrange with configurable degree and Runge phenomenon warnings
- **Cubic Spline**: Natural, clamped, or not-a-knot boundary conditions
- **PCHIP**: Monotonicity-preserving piecewise cubic Hermite interpolation
- **Compare Mode**: Overlay multiple methods on the same chart

### 🔧 Mechanical Properties
- **Young's Modulus (E)**: Linear regression with R² quality metric
- **0.2% Offset Yield Strength**: Automatic intersection detection
- **Ultimate Tensile Strength (UTS)**: Maximum stress identification
- **Fracture Strain**: Maximum strain at failure
- **Toughness**: Area under the curve (trapezoidal integration)

### 📊 Visualization & Export
- **Interactive Charts**: Plotly-based with zoom, pan, and hover tooltips
- **PDF Reports**: Complete analysis reports with embedded charts
- **CSV Export**: Cleaned and interpolated data export

## Tech Stack

### Backend
- **FastAPI** (Python 3.11+)
- **Pydantic** for validation
- **Pandas & NumPy** for data processing
- **SciPy** for interpolation algorithms
- **ReportLab** for PDF generation
- **Plotly + Kaleido** for server-side chart rendering

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development
- **TailwindCSS** for styling
- **Plotly.js** for interactive charts
- **Axios** for HTTP requests

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- pip and npm

### Backend Setup

```bash
# Navigate to backend directory
cd strainlab/backend

# Create virtual environment (recommended)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn app.main:app --reload --port 8000
```

The API will be available at http://localhost:8000

### Frontend Setup

```bash
# Navigate to frontend directory
cd strainlab/frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The application will be available at http://localhost:5173

## API Documentation

### Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload` | Upload CSV/XLSX file |
| GET | `/api/upload/{id}/preview` | Get dataset preview |
| POST | `/api/clean` | Apply preprocessing |
| GET | `/api/clean/{id}/data` | Get cleaned data |
| POST | `/api/interpolate` | Perform interpolation |
| POST | `/api/interpolate/compare` | Compare multiple methods |
| POST | `/api/interpolate/predict` | Single-point prediction |
| POST | `/api/properties` | Extract mechanical properties |
| POST | `/api/properties/auto-detect-linear` | Auto-detect linear region |
| POST | `/api/report` | Generate PDF report |
| POST | `/api/report/export-csv` | Export data as CSV |

### Interactive API Docs
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Sample Data Format

### Basic CSV Format
```csv
strain,stress
0.0,0.0
0.001,200.0
0.002,340.0
...
```

### With Alternative Column Names
```csv
epsilon,sigma
0.0,0.0
0.001,200.0
...
```

The application will auto-detect columns with names containing:
- Strain patterns: `strain`, `epsilon`, `eps`, `ε`, `deformation`
- Stress patterns: `stress`, `sigma`, `σ`, `force`, `tension`, `mpa`

## Numerical Implementation Details

### Interpolation
- Uses SciPy's `interp1d`, `CubicSpline`, and `PchipInterpolator`
- Polynomial fitting uses `numpy.polyfit` with least squares
- Newton divided difference available for exact polynomial interpolation

### Young's Modulus Calculation
- Linear regression via `scipy.stats.linregress`
- Reports R² value for fit quality
- Configurable linear region selection

### Yield Strength Detection
- 0.2% offset method
- Root finding via `scipy.optimize.brentq`
- Intersection of σ = E(ε - 0.002) with interpolated curve

### Toughness
- Trapezoidal integration via `numpy.trapz`
- Reports in MJ/m³ (assuming MPa/mm/mm units)

## Running Tests

```bash
cd strainlab/backend
pytest tests/ -v
```

## Project Structure

```
strainlab/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── config.py            # Configuration
│   │   ├── models/              # Pydantic schemas
│   │   ├── routers/             # API endpoints
│   │   └── services/            # Business logic
│   ├── tests/                   # Unit tests
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/          # React components
│   │   ├── pages/               # Page components
│   │   ├── services/            # API client
│   │   ├── types/               # TypeScript types
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
├── samples/                      # Sample data files
├── README.md
└── docker-compose.yml
```

## Docker Deployment

```bash
# Build and start containers
docker-compose up --build

# Access the application
# Frontend: http://localhost:3000
# Backend: http://localhost:8000
```

## Configuration

### Backend Environment Variables
| Variable | Default | Description |
|----------|---------|-------------|
| `MAX_UPLOAD_SIZE` | 50MB | Maximum file upload size |
| `CORS_ORIGINS` | localhost:5173,3000 | Allowed CORS origins |

### Frontend Environment Variables
| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | /api | Backend API base URL |

## License

MIT License - See LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests
5. Submit a pull request

## Acknowledgments

- SciPy for numerical algorithms
- Plotly for interactive visualization
- FastAPI for the modern Python web framework
- React and Vite for the frontend tooling
