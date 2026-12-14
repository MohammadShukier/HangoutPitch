import express from "express";
import prisma from "../lib/prismaClient.js";

const router = express.Router();

//Every outing route returns the same shape: the creator and each RSVP with the user's name
const outingInclude = {
    createdBy: {
        select: { id: true, name: true }
    },
    responses: {
        include: {
            user: {
                select: { id: true, name: true }
            }
        }
    }
};

router.get("/", async (req, res) => {
    const outings = await prisma.outing.findMany({
        include: outingInclude,
        orderBy: { date: "desc" }
    });
    res.json(outings);
});

router.get("/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
            error: "Invalid outing ID."
        });
    }

    const outing = await prisma.outing.findUnique({
        where: { id: id },
        include: outingInclude
    });

    if (!outing) {
        return res.status(404).json({
            error: "Outing not found."
        });
    }

    res.json(outing);
});

export default router;
