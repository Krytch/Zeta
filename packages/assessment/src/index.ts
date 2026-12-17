import { getLesson, requiredClosure } from "@platform/curriculum";
import type { CurriculumLevel, Lesson } from "@platform/shared-types";

export type QuestionDifficulty = 1 | 2 | 3;

export interface Question {
  id: string;
  lessonId: string;
  promptVi: string;
  choices: readonly string[];
  answerIndex: number;
  explanationVi: string;
  difficulty: QuestionDifficulty;
}

export interface Answer {
  questionId: string;
  choiceIndex: number;
}

export interface QuestionResult extends Answer {
  correct: boolean;
  correctIndex: number;
  explanationVi: string;
}

export interface AssessmentResult {
  total: number;
  correct: number;
  score: number;
  passed: boolean;
  details: readonly QuestionResult[];
  wrongLessonIds: readonly string[];
}

const LEVELS: readonly CurriculumLevel[] = ["CORE", "INTERMEDIATE", "ADVANCED", "EXPERT"];

/** Deterministic rotation keeps quizzes reproducible without a PRNG seed. */
function rotate<T>(items: readonly T[], offset: number): T[] {
  const safeOffset = items.length === 0 ? 0 : offset % items.length;
  return [...items.slice(safeOffset), ...items.slice(0, safeOffset)];
}

export function buildQuestions(lessons: readonly Lesson[]): Question[] {
  const questions: Question[] = [];
  const titles = lessons.map((lesson) => lesson.titleVi);
  lessons.forEach((lesson, index) => {
    const otherTitles = titles.filter((title) => title !== lesson.titleVi);
    const titleChoices = rotate([lesson.titleVi, ...otherTitles.slice(0, 3)], index % 4);
    questions.push({
      id: `q_title_${lesson.id}`,
      lessonId: lesson.id,
      promptVi: `Bài "${lesson.id}" tương ứng với tiêu đề nào dưới đây?`,
      choices: titleChoices,
      answerIndex: titleChoices.indexOf(lesson.titleVi),
      explanationVi: `${lesson.titleVi}: ${lesson.summaryVi}`,
      difficulty: 1,
    });

    const levelIndex = LEVELS.indexOf(lesson.level);
    questions.push({
      id: `q_level_${lesson.id}`,
      lessonId: lesson.id,
      promptVi: `Bài "${lesson.titleVi}" thuộc cấp độ nào trong lộ trình?`,
      choices: LEVELS,
      answerIndex: Math.max(0, levelIndex),
      explanationVi: `Cấp độ ${lesson.level} được xác định trong metadata của giáo trình.`,
      difficulty: 2,
    });

    const prerequisite = lesson.prerequisites[0];
    if (prerequisite) {
      const prerequisiteLesson = getLesson(prerequisite);
      const correct = prerequisiteLesson?.titleVi ?? prerequisite;
      const distractors = otherTitles.filter((title) => title !== correct).slice(0, 3);
      const choices = rotate([correct, ...distractors], (index + 1) % 4);
      questions.push({
        id: `q_prereq_${lesson.id}`,
        lessonId: lesson.id,
        promptVi: `Kiến thức tiên quyết trực tiếp của "${lesson.titleVi}" là gì?`,
        choices,
        answerIndex: Math.max(0, choices.indexOf(correct)),
        explanationVi: `${lesson.titleVi} cần ${correct} trước khi học.`,
        difficulty: 3,
      });
    }
  });
  return questions;
}

export function questionsForLesson(lessonId: string, questions: readonly Question[]): Question[] {
  return questions.filter((question) => question.lessonId === lessonId);
}

/** Adaptive ordering: more correct answers unlock harder questions. */
export function adaptiveNext(
  questions: readonly Question[],
  answeredIds: readonly string[],
  correctCount: number,
): Question | null {
  const remaining = questions.filter((question) => !answeredIds.includes(question.id));
  if (remaining.length === 0) return null;
  const target: QuestionDifficulty = correctCount >= 2 ? 3 : correctCount >= 1 ? 2 : 1;
  return (
    [...remaining].sort(
      (a, b) => Math.abs(a.difficulty - target) - Math.abs(b.difficulty - target),
    )[0] ?? null
  );
}

export function evaluateAssessment(
  questions: readonly Question[],
  answers: readonly Answer[],
  passPercent = 70,
): AssessmentResult {
  const byId = new Map(questions.map((question) => [question.id, question]));
  const details: QuestionResult[] = [];
  const wrongLessonIds = new Set<string>();
  for (const answer of answers) {
    const question = byId.get(answer.questionId);
    if (!question) continue;
    const correct = answer.choiceIndex === question.answerIndex;
    if (!correct) wrongLessonIds.add(question.lessonId);
    details.push({
      ...answer,
      correct,
      correctIndex: question.answerIndex,
      explanationVi: question.explanationVi,
    });
  }
  const correct = details.filter((item) => item.correct).length;
  const total = questions.length;
  const score = total === 0 ? 0 : Math.round((correct / total) * 100);
  return {
    total,
    correct,
    score,
    passed: score >= passPercent,
    details,
    wrongLessonIds: [...wrongLessonIds],
  };
}

/** Wrong answers point back to the required prerequisite closure, not arbitrary lessons. */
export function recommendedLessonIds(
  result: AssessmentResult,
  lessons: readonly Lesson[] = [],
): string[] {
  const closure = new Set<string>();
  for (const id of result.wrongLessonIds) {
    for (const prerequisite of requiredClosure(id)) closure.add(prerequisite);
    closure.add(id);
  }
  const known = new Set(lessons.map((lesson) => lesson.id));
  return [...closure].filter((id) => known.size === 0 || known.has(id)).sort();
}
