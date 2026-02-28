import { Request, Response, NextFunction } from "express";

export default function role(requiredRole: "creator" | "contestee") {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.role !== requiredRole) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN",
      });
    }
    next();
  };
}