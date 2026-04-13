RISKIT – AI-Powered Investment Risk Simulator

“RISKIT transforms investing from guessing into understanding.”

RISKIT is an AI-driven fintech application that simulates investment risk using real market data and machine learning. It enables users to visualize future wealth, understand worst-case scenarios, and make informed financial decisions.

🌟 Overview

RISKIT acts like a “flight simulator for your money” — allowing investors to test strategies before committing real capital.

It combines:

📊 Real-time market data
🤖 Machine learning (K-Means clustering)
📈 Monte Carlo simulations
🧠 Financial mathematics
❗ Problem Statement

Modern investment tools suffer from:

Generic, one-size-fits-all advice
Poor performance during market crashes
Lack of long-term (20–30 years) projections
Complex data that’s hard to interpret
💡 Solution

RISKIT solves this by:

Using AI-based risk classification
Running 10,000+ future simulations
Showing Maximum Drawdown (worst-case loss)
Adapting dynamically to market changes

🏗️ System Architecture

Frontend (React.js)
        ↓
Backend (Flask API)
        ↓
AI Model (K-Means Clustering)
        ↓
Data Source (Yahoo Finance API)
        ↓
Simulation Engine (GBM)

🧠 Core Features

🔹 AI Risk Classification
Uses K-Means Clustering
Categorizes stocks into:
Low Risk
Medium Risk
High Risk
🔹 Real Data Processing
Fetches 5 years of NSE stock data
Uses:
Volatility (σ)
Mean Returns (μ)
Maximum Drawdown
🔹 Monte Carlo Simulation
10,000+ simulations using:
Geometric Brownian Motion (GBM)
🔹 Risk Insights
Visualizes:
Future wealth distribution
Worst-case scenarios
Expected returns
🔹 Fallback System
Ensures stability if API fails
Uses predefined safe market averages

🛠️ Tech Stack

Frontend
React.js
Chart.js / Recharts
Tailwind CSS (Glassmorphism UI)

Backend
Flask (Python)
REST APIs

Machine Learning
Scikit-learn (K-Means Clustering)
NumPy, Pandas

Data Source
Yahoo Finance API (yfinance)

Storage
JSON (simulation history)

📂 Project Structure
RISKIT/
│
├── frontend/              # React App
│   ├── src/
│   └── package.json
│
├── backend/               # Flask API
│   ├── app.py
│   ├── models/
│   ├── utils/
│   └── requirements.txt
│
├── data/                  # Cached JSON data
│
│
└── README.md

⚙️ Installation & Setup
🔹 1. Clone the Repository
git clone https://github.com/your-username/riskit.git
cd riskit
🔹 2. Backend Setup (Flask)
cd backend

# Create virtual environment
python -m venv venv

# Activate environment
# Windows:
venv\Scripts\activate

# Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
🔹 3. Run Backend Server
python app.py

Server will run on:

http://127.0.0.1:5000/
🔹 4. Frontend Setup (React)

Open a new terminal:

cd frontend

# Install dependencies
npm install
🔹 5. Run Frontend
npm start

Frontend runs on:

http://localhost:3000/
🔌 Environment Variables (Optional)

Create a .env file if needed:

FLASK_ENV=development
API_KEY=your_api_key_if_required
📊 How It Works
Fetch stock data using yfinance
Calculate:
Returns
Volatility
Drawdown
Apply K-Means clustering
Map clusters → risk levels
Run GBM simulation
Display results via interactive charts

⚠️ Challenges & Solutions
Challenge	            Solution
Live data volatility	JSON caching
Unsupervised labeling	Volatility-based mapping
Data noise	            Normalization & smoothing
API failures	        Fallback system

🚀 Scalability
Extendable to:
BSE
NYSE
Crypto markets
Database upgrade ready:
MongoDB
PostgreSQL
Real-time updates via WebSockets

🔮 Future Scope
🧠 AI Sentiment Analysis (News + Twitter)
🤖 Deep Learning predictions
💰 One-click trading integrations (Zerodha, Groww)
🌍 Global market expansion
📦 SaaS product for fintech startups

👥 Team
Team Name: The4Failures
Team Lead: Isha
Members:
Aryan Verma
Madhav Taneja
Jasandeep Singh
📌 License

This project is for educational and demonstration purposes.

💬 Final Note

RISKIT bridges the gap between complex financial modeling and user-friendly decision making, empowering retail investors with institutional-grade insights.