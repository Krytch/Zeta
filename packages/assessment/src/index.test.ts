import { describe, expect, it } from "vitest";
import { CURRICULUM } from "@platform/curriculum";
import {
  adaptiveNext,
  buildQuestions,
  evaluateAssessment,
  questionsForLesson,
  recommendedLessonIds,
} from "./index";

const questions = buildQuestions(CURRICULUM.lessons);

describe("assessment engine", () => {
  it("builds reproducible questions with valid answer indices", () => {
    expect(questions.length).toBeGreaterThan(30);
    expect(buildQuestions(CURRICULUM.lessons)).toEqual(questions);
    for (const question of questions) {
      expect(question.choices.length).toBeGreaterThan(1);
      expect(question.answerIndex).toBeGreaterThanOrEqual(0);
      expect(question.answerIndex).toBeLessThan(question.choices.length);
      expect(question.choices[question.answerIndex]).toBeTruthy();
    }
  });

  it("groups questions by lesson and adapts difficulty", () => {
    const lessonQuestions = questionsForLesson("dijkstra", questions);
    expect(lessonQuestions.length).toBeGreaterThanOrEqual(2);
    const first = adaptiveNext(lessonQuestions, [], 0);
    expect(first?.difficulty).toBe(1);
    const harder = adaptiveNext(lessonQuestions, first ? [first.id] : [], 3);
    expect(harder?.difficulty).toBe(3);
  });

  it("grades answers and recommends prerequisite closure", () => {
    const lessonQuestions = questionsForLesson("knapsack", questions);
    const wrong = lessonQuestions[0];
    expect(wrong).toBeDefined();
    if (!wrong) return;
    const answers = lessonQuestions.map((question) => ({
      questionId: question.id,
      choiceIndex:
        question.id === wrong.id
          ? (wrong.answerIndex + 1) % wrong.choices.length
          : question.answerIndex,
    }));
    const result = evaluateAssessment(lessonQuestions, answers, 60);
    expect(result.total).toBe(lessonQuestions.length);
    expect(result.correct).toBe(lessonQuestions.length - 1);
    expect(result.passed).toBe(true);
    expect(result.wrongLessonIds).toContain("knapsack");
    expect(recommendedLessonIds(result, CURRICULUM.lessons)).toContain("dp-basics");
  });
});
