import "dotenv/config";

import express from "express";

import errorHandler from "./middleware/errorHandler.js";

const app = express();
const PORT = process.env.PORT || 3000;

//Configure express
app.use(express.json());

app.get("/", (req, res) => {
    res.status(200).json({
        message: "HangoutPitch API is running!"
    });
});

app.use(errorHandler);

app.listen(PORT, () => {
    console.log("Server is Running on port ", PORT);
});
