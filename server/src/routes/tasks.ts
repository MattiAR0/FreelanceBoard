import { Router, Response } from "express";
import { z } from "zod";
import multer from "multer";
import { prisma } from "../lib/prisma";
import { uploadBuffer, destroy } from "../lib/cloudinary";
import { requireAuth, requireFreelancer, AuthRequest } from "../middleware/auth";

export const tasksRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Solo se permiten imágenes"));
  },
});

const taskCreateSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]).optional(),
  label: z.enum(["BUG", "FEATURE", "IMPROVEMENT", "URGENT", "DESIGN"]).nullable().optional(),
  estimatedDate: z.string().datetime().nullable().optional(),
  projectId: z.string(),
  order: z.number().int().optional(),
});

const taskUpdateSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  status: z.enum(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]).optional(),
  label: z.enum(["BUG", "FEATURE", "IMPROVEMENT", "URGENT", "DESIGN"]).nullable().optional(),
  estimatedDate: z.string().datetime().nullable().optional(),
  order: z.number().int().optional(),
});

const reorderSchema = z.object({
  tasks: z.array(z.object({
    id: z.string(),
    status: z.enum(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]),
    order: z.number().int(),
  })),
});

tasksRouter.use(requireAuth, requireFreelancer);

// Reorder must be registered before /:id to avoid conflicts
tasksRouter.put("/reorder/batch", async (req: AuthRequest, res: Response) => {
  try {
    const { tasks } = reorderSchema.parse(req.body);

    await prisma.$transaction(
      tasks.map((t) =>
        prisma.task.update({
          where: { id: t.id },
          data: { status: t.status, order: t.order },
        })
      )
    );

    res.json({ message: "Orden actualizado" });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: "Datos inválidos", details: err.flatten().fieldErrors });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Error interno" });
  }
});

tasksRouter.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const data = taskCreateSchema.parse(req.body);

    const project = await prisma.project.findFirst({
      where: { id: data.projectId, userId: req.userId! },
    });
    if (!project) {
      res.status(404).json({ error: "Proyecto no encontrado" });
      return;
    }

    const maxOrder = await prisma.task.aggregate({
      where: { projectId: data.projectId, status: data.status || "TODO" },
      _max: { order: true },
    });

    const task = await prisma.task.create({
      data: {
        title: data.title,
        description: data.description,
        status: data.status || "TODO",
        label: data.label ?? undefined,
        estimatedDate: data.estimatedDate ? new Date(data.estimatedDate) : undefined,
        projectId: data.projectId,
        order: data.order ?? (maxOrder._max.order ?? -1) + 1,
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

tasksRouter.put("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const data = taskUpdateSchema.parse(req.body);

    const task = await prisma.task.findFirst({
      where: { id },
      include: { project: { select: { userId: true } } },
    });

    if (!task || task.project.userId !== req.userId) {
      res.status(404).json({ error: "Tarea no encontrada" });
      return;
    }

    const updated = await prisma.task.update({
      where: { id },
      data: {
        ...data,
        estimatedDate: data.estimatedDate !== undefined
          ? (data.estimatedDate ? new Date(data.estimatedDate) : null)
          : undefined,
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

tasksRouter.delete("/:id", async (req: AuthRequest, res: Response) => {
  const id = req.params.id as string;
  const task = await prisma.task.findFirst({
    where: { id },
    include: { project: { select: { userId: true } } },
  });

  if (!task || task.project.userId !== req.userId) {
    res.status(404).json({ error: "Tarea no encontrada" });
    return;
  }

  await prisma.task.delete({ where: { id } });
  res.json({ message: "Tarea eliminada" });
});

const MAX_ATTACHMENTS_PER_TASK = 10;

tasksRouter.post(
  "/:taskId/attachments",
  upload.array("images", 10),
  async (req: AuthRequest, res: Response) => {
    try {
      const taskId = req.params.taskId as string;
      const files = req.files as Express.Multer.File[] | undefined;

      if (!files || files.length === 0) {
        res.status(400).json({ error: "No se enviaron imágenes" });
        return;
      }

      const task = await prisma.task.findFirst({
        where: { id: taskId },
        include: { project: true },
      });

      if (!task || task.project.userId !== req.userId) {
        res.status(404).json({ error: "Tarea no encontrada" });
        return;
      }

      const existingCount = await prisma.taskAttachment.count({ where: { taskId } });
      if (existingCount + files.length > MAX_ATTACHMENTS_PER_TASK) {
        res.status(400).json({
          error: `Máximo ${MAX_ATTACHMENTS_PER_TASK} imágenes por tarea (actual: ${existingCount})`,
        });
        return;
      }

      const results = await Promise.all(
        files.map((f) => uploadBuffer(f.buffer, "freelanceboard/tasks")),
      );

      const attachments = await prisma.$transaction(
        results.map((r, i) =>
          prisma.taskAttachment.create({
            data: {
              taskId,
              url: r.url,
              thumbnailUrl: r.thumbnailUrl,
              publicId: r.publicId,
              originalName: files[i].originalname,
              mimeType: files[i].mimetype,
              sizeBytes: files[i].size,
              uploadedByUserId: req.userId,
            },
          }),
        ),
      );

      res.status(201).json(attachments);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Error al subir imágenes" });
    }
  },
);

tasksRouter.delete("/:taskId/attachments/:attachmentId", async (req: AuthRequest, res: Response) => {
  try {
    const taskId = req.params.taskId as string;
    const attachmentId = req.params.attachmentId as string;

    const attachment = await prisma.taskAttachment.findFirst({
      where: { id: attachmentId, taskId },
      include: { task: { include: { project: true } } },
    });

    if (!attachment || attachment.task.project.userId !== req.userId) {
      res.status(404).json({ error: "Adjunto no encontrado" });
      return;
    }

    try {
      await destroy(attachment.publicId);
    } catch (err) {
      console.error("Cloudinary destroy error (continuing):", err);
    }

    await prisma.taskAttachment.delete({ where: { id: attachmentId } });
    res.json({ message: "Adjunto eliminado" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error al eliminar adjunto" });
  }
});
