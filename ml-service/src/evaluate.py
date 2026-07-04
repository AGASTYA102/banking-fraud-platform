import sys
import os
# Add current directory to path to resolve local imports correctly
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import joblib
from preprocess import load_and_preprocess_data
from sklearn.metrics import classification_report, roc_auc_score, average_precision_score, confusion_matrix

MODEL_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "model"))

def evaluate_saved_model():
    # 1. Load preprocessed test dataset
    _, X_test, _, y_test = load_and_preprocess_data()
    
    # 2. Load model
    model_path = os.path.join(MODEL_DIR, "detector.joblib")
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model file not found at {model_path}. Train the model first.")
        
    print(f"Loading model from: {model_path}")
    model = joblib.load(model_path)
    
    # 3. Load feature list
    features_path = os.path.join(MODEL_DIR, "features.joblib")
    features_order = joblib.load(features_path)
    
    # Ensure test features are ordered correctly
    X_test = X_test[features_order]
    
    # 4. Predict
    print("Evaluating model...")
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]
    
    # 5. Calculate metrics
    print("\n=== Model Performance Evaluation ===")
    print(classification_report(y_test, y_pred))
    
    roc_auc = roc_auc_score(y_test, y_prob)
    pr_auc = average_precision_score(y_test, y_prob)
    conf_matrix = confusion_matrix(y_test, y_pred)
    
    print(f"ROC-AUC Score: {roc_auc:.5f}")
    print(f"PR-AUC (Average Precision): {pr_auc:.5f}")
    print("\nConfusion Matrix:")
    print(f"True Negatives (Legit): {conf_matrix[0][0]}  |  False Positives (Type I): {conf_matrix[0][1]}")
    print(f"False Negatives (Type II): {conf_matrix[1][0]} |  True Positives (Fraud): {conf_matrix[1][1]}")

if __name__ == "__main__":
    evaluate_saved_model()
