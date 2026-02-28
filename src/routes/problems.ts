import { Router } from "express";
import { dsaSubmit, getAll } from "../controllers/problemController";
import auth from "../middleware/auth";

const problemRouter: Router = Router();
problemRouter.use(auth);

problemRouter.get("/:problemId", getAll);
problemRouter.post("/:problemId/submit", dsaSubmit);

export default problemRouter;
