
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.companies import router as companies_router

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from contextlib import asynccontextmanager

from database.connection import (
    open_database_pool,
    close_database_pool,
)

from app.core.rate_limiter import limiter

@asynccontextmanager
async def lifespan(app: FastAPI):
    open_database_pool()

    try:
        yield
    finally:
        close_database_pool()


app = FastAPI(
    title="FileSure API",
    version="1.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler,
)

# Allow the local React development server.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://filesure-registry-1.onrender.com",
    ],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(companies_router)


@app.get("/health")
def health_check():
    return {"status": "healthy"}
