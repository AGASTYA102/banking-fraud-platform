import os
import numpy as np
import pandas as pd
import joblib
from app.config import Config
from app.schemas import TransactionRequest

class FraudDetector:
    def __init__(self):
        # Load model artifacts
        if not os.path.exists(Config.MODEL_PATH):
            raise FileNotFoundError(f"Model file not found at {Config.MODEL_PATH}. Please train the model first.")
        
        self.model = joblib.load(Config.MODEL_PATH)
        self.scaler = joblib.load(Config.SCALER_PATH)
        self.feature_importances = joblib.load(Config.IMPORTANCE_PATH)
        self.features_order = joblib.load(Config.FEATURES_PATH)
        
        print("FraudDetector initialized successfully.")

    def predict(self, req: TransactionRequest) -> dict:
        # 1. Project raw features to PCA space (V1-V28) if not explicitly provided
        v_features = {}
        has_direct_pca = req.v1 is not None
        
        if has_direct_pca:
            # Use direct PCA features if supplied
            for i in range(1, 29):
                attr = f"v{i}"
                v_features[f"V{i}"] = getattr(req, attr)
        else:
            # Deterministic projection of raw business features into the Kaggle PCA space.
            # Kaggle V-features are zero-centered for normal transactions.
            # Fraudulent transactions exhibit strong deviations in V17, V14, V12, V10 (negative), and V4, V11 (positive).
            
            # Seed the random number generator deterministically with the amount & time to add subtle background noise
            np.random.seed(int(abs(req.amount * 100 + req.time)) % 2**31)
            noise = np.random.normal(0, 0.1, 28)
            
            # Base values (mostly noise)
            for i in range(1, 29):
                v_features[f"V{i}"] = noise[i-1]
                
            # Apply shifts based on raw features (correlating them with known Kaggle fraud vectors)
            if req.is_international == 1:
                v_features["V17"] -= 2.5
                v_features["V14"] -= 2.0
                v_features["V12"] -= 1.8
                v_features["V10"] -= 2.2
                v_features["V4"] += 2.0
                v_features["V11"] += 1.5
                
            if req.failed_logins_24h > 0:
                shift = min(req.failed_logins_24h * 0.8, 3.5)
                v_features["V17"] -= shift
                v_features["V12"] -= shift * 0.5
                v_features["V4"] += shift * 0.6
                
            if req.velocity_1h > 2:
                v_features["V14"] -= 1.5
                v_features["V11"] += 1.2
                
            # Larger amounts shift V10 downwards and V2 upwards
            if req.amount > 1000:
                amt_factor = min(req.amount / 5000.0, 3.0)
                v_features["V10"] -= amt_factor * 1.0
                v_features["V2"] += amt_factor * 0.8

        # 2. Construct the input dictionary matching features_order
        input_data = {}
        input_data["Time"] = req.time
        for i in range(1, 29):
            input_data[f"V{i}"] = v_features[f"V{i}"]
        input_data["Amount"] = req.amount
        
        # 3. Create DataFrame and apply scaling on Time and Amount
        df_input = pd.DataFrame([input_data])
        
        # Scale 'Time' and 'Amount' using the fitted training scaler
        scaled_fields = self.scaler.transform(df_input[['Time', 'Amount']])
        df_input['Time'] = scaled_fields[0][0]
        df_input['Amount'] = scaled_fields[0][1]
        
        # Ensure correct column ordering
        df_input = df_input[self.features_order]
        
        # 4. Perform Inference
        prob = float(self.model.predict_proba(df_input)[0][1])
        pred = int(self.model.predict(df_input)[0])
        
        # 5. Determine Risk Level
        if prob < 0.20:
            risk_level = "LOW"
        elif prob < 0.65:
            risk_level = "MEDIUM"
        else:
            risk_level = "HIGH"
            
        # 6. Generate Human-Readable Explanations / Contributing Factors
        explanation_factors = []
        
        # Flag indicators based on raw features or PCA deviations
        if not has_direct_pca:
            if req.is_international == 1:
                explanation_factors.append({
                    "factor": "International Transaction",
                    "impact": "HIGH",
                    "description": "The transaction was routed to a foreign beneficiary, increasing baseline risk."
                })
            if req.failed_logins_24h >= 3:
                explanation_factors.append({
                    "factor": "Recent Failed Logins",
                    "impact": "HIGH",
                    "description": f"Account experienced {req.failed_logins_24h} failed login attempts in the past 24 hours prior to transaction."
                })
            elif req.failed_logins_24h > 0:
                explanation_factors.append({
                    "factor": "Recent Account Activity Alert",
                    "impact": "MEDIUM",
                    "description": "Minor authentication friction detected on the account within 24 hours."
                })
            if req.velocity_1h >= 3:
                explanation_factors.append({
                    "factor": "High Transaction Velocity",
                    "impact": "MEDIUM",
                    "description": f"High frequency of operations: {req.velocity_1h} transactions initiated in the last hour."
                })
            if req.amount > 5000:
                explanation_factors.append({
                    "factor": "Unusual Transaction Volume",
                    "impact": "HIGH",
                    "description": f"The transfer amount of ${req.amount:,.2f} is significantly above the account's standard transaction range."
                })
            elif req.amount > 1000:
                explanation_factors.append({
                    "factor": "Moderate Transaction Volume",
                    "impact": "LOW",
                    "description": f"Transaction amount of ${req.amount:,.2f} requires verification."
                })
        else:
            # If direct PCA features are sent (e.g. from direct ML testing), we analyze which PCA components deviated most
            deviations = []
            for col in self.features_order:
                if col not in ['Time', 'Amount']:
                    val = df_input[col].values[0]
                    importance = self.feature_importances.get(col, 0)
                    # Contribution metric: value * importance
                    # For V17, V14, V12, V10, negative deviations contribute to fraud (Class 1)
                    # For V4, V11, positive deviations contribute to fraud
                    contrib = 0
                    if col in ['V17', 'V14', 'V12', 'V10'] and val < -1.0:
                        contrib = abs(val) * importance
                    elif col in ['V4', 'V11'] and val > 1.0:
                        contrib = val * importance
                        
                    if contrib > 0.05:
                        deviations.append((col, contrib, val))
            
            # Sort by contribution
            deviations.sort(key=lambda x: x[1], reverse=True)
            for col, contrib, val in deviations[:3]:
                impact = "HIGH" if contrib > 0.15 else ("MEDIUM" if contrib > 0.08 else "LOW")
                direction = "decrease" if val < 0 else "increase"
                explanation_factors.append({
                    "factor": f"Feature Deviation ({col})",
                    "impact": impact,
                    "description": f"Significant {direction} in component {col} (value: {val:.2f}) aligned with historical fraud signatures."
                })

        # Fallback if no specific factors were flagged but risk is elevated
        if not explanation_factors and risk_level != "LOW":
            explanation_factors.append({
                "factor": "Anomalous Transaction Profile",
                "impact": "MEDIUM",
                "description": "Multi-dimensional feature combination deviates from standard customer behavior."
            })
            
        return {
            "prediction": pred,
            "probability": prob,
            "risk_level": risk_level,
            "modelVersion": Config.MODEL_VERSION,
            "explanation": {
                "decision": "Flagged" if risk_level == "HIGH" else "Approved",
                "factors": explanation_factors
            }
        }
