import { PrismaClient, TaskStatus, TaskLabel } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const user = await prisma.user.upsert({
    where: { email: "demo@freelanceboard.dev" },
    update: {},
    create: {
      email: "demo@freelanceboard.dev",
      name: "Demo Freelancer",
      passwordHash,
    },
  });

  const client = await prisma.client.upsert({
    where: { token: "demo-client-token" },
    update: {},
    create: {
      name: "Acme Corp",
      email: "contact@acme.com",
      company: "Acme Corporation",
      token: "demo-client-token",
      userId: user.id,
    },
  });

  const project = await prisma.project.create({
    data: {
      name: "Rediseño Web Acme",
      description: "Rediseño completo del sitio web corporativo",
      userId: user.id,
      clientId: client.id,
    },
  });

  const tasks = [
    { title: "Wireframes de la home", status: TaskStatus.DONE, order: 0, label: TaskLabel.DESIGN },
    { title: "Diseño UI del dashboard", status: TaskStatus.IN_REVIEW, order: 0, label: TaskLabel.DESIGN },
    { title: "Implementar header responsive", status: TaskStatus.IN_PROGRESS, order: 0, label: TaskLabel.FEATURE },
    { title: "Configurar CI/CD", status: TaskStatus.TODO, order: 0, label: TaskLabel.IMPROVEMENT },
    { title: "Corregir bug en el formulario de contacto", status: TaskStatus.TODO, order: 1, label: TaskLabel.BUG },
  ];

  for (const task of tasks) {
    await prisma.task.create({
      data: { ...task, projectId: project.id },
    });
  }

  console.log("Seed completed successfully");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
