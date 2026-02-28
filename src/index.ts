import express from "express";
import contestsRouter from "./routes/contests";
import problemRouter from "./routes/problems";
import authRouter from "./routes/auths";
const app = express();
app.use(express.json())

app.use("/api/auth", authRouter);
app.use("/api/contests", contestsRouter);
app.use("/api/problems", problemRouter);

app.listen(3000);