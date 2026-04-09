from pymongo import MongoClient


#connect mongodb  on your computer(27017  is default port number)
client = MongoClient("mongodb+srv://rahul:rahul1234@rahul.vm9b8.mongodb.net/?appName=Rahul")


#create database
db = client["todo_db"]


#Create a collection (like a table) called "tasks"

tasks_collection = db["tasks"]