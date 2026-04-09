from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from bson.objectid import ObjectId
from datetime import date
from database import tasks_collection

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/")
def root():
    return FileResponse("static/index.html")

def task_to_dict(task):
    return {
        "id": str(task["_id"]),
        "title": task["title"],
        "done": task["done"],
        "priority": task.get("priority", "medium"),
        "createdDate": task.get("createdDate", str(date.today()))
    }

class TaskCreate(BaseModel):
    title: str
    priority: str = "medium"

@app.get("/tasks")
def get_tasks():
    tasks = tasks_collection.find()
    return [task_to_dict(t) for t in tasks]

@app.post("/tasks")
def create_task(task: TaskCreate):
    new_task = {
        "title": task.title,
        "done": False,
        "priority": task.priority,
        "createdDate": str(date.today())   # auto date — no manual input needed
    }
    result = tasks_collection.insert_one(new_task)
    new_task["_id"] = result.inserted_id
    return task_to_dict(new_task)

@app.put("/tasks/{task_id}")
def update_task(task_id: str):
    task = tasks_collection.find_one({"_id": ObjectId(task_id)})
    new_done = not task["done"]
    tasks_collection.update_one(
        {"_id": ObjectId(task_id)},
        {"$set": {"done": new_done}}
    )
    return {"message": "updated"}

@app.delete("/tasks/{task_id}")
def delete_task(task_id: str):
    tasks_collection.delete_one({"_id": ObjectId(task_id)})
    return {"message": "deleted"}

# Run with: uvicorn main:app --reload