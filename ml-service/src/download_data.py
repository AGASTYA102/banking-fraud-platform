import os
import requests

DATA_URL = "https://raw.githubusercontent.com/nsethi31/Kaggle-Data-Credit-Card-Fraud-Detection/master/creditcard.csv"
DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
DATA_PATH = os.path.join(DATA_DIR, "creditcard.csv")

def download_dataset():
    if not os.path.exists(DATA_DIR):
        os.makedirs(DATA_DIR)
        print(f"Created data directory: {DATA_DIR}")
    
    if os.path.exists(DATA_PATH):
        print(f"Dataset already exists at: {DATA_PATH} (size: {os.path.getsize(DATA_PATH)} bytes)")
        return
    
    print(f"Downloading Kaggle Credit Card Fraud Detection dataset from:\n{DATA_URL}")
    response = requests.get(DATA_URL, stream=True)
    response.raise_for_status()
    
    total_size = int(response.headers.get('content-length', 0))
    block_size = 1024 * 1024  # 1MB
    downloaded = 0
    
    with open(DATA_PATH, 'wb') as f:
        for chunk in response.iter_content(chunk_size=block_size):
            if chunk:
                f.write(chunk)
                downloaded += len(chunk)
                if total_size > 0:
                    percent = (downloaded / total_size) * 100
                    print(f"Progress: {percent:.2f}% ({downloaded / (1024*1024):.1f} MB / {total_size / (1024*1024):.1f} MB)", end='\r')
                else:
                    print(f"Downloaded: {downloaded / (1024*1024):.1f} MB", end='\r')
    print("\nDownload complete!")

if __name__ == "__main__":
    download_dataset()
