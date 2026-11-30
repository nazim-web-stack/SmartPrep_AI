from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any
from forecasting import SmartPrepForecaster

app = FastAPI(title="SmartPrep AI - Demand Forecasting Microservice")
forecaster = SmartPrepForecaster()

class SalesItem(BaseModel):
    transactionDate: str
    dishName: str
    quantitySold: float

class PredictRequest(BaseModel):
    salesHistory: List[SalesItem]
    horizonDays: int = 7

@app.get("/health")
def health_check():
    return {"status": "online", "service": "SmartPrep Forecasting Engine", "engine": "Random Forest + Feature Extractor"}

@app.post("/predict")
def generate_forecast(payload: PredictRequest):
    try:
        data = [item.dict() for item in payload.salesHistory]
        predictions = forecaster.train_and_predict(data, horizon_days=payload.horizonDays)
        return {
            "success": True,
            "totalForecastItems": len(predictions),
            "predictions": predictions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
