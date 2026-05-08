import { Request, Response, NextFunction } from "express";
import { verifyAccessToken, type TokenRole } from "../lib/jwt";

export interface AuthRequest extends Request {
  userId?: string;
  clientId?: string;
  tokenRole?: TokenRole;
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Token requerido" });
    return;
  }

  try {
    const payload = verifyAccessToken(header.slice(7));
    if (payload.role === "client") {
      req.clientId = payload.id;
    } else {
      req.userId = payload.id;
    }
    req.tokenRole = payload.role;
    next();
  } catch {
    res.status(401).json({ error: "Token inválido o expirado" });
  }
}

export function requireFreelancer(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.tokenRole !== "freelancer" || !req.userId) {
    res.status(403).json({ error: "Acceso solo para freelancers" });
    return;
  }
  next();
}

export function requireClient(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.tokenRole !== "client" || !req.clientId) {
    res.status(403).json({ error: "Acceso solo para clientes" });
    return;
  }
  next();
}
