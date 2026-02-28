import { Request, Response } from "express";
import { loginSchema, signupSchema } from "../validation/schema";
import * as bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";
import jwt from "jsonwebtoken";
import "dotenv/config";

export const signupController = async (req: Request, res: Response) => {
  const parsedData = signupSchema.safeParse(req.body);

  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const { name, email, password, role } = parsedData.data;
  try {
    const hashedPass = await bcrypt.hash(password, 10);

    const data = await prisma.users.create({
      data: {
        name,
        email,
        password: hashedPass,
        role,
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
      },
      error: null,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "EMAIL_ALREADY_EXISTS",
    });
  }
};

export const loginController = async (req: Request, res: Response) => {
  const parsedData = loginSchema.safeParse(req.body);

  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const { email, password } = parsedData.data;

  try {
    const verifyUser = await prisma.users.findUnique({
      where: { email },
    });

    const verifyPassword = verifyUser
      ? await bcrypt.compare(password, verifyUser.password)
      : false;

    if (!verifyUser || !verifyPassword) {
      return res.status(401).json({
        success: false,
        data: null,
        error: "INVALID_CREDENTIALS",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        data: null,
        error: "SERVER_CONFIG_ERROR",
      });
    }

    const token = jwt.sign(
      { id: verifyUser.id , role: verifyUser.role },
      process.env.JWT_SECRET as string,
      {expiresIn: "7d"}
    );

    return res.status(200).json({
      success: true,
      data: {
        token: token,
      },
      error: null,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      data: null,
      error: "UNEXPECTED_ERROR",
    });
  }
};