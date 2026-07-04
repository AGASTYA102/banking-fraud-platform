# AetherBank: AI-Powered Digital Banking Platform with Real-Time Fraud Detection

AetherBank is an enterprise-grade, full-stack digital banking platform featuring a **decoupled, real-time ML-driven fraud detection engine**. It is designed as an advanced portfolio project to demonstrate microservice communication, asynchronous event-driven pipelines, token security, caching strategies, and modern UI architectures.

---

## 🚀 Key Architectural highlights
1. **Asynchronous Event-Driven Fraud Auditing**: Debits are immediately processed as `PENDING` transactions. A decoupled Spring `@EventListener` publishes checking events asynchronously, queries historical account metrics, sends them to the ML prediction microservice, and conditionally transitions the transaction to `SUCCESS` or freezes the account when flagged.
2. **Correlation-Based PCA Translation**: Bridges the gap between raw web forms (amounts, source balances, velocity statistics) and the trained XGBoost model (which expects Kaggle credit card PCA variables `V1`-`V28`) through an analytical PCA deviation projection mapping.
3. **Advanced Security Controls**: Implements stateless JWT authentication, Refresh Token Rotation (RTR) to prevent replay attacks, and brute-force protection (automatically locking accounts for 15 minutes after 5 failed login attempts).
4. **Distributed Caching**: Redis integration caches user accounts (TTL: 5m) and aggregate statistics reports (TTL: 15m) to maintain sub-millisecond query performance.
5. **Modern Glassmorphic UI**: Powered by React, TypeScript, and Material UI v6, delivering responsive data graphs (Recharts), security logs, and custom animation popups indicating verification states.

---

## 🏗️ System Architecture

```mermaid
graph TD
    User([Browser Client]) -->|React SPA| FE[Frontend / Nginx]
    FE -->|API Gateways / REST| BE[Spring Boot Backend Core]
    
    subgraph Spring Core Platform
        BE -->|Cache Lookup| Cache[(Redis Cache)]
        BE -->|DB Schema| DB[(PostgreSQL)]
        BE -->|Publish Domain Events| Event[TransactionCreatedEvent]
        Event -->|Async Listener| listener[FraudEventListener]
    end
    
    listener -->|WebClient HTTP POST| ML[FastAPI Prediction Engine]
    
    subgraph ML Microservice Pipeline
        ML -->|correlation projection| Features[PCA Projector]
        Features -->|inference| Model[XGBoost Classifier]
    end
```

---

## 🛠️ Technology Stack

### 1. Machine Learning Microservice (`ml-service`)
*   **Engine**: Python 3.11, FastAPI, Uvicorn, Pandas, NumPy, Scikit-Learn
*   **Model**: XGBoost Classifier trained on Kaggle Credit Card Fraud dataset (achieving **ROC-AUC: 0.9747**, **F1-Score: 0.8079**)
*   **Registry**: Joblib serialized model, feature scaler, and feature importance configurations

### 2. Banking Core Backend (`backend`)
*   **Engine**: Java 17, Spring Boot 3.4.0, Spring WebClient (Reactive)
*   **Security**: Stateless JWT Auth, Refresh Token Rotation, BCrypt hashing, locking handlers
*   **Persistence**: Spring Data JPA, Hibernate, PostgreSQL
*   **Caching**: Redis (Jackson-serialized caching configurations)

### 3. Client Frontend (`frontend`)
*   **Engine**: React 18, TypeScript, Vite, Material UI (MUI v6)
*   **Analytics**: Recharts Area & Bar charts representing live assets and risk distributions
*   **State**: React Context (Authentication Provider), Axios interceptors for automatic JWT refresh

---

## 📂 Repository Layout
```
banking-fraud-platform/
├── backend/                       # Spring Boot Maven Project
│   ├── src/main/java/             # Domain logic (JPA schemas, repositories, filters, events)
│   ├── src/main/resources/        # YAML configurations, database profiles
│   └── pom.xml
├── ml-service/                    # FastAPI Prediction Microservice
│   ├── app/                       # FastAPI routes, inference models, projections
│   ├── src/                       # Data fetch and training scripts
│   ├── model_store/               # Serialized binary model weights
│   └── requirements.txt
├── frontend/                      # React TS SPA + Vite Client
│   ├── src/                       # Contexts, layouts, secure pages
│   ├── package.json
│   └── nginx.conf                 # SPA routing proxy template
├── docker-compose.yml             # Global multi-container configuration
└── README.md
```

---

## ⚡ Quickstart Guide

### 🐳 Run using Docker Compose (Recommended)
Launch the entire ecosystem with a single command:
```bash
docker-compose up --build
```
*   **Frontend SPA**: `http://localhost` (or `http://localhost:5173` if running dev server)
*   **Backend REST API**: `http://localhost:8080`
*   **ML Prediction Engine**: `http://localhost:8000`
*   **PostgreSQL**: `localhost:5432`
*   **Redis**: `localhost:6379`

### 💻 Run Locally (Developer Mode)

#### 1. Start the ML Service
Configure a Python environment and run:
```bash
cd ml-service
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### 2. Start the Backend API
Compile and run the Maven wrapper (ensure PostgreSQL and Redis instances are running):
```bash
cd backend
mvn spring-boot:run
```

#### 3. Start the Frontend Client
Install modules and boot the Vite development server:
```bash
cd frontend
npm install
npm run dev
```

---

## 🔒 Evaluation & Demo Scenarios

Test the secure banking flows using these default capabilities:

### 1. User Registration & Lockouts
*   Create accounts at the registration tab.
*   **Automatic Admin Provisioning**: Any username starting with "admin" (e.g. `admin1`) automatically gains the `ROLE_ADMIN` authority, exposing the Admin Console.
*   **Brute-Force Simulator**: Attempt to log in with an incorrect password 5 times consecutively. The system will throw an HTTP 423 (Locked) response, freezing auth attempts for 15 minutes.

### 2. Asynchronous Fraud Scoring Trigger
*   Create a checking and savings account inside your portal.
*   Go to **Transfer Portal**:
    *   **Low-Risk Scenario**: Transfer $50 to any account number. The security modal runs live inference and immediately approves, crediting the destination.
    *   **High-Risk Fraud Scenario**: Transfer **$25,000** to a destination account ending with "9" (which flags international routing). 
    *   **Expected Behavior**: The securing modal displays checking animations while polling backend. Within seconds, it intercepts the anomalies, displays the XGBoost classification scoring (High-Risk), rejects the transfer, and freezes the source checking account.

### 3. Admin Console Actions
*   Log in as an administrator (username: `admin1`).
*   Access the **Admin Console** in the sidebar.
*   View real-time inference risk statistics, metrics, and global fraud rate.
*   Manage locked users and freeze/unfreeze checking accounts dynamically to restore normal status.
