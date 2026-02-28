import { Request, Response } from "express";
import {
  contestSchema,
  dsaSchema,
  mcqSchema,
  mcqSubmitSchema,
} from "../validation/schema";
import { prisma } from "../lib/prisma";

export const create = async (req: Request, res: Response) => {
  const id = req.id;
  const parsedData = contestSchema.safeParse(req.body);
  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const { title, description, startTime, endTime } = parsedData.data;
  const start_time = new Date(startTime);
  const end_time = new Date(endTime);

  try {
    const data = await prisma.contests.create({
      data: {
        title,
        description,
        start_time,
        end_time,
        creator_id: id,
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        id: data.id,
        title: data.title,
        description: data.description,
        creatorId: data.creator_id,
        startTime: data.start_time,
        endTime: data.end_time,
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

export const details = async (req: Request, res: Response) => {
  const role = req.role;
  const contestId = req.params.contestId;

  try {
    const data = await prisma.contests.findUnique({
      where: {
        id: Number(contestId),
      },
      include: {
        mcq: {
          select: {
            id: true,
            question_text: true,
            options: true,
            points: true,
            correct_option_index: role === "creator" ? true : false,
          },
        },
        dsa: {
          select: {
            title: true,
            description: true,
            id: true,
            contest_id: true,
            points: true,
            tags: true,
            time_limit: true,
            memory_limit: true,
          },
        },
      },
    });

    if (!data) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "CONTEST_NOT_FOUND",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: data.id,
        title: data.title,
        description: data.description,
        startTime: data.start_time,
        endTime: data.end_time,
        creatorId: data.creator_id,
        mcqs: data.mcq,
        dsaProblems: data.dsa,
      },
      error: null,
    });
  } catch (error) {
    return res.status(404).json({
      success: false,
      data: null,
      error: "CONTEST_NOT_FOUND",
    });
  }
};

export const mcq = async (req: Request, res: Response) => {
  const contestId = req.params.contestId;
  const parsedData = mcqSchema.safeParse(req.body);
  if (!parsedData.success || !contestId) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const { questionText, options, correctOptionIndex, points } = parsedData.data;

  try {
    const data = await prisma.mcq_questions.create({
      data: {
        question_text: questionText,
        options,
        correct_option_index: correctOptionIndex,
        points,
        contest_id: Number(contestId),
      },
    });

    if(!data){
      return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
    }

    return res.status(201).json({
      success: true,
      data: {
        id: data.id,
        contestId: data.contest_id,
      },
      error: null,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "CONTEST_NOT_FOUND",
    });
  }
};

export const mcqSubmit = async (req: Request, res: Response) => {
  const { contestId, questionId } = req.params;
  const userId = req.id;
  const parsedData = mcqSubmitSchema.safeParse(req.body);

  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const { selectedOptionIndex } = parsedData.data;

  try {
    const alreadySubmitted = await prisma.mcq_submissions.findUnique({
      where: {
        unique_user_question: {
          user_id: userId,
          question_id: Number(questionId),
        },
      },
    });

    if (alreadySubmitted) {
      return res.status(400).json({
        success: false,
        data: null,
        error: "ALREADY_SUBMITTED",
      });
    }

    const contest = await prisma.contests.findUnique({
      where: {
        id: Number(contestId),
      },
      include: {
        mcq: {
          where: {
            id: Number(questionId),
          },
          select: {
            points: true,
            correct_option_index: true,
          },
        },
      },
    });

    if (!contest?.mcq[0]) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "QUESTION_NOT_FOUND",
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

    const isCorrect =
      contest.mcq[0]?.correct_option_index === selectedOptionIndex
        ? true
        : false;
    const pointsEarned = isCorrect ? contest.mcq[0]?.points : 0;

    const submit = await prisma.mcq_submissions.create({
      data: {
        user_id: userId,
        question_id: Number(questionId),
        selected_option_index: selectedOptionIndex,
        is_correct: isCorrect,
        points_earned: Number(pointsEarned),
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        isCorrect: submit.is_correct,
        pointsEarned: submit.points_earned,
      },
      error: null,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }
};

export const dsa = async (req: Request, res: Response) => {
  const contestId = req.params.contestId;
  const parsedData = dsaSchema.safeParse(req.body);
  if (!parsedData.success) {
    return res.status(400).json({
      success: false,
      data: null,
      error: "INVALID_REQUEST",
    });
  }

  const {
    title,
    description,
    tags,
    points,
    timeLimit,
    memoryLimit,
    testCases,
  } = parsedData.data;

  try {
    const data = await prisma.dsa_problems.create({
      data: {
        title,
        description,
        contest_id: Number(contestId),
        points,
        tags,
        time_limit: timeLimit,
        memory_limit: memoryLimit,

        testcase: {
          createMany: {
            data: testCases.map((x) => ({
              input: x.input,
              expected_output: x.expectedOutput,
              is_hidden: x.isHidden,
            })),
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      data: {
        id: data.id,
        contestId: data.contest_id,
      },
      error: null,
    });
  } catch (error) {
    return res.status(404).json({
      success: false,
      data: null,
      error: "CONTEST_NOT_FOUND",
    });
  }
};

export const leaderboard = async (req: Request, res: Response) => {
  const contestId = req.params.contestId;

  if (!contestId) {
    return res.status(404).json({
      success: false,
      data: null,
      error: "CONTEST_NOT_FOUND",
    });
  }

  try {
    const contest = await prisma.users.findMany({
      where: {
        OR: [
          {
            dsa_submissions: {
              some: {
                dsa_problems: {
                  contest_id: Number(contestId),
                },
              },
            },
          },
          {
            mcq_submissions: {
              some: {
                mcq_questions: {
                  contest_id: Number(contestId),
                },
              },
            },
          },
        ],
      },
      include: {
        mcq_submissions: {
          where: {
            mcq_questions: {
              contest_id: Number(contestId),
            },
          },
        },
        dsa_submissions: {
          where: {
            dsa_problems: {
              contest_id: Number(contestId),
            },
          },
          select: {
            problem_id: true,
            points_earned: true,
          },
        },
      },
    });

    if (contest.length === 0) {
      return res.status(404).json({
        success: false,
        data: null,
        error: "CONTEST_NOT_FOUND",
      });
    }

    const getLeaderBoard = contest.map((c) => {
      const mcqPoints = c.mcq_submissions.reduce(
        (sum, points) => sum + points.points_earned,
        0,
      );
      const dsaPoints = c.dsa_submissions.reduce((sum, submission) => {
        const problemId = submission.problem_id;
        const maxPointsForProblem = c.dsa_submissions
          .filter((s) => s.problem_id === problemId)
          .reduce((max, s) => Math.max(max, s.points_earned), 0);
        return sum + maxPointsForProblem;
      }, 0);

      const totalPoints = mcqPoints + dsaPoints;

      return {
        userId: c.id,
        name: c.name,
        totalPoints,
        rank: 0,
      };
    });

    getLeaderBoard.sort((a, b) => b.totalPoints - a.totalPoints);

    let currentRank = 1;
    for (let i = 0; i < getLeaderBoard.length; i++) {
      if (
        i > 0 &&
        getLeaderBoard[i]!.totalPoints < getLeaderBoard[i - 1]!.totalPoints
      ) {
        currentRank = i + 1;
      }
      getLeaderBoard[i]!.rank = currentRank;
    }

    return res.status(200).json({
      success: true,
      data: getLeaderBoard,
      error: null,
    });
  } catch (error) {
    console.log(error);

    return res.status(404).json({
      success: false,
      data: null,
      error: "CONTEST_NOT_FOUND",
    });
  }
};
