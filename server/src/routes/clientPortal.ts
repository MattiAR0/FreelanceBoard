import { Router, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { requireAuth, requireClient, AuthRequest } from "../middleware/auth";

export const clientPortalRouter = Router();

clientPortalRouter.use(requireAuth, requireClient);

clientPortalRouter.get("/projects", async (req: AuthRequest, res: Response) => {
  const projects = await prisma.project.findMany({
    where: { clientId: req.clientId! },
    include: {
      tasks: {
        select: {
          id: true,
          title: true,
          description: true,
          status: true,
          label: true,
          estimatedDate: true,
          order: true,
          suggestedByClient: true,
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
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  res.json(projects);
});

clientPortalRouter.get("/projects/:id", async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;

  const project = await prisma.project.findFirst({
    where: { id, clientId: req.clientId! },
    include: {
      tasks: {
        orderBy: [{ status: "asc" }, { order: "asc" }],
        include: {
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
      },
      user: { select: { name: true } },
    },
  });

  if (!project) {
    res.status(404).json({ error: "Proyecto no encontrado" });
    return;
  }

  res.json(project);
});

const suggestTaskSchema = z.object({
  title: z.string().min(1, "El título es obligatorio").max(200),
  description: z.string().max(2000).optional(),
});

clientPortalRouter.post("/projects/:id/tasks", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const data = suggestTaskSchema.parse(req.body);

    const project = await prisma.project.findFirst({
      where: { id, clientId: req.clientId! },
      select: { id: true },
    });

    if (!project) {
      res.status(404).json({ error: "Proyecto no encontrado" });
      return;
    }

    const maxOrder = await prisma.task.aggregate({
      where: { projectId: id, status: "TODO" },
      _max: { order: true },
    });

    const task = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        status: "TODO",
        projectId: id,
        suggestedByClient: true,
        order: (maxOrder._max.order ?? -1) + 1,
      },
    });

    res.status(201).json(task);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Datos inválidos", details: err.flatten().fieldErrors });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  }
});
