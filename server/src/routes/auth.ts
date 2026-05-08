import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../lib/jwt";

export const authRouter = Router();

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

// ─── Freelancer auth ────────────────────────────────────────

authRouter.post("/register", async (req: Request, res: Response) => {
  try {
    const { email, password, name } = registerSchema.parse(req.body);

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      res.status(409).json({ error: "El email ya está registrado" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { email, passwordHash, name } });

    const accessToken = signAccessToken(user.id, "freelancer");
    const refreshToken = signRefreshToken(user.id, "freelancer");
    res.cookie("refreshToken", refreshToken, COOKIE_OPTS);

    res.status(201).json({
      accessToken,
      role: "freelancer",
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Datos inválidos", details: err.flatten().fieldErrors });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  }
});

authRouter.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: "Credenciales incorrectas" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Credenciales incorrectas" });
      return;
    }

    const accessToken = signAccessToken(user.id, "freelancer");
    const refreshToken = signRefreshToken(user.id, "freelancer");
    res.cookie("refreshToken", refreshToken, COOKIE_OPTS);

    res.json({
      accessToken,
      role: "freelancer",
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Datos inválidos", details: err.flatten().fieldErrors });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  }
});

// ─── Client auth ────────────────────────────────────────────

authRouter.post("/client/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const client = await prisma.client.findFirst({
      where: { email, hasAccount: true },
    });
    if (!client || !client.passwordHash) {
      res.status(401).json({ error: "Credenciales incorrectas" });
      return;
    }

    const valid = await bcrypt.compare(password, client.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Credenciales incorrectas" });
      return;
    }

    const accessToken = signAccessToken(client.id, "client");
    const refreshToken = signRefreshToken(client.id, "client");
    res.cookie("refreshToken", refreshToken, COOKIE_OPTS);

    res.json({
      accessToken,
      role: "client",
      user: { id: client.id, name: client.name, email: client.email, company: client.company },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Datos inválidos", details: err.flatten().fieldErrors });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  }
});

// ─── Refresh (both roles) ───────────────────────────────────

authRouter.post("/refresh", async (req: Request, res: Response) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    res.status(401).json({ error: "Refresh token no encontrado" });
    return;
  }

  try {
    const { id, role } = verifyRefreshToken(token);

    if (role === "client") {
      const client = await prisma.client.findUnique({ where: { id } });
      if (!client || !client.hasAccount) {
        res.status(401).json({ error: "Cuenta no encontrada" });
        return;
      }
      const accessToken = signAccessToken(client.id, "client");
      res.json({
        accessToken,
        role: "client",
        user: { id: client.id, name: client.name, email: client.email, company: client.company },
      });
    } else {
      const user = await prisma.user.findUnique({ where: { id } });
      if (!user) {
        res.status(401).json({ error: "Usuario no encontrado" });
        return;
      }
      const accessToken = signAccessToken(user.id, "freelancer");
      res.json({
        accessToken,
        role: "freelancer",
        user: { id: user.id, email: user.email, name: user.name },
      });
    }
  } catch {
    res.status(401).json({ error: "Refresh token inválido" });
  }
});

authRouter.post("/logout", (_req: Request, res: Response) => {
  res.clearCookie("refreshToken");
  res.json({ message: "Sesión cerrada" });
});
