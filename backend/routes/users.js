import express from "express";
import * as z from "zod";
import validate from "../middleware/validation.js";
import prisma from "../lib/prismaClient.js";
import bcrypt from "bcryptjs";
const router = express.Router();

const createSchema = z.strictObject({
    name: z.string("Name is required.").trim().min(2, "Name must be at least 2 characters.").max(50, "Name can be at most 50 characters."),
    email: z.email("Please enter a valid email.").toLowerCase(),
    password: z.string("Password is required.").min(8, "Password must be at least 8 characters.").max(80, "Password can be at most 80 characters.")
});

router.post("/", validate(createSchema), async (req, res) => {
    const { name, email, password } = req.body;

    const passwordHash = await bcrypt.hash(password, 10);

    try {
        const user = await prisma.user.create({
            data: {
                name, email, passwordHash
            },
            select: { id: true, name: true, email: true }
        });

        res.status(201).json(user);
    } catch (error) {
        //P2002: a user with this email already exists
        if (error.code === "P2002") {
            return res.status(409).json({
                error: "An account with this email already exists."
            });
        }
        throw error;
    }
});

export default router;
