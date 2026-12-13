import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .regex(/[A-Za-z]/, "Kata sandi harus memuat huruf.")
  .regex(/[0-9]/, "Kata sandi harus memuat angka.");
