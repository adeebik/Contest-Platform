import z from "zod";

export const signupSchema = z.object({
  name: z.string().min(3),
  email: z.email().min(3),
  password: z.string().min(3),
  role: z.enum(["contestee", "creator"]).optional().default("contestee"),
});

export const loginSchema = z.object({
  email: z.email().min(3),
  password: z.string().min(3),
});

export const contestSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  startTime: z.iso.datetime(),
  endTime: z.iso.datetime(),
});

export const mcqSchema = z.object({
  questionText: z.string().min(1),
  options: z.array(z.string().min(1)),
  correctOptionIndex: z.int(),
  points: z.int(),
});

export const mcqSubmitSchema = z.object({
  selectedOptionIndex: z.int(),
});

export const dsaSchema = z.object({
  title: z.string().min(1),
  description: z.string(),
  tags: z.array(z.string().min(1)),
  points: z.int(),
  timeLimit: z.int(),
  memoryLimit: z.int(),
  testCases: z.array(
    z.object({
      input: z.string().min(1),
      expectedOutput: z.string().min(1),
      isHidden: z.boolean(),
    }),
  ),
});

export const dsaSubmitSchema = z.object({
  code: z.string().min(3),
  language: z.string().min(1),
});
