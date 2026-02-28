import { Router } from "express";
import auth from "../middleware/auth";
import { create, details, mcq ,mcqSubmit, dsa, leaderboard } from "../controllers/contestsController";
import role from "../middleware/role";

const contestsRouter:Router = Router()

contestsRouter.use(auth)

contestsRouter.post('/', role('creator') , create )
contestsRouter.get('/:contestId', details)
contestsRouter.post('/:contestId/mcq', role('creator'), mcq)
contestsRouter.post('/:contestId/mcq/:questionId/submit', mcqSubmit )
contestsRouter.post('/:contestId/dsa', role("creator") , dsa )
contestsRouter.get('/:contestId/leaderboard', leaderboard)

export default contestsRouter