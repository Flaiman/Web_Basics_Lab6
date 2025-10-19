from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from bson import ObjectId
from datetime import datetime
import os
import shutil

from database import collection, image_helper

app = FastAPI(title="FastAPI Image Gallery")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("uploads", exist_ok=True)

app.mount("/front", StaticFiles(directory="../front"), name="front")
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# ------------------ ROUTES ------------------

@app.get("/", response_class=HTMLResponse)
async def read_root():
    try:
        with open("../front/index.html", "r", encoding="utf-8") as f:
            return f.read()
    except FileNotFoundError:
        return HTMLResponse("<h1>Frontend files not found</h1>")

@app.get("/api/health")
async def health_check():
    """Перевірка стану сервера та бази даних"""
    try:
        await collection.find_one()
        return {
            "status": "healthy",
            "database": "connected",
            "timestamp": datetime.now().isoformat()
        }
    except Exception as e:
        return {
            "status": "error",
            "database": "disconnected",
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        }

@app.get("/api/images")
async def get_images():
    try:
        images = []
        async for image in collection.find().sort("uploadDate", -1):
            images.append(image_helper(image))
        return images
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.post("/api/images")
async def upload_image(
    author: str = Form(...),
    filename: str = Form(...),
    image: UploadFile = File(...)
):
    try:
        file_extension = os.path.splitext(image.filename)[1]
        unique_filename = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{filename}{file_extension}"
        file_path = os.path.join("uploads", unique_filename)
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)

        new_image = {
            "author": author,
            "filename": filename,
            "imagePath": f"/uploads/{unique_filename}",
            "uploadDate": datetime.now()
        }

        result = await collection.insert_one(new_image)
        created_image = await collection.find_one({"_id": result.inserted_id})
        return image_helper(created_image)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload error: {str(e)}")

@app.put("/api/images/{id}")
async def update_image(
    id: str,
    author: str = Form(None),
    filename: str = Form(None),
    image: UploadFile = File(None)
):
    try:
        existing = await collection.find_one({"_id": ObjectId(id)})
        if not existing:
            raise HTTPException(status_code=404, detail="Image not found")

        update_data = {}
        if author:
            update_data["author"] = author
        if filename:
            update_data["filename"] = filename
        if image:
            file_extension = os.path.splitext(image.filename)[1]
            unique_filename = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{filename or existing['filename']}{file_extension}"
            file_path = os.path.join("uploads", unique_filename)
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(image.file, buffer)
            update_data["imagePath"] = f"/uploads/{unique_filename}"

        await collection.update_one({"_id": ObjectId(id)}, {"$set": update_data})
        updated = await collection.find_one({"_id": ObjectId(id)})
        return image_helper(updated)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Update error: {str(e)}")

@app.delete("/api/images/{id}")
async def delete_image(id: str):
    try:
        result = await collection.delete_one({"_id": ObjectId(id)})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Image not found")
        return {"message": "Deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Delete error: {str(e)}")