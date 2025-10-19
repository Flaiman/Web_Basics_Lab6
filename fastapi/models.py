from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ImageModel(BaseModel):
    author: str
    filename: str
    imagePath: str
    uploadDate: datetime = datetime.now()

class UpdateImageModel(BaseModel):
    author: Optional[str]
    filename: Optional[str]
    imagePath: Optional[str]
