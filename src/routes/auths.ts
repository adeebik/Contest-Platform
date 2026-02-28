import { Router } from "express";
import {
  loginController,
  signupController,
} from "../controllers/authController";

const authRouter: Router = Router();

authRouter.post("/signup", signupController);
authRouter.post("/login", loginController);

export default authRouter;
