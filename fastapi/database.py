from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os

client = AsyncIOMotorClient("mongodb://localhost:27017/")  
db = client["gallerydb"]  
collection = db["images"]

def image_helper(image) -> dict:
    return {
        "id": str(image["_id"]),
        "author": image.get("author", ""), 
        "filename": image.get("filename", ""),
        "imagePath": image.get("imagePath", ""),
        "uploadDate": image.get("uploadDate", ""),
    }