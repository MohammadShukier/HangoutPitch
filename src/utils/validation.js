import * as z from "zod";
import { outingStatuses, outingTypes } from "../constants/outingOptions";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

// Same limits as the backend register route
export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(50, "Name can be at most 50 characters."),
    email: z.email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(80, "Password can be at most 80 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

function isRealDate(text) {
  const [year, month, day] = text.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export const outingSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(60, "Title can be at most 60 characters."),
  type: z.enum(outingTypes, "Choose a type."),
  location: z
    .string()
    .trim()
    .min(1, "Location is required.")
    .max(80, "Location can be at most 80 characters."),
  estimatedCost: z.coerce
    .number("Cost must be a number.")
    .min(0, "Cost can't be negative.")
    .max(10000, "Cost can be at most 10000."),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD.")
    .refine(isRealDate, "This date doesn't exist."),
  status: z.enum(outingStatuses, "Choose a status."),
  notes: z.string().trim().max(300, "Notes can be at most 300 characters."),
});
