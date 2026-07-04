import uvicorn
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from app.schemas import TransactionRequest, PredictionResponse
from app.inference import FraudDetector

app = FastAPI(
    title="AI-Powered Banking Fraud Detection API",
    description="FastAPI service hosting trained XGBoost fraud detection model",
    version="1.0.0"
)

# Enable CORS for communication from other services / frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global detector instance
detector = None

@app.on_event("startup")
def startup_event():
    global detector
    try:
        detector = FraudDetector()
    except Exception as e:
        print(f"CRITICAL ERROR: Failed to load model artifacts: {e}")
        print("Note: FastAPI will start, but predictions will fail until model is trained.")

@app.get("/health", status_code=status.HTTP_200_OK)
def health_check():
    global detector
    if detector is None:
        try:
            detector = FraudDetector()
            status_str = "healthy"
        except Exception:
            status_str = "degraded - model artifacts missing"
    else:
        status_str = "healthy"
        
    return {
        "status": status_str,
        "service": "ml-service",
        "version": "1.0.0"
    }

@app.post("/predict", response_model=PredictionResponse, status_code=status.HTTP_200_OK)
def predict_fraud(transaction: TransactionRequest):
    global detector
    if detector is None:
        try:
            detector = FraudDetector()
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Model artifacts not loaded. Ensure download_data.py and train.py have been executed. Error: {e}"
            )
            
    try:
        result = detector.predict(transaction)
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing transaction prediction: {str(e)}"
        )

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
