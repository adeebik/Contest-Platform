import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { dsaSubmitSchema } from "../validation/schema";
import { getRandomJudgeResult } from "../utils/randomResult";

export const getAll = async (req: Request, res: Response) => {
  const problemId = req.params.problemId;

  try {
    const data = await prisma.dsa_problems.findUnique({
      where: {
        id: Number(problemId),
      },
      include: {
        testcase: {
          where: {
            is_hidden: false,
          },
        },
      },
    });

    if (!data) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "PROBLEM_NOT_FOUND",
      });
    }

    res.status(200).json({
      success: true,
      data: {
        id: data.id,
        contestId: data.contest_id,
        title: data.title,
        description: data.description,
        tags: data.tags,
        points: data.points,
        timeLimit: data.time_limit,
        memoryLimit: data.memory_limit,
        visibleTestCases: data.testcase.map((x) => ({
          input: x.input,
          expectedOutput: x.expected_output,
        })),
      },
      error: null,
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      data: null,
      error: "PROBLEM_NOT_FOUND",
    });
  }
};

export const dsaSubmit = async (req: Request, res: Response) => {
  const userId = req.id;
  const problemId = req.params.problemId;

  const parsedData = dsaSubmitSchema.safeParse(req.body);
  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }
  const { code, language } = parsedData.data;

  try {
    const problem = await prisma.dsa_problems.findUnique({
      where: {
        id: Number(problemId),
      },
      include: {
        testcase: {
          select: {
            input: true,
            expected_output: true,
            is_hidden: true,
          },
        },
      },
    });

    if (!problem) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "PROBLEM_NOT_FOUND",
      });
    }

    const contest = await prisma.contests.findUnique({
      where: {
        id: problem.contest_id,
      },
    });

    if (!contest) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "CONTEST_NOT_FOUND",
      });
    }

    if (contest.creator_id === userId) {
      return res.status(403).json({
        success: false,
        data: null,
        error: "FORBIDDEN",
      });
    }

    const startTime = new Date(contest.start_time);
    const endTime = new Date(contest.end_time);
    const now = new Date();

    if (startTime > now || endTime < now) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "CONTEST_NOT_ACTIVE",
      });
    }

    const totalTestCases = problem.testcase.length;
    if (totalTestCases === 0) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "NO_TESTCASES_FOUND",
      });
    }

    const result = getRandomJudgeResult(
      totalTestCases,
      problem.points,
      problem.time_limit,
    );

    if (!result) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "ERR_GETTING_RESULT",
      });
    }

    const submit = await prisma.dsa_submissions.create({
      data: {
        code,
        language,
        status: result.status!,
        points_earned: result.pointsEarned,
        test_cases_passed: result.passed,
        total_test_cases: totalTestCases,
        execution_time: result.executionTime,
        user_id: userId,
        problem_id: Number(problemId),
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        status: submit.status,
        pointsEarned: submit.points_earned,
        testCasesPassed: submit.test_cases_passed,
        totalTestCases: submit.total_test_cases,
      },
      error: null,
    });
  } catch (error) {
    return res.status(404).json({
      success: false,
      data: null,
      error: "PROBLEM_NOT_FOUND",
    });
  }
};
