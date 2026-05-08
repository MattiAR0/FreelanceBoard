import { Router, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, requireFreelancer, AuthRequest } from "../middleware/auth";

export const projectsRouter = Router();

const projectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  clientId: z.string().optional(),
});

projectsRouter.use(requireAuth, requireFreelancer);

projectsRouter.get("/", async (req: AuthRequest, res: Response) => {
  const projects = await prisma.project.findMany({
    where: { userId: req.userId! },
    include: {
      client: { select: { id: true, name: true } },
      _count: { select: { tasks: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(projects);
});

projectsRouter.get("/:id", async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const project = await prisma.project.findFirst({
    where: { id, userId: req.userId! },
    include: {
      client: { select: { id: true, name: true } },
      tasks: {
        orderBy: [{ status: "asc" }, { order: "asc" }],
        include: { attachments: { orderBy: { createdAt: "asc" } } },
      },
    },
  });

  if (!project) {
    res.status(404).json({ error: "Proyecto no encontrado" });
    return;
  }

  res.json(project);
});

projectsRouter.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const data = projectSchema.parse(req.body);
    const project = await prisma.project.create({
      data: { ...data, userId: req.userId! },
    });
    res.status(201).json(project);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Datos inválidos", details: err.flatten().fieldErrors });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  }
});

const projectUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  status: z.enum(["ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"]).optional(),
  clientId: z.string().nullable().optional(),
});

projectsRouter.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const data = projectUpdateSchema.parse(req.body);

    const project = await prisma.project.findFirst({
      where: { id, userId: req.userId! },
    });

    if (!project) {
      res.status(404).json({ error: "Proyecto no encontrado" });
      return;
    }

    const updated = await prisma.project.update({
      where: { id },
      data,
      include: {
        client: { select: { id: true, name: true } },
        _count: { select: { tasks: true } },
      },
    });

    res.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Datos inválidos", details: err.flatten().fieldErrors });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  }
});

projectsRouter.delete("/:id", async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const project = await prisma.project.findFirst({
    where: { id, userId: req.userId! },
  });

  if (!project) {
    res.status(404).json({ error: "Proyecto no encontrado" });
    return;
  }

  await prisma.project.delete({ where: { id } });
  res.json({ message: "Proyecto eliminado" });
});

projectsRouter.get("/:id/tasks", async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const project = await prisma.project.findFirst({
    where: { id, userId: req.userId! },
  });

  if (!project) {
    res.status(404).json({ error: "Proyecto no encontrado" });
    return;
  }

  const tasks = await prisma.task.findMany({
    where: { projectId: id },
    orderBy: [{ status: "asc" }, { order: "asc" }],
    include: { attachments: { orderBy: { createdAt: "asc" } } },
  });

  res.json(tasks);
});

// Vista pública registrada aparte (no requiere auth)
export const publicProjectsRouter = Router();

publicProjectsRouter.get("/:token", async (req, res) => {
  const token = req.params.token as string;
  const client = await prisma.client.findUnique({
    where: { token },
    include: {
      projects: {
        include: {
          tasks: {
            select: {
              id: true,
              title: true,
              status: true,
              label: true,
              estimatedDate: true,
              order: true,
              attachments: {
                select: {
                  id: true,
                  url: true,
                  thumbnailUrl: true,
                  originalName: true,
                },
                orderBy: { createdAt: "asc" },
              },
            },
            orderBy: [{ status: "asc" }, { order: "asc" }],
          },
        },
      },
    },
  });

  if (!client) {
    res.status(404).json({ error: "Enlace no válido" });
    return;
  }

  res.json({
    clientName: client.name,
    projects: client.projects,
  });
});
