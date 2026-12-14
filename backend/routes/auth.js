import express from "express";
import * as z from "zod";
import validate from "../middleware/validation.js";
import requireAuth from "../middleware/auth.js";
import prisma from "../lib/prismaClient.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
const router = express.Router();

const loginSchema = z.strictObject({
    email: z.email("Please enter a valid email.").toLowerCase(),
    password: z.string("Password is required.").min(8, "Password must be at least 8 characters.").max(80, "Password can be at most 80 characters.")
});

router.post("/", validate(loginSchema), async (req, res) => {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
        where: { email }
    });

    if (!user) {
        return res.status(401).json({ error: "Invalid email or password." });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
        return res.status(401).json({ error: "Invalid email or password." });
    }

    //Sign this user with a secret and generate a token with one hour lifetime
    const token = jwt.sign(
        { id: user.id, name: user.name, email: user.email },
        process.env.JWT_SECRET, { algorithm: "HS256", expiresIn: "1h" }
    );

    res.json({
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email
        }
    });
});

//requireAuth already loaded the user from the token into req.user
router.get("/me", requireAuth, (req, res) => {
    res.json(req.user);
});

export default router;
