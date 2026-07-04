import sys
import os
# Add current directory to path to resolve local imports correctly
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import joblib
from xgboost import XGBClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, roc_auc_score, average_precision_score
from preprocess import load_and_preprocess_data

MODEL_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "model"))

def train_models():
    # 1. Load preprocessed datasets
    X_train, X_test, y_train, y_test = load_and_preprocess_data()
    
    # 2. Initialize classifiers
    # We set scale_pos_weight for XGBoost to handle class imbalance (approx ratio of negative/positive classes)
    neg_count = (y_train == 0).sum()
    pos_count = (y_train == 1).sum()
    scale_weight = neg_count / pos_count
    
    print("Training XGBoost Classifier...")
    xgb_model = XGBClassifier(
        n_estimators=100,
        max_depth=6,
        learning_rate=0.1,
        scale_pos_weight=scale_weight,
        random_state=42,
        eval_metric="logloss"
    )
    xgb_model.fit(X_train, y_train)
    
    print("Training Random Forest Classifier...")
    rf_model = RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        class_weight="balanced",
        random_state=42,
        n_jobs=-1
    )
    rf_model.fit(X_train, y_train)
    
    # 3. Evaluate Models
    models = {
        "XGBoost": xgb_model,
        "RandomForest": rf_model
    }
    
    best_name = None
    best_f1 = -1
    best_model = None
    
    for name, model in models.items():
        print(f"\n=== Evaluating {name} ===")
        y_pred = model.predict(X_test)
        y_prob = model.predict_proba(X_test)[:, 1]
        
        roc_auc = roc_auc_score(y_test, y_prob)
        pr_auc = average_precision_score(y_test, y_prob)
        
        print(classification_report(y_test, y_pred))
        print(f"ROC-AUC: {roc_auc:.4f}")
        print(f"PR-AUC (Average Precision): {pr_auc:.4f}")
        
        # Calculate F1 for the positive class (Class 1)
        report = classification_report(y_test, y_pred, output_dict=True)
        f1_class_1 = report['1']['f1-score']
        
        if f1_class_1 > best_f1:
            best_f1 = f1_class_1
            best_name = name
            best_model = model
            
    # 4. Save the best model
    print(f"\nBest Model selected: {best_name} with F1-score: {best_f1:.4f}")
    model_path = os.path.join(MODEL_DIR, "detector.joblib")
    joblib.dump(best_model, model_path)
    print(f"Saved best model to: {model_path}")
    
    # 5. Save feature importances and column names
    importances = best_model.feature_importances_
    features = list(X_train.columns)
    feature_importance_dict = dict(zip(features, importances))
    
    importance_path = os.path.join(MODEL_DIR, "feature_importances.joblib")
    joblib.dump(feature_importance_dict, importance_path)
    print(f"Saved feature importances to: {importance_path}")
    
    # Save feature names order for validation
    features_path = os.path.join(MODEL_DIR, "features.joblib")
    joblib.dump(features, features_path)
    print(f"Saved features list to: {features_path}")

if __name__ == "__main__":
    train_models()
