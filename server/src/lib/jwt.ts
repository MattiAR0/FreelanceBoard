import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "fallback-refresh";

export type TokenRole = "freelancer" | "client";

interface TokenPayload {
  id: string;
  role: TokenRole;
}

export function signAccessToken(id: string, role: TokenRole = "freelancer") {
  return jwt.sign({ id, role }, JWT_SECRET, { expiresIn: "15m" });
}

export function signRefreshToken(id: string, role: TokenRole = "freelancer") {
  return jwt.sign({ id, role }, JWT_REFRESH_SECRET, { expiresIn: "7d" });
}

export function verifyAccessToken(token: string): TokenPayload {
  const payload = jwt.verify(token, JWT_SECRET) as any;
  return {
    id: payload.id ?? payload.userId,
    role: payload.role ?? "freelancer",
  };
}

export function verifyRefreshToken(token: string): TokenPayload {
  const payload = jwt.verify(token, JWT_REFRESH_SECRET) as any;
  return {
    id: payload.id ?? payload.userId,
    role: payload.role ?? "freelancer",
  };
}
