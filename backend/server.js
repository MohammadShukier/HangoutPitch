import "dotenv/config";

import express from "express";
import users from "./routes/users.js";
import auth from "./routes/auth.js";
import outings from "./routes/outings.js";

import errorHandler from "./middleware/errorHandler.js";
import requireAuth from "./middleware/auth.js";

const app = express();
const PORT = process.env.PORT || 3000;

//Configure express
app.use(express.json());

//register the route
app.use("/users", users);
app.use("/auth", auth);
app.use("/outings", requireAuth, outings);

app.get("/", (req, res) => {
    res.status(200).json({
        message: "HangoutPitch API is running!"
    });
});

app.use(errorHandler);

app.listen(PORT, () => {
    console.log("Server is Running on port ", PORT);
});
