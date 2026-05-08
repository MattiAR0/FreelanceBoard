import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, requireFreelancer, AuthRequest } from "../middleware/auth";

export const clientsRouter = Router();

const clientSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional(),
  company: z.string().optional(),
  phone: z.string().optional(),
});

const inviteSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

clientsRouter.use(requireAuth, requireFreelancer);

clientsRouter.get("/", async (req: AuthRequest, res: Response) => {
  const clients = await prisma.client.findMany({
    where: { userId: req.userId! },
    include: { projects: { select: { id: true, name: true, status: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(clients);
});

clientsRouter.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const data = clientSchema.parse(req.body);
    const client = await prisma.client.create({
      data: { ...data, userId: req.userId! },
    });
    res.status(201).json(client);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Datos inválidos", details: err.flatten().fieldErrors });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  }
});

clientsRouter.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const data = clientSchema.partial().parse(req.body);

    const existing = await prisma.client.findFirst({
      where: { id, userId: req.userId! },
    });
    if (!existing) {
      res.status(404).json({ error: "Cliente no encontrado" });
      return;
    }

    const client = await prisma.client.update({ where: { id }, data });
    res.json(client);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Datos inválidos", details: err.flatten().fieldErrors });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  }
});

clientsRouter.delete("/:id", async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const existing = await prisma.client.findFirst({
    where: { id, userId: req.userId! },
  });
  if (!existing) {
    res.status(404).json({ error: "Cliente no encontrado" });
    return;
  }

  await prisma.client.delete({ where: { id } });
  res.json({ message: "Cliente eliminado" });
});

clientsRouter.post("/:id/invite", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { email, password } = inviteSchema.parse(req.body);

    const existing = await prisma.client.findFirst({
      where: { id, userId: req.userId! },
    });
    if (!existing) {
      res.status(404).json({ error: "Cliente no encontrado" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const client = await prisma.client.update({
      where: { id },
      data: { email, passwordHash, hasAccount: true },
    });

    res.json({
      message: "Cuenta creada para el cliente",
      client: { id: client.id, name: client.name, email: client.email, hasAccount: client.hasAccount },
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
