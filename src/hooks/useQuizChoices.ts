import { useEffect, useState } from 'react';
import type { QuizQuestion } from '../lib/curriculum';
import { shuffleQuiz } from '../lib/shuffle';

function previousPositions(key: string): number[] {
  try {
    const stored = JSON.parse(sessionStorage.getItem(key) ?? '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function useQuizChoices(source: QuizQuestion[], sessionId: number, visible = true) {
  const key = 'wobbleBase:quizPositions:' + sessionId;
  const [questions, setQuestions] = useState(() => shuffleQuiz(source, previousPositions(key)));

  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(questions.map((q) => q.answerIndex)));
    } catch {
      // Private browsing may block storage. The current attempt still works.
    }
  }, [key, questions, visible]);

  function reshuffle() {
    setQuestions(
      shuffleQuiz(
        source,
        questions.map((q) => q.answerIndex),
      ),
    );
  }

  return { questions, reshuffle };
}
