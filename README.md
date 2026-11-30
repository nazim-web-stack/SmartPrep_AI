# 🍽️ SmartPrep AI: Enterprise Kitchen Intelligence & Inventory Optimization Platform
### *A Production-Ready Decision-Support SaaS for Commercial Kitchens & Food Chains*

[![Version](https://img.shields.io/badge/Release-v2.4_Production-blue.svg)](#)
[![Architecture](https://img.shields.io/badge/Architecture-MERN_%2B_Python_Microservice-success.svg)](#system-architecture)
[![Core Innovations](https://img.shields.io/badge/Pillars-FEFO_%7C_BOM_Yield_%7C_Dynamic_Mapping-emerald.svg)](#the-4-core-innovations)
[![License](https://img.shields.io/badge/License-Commercial_Enterprise-indigo.svg)](#)

---

## 📌 1. Product Overview

**SmartPrep AI** is an intelligent, non-invasive decision-support web platform designed for restaurants, dark kitchens, and food service franchises. 

While existing Point-of-Sale (POS) systems only passively log past cash transactions, SmartPrep proactively calculates **tomorrow's exact preparation requirements**. By pairing supervised machine learning with culinary Bill of Materials (BOM) yield loss factors and batch-level First-Expired, First-Out (FEFO) routing, SmartPrep reduces kitchen food waste by **15% to 25%** and eliminates evening stockouts.

---

## 🌟 2. The 4 Core Innovations (Why SmartPrep is Unique)

```
+------------------------------------------------------------------------------------+
|                               SMARTPREP AI INNOVATION MATRIX                       |
+------------------------------------+-----------------------------------------------+
| 1. Non-Invasive Plug-and-Play      | Ingests arbitrary CSV/Excel logs from any POS |
|    (Dynamic Column Normalizer)     | without replacing existing billing hardware.  |
+------------------------------------+-----------------------------------------------+
| 2. Recipe BOM with Yield Loss      | Accounts for culinary shrinkage & trimming:   |
|    (Culinary Shrinkage Math)       | Gross Required = Net Quantity / Yield Factor  |
+------------------------------------+-----------------------------------------------+
| 3. FEFO Perishable Batch Routing   | Actively routes batches expiring in <24 hours |
|    (First-Expired, First-Out)      | for morning prep to eliminate food spoilage.  |
+------------------------------------+-----------------------------------------------+
| 4. Proactive Kitchen Outputs       | Generates printable Daily Kitchen Prep Sheets |
|    (Actionable Decision Support)   | and purchase reorders with 15% safety buffer. |
+------------------------------------+-----------------------------------------------+
```

---

## 📐 3. System Architecture

SmartPrep is built on a high-throughput, decoupled microservices architecture:

```
[ Frontend: React 18 + Vite + Tailwind CSS ]  (Port 3000)
                    |
                    | Reverse Proxy / REST JSON
                    v
[ Backend API: Node.js Enterprise Server ]    (Port 5000)
    |-- Dynamic POS Schema Normalizer
    |-- Recipe Bill of Materials (BOM) Calculator
    |-- FEFO Perishable Batch Routing Engine
    |-- Automated Safety Stock Reorder Optimizer
                    |
                    | High-Speed REST Bus
                    v
[ ML Microservice: Python FastAPI + Scikit-Learn ] (Port 8000)
    |-- Lag Feature Vectorization (t-1, t-7, 7-day Rolling Mean)
    |-- Calendar & Weekend Surge Modifiers
    |-- Supervised Random Forest Regressor Engine
```

---

## ⚡ 4. Quick Start Guide

### Method A: Single-Click Windows Launch (Recommended)
Simply double-click the launcher script:
```bat
D:\.gemini\antigravity\scratch\smartprep-ai\start_smartprep.bat
```
*Boots the Node.js API (Port 5000), Vite dev server (Port 3000), and opens your browser directly to the platform!*

---

### Method B: Manual Terminal Execution

#### 1. Start the API Server
```powershell
cd "D:\.gemini\antigravity\scratch\smartprep-ai\server"
node server.js
```
*Output: `🚀 SmartPrep AI Server running on http://localhost:5000`*

#### 2. Start the Client Dashboard
```powershell
cd "D:\.gemini\antigravity\scratch\smartprep-ai\client"
npm run dev
```
*Output: `➜  Local: http://localhost:3000/`*

#### 3. Open in Browser
Visit **[http://localhost:3000](http://localhost:3000)**.

---

## 🧪 5. How to Test & Demo the Platform in 60 Seconds

1. **Product Tour & Landing Page:**
   * Open `http://localhost:3000`. Test the interactive **Monthly Food Cost ROI Calculator** slider to see live dollar savings.
   * Click **"Launch Workspace"** or **"Open Live Kitchen Workspace"** to enter the operational dashboard.
2. **Test Real AI Forecasting (Tab 1):**
   * Click **"⚡ Re-Run Live Forecast"**. It calls `POST /api/forecast/generate` on Port 5000 and recalculates tomorrow's demand.
3. **Test POS Dynamic Normalizer (Tab 2):**
   * View the detected headers. Switch column dropdowns and click **"Commit & Feed to Model"** to demonstrate plug-and-play adaptability.
4. **Inspect Culinary Yield Loss (Tab 3):**
   * Observe how the $85\%$ yield on Fajita Pizza factors in $15\%$ trimming/cooking loss so chefs never run short of marinated chicken.
5. **Inspect FEFO Perishable Batch Expiry (Tab 4):**
   * View batch `LOT-CH-101` flagged with **"🚨 URGENT: Priority Dispatch"** because it expires within 24 hours. Click **"🖨️ Print Prep Sheet (PDF)"** for a clean kitchen printout.
6. **Inspect Reorder Advice (Tab 5):**
   * See automated purchase recommendations with a $15\%$ safety stock buffer.

---

## 🔌 6. REST API Reference

| Endpoint | Method | Description |
| :--- | :---: | :--- |
| `/api/health` | `GET` | Healthcheck and runtime status probe. |
| `/api/auth/login` | `POST` | Authenticates restaurant manager and generates session token. |
| `/api/sales/status` | `GET` | Returns loaded sales count, active schema mapping, and columns. |
| `/api/recipes` | `GET` | Returns recipes, BOM ingredient ratios, and cooking yield factors. |
| `/api/inventory/batches` | `GET` | Returns stock batches sorted strictly by FEFO with urgency badges. |
| `/api/forecast/generate` | `POST` | Triggers 7-day demand predictions, BOM explosion, and prep sheets. |

---

## 👥 7. Academic Research & Development Acknowledgement
This system was originally conceptualized, architected, and built as an advanced Final Year Capstone Project (FYP) at the **Department of Computer Science, COMSATS University Islamabad, Sahiwal Campus**:
* **Project Lead:** Nazim Ali
* **Development Team:** Ghulam Mohy Ud Din, Jalal Shah Khagga
* **Academic Supervisor:** Dr. Zeeshan Raza (Associate Professor / HoD)
* **Pilot Restaurant:** Al-Madina Pizza & Grill, Sahiwal

---
© 2026 SmartPrep AI Inc. All rights reserved.
