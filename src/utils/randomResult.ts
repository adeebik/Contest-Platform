export function getRandomJudgeResult(
  total: number,
  problemPoints: number,
  timeLimit: number,
) {
  const statuses = [
    "accepted",
    "wrong_answer",
    "time_limit_exceeded",
    "runtime_error",
  ] as const;

  const status = statuses[Math.floor(Math.random() * statuses.length)];

  let passed = 0;

  if (status === "accepted") {
    passed = total;
  } else if (status === "wrong_answer") {
    passed = Math.floor(Math.random() * total);
  }

  let executionTime = 0;

  switch (status) {
    case "accepted":
    case "wrong_answer":
      executionTime = Math.floor(Math.random() * (timeLimit * 0.7)) + 10;
      break;

    case "runtime_error":
      executionTime = Math.floor(Math.random() * (timeLimit * 0.8)) + 20;
      break;

    case "time_limit_exceeded":
      executionTime = timeLimit + Math.floor(Math.random() * 200);
      break;
  }

  const pointsEarned = Math.floor((passed / total) * problemPoints);

  return {
    status,
    passed,
    executionTime,
    pointsEarned,
  };
}