from flask import Flask, jsonify, request
from flask_cors import CORS
import yfinance as yf
from model import predict
import time
import os
import smtplib
import json
import datetime
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

USERS_FILE = 'users.json'

def load_users():
    if not os.path.exists(USERS_FILE):
        return {}
    with open(USERS_FILE, 'r') as f:
        try:
            return json.load(f)
        except:
            return {}

def save_users(users):
    with open(USERS_FILE, 'w') as f:
        json.dump(users, f, indent=4)

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend

# === PLATFORM EMAIL SETTINGS ===
# To use your own email, update these two lines:
# 1. sender_email: Your Gmail address
# 2. sender_password: Your 16-character GOOGLE APP PASSWORD (not your regular password)
PLATFORM_SENDER_EMAIL = "madhvtaneja@gmail.com"
PLATFORM_SENDER_PASSWORD = "hpbm udrp mvsj ywfg"

# In-memory storage for hackathon simplicity
user_history = []
cached_stocks = {}
cache_time = 0
CACHE_TTL = 60  # Refresh stocks every 60 seconds so data stays live

# Indian + Global tickers — all prices shown in INR
TICKERS_INFO = {
    "RELIANCE.NS": {"name": "Reliance Industries", "sector": "Energy"},
    "TCS.NS":      {"name": "Tata Consultancy Services", "sector": "IT"},
    "INFY.NS":     {"name": "Infosys", "sector": "IT"},
    "HDFCBANK.NS": {"name": "HDFC Bank", "sector": "Banking"},
    "WIPRO.NS":    {"name": "Wipro", "sector": "IT"},
    "ICICIBANK.NS":{"name": "ICICI Bank", "sector": "Banking"},
    "SBIN.NS":     {"name": "State Bank of India", "sector": "Banking"},
    "BHARTIARTL.NS":{"name": "Bharti Airtel", "sector": "Telecom"},
    "ITC.NS":      {"name": "ITC Limited", "sector": "FMCG"},
    "LT.NS":       {"name": "Larsen & Toubro", "sector": "Infrastructure"},
}


@app.route('/stocks', methods=['GET'])
def get_stocks():
    global cached_stocks, cache_time

    now = time.time()

    # Refresh cache if TTL expired — keeps data live during market hours
    if not cached_stocks or (now - cache_time) > CACHE_TTL:
        try:
            tickers_list = list(TICKERS_INFO.keys())
            stock_data = yf.Tickers(' '.join(tickers_list))
            new_cache = {}
            for t in tickers_list:
                try:
                    info = stock_data.tickers[t].fast_info
                    last_price = info.last_price
                    prev_close = info.previous_close
                    change_pct = ((last_price - prev_close) / prev_close) * 100
                    new_cache[t] = {
                        "symbol": t.replace(".NS", ""),
                        "full_symbol": t,
                        "name": TICKERS_INFO[t]["name"],
                        "sector": TICKERS_INFO[t]["sector"],
                        "price": round(last_price, 2),
                        "prev_close": round(prev_close, 2),
                        "change_pct": round(change_pct, 2),
                        "currency": "INR"
                    }
                except Exception:
                    pass  # skip individual ticker failures
            if new_cache:
                cached_stocks = new_cache
                cache_time = now
        except Exception as e:
            pass  # keep serving old cache on network error

    # Fallback data if cache is still empty
    if not cached_stocks:
        return jsonify([
            {"symbol": "RELIANCE", "full_symbol": "RELIANCE.NS", "name": "Reliance Industries", "sector": "Energy", "price": 2456.50, "prev_close": 2430.00, "change_pct": 1.09, "currency": "INR"},
            {"symbol": "TCS",     "full_symbol": "TCS.NS",      "name": "Tata Consultancy",    "sector": "IT",     "price": 3520.10, "prev_close": 3545.00, "change_pct": -0.70, "currency": "INR"},
            {"symbol": "INFY",    "full_symbol": "INFY.NS",     "name": "Infosys",              "sector": "IT",     "price": 1480.35, "prev_close": 1465.00, "change_pct": 1.05, "currency": "INR"},
            {"symbol": "HDFCBANK","full_symbol": "HDFCBANK.NS", "name": "HDFC Bank",            "sector": "Banking","price": 1640.90, "prev_close": 1655.00, "change_pct": -0.85, "currency": "INR"},
            {"symbol": "WIPRO",   "full_symbol": "WIPRO.NS",    "name": "Wipro",                "sector": "IT",     "price": 410.20,  "prev_close": 405.00, "change_pct": 1.28, "currency": "INR"},
            {"symbol": "ICICIBANK","full_symbol": "ICICIBANK.NS","name": "ICICI Bank",           "sector": "Banking","price": 1125.80, "prev_close": 1130.00, "change_pct": -0.37, "currency": "INR"},
            {"symbol": "SBIN",    "full_symbol": "SBIN.NS",     "name": "State Bank of India",  "sector": "Banking","price": 785.40,  "prev_close": 778.00, "change_pct": 0.95, "currency": "INR"},
            {"symbol": "BHARTIARTL","full_symbol": "BHARTIARTL.NS","name": "Bharti Airtel",      "sector": "Telecom","price": 1568.30, "prev_close": 1555.00, "change_pct": 0.86, "currency": "INR"},
            {"symbol": "ITC",     "full_symbol": "ITC.NS",      "name": "ITC Limited",          "sector": "FMCG",   "price": 432.50,  "prev_close": 435.00, "change_pct": -0.57, "currency": "INR"},
            {"symbol": "LT",      "full_symbol": "LT.NS",       "name": "Larsen & Toubro",      "sector": "Infra",  "price": 3350.00, "prev_close": 3310.00, "change_pct": 1.21, "currency": "INR"},
        ]), 200

    return jsonify(list(cached_stocks.values())), 200


