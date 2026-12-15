import type { QuizQuestion } from './curriculum';

export function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[other]] = [copy[other], copy[i]];
  }
  return copy;
}

// Never present a sequencing challenge already arranged in its solution order.
export function scrambled<T>(solution: readonly T[]): T[] {
  const result = shuffled(solution);
  if (result.length > 1 && result.every((value, i) => value === solution[i])) {
    result.push(result.shift()!);
  }
  return result;
}

export function shuffleQuiz(questions: readonly QuizQuestion[], previous: readonly number[] = []) {
  // In a matching exercise each letter stands for one term throughout the round.
  if (questions[0]?.matching) {
    const bank = shuffled(questions[0].options);
    const answers = questions.map(q => q.options[q.answerIndex]);
    for (const [i, answer] of answers.entries()) {
      const position = bank.indexOf(answer);
      if (position !== previous[i]) continue;
      const swap = (position + 1) % bank.length;
      [bank[position], bank[swap]] = [bank[swap], bank[position]];
    }
    return questions.map((q, i) => ({
      ...q,
      options: bank,
      answerIndex: bank.indexOf(answers[i]),
    }));
  }
  let last = -1;
  return questions.map((question, i) => {
    const slots = shuffled(question.options.map((_, index) => index));
    // Prefer a new position both within the quiz and across attempts.
    const answerIndex =
      slots.find((slot) => slot !== last && slot !== previous[i]) ??
      slots.find((slot) => slot !== previous[i]) ??
      slots[0];
    const distractors = shuffled(question.options.filter((_, j) => j !== question.answerIndex));
    distractors.splice(answerIndex, 0, question.options[question.answerIndex]);
    last = answerIndex;
    return { ...question, options: distractors, answerIndex };
  });
}
