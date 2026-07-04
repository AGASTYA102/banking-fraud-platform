from pydantic import BaseModel, Field
from typing import Optional, Dict, Any

class TransactionRequest(BaseModel):
    amount: float = Field(..., description="Transaction amount in USD", example=120.50)
    time: float = Field(..., description="Seconds since first transaction in dataset", example=86400.0)
    
    # Optional raw business features from backend to drive the PCA projection
    is_international: Optional[int] = Field(0, description="1 if international transaction, 0 otherwise", example=0)
    failed_logins_24h: Optional[int] = Field(0, description="Count of failed login attempts in last 24h", example=0)
    velocity_1h: Optional[int] = Field(0, description="Number of transactions in the last hour", example=1)
    
    # Optional direct PCA features (if provided, they override the projection)
    v1: Optional[float] = None
    v2: Optional[float] = None
    v3: Optional[float] = None
    v4: Optional[float] = None
    v5: Optional[float] = None
    v6: Optional[float] = None
    v7: Optional[float] = None
    v8: Optional[float] = None
    v9: Optional[float] = None
    v10: Optional[float] = None
    v11: Optional[float] = None
    v12: Optional[float] = None
    v13: Optional[float] = None
    v14: Optional[float] = None
    v15: Optional[float] = None
    v16: Optional[float] = None
    v17: Optional[float] = None
    v18: Optional[float] = None
    v19: Optional[float] = None
    v20: Optional[float] = None
    v21: Optional[float] = None
    v22: Optional[float] = None
    v23: Optional[float] = None
    v24: Optional[float] = None
    v25: Optional[float] = None
    v26: Optional[float] = None
    v27: Optional[float] = None
    v28: Optional[float] = None

class PredictionResponse(BaseModel):
    prediction: int = Field(..., description="0 for legitimate, 1 for fraudulent")
    probability: float = Field(..., description="Fraud probability (0.0 to 1.0)")
    risk_level: str = Field(..., description="LOW, MEDIUM, or HIGH risk classification")
    modelVersion: str = Field(..., description="Model version name")
    explanation: Dict[str, Any] = Field(..., description="Key contributing factors to the fraud decision")