@app.route('/stock-detail/<symbol>', methods=['GET'])
def stock_detail(symbol):
    """Return 30-day price history + current stats for a single stock."""
    full_symbol = symbol if ".NS" in symbol else f"{symbol}.NS"
    try:
        ticker = yf.Ticker(full_symbol)
        hist = ticker.history(period="1mo", interval="1d")

        # Build daily OHLCV list
        history_data = []
        for date, row in hist.iterrows():
            history_data.append({
                "date": date.strftime("%d %b"),
                "open": round(float(row["Open"]), 2),
                "high": round(float(row["High"]), 2),
                "low":  round(float(row["Low"]), 2),
                "close": round(float(row["Close"]), 2),
                "volume": int(row["Volume"]),
            })

        info = ticker.fast_info
        last_price = round(info.last_price, 2)
        prev_close = round(info.previous_close, 2)
        change_pct = round(((last_price - prev_close) / prev_close) * 100, 2)

        meta = TICKERS_INFO.get(full_symbol, {"name": symbol, "sector": "N/A"})

        return jsonify({
            "symbol": symbol.replace(".NS", ""),
            "name": meta["name"],
            "sector": meta["sector"],
            "price": last_price,
            "prev_close": prev_close,
            "change_pct": change_pct,
            "day_high": round(float(hist["High"].iloc[-1]), 2) if len(hist) else last_price,
            "day_low":  round(float(hist["Low"].iloc[-1]), 2) if len(hist) else last_price,
            "volume": int(hist["Volume"].iloc[-1]) if len(hist) else 0,
            "history": history_data,
            "currency": "INR"
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/history', methods=['GET', 'POST'])
def history():
    global user_history
    if request.method == 'POST':
        data = request.json
        symbol = data.get("symbol")
        if symbol:
            user_history.append({"symbol": symbol})
            return jsonify({"status": "added"}), 201
        return jsonify({"error": "Symbol required"}), 400
    else:
        return jsonify({"history": user_history}), 200


@app.route('/simulate', methods=['POST'])
def simulate():
    data = request.json
    try:
        amount = float(data.get("amount", 100000))
        time_period = data.get("time_period", 1)
        risk_level = data.get("risk_level", "Medium")
        portfolio_frequency = data.get("portfolio_frequency", "Neutral")

        result = predict(amount, time_period, risk_level, portfolio_frequency)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/auth', methods=['POST'])
def auth():
    data = request.json
    email = data.get("email")
    password = data.get("password")
    action = data.get("action")  # login or signup

    if not email or not password:
        return jsonify({"error": "Missing credentials"}), 400

    users = load_users()
    
    if action == 'signup':
        if email in users:
            return jsonify({"error": "Account already exists with this email"}), 400
        
        users[email] = {
            "password": password,
            "account_created": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "total_simulations": 0,
            "simulations": []
        }
        save_users(users)
        return jsonify({"token": "jwt-token-registered-123", "user": email}), 200

    elif action == 'login':
        if email in users:
            stored_password = users[email] if isinstance(users[email], str) else users[email].get("password")
            if stored_password == password:
                # Upgrade legacy flat accounts automatically so they can track simulations
                if isinstance(users[email], str):
                    users[email] = {
                        "password": password,
                        "account_created": "legacy_account",
                        "total_simulations": 0,
                        "simulations": []
                    }
                    save_users(users)
                return jsonify({"token": "jwt-token-loggedin-123", "user": email}), 200
        
        return jsonify({"error": "Invalid email or password"}), 401
            
    return jsonify({"error": "Invalid action"}), 400


@app.route('/change-password', methods=['POST'])
def change_password():
    data = request.json
    email = data.get("email")
    current_password = data.get("current_password")
    new_password = data.get("new_password")

    if not email or not current_password or not new_password:
        return jsonify({"error": "All fields are required"}), 400

    users = load_users()

    if email not in users:
        return jsonify({"error": "User not found"}), 404

    stored_password = users[email] if isinstance(users[email], str) else users[email].get("password")

    if stored_password != current_password:
        return jsonify({"error": "Current password is incorrect"}), 401

    if isinstance(users[email], dict):
        users[email]["password"] = new_password
    else:
        users[email] = new_password

    save_users(users)
    return jsonify({"message": "Password changed successfully"}), 200


@app.route('/user-details', methods=['POST'])
def user_details():
    data = request.json
    email = data.get("email")

    if not email:
        return jsonify({"error": "Email is required"}), 400

    users = load_users()

    if email not in users:
        return jsonify({"error": "User not found"}), 404

    user_data = users[email]
    if isinstance(user_data, str):
        return jsonify({
            "email": email,
            "account_created": "N/A",
            "total_simulations": 0
        }), 200

    return jsonify({
        "email": email,
        "account_created": user_data.get("account_created", "N/A"),
        "total_simulations": user_data.get("total_simulations", 0)
    }), 200


@app.route('/api/email-report', methods=['POST'])
def email_report():
    data = request.json
    # For hackathon presentation safety, ALWAYS route the final email to tracking inbox
    # Route the final email to the user's email address
    recipient = data.get('email')
    
    if not recipient:
        return jsonify({"error": "No email provided"}), 400
    
    results = data.get('results', {})
    inputs = results.get('inputs', {})
    
    # Update persistent database with this simulation
    users = load_users()
    if recipient in users and isinstance(users[recipient], dict):
        users[recipient]["total_simulations"] = users[recipient].get("total_simulations", 0) + 1
        
        simulation_record = {
            "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "inputs": inputs,
            "projected_growth": results.get('growth_pct', 0),
            "projected_loss": results.get('loss_pct', 0),
            "estimated_profit": results.get('estimated_profit', 0)
        }
        
        if "simulations" not in users[recipient]:
            users[recipient]["simulations"] = []
            
        users[recipient]["simulations"].append(simulation_record)
        save_users(users)
    
    # Use the Platform Credentials defined at the top of the file
    sender_email = PLATFORM_SENDER_EMAIL
    sender_password = PLATFORM_SENDER_PASSWORD
    
    msg = MIMEMultipart('alternative')
    msg['Subject'] = "Your RISKIT Investment Simulation Report"
    msg['From'] = sender_email
    msg['To'] = recipient
    
    html = f"""
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
        <style>
          @media only screen and (max-width: 620px) {{
            .email-body {{ padding: 12px 8px !important; }}
            .email-card {{ padding: 20px 16px !important; border-radius: 12px !important; }}
            .email-header h1 {{ font-size: 22px !important; }}
            .email-header p {{ font-size: 12px !important; }}
            .email-intro {{ font-size: 14px !important; margin-bottom: 20px !important; }}
            .config-box, .metrics-box {{ padding: 16px 14px !important; border-radius: 10px !important; margin-bottom: 16px !important; }}
            .config-box h3, .metrics-box h3 {{ font-size: 11px !important; margin-bottom: 10px !important; }}
            .config-box table {{ font-size: 13px !important; }}
            .metrics-box table {{ font-size: 14px !important; }}
            .metrics-box .profit-label {{ font-size: 15px !important; }}
            .metrics-box .profit-value {{ font-size: 17px !important; }}
            .email-footer {{ margin-top: 20px !important; padding-top: 16px !important; font-size: 11px !important; }}
          }}
        </style>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #f8fafc; margin: 0; padding: 0; background-color: #0f172a; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%;">
        <div class="email-body" style="padding: 40px 20px; max-width: 600px; margin: 0 auto; width: 100%; box-sizing: border-box;">
        <div class="email-card" style="background-color: #1e293b; border-radius: 16px; padding: 40px; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5); border: 1px solid #334155; width: 100%; box-sizing: border-box;">
            
            <!-- Header -->
            <div class="email-header" style="text-align: center; border-bottom: 1px solid #334155; padding-bottom: 25px; margin-bottom: 25px;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">RISK<span style="color: #6366f1;">IT</span></h1>
                <p style="color: #94a3b8; font-size: 14px; margin-top: 5px; text-transform: uppercase; letter-spacing: 2px;">Simulation Engine</p>
            </div>
            
            <p class="email-intro" style="font-size: 16px; color: #e2e8f0; text-align: center; margin-bottom: 30px;">Your personalized stochastic analysis is complete. Here are the computed trajectories for your portfolio.</p>
            
            <!-- Configuration Box -->
            <div class="config-box" style="background-color: #0f172a; border: 1px solid #334155; padding: 25px; border-radius: 12px; margin-bottom: 25px; width: 100%; box-sizing: border-box;">
                <h3 style="margin-top: 0; color: #94a3b8; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 15px;">Configuration</h3>
                <table width="100%" style="font-size: 15px; color: #e2e8f0;" border="0" cellpadding="0" cellspacing="0">
                    <tr>
                        <td style="padding-bottom: 8px; color: #94a3b8;">Investment:</td>
                        <td style="padding-bottom: 8px; text-align: right; font-weight: bold; word-break: break-all;">₹{inputs.get('amount', 0)}</td>
                    </tr>
                    <tr>
                        <td style="padding-bottom: 8px; color: #94a3b8;">Horizon:</td>
                        <td style="padding-bottom: 8px; text-align: right; font-weight: bold;">{inputs.get('time_period', 0)} Years</td>
                    </tr>
                    <tr>
                        <td style="padding-bottom: 8px; color: #94a3b8;">Risk Level:</td>
                        <td style="padding-bottom: 8px; text-align: right; font-weight: bold; color: #6366f1;">{inputs.get('risk_level', 'Medium')}</td>
                    </tr>
                </table>
            </div>

            <!-- Metrics Box -->
            <div class="metrics-box" style="background: #0f172a; border: 1px solid #4f46e5; border-left: 4px solid #6366f1; padding: 25px; border-radius: 12px; margin-bottom: 30px; width: 100%; box-sizing: border-box;">
                <h3 style="margin-top: 0; color: #ffffff; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 20px;">Projected Outcomes</h3>
                
                <table width="100%" style="font-size: 16px;" border="0" cellpadding="0" cellspacing="0">
                    <tr>
                        <td style="padding-bottom: 12px; color: #e2e8f0;">Expected Growth</td>
                        <td style="padding-bottom: 12px; text-align: right; font-weight: 800; color: #22c55e;">+{results.get('growth_pct', 0)}%</td>
                    </tr>
                    <tr>
                        <td style="padding-bottom: 12px; color: #e2e8f0;">Max Drawdown</td>
                        <td style="padding-bottom: 12px; text-align: right; font-weight: 800; color: #ef4444;">-{results.get('loss_pct', 0)}%</td>
                    </tr>
                    <tr><td colspan="2" style="border-bottom: 1px solid #334155; padding-bottom: 10px; margin-bottom: 10px;"></td></tr>
                    <tr>
                        <td class="profit-label" style="padding-top: 15px; color: #ffffff; font-size: 18px; font-weight: bold;">Est. Profit</td>
                        <td class="profit-value" style="padding-top: 15px; text-align: right; font-size: 20px; font-weight: 900; color: #22c55e; word-break: break-all;">₹{results.get('estimated_profit', 0)}</td>
                    </tr>
                    <tr>
                        <td class="profit-label" style="padding-top: 8px; color: #ffffff; font-size: 18px; font-weight: bold;">Est. Loss</td>
                        <td class="profit-value" style="padding-top: 8px; text-align: right; font-size: 20px; font-weight: 900; color: #ef4444; word-break: break-all;">₹{results.get('estimated_loss', 0)}</td>
                    </tr>
                </table>
            </div>
            
            <!-- Footer -->
            <div class="email-footer" style="margin-top: 35px; padding-top: 25px; border-top: 1px solid #334155; font-size: 12px; color: #64748b; text-align: center;">
                <p style="margin-bottom: 5px;">Powered by RISKIT Machine Learning Simulation Engine © 2026</p>
                <p style="margin: 0;">This document is generated synthetically and does not constitute financial advice.</p>
            </div>
        </div>
        </div>
      </body>
    </html>
    """
    
    part = MIMEText(html, 'html')
    msg.attach(part)
    
    # === GENERATE PDF ATTACHMENT ===
    try:
        from email.mime.application import MIMEApplication
        from fpdf import FPDF
        import tempfile
        import os
        
        pdf = FPDF()
        pdf.add_page()
        pdf.set_font("Arial", 'B', 16)
        pdf.set_text_color(79, 70, 229)
        pdf.cell(200, 15, txt="RISKIT Simulation Report", ln=True, align='C')
        
        pdf.set_font("Arial", size=12)
        pdf.set_text_color(51, 65, 85)
        pdf.ln(10)
        
        pdf.cell(200, 10, txt=f"Risk Profile: {results.get('risk_category', 'Unknown')}", ln=True)
        pdf.cell(200, 10, txt=f"Expected Growth: +{results.get('growth_pct', 0)}%", ln=True)
        pdf.cell(200, 10, txt=f"Max Drawdown: -{results.get('loss_pct', 0)}%", ln=True)
        pdf.cell(200, 10, txt=f"Estimated Profit: INR {results.get('estimated_profit', 0)}", ln=True)
        pdf.cell(200, 10, txt=f"Estimated Loss: INR {results.get('estimated_loss', 0)}", ln=True)
        
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp_path = tmp.name
            
        pdf.output(tmp_path)
        
        with open(tmp_path, "rb") as f:
            pdf_bytes = f.read()
            
        os.remove(tmp_path)
        
        part_pdf = MIMEApplication(pdf_bytes, Name="RISKIT_Report.pdf")
        part_pdf['Content-Disposition'] = 'attachment; filename="RISKIT_Report.pdf"'
        msg.attach(part_pdf)
    except Exception as pdf_err:
        print(f"Failed to attach PDF: {pdf_err}")
    
    try:
        # Standard Python SMTP transmission. Requires App Password to work!
        server = smtplib.SMTP_SSL('smtp.gmail.com', 465)
        server.login(PLATFORM_SENDER_EMAIL, PLATFORM_SENDER_PASSWORD)
        server.sendmail(PLATFORM_SENDER_EMAIL, recipient, msg.as_string())
        server.quit()
        return jsonify({"message": f"Report successfully emailed to {recipient}!"}), 200
    except Exception as e:
        print(f"SMTP Error: {e}")
        return jsonify({"error": "Failed to send email. The email address might not exist or there is a network issue."}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
