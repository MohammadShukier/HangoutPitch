import express from "express";
import * as z from "zod";
import validate from "../middleware/validation.js";
import prisma from "../lib/prismaClient.js";

const router = express.Router();

//Same lists as src/constants/outingOptions.js in the app
const outingTypes = ["Hike", "Food", "Game night", "Beach", "Movie", "Other"];
const outingStatuses = ["Idea", "Voting", "Confirmed"];
const responseValues = ["going", "maybe", "cant"];

//new Date("2025-02-31") does not fail, so check that the date comes back unchanged
function isRealDate(text) {
    const date = new Date(text);
    return !isNaN(date) && date.toISOString().slice(0, 10) === text;
}

const createSchema = z.strictObject({
    title: z.string("Title is required.").trim().min(3, "Title must be at least 3 characters.").max(60, "Title can be at most 60 characters."),
    type: z.enum(outingTypes, "Choose a valid type."),
    location: z.string("Location is required.").trim().min(1, "Location is required.").max(80, "Location can be at most 80 characters."),
    estimatedCost: z.number("Cost must be a number.").min(0, "Cost can't be negative.").max(10000, "Cost can be at most 10000.").default(0),
    date: z.string("Date is required.").regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use the format YYYY-MM-DD.").refine(isRealDate, "This date doesn't exist."),
    status: z.enum(outingStatuses, "Choose a valid status.").default("Idea"),
    notes: z.string("Notes must be text.").trim().max(300, "Notes can be at most 300 characters.").default("")
});

const updateSchema = z.strictObject({
    title: z.string("Title must be text.").trim().min(3, "Title must be at least 3 characters.").max(60, "Title can be at most 60 characters.").optional(),
    type: z.enum(outingTypes, "Choose a valid type.").optional(),
    location: z.string("Location must be text.").trim().min(1, "Location is required.").max(80, "Location can be at most 80 characters.").optional(),
    estimatedCost: z.number("Cost must be a number.").min(0, "Cost can't be negative.").max(10000, "Cost can be at most 10000.").optional(),
    date: z.string("Date must be text.").regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use the format YYYY-MM-DD.").refine(isRealDate, "This date doesn't exist.").optional(),
    status: z.enum(outingStatuses, "Choose a valid status.").optional(),
    notes: z.string("Notes must be text.").trim().max(300, "Notes can be at most 300 characters.").optional()
}).refine((data) => {
    return Object.keys(data).length > 0;
}, { message: "Send at least one field to update." });

const responseSchema = z.strictObject({
    response: z.enum(responseValues, "Choose going, maybe or cant.")
});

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
        //Newest date first, the id keeps outings on the same date in a fixed order
        orderBy: [{ date: "desc" }, { id: "desc" }]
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

router.post("/", validate(createSchema), async (req, res) => {
    const { title, type, location, estimatedCost, date, status, notes } = req.body;

    const outing = await prisma.outing.create({
        data: {
            title, type, location, estimatedCost, status, notes,
            date: new Date(date),
            createdById: req.user.id,
            //The creator is going to their own outing, saved in the same create
            responses: {
                create: { response: "going", userId: req.user.id }
            }
        },
        include: outingInclude
    });

    res.status(201).json(outing);
});

router.patch("/:id", validate(updateSchema), async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
            error: "Invalid outing ID."
        });
    }

    const existing = await prisma.outing.findUnique({
        where: { id: id }
    });

    if (!existing) {
        return res.status(404).json({
            error: "Outing not found."
        });
    }

    //Only the user who created the outing can change it
    if (existing.createdById !== req.user.id) {
        return res.status(403).json({
            error: "You can only change your own outings."
        });
    }

    const data = req.body;
    if (data.date) {
        data.date = new Date(data.date);
    }

    const outing = await prisma.outing.update({
        where: { id: id },
        data: data,
        include: outingInclude
    });

    res.json(outing);
});

router.delete("/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
            error: "Invalid outing ID."
        });
    }

    const existing = await prisma.outing.findUnique({
        where: { id: id }
    });

    if (!existing) {
        return res.status(404).json({
            error: "Outing not found."
        });
    }

    //Only the user who created the outing can delete it
    if (existing.createdById !== req.user.id) {
        return res.status(403).json({
            error: "You can only change your own outings."
        });
    }

    //Responses are removed too because of onDelete: Cascade
    await prisma.outing.delete({
        where: { id: id }
    });

    res.status(204).end();
});

router.put("/:id/response", validate(responseSchema), async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({
            error: "Invalid outing ID."
        });
    }

    const existing = await prisma.outing.findUnique({
        where: { id: id }
    });

    if (!existing) {
        return res.status(404).json({
            error: "Outing not found."
        });
    }

    //One RSVP per user per outing: update it if it exists, create it if not
    await prisma.response.upsert({
        where: {
            outingId_userId: { outingId: id, userId: req.user.id }
        },
        update: { response: req.body.response },
        create: { response: req.body.response, outingId: id, userId: req.user.id }
    });

    const outing = await prisma.outing.findUnique({
        where: { id: id },
        include: outingInclude
    });

    res.json(outing);
});

export default router;
