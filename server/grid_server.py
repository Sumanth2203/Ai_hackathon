import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime

app = FastAPI()

# ==========================
# In-memory storage
# ==========================
stored_grid = None
stored_path = None

# ==========================
# CORS (Allow everything)
# ==========================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==========================
# Request Logger Middleware
# ==========================
@app.middleware("http")
async def log_requests(request: Request, call_next):
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"📡 [{timestamp}] {request.method} {request.url.path}")
    response = await call_next(request)
    return response

# ==========================
# Routes
# ==========================

@app.post("/api/store-grid")
async def store_grid(request: Request):
    global stored_grid
    try:
        print("➡️ Receiving grid from client...")

        body = await request.json()

        grid = body.get("grid")
        metadata = body.get("metadata")
        robot = body.get("robot")
        target = body.get("target")

        stored_grid = {
            "grid": grid,
            "metadata": metadata,
            "robot": robot,
            "target": target,
            "timestamp": datetime.now().isoformat(),
        }

        print("✅ Grid stored successfully")
        print("Grid summary:", {
            "hasGrid": grid is not None,
            "hasMetadata": metadata is not None,
            "hasRobot": robot is not None,
            "hasTarget": target is not None,
        })

        return {
            "success": True,
            "message": "Grid stored"
        }

    except Exception as e:
        print("❌ Error storing grid:", str(e))
        return {
            "success": False,
            "message": "Failed to store grid"
        }


@app.get("/api/get-grid")
async def get_grid():
    global stored_grid
    try:
        print("➡️ Fetching stored grid...")

        if stored_grid is None:
            print("⚠️ No grid available")
            return {
                "success": False,
                "message": "No grid captured yet"
            }

        print("✅ Grid retrieved")

        return {
            "success": True,
            "grid": stored_grid
        }

    except Exception as e:
        print("❌ Error fetching grid:", str(e))
        return {
            "success": False,
            "message": "Failed to fetch grid"
        }


@app.post("/api/receive-path")
async def receive_path(request: Request):
    global stored_path
    try:
        print("➡️ Receiving planned path...")

        body = await request.json()
        joint_angles = body.get("joint_angles")

        stored_path = {
            "joint_angles": joint_angles,
            "timestamp": datetime.now().isoformat(),
        }

        print("✅ Path stored")
        print("Joint angles count:", len(joint_angles) if joint_angles else 0)

        return {
            "success": True
        }

    except Exception as e:
        print("❌ Error receiving path:", str(e))
        return {
            "success": False,
            "message": "Failed to store path"
        }


@app.get("/api/get-path")
async def get_path():
    global stored_path
    try:
        print("➡️ Fetching planned path...")

        if stored_path is None:
            print("⚠️ No path available yet")
            return {
                "success": False,
                "message": "No path planned yet"
            }

        print("✅ Path retrieved")

        return {
            "success": True,
            "path": stored_path
        }

    except Exception as e:
        print("❌ Error fetching path:", str(e))
        return {
            "success": False,
            "message": "Failed to fetch path"
        }


# ==========================
# Startup Logs
# ==========================
@app.on_event("startup")
def startup_event():
    print("🚀 FastAPI Grid Server running on http://localhost:3001")
    print("📌 Available Routes:")
    print("POST   /api/store-grid")
    print("GET    /api/get-grid")
    print("POST   /api/receive-path")
    print("GET    /api/get-path")


# ==========================
# Run Server
# ==========================
if __name__ == "__main__":
    uvicorn.run("grid_server:app", host="0.0.0.0", port=3001, reload=True)