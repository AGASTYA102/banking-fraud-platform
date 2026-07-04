import os

MODEL_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "model"))

class Config:
    MODEL_PATH = os.path.join(MODEL_DIR, "detector.joblib")
    SCALER_PATH = os.path.join(MODEL_DIR, "scaler.joblib")
    IMPORTANCE_PATH = os.path.join(MODEL_DIR, "feature_importances.joblib")
    FEATURES_PATH = os.path.join(MODEL_DIR, "features.joblib")
    MODEL_VERSION = "xgb_fraud_v1.0.0"
