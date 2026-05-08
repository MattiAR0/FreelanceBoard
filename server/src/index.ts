import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { authRouter } from "./routes/auth";
import { clientsRouter } from "./routes/clients";
import { projectsRouter, publicProjectsRouter } from "./routes/projects";
import { tasksRouter } from "./routes/tasks";
import { clientPortalRouter } from "./routes/clientPortal";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use("/auth", authRouter);
app.use("/clients", clientsRouter);
app.use("/projects/public", publicProjectsRouter);
app.use("/projects", projectsRouter);
app.use("/tasks", tasksRouter);
app.use("/portal", clientPortalRouter);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
