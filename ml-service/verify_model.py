import os
import sys

# Add the project root and app directory to python paths
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

# Mock CONFIG environment variables or paths to find the joblib files
# The app/config.py uses relative pathing, let's override Config paths if needed
from app.config import Config
Config.MODEL_PATH = os.path.join(os.path.dirname(__file__), "model", "detector.joblib")
Config.SCALER_PATH = os.path.join(os.path.dirname(__file__), "model", "scaler.joblib")
Config.IMPORTANCE_PATH = os.path.join(os.path.dirname(__file__), "model", "feature_importances.joblib")
Config.FEATURES_PATH = os.path.join(os.path.dirname(__file__), "model", "features.joblib")

from app.schemas import TransactionRequest
from app.inference import FraudDetector

def run_verification():
    print("--- AetherShield ML Model Verification ---")
    
    # 1. Initialize detector
    detector = FraudDetector()
    
    # 2. Test Case A: Low-risk transaction ($50 domestic transaction with 0 failed logins)
    print("\n[Test Case A] Low-risk domestic transfer:")
    req_a = TransactionRequest(
        time=3600,
        amount=50.0,
        is_international=0,
        failed_logins_24h=0,
        velocity_1h=1
    )
    res_a = detector.predict(req_a)
    print(f"  * Inference Probability: {res_a['probability']:.6f}")
    print(f"  * Risk Level: {res_a['risk_level']}")
    print(f"  * Decided Action: {res_a['explanation']['decision']}")
    print(f"  * Factors: {res_a['explanation']['factors']}")
    
    # 3. Test Case B: High-risk transaction ($25,000 international transfer with failed logins)
    print("\n[Test Case B] High-risk anomalous international transfer:")
    req_b = TransactionRequest(
        time=3600,
        amount=25000.0,
        is_international=1,
        failed_logins_24h=4,
        velocity_1h=4
    )
    res_b = detector.predict(req_b)
    print(f"  * Inference Probability: {res_b['probability']:.6f}")
    print(f"  * Risk Level: {res_b['risk_level']}")
    print(f"  * Decided Action: {res_b['explanation']['decision']}")
    print(f"  * Factors: {res_b['explanation']['factors']}")
    
    # Verification assertion
    assert res_a['risk_level'] == "LOW", "Test Case A should be LOW risk!"
    assert res_b['risk_level'] == "HIGH", "Test Case B should be HIGH risk!"
    
    print("\n[SUCCESS] Verification Successful: ML inference and PCA correlation projection behaves correctly.")

if __name__ == "__main__":
    run_verification()
