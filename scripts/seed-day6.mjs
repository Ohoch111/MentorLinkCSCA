#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import katex from "katex";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SQL_OUT = path.join(ROOT, "supabase", "seed_day6_mocks.sql");
const ENV_PATH = path.join(ROOT, ".env.local");

const DEMO_MOCK_ID = "11111111-0006-4000-8000-000000000001";
const FULL_MOCK_ID = "11111111-0006-4000-8000-000000000002";

const qid = (n) => `22222222-0006-4000-8000-${String(n).padStart(12, "0")}`;

export const MOCKS = [
  {
    id: DEMO_MOCK_ID,
    title: "CSCA Demo Mock — Math & Physics (10Q)",
    subject: "math",
    duration_minutes: 15,
    question_count: 10,
    is_published: true,
    questionIds: Array.from({ length: 10 }, (_, i) => qid(i + 1)),
  },
  {
    id: FULL_MOCK_ID,
    title: "CSCA Math Full Mock #1 (48Q)",
    subject: "math",
    duration_minutes: 60,
    question_count: 48,
    is_published: true,
    questionIds: Array.from({ length: 48 }, (_, i) => qid(101 + i)),
  },
];

// Single source of truth for both supabase/seed_day6_mocks.sql and CLI seeding.
export const QUESTIONS = [
  // ======================== DEMO MOCK (10Q: 5 Math + 5 Physics) ========================
  {
    id: qid(1),
    subject: "math",
    topic: "Algebra",
    difficulty: "easy",
    prompt_en: "If $3(2x - 4) = 2(x + 6)$, what is the value of $x$?",
    option_a: "$4$",
    option_b: "$6$",
    option_c: "$8$",
    option_d: "$12$",
    correct_option: "B",
    explanation_en: "Expand both sides: $6x - 12 = 2x + 12$. Subtract $2x$ and add $12$: $$4x = 24 \\implies x = 6.$$",
  },
  {
    id: qid(2),
    subject: "math",
    topic: "Quadratics",
    difficulty: "easy",
    prompt_en: "What is the sum of the roots of the quadratic equation $2x^2 - 7x + 3 = 0$?",
    option_a: "$\\frac{7}{2}$",
    option_b: "$-\\frac{7}{2}$",
    option_c: "$\\frac{3}{2}$",
    option_d: "$7$",
    correct_option: "A",
    explanation_en: "By Vieta's formulas, for $ax^2 + bx + c = 0$, the sum of the roots is $$r_1 + r_2 = -\\frac{b}{a} = -\\frac{-7}{2} = \\frac{7}{2}.$$",
  },
  {
    id: qid(3),
    subject: "math",
    topic: "Trigonometry",
    difficulty: "medium",
    prompt_en: "If $\\sin\\theta = \\frac{3}{5}$ and $\\frac{\\pi}{2} < \\theta < \\pi$, what is $\\cos\\theta$?",
    option_a: "$\\frac{4}{5}$",
    option_b: "$\\frac{3}{4}$",
    option_c: "$-\\frac{3}{4}$",
    option_d: "$-\\frac{4}{5}$",
    correct_option: "D",
    explanation_en: "In Quadrant II, $\\cos\\theta < 0$. Using $\\sin^2\\theta + \\cos^2\\theta = 1$: $$\\cos\\theta = -\\sqrt{1 - \\left(\\frac{3}{5}\\right)^2} = -\\sqrt{\\frac{16}{25}} = -\\frac{4}{5}.$$",
  },
  {
    id: qid(4),
    subject: "math",
    topic: "Logarithms & Exponentials",
    difficulty: "medium",
    prompt_en: "Solve for $x > 1$: $\\log_2(x - 1) + \\log_2(x + 1) = 3$.",
    option_a: "$\\sqrt{7}$",
    option_b: "$2$",
    option_c: "$3$",
    option_d: "$4$",
    correct_option: "C",
    explanation_en: "Combine the logarithms: $\\log_2((x - 1)(x + 1)) = 3$, so $$x^2 - 1 = 2^3 = 8 \\implies x^2 = 9.$$ Since $x > 1$, $x = 3$.",
  },
  {
    id: qid(5),
    subject: "math",
    topic: "Calculus Basics",
    difficulty: "hard",
    prompt_en: "Evaluate the definite integral $$\\int_0^2 (3x^2 - 2x + 1)\\,dx.$$",
    option_a: "$6$",
    option_b: "$8$",
    option_c: "$10$",
    option_d: "$12$",
    correct_option: "A",
    explanation_en: "Find the antiderivative $F(x) = x^3 - x^2 + x$. Then $$F(2) - F(0) = (8 - 4 + 2) - 0 = 6.$$",
  },
  {
    id: qid(6),
    subject: "physics",
    topic: "Kinematics",
    difficulty: "easy",
    prompt_en: "A car starts from rest and accelerates uniformly at $a = 2\\,\\text{m/s}^2$ for $t = 5\\,\\text{s}$. How far does it travel?",
    option_a: "$10\\,\\text{m}$",
    option_b: "$20\\,\\text{m}$",
    option_c: "$25\\,\\text{m}$",
    option_d: "$50\\,\\text{m}$",
    correct_option: "C",
    explanation_en: "With initial velocity $v_0 = 0$, the displacement is $$s = v_0 t + \\frac{1}{2}at^2 = \\frac{1}{2}(2)(5^2) = 25\\,\\text{m}.$$",
  },
  {
    id: qid(7),
    subject: "physics",
    topic: "Newton's Laws",
    difficulty: "easy",
    prompt_en: "A $4\\,\\text{kg}$ block on a frictionless horizontal surface experiences a net horizontal force of $12\\,\\text{N}$. What is its acceleration?",
    option_a: "$0.33\\,\\text{m/s}^2$",
    option_b: "$4\\,\\text{m/s}^2$",
    option_c: "$48\\,\\text{m/s}^2$",
    option_d: "$3\\,\\text{m/s}^2$",
    correct_option: "D",
    explanation_en: "By Newton's second law $F_{\\text{net}} = ma$: $$a = \\frac{F_{\\text{net}}}{m} = \\frac{12}{4} = 3\\,\\text{m/s}^2.$$",
  },
  {
    id: qid(8),
    subject: "physics",
    topic: "Work & Energy",
    difficulty: "medium",
    prompt_en: "A $2\\,\\text{kg}$ ball is thrown vertically upward with speed $v = 10\\,\\text{m/s}$. Taking $g = 10\\,\\text{m/s}^2$ and neglecting air resistance, what maximum height does it reach?",
    option_a: "$2.5\\,\\text{m}$",
    option_b: "$5\\,\\text{m}$",
    option_c: "$10\\,\\text{m}$",
    option_d: "$20\\,\\text{m}$",
    correct_option: "B",
    explanation_en: "By conservation of mechanical energy, $\\frac{1}{2}mv^2 = mgh$, so $$h = \\frac{v^2}{2g} = \\frac{100}{20} = 5\\,\\text{m}.$$",
  },
  {
    id: qid(9),
    subject: "physics",
    topic: "Electric Circuits",
    difficulty: "medium",
    prompt_en: "Two resistors of $6\\,\\Omega$ and $3\\,\\Omega$ are connected in parallel across a $12\\,\\text{V}$ battery. What total current is drawn from the battery?",
    option_a: "$6\\,\\text{A}$",
    option_b: "$1.33\\,\\text{A}$",
    option_c: "$3\\,\\text{A}$",
    option_d: "$4\\,\\text{A}$",
    correct_option: "A",
    explanation_en: "The equivalent resistance is $R_{\\text{eq}} = \\frac{6 \\cdot 3}{6 + 3} = 2\\,\\Omega$. By Ohm's law, $$I = \\frac{V}{R_{\\text{eq}}} = \\frac{12}{2} = 6\\,\\text{A}.$$",
  },
  {
    id: qid(10),
    subject: "physics",
    topic: "Waves & Optics",
    difficulty: "hard",
    prompt_en: "Light travels from glass ($n_1 = 1.5$) into air ($n_2 = 1.0$). What is the critical angle $\\theta_c$ for total internal reflection?",
    option_a: "$\\arcsin\\left(\\frac{1}{3}\\right)$",
    option_b: "$\\arcsin\\left(\\frac{2}{3}\\right)$",
    option_c: "$\\arccos\\left(\\frac{2}{3}\\right)$",
    option_d: "$\\arctan\\left(\\frac{2}{3}\\right)$",
    correct_option: "B",
    explanation_en: "By Snell's law at the critical angle ($\\theta_2 = 90^\\circ$): $$\\sin\\theta_c = \\frac{n_2}{n_1} = \\frac{1.0}{1.5} = \\frac{2}{3} \\implies \\theta_c = \\arcsin\\left(\\frac{2}{3}\\right).$$",
  },

  // ======================== FULL MATH MOCK #1 (48Q: 12 topics x 4Q) ========================
  // 1. Algebra
  {
    id: qid(101),
    subject: "math",
    topic: "Algebra",
    difficulty: "easy",
    prompt_en: "Simplify the rational expression $\\frac{x^2 - 9}{x^2 - 5x + 6}$ for $x \\neq 2, 3$.",
    option_a: "$\\frac{x + 3}{x - 2}$",
    option_b: "$\\frac{x - 3}{x - 2}$",
    option_c: "$\\frac{x + 3}{x + 2}$",
    option_d: "$\\frac{x - 3}{x + 2}$",
    correct_option: "A",
    explanation_en: "Factor numerator and denominator: $$\\frac{(x - 3)(x + 3)}{(x - 2)(x - 3)} = \\frac{x + 3}{x - 2} \\quad (x \\neq 2, 3).$$",
  },
  {
    id: qid(102),
    subject: "math",
    topic: "Algebra",
    difficulty: "easy",
    prompt_en: "If $x + \\frac{1}{x} = 4$, what is the value of $x^2 + \\frac{1}{x^2}$?",
    option_a: "$12$",
    option_b: "$14$",
    option_c: "$16$",
    option_d: "$18$",
    correct_option: "B",
    explanation_en: "Square both sides: $\\left(x + \\frac{1}{x}\\right)^2 = x^2 + 2 + \\frac{1}{x^2} = 16$, hence $$x^2 + \\frac{1}{x^2} = 16 - 2 = 14.$$",
  },
  {
    id: qid(103),
    subject: "math",
    topic: "Algebra",
    difficulty: "medium",
    prompt_en: "If $(x, y)$ satisfies $2x + y = 7$ and $x - 3y = -7$, what is $x + y$?",
    option_a: "$3$",
    option_b: "$4$",
    option_c: "$5$",
    option_d: "$6$",
    correct_option: "C",
    explanation_en: "From the first equation, $y = 7 - 2x$. Substitute into the second: $x - 3(7 - 2x) = -7 \\implies 7x = 14 \\implies x = 2$. Then $y = 3$, so $x + y = 5$.",
  },
  {
    id: qid(104),
    subject: "math",
    topic: "Algebra",
    difficulty: "hard",
    prompt_en: "What is the remainder when $P(x) = x^3 - 2x^2 + 4x - 5$ is divided by $(x - 2)$?",
    option_a: "$-5$",
    option_b: "$-1$",
    option_c: "$1$",
    option_d: "$3$",
    correct_option: "D",
    explanation_en: "By the Remainder Theorem, the remainder is $$P(2) = 2^3 - 2(2^2) + 4(2) - 5 = 8 - 8 + 8 - 5 = 3.$$",
  },

  // 2. Quadratics
  {
    id: qid(105),
    subject: "math",
    topic: "Quadratics",
    difficulty: "easy",
    prompt_en: "What is the discriminant of $3x^2 - 5x + 2 = 0$?",
    option_a: "$-1$",
    option_b: "$1$",
    option_c: "$25$",
    option_d: "$49$",
    correct_option: "B",
    explanation_en: "Compute $\\Delta = b^2 - 4ac = (-5)^2 - 4(3)(2) = 25 - 24 = 1$.",
  },
  {
    id: qid(106),
    subject: "math",
    topic: "Quadratics",
    difficulty: "medium",
    prompt_en: "If $\\alpha$ and $\\beta$ are the roots of $x^2 - 6x + 4 = 0$, find $\\alpha^2 + \\beta^2$.",
    option_a: "$28$",
    option_b: "$32$",
    option_c: "$36$",
    option_d: "$40$",
    correct_option: "A",
    explanation_en: "By Vieta's formulas, $\\alpha + \\beta = 6$ and $\\alpha\\beta = 4$. Thus $$\\alpha^2 + \\beta^2 = (\\alpha + \\beta)^2 - 2\\alpha\\beta = 36 - 8 = 28.$$",
  },
  {
    id: qid(107),
    subject: "math",
    topic: "Quadratics",
    difficulty: "medium",
    prompt_en: "What are the coordinates of the vertex of the parabola $f(x) = x^2 - 4x + 7$?",
    option_a: "$(-2, 19)$",
    option_b: "$(-2, 3)$",
    option_c: "$(2, 7)$",
    option_d: "$(2, 3)$",
    correct_option: "D",
    explanation_en: "Complete the square: $$f(x) = (x - 2)^2 - 4 + 7 = (x - 2)^2 + 3.$$ The vertex is $(2, 3)$.",
  },
  {
    id: qid(108),
    subject: "math",
    topic: "Quadratics",
    difficulty: "hard",
    prompt_en: "For which value(s) of $k$ does $x^2 + kx + 9 = 0$ have exactly one real root?",
    option_a: "$k = 3$ or $k = -3$",
    option_b: "$k = 6$ only",
    option_c: "$k = 6$ or $k = -6$",
    option_d: "$k = 9$ or $k = -9$",
    correct_option: "C",
    explanation_en: "Exactly one real root requires $\\Delta = 0$: $$k^2 - 4(1)(9) = 0 \\implies k^2 = 36 \\implies k = \\pm 6.$$",
  },

  // 3. Functions
  {
    id: qid(109),
    subject: "math",
    topic: "Functions",
    difficulty: "easy",
    prompt_en: "What is the domain of $f(x) = \\frac{\\sqrt{x - 2}}{x - 5}$?",
    option_a: "$(2, \\infty)$",
    option_b: "$[2, \\infty)$",
    option_c: "$(2, 5) \\cup (5, \\infty)$",
    option_d: "$[2, 5) \\cup (5, \\infty)$",
    correct_option: "D",
    explanation_en: "We need $x - 2 \\ge 0$ (so $x \\ge 2$) and $x - 5 \\neq 0$ (so $x \\neq 5$). Thus the domain is $[2, 5) \\cup (5, \\infty)$.",
  },
  {
    id: qid(110),
    subject: "math",
    topic: "Functions",
    difficulty: "easy",
    prompt_en: "Given $f(x) = 2x + 3$, what is $f^{-1}(7)$?",
    option_a: "$1$",
    option_b: "$\\frac{5}{2}$",
    option_c: "$2$",
    option_d: "$17$",
    correct_option: "C",
    explanation_en: "We want $x$ such that $f(x) = 7$: $$2x + 3 = 7 \\implies 2x = 4 \\implies x = 2.$$",
  },
  {
    id: qid(111),
    subject: "math",
    topic: "Functions",
    difficulty: "medium",
    prompt_en: "If $f(x) = x^2 - 1$ and $g(x) = 3x + 2$, evaluate $(f \\circ g)(1)$.",
    option_a: "$24$",
    option_b: "$2$",
    option_c: "$5$",
    option_d: "$26$",
    correct_option: "A",
    explanation_en: "First compute $g(1) = 3(1) + 2 = 5$. Then $$f(g(1)) = f(5) = 5^2 - 1 = 24.$$",
  },
  {
    id: qid(112),
    subject: "math",
    topic: "Functions",
    difficulty: "medium",
    prompt_en: "Which of the following functions is an odd function on $\\mathbb{R}$?",
    option_a: "$f(x) = x^2 + 1$",
    option_b: "$f(x) = x^3 - 5x$",
    option_c: "$f(x) = x^3 + 2$",
    option_d: "$f(x) = |x|$",
    correct_option: "B",
    explanation_en: "A function is odd if $f(-x) = -f(x)$. For $f(x) = x^3 - 5x$, $$f(-x) = (-x)^3 - 5(-x) = -(x^3 - 5x) = -f(x).$$",
  },

  // 4. Trigonometry
  {
    id: qid(113),
    subject: "math",
    topic: "Trigonometry",
    difficulty: "easy",
    prompt_en: "What is the exact value of $\\sin\\left(\\frac{5\\pi}{6}\\right)$?",
    option_a: "$-\\frac{1}{2}$",
    option_b: "$\\frac{\\sqrt{3}}{2}$",
    option_c: "$\\frac{1}{2}$",
    option_d: "$-\\frac{\\sqrt{3}}{2}$",
    correct_option: "C",
    explanation_en: "Since $\\frac{5\\pi}{6} = \\pi - \\frac{\\pi}{6}$ is in Quadrant II, $$\\sin\\left(\\frac{5\\pi}{6}\\right) = \\sin\\left(\\frac{\\pi}{6}\\right) = \\frac{1}{2}.$$",
  },
  {
    id: qid(114),
    subject: "math",
    topic: "Trigonometry",
    difficulty: "medium",
    prompt_en: "What is the fundamental period of $y = 3\\cos\\left(2x - \\frac{\\pi}{4}\\right)$?",
    option_a: "$\\frac{\\pi}{2}$",
    option_b: "$\\pi$",
    option_c: "$2\\pi$",
    option_d: "$4\\pi$",
    correct_option: "B",
    explanation_en: "For $y = A\\cos(Bx + C)$, the period is $$T = \\frac{2\\pi}{|B|} = \\frac{2\\pi}{2} = \\pi.$$",
  },
  {
    id: qid(115),
    subject: "math",
    topic: "Trigonometry",
    difficulty: "medium",
    prompt_en: "Simplify $\\frac{1 - \\cos 2x}{\\sin 2x}$ where $\\sin 2x \\neq 0$.",
    option_a: "$\\tan x$",
    option_b: "$\\cot x$",
    option_c: "$\\sin x$",
    option_d: "$\\cos x$",
    correct_option: "A",
    explanation_en: "Use the double-angle identities $1 - \\cos 2x = 2\\sin^2 x$ and $\\sin 2x = 2\\sin x\\cos x$: $$\\frac{2\\sin^2 x}{2\\sin x\\cos x} = \\frac{\\sin x}{\\cos x} = \\tan x.$$",
  },
  {
    id: qid(116),
    subject: "math",
    topic: "Trigonometry",
    difficulty: "hard",
    prompt_en: "How many solutions does $\\cos(2x) = \\frac{1}{2}$ have on the interval $[0, 2\\pi)$?",
    option_a: "$1$",
    option_b: "$2$",
    option_c: "$3$",
    option_d: "$4$",
    correct_option: "D",
    explanation_en: "As $x \\in [0, 2\\pi)$, $2x \\in [0, 4\\pi)$. Thus $2x \\in \\left\\{\\frac{\\pi}{3}, \\frac{5\\pi}{3}, \\frac{7\\pi}{3}, \\frac{11\\pi}{3}\\right\\}$, giving $4$ distinct solutions for $x$.",
  },

  // 5. Logarithms & Exponentials
  {
    id: qid(117),
    subject: "math",
    topic: "Logarithms & Exponentials",
    difficulty: "easy",
    prompt_en: "Evaluate $\\log_3(81) - \\log_2\\left(\\frac{1}{8}\\right)$.",
    option_a: "$7$",
    option_b: "$1$",
    option_c: "$-1$",
    option_d: "$12$",
    correct_option: "A",
    explanation_en: "Since $3^4 = 81$ and $2^{-3} = \\frac{1}{8}$, we have $$4 - (-3) = 7.$$",
  },
  {
    id: qid(118),
    subject: "math",
    topic: "Logarithms & Exponentials",
    difficulty: "medium",
    prompt_en: "Solve for $x$: $4^x = 8^{x - 1}$.",
    option_a: "$-3$",
    option_b: "$1$",
    option_c: "$2$",
    option_d: "$3$",
    correct_option: "D",
    explanation_en: "Rewrite with base $2$: $2^{2x} = 2^{3(x - 1)}$. Equating exponents gives $$2x = 3x - 3 \\implies x = 3.$$",
  },
  {
    id: qid(119),
    subject: "math",
    topic: "Logarithms & Exponentials",
    difficulty: "medium",
    prompt_en: "If $\\ln a = 2$ and $\\ln b = 5$, what is $\\ln\\left(\\frac{a^3}{\\sqrt{b}}\\right)$?",
    option_a: "$\\frac{1}{2}$",
    option_b: "$\\frac{17}{2}$",
    option_c: "$\\frac{7}{2}$",
    option_d: "$\\frac{11}{2}$",
    correct_option: "C",
    explanation_en: "Apply log laws: $$\\ln\\left(\\frac{a^3}{b^{1/2}}\\right) = 3\\ln a - \\frac{1}{2}\\ln b = 3(2) - \\frac{5}{2} = 6 - 2.5 = \\frac{7}{2}.$$",
  },
  {
    id: qid(120),
    subject: "math",
    topic: "Logarithms & Exponentials",
    difficulty: "hard",
    prompt_en: "Find all real solutions to $e^{2x} - 5e^x + 6 = 0$.",
    option_a: "$x = 2$ or $x = 3$",
    option_b: "$x = \\ln 2$ or $x = \\ln 3$",
    option_c: "$x = \\ln 5$ or $x = \\ln 6$",
    option_d: "$x = \\ln 6$ only",
    correct_option: "B",
    explanation_en: "Let $u = e^x > 0$. Then $u^2 - 5u + 6 = (u - 2)(u - 3) = 0$, so $e^x = 2$ or $e^x = 3$, giving $x = \\ln 2$ or $x = \\ln 3$.",
  },

  // 6. Sequences & Series
  {
    id: qid(121),
    subject: "math",
    topic: "Sequences & Series",
    difficulty: "easy",
    prompt_en: "In an arithmetic sequence with first term $a_1 = 5$ and common difference $d = 3$, what is $a_{10}$?",
    option_a: "$29$",
    option_b: "$32$",
    option_c: "$35$",
    option_d: "$38$",
    correct_option: "B",
    explanation_en: "Use $a_n = a_1 + (n - 1)d$: $$a_{10} = 5 + 9(3) = 5 + 27 = 32.$$",
  },
  {
    id: qid(122),
    subject: "math",
    topic: "Sequences & Series",
    difficulty: "easy",
    prompt_en: "What is the sum of the first $20$ positive integers, $1 + 2 + 3 + \\dots + 20$?",
    option_a: "$190$",
    option_b: "$200$",
    option_c: "$220$",
    option_d: "$210$",
    correct_option: "D",
    explanation_en: "By the arithmetic sum formula: $$S_{20} = \\frac{20(20 + 1)}{2} = 10 \\times 21 = 210.$$",
  },
  {
    id: qid(123),
    subject: "math",
    topic: "Sequences & Series",
    difficulty: "medium",
    prompt_en: "Evaluate the sum of the infinite geometric series $6 + 3 + \\frac{3}{2} + \\frac{3}{4} + \\dots$.",
    option_a: "$9$",
    option_b: "$10$",
    option_c: "$12$",
    option_d: "$15$",
    correct_option: "C",
    explanation_en: "Here $a_1 = 6$ and $r = \\frac{1}{2}$ with $|r| < 1$, so $$S_\\infty = \\frac{a_1}{1 - r} = \\frac{6}{1 - 1/2} = 12.$$",
  },
  {
    id: qid(124),
    subject: "math",
    topic: "Sequences & Series",
    difficulty: "hard",
    prompt_en: "In a real geometric progression, $a_2 = 6$ and $a_5 = 48$. What is the first term $a_1$?",
    option_a: "$3$",
    option_b: "$2$",
    option_c: "$4$",
    option_d: "$1.5$",
    correct_option: "A",
    explanation_en: "Divide: $\\frac{a_5}{a_2} = r^3 = \\frac{48}{6} = 8$, so $r = 2$. Then $$a_1 = \\frac{a_2}{r} = \\frac{6}{2} = 3.$$",
  },

  // 7. Coordinate Geometry
  {
    id: qid(125),
    subject: "math",
    topic: "Coordinate Geometry",
    difficulty: "easy",
    prompt_en: "What is the distance between points $A(-1, 2)$ and $B(5, 10)$?",
    option_a: "$8$",
    option_b: "$9$",
    option_c: "$10$",
    option_d: "$12$",
    correct_option: "C",
    explanation_en: "Apply the distance formula: $$AB = \\sqrt{(5 - (-1))^2 + (10 - 2)^2} = \\sqrt{6^2 + 8^2} = \\sqrt{100} = 10.$$",
  },
  {
    id: qid(126),
    subject: "math",
    topic: "Coordinate Geometry",
    difficulty: "medium",
    prompt_en: "Find the equation of the line passing through $(1, 4)$ and perpendicular to $y = -\\frac{1}{2}x + 3$.",
    option_a: "$y = 2x + 2$",
    option_b: "$y = 2x + 6$",
    option_c: "$y = -\\frac{1}{2}x + \\frac{9}{2}$",
    option_d: "$y = -2x + 6$",
    correct_option: "A",
    explanation_en: "The perpendicular slope is $m = 2$. Using point-slope form: $$y - 4 = 2(x - 1) \\implies y = 2x + 2.$$",
  },
  {
    id: qid(127),
    subject: "math",
    topic: "Coordinate Geometry",
    difficulty: "medium",
    prompt_en: "What are the center and radius of the circle $x^2 + y^2 - 6x + 4y - 3 = 0$?",
    option_a: "Center $(-3, 2)$, $r = 4$",
    option_b: "Center $(3, -2)$, $r = 4$",
    option_c: "Center $(3, -2)$, $r = 16$",
    option_d: "Center $(-3, 2)$, $r = \\sqrt{10}$",
    correct_option: "B",
    explanation_en: "Complete the square: $$(x - 3)^2 + (y + 2)^2 = 3 + 9 + 4 = 16.$$ The center is $(3, -2)$ and radius is $r = 4$.",
  },
  {
    id: qid(128),
    subject: "math",
    topic: "Coordinate Geometry",
    difficulty: "hard",
    prompt_en: "What is the perpendicular distance from the point $(3, 4)$ to the line $3x - 4y + 5 = 0$?",
    option_a: "$\\frac{1}{5}$",
    option_b: "$1$",
    option_c: "$2$",
    option_d: "$\\frac{2}{5}$",
    correct_option: "D",
    explanation_en: "Use the point-to-line distance formula: $$d = \\frac{|3(3) - 4(4) + 5|}{\\sqrt{3^2 + (-4)^2}} = \\frac{|9 - 16 + 5|}{5} = \\frac{2}{5}.$$",
  },

  // 8. Vectors
  {
    id: qid(129),
    subject: "math",
    topic: "Vectors",
    difficulty: "easy",
    prompt_en: "Given $\\vec{u} = (2, -3)$ and $\\vec{v} = (4, 1)$, compute the dot product $\\vec{u} \\cdot \\vec{v}$.",
    option_a: "$-5$",
    option_b: "$11$",
    option_c: "$3$",
    option_d: "$5$",
    correct_option: "D",
    explanation_en: "Multiply corresponding components and add: $$\\vec{u} \\cdot \\vec{v} = (2)(4) + (-3)(1) = 8 - 3 = 5.$$",
  },
  {
    id: qid(130),
    subject: "math",
    topic: "Vectors",
    difficulty: "easy",
    prompt_en: "What is the magnitude of the 3D vector $\\vec{a} = (3, -4, 12)$?",
    option_a: "$13$",
    option_b: "$11$",
    option_c: "$15$",
    option_d: "$19$",
    correct_option: "A",
    explanation_en: "Compute the Euclidean norm: $$|\\vec{a}| = \\sqrt{3^2 + (-4)^2 + 12^2} = \\sqrt{9 + 16 + 144} = \\sqrt{169} = 13.$$",
  },
  {
    id: qid(131),
    subject: "math",
    topic: "Vectors",
    difficulty: "medium",
    prompt_en: "For what value of $k$ are the vectors $\\vec{u} = (k, 2)$ and $\\vec{v} = (3, -6)$ perpendicular?",
    option_a: "$-4$",
    option_b: "$2$",
    option_c: "$4$",
    option_d: "$6$",
    correct_option: "C",
    explanation_en: "Perpendicular vectors have dot product $0$: $$3k + 2(-6) = 0 \\implies 3k = 12 \\implies k = 4.$$",
  },
  {
    id: qid(132),
    subject: "math",
    topic: "Vectors",
    difficulty: "medium",
    prompt_en: "What is the angle between $\\vec{u} = (1, 0)$ and $\\vec{v} = (1, \\sqrt{3})$?",
    option_a: "$30^\\circ$",
    option_b: "$60^\\circ$",
    option_c: "$45^\\circ$",
    option_d: "$120^\\circ$",
    correct_option: "B",
    explanation_en: "Using $\\cos\\theta = \\frac{\\vec{u} \\cdot \\vec{v}}{|\\vec{u}||\\vec{v}|}$: $$\\cos\\theta = \\frac{1}{1 \\cdot \\sqrt{1 + 3}} = \\frac{1}{2} \\implies \\theta = 60^\\circ.$$",
  },

  // 9. Calculus Basics
  {
    id: qid(133),
    subject: "math",
    topic: "Calculus Basics",
    difficulty: "easy",
    prompt_en: "Evaluate $$\\lim_{x \\to 3} \\frac{x^2 - 9}{x - 3}.$$",
    option_a: "$6$",
    option_b: "$0$",
    option_c: "$3$",
    option_d: "Does not exist",
    correct_option: "A",
    explanation_en: "Factor the numerator and cancel $(x - 3)$ for $x \\neq 3$: $$\\lim_{x \\to 3} (x + 3) = 6.$$",
  },
  {
    id: qid(134),
    subject: "math",
    topic: "Calculus Basics",
    difficulty: "medium",
    prompt_en: "If $f(x) = x^3 e^x$, what is $f'(1)$?",
    option_a: "$3e$",
    option_b: "$4e$",
    option_c: "$2e$",
    option_d: "$e$",
    correct_option: "B",
    explanation_en: "By the product rule, $f'(x) = 3x^2 e^x + x^3 e^x = (3x^2 + x^3)e^x$. Thus $$f'(1) = (3 + 1)e = 4e.$$",
  },
  {
    id: qid(135),
    subject: "math",
    topic: "Calculus Basics",
    difficulty: "medium",
    prompt_en: "What is the slope of the tangent line to $y = \\ln(2x + 1)$ at $x = 0$?",
    option_a: "$0$",
    option_b: "$\\frac{1}{2}$",
    option_c: "$1$",
    option_d: "$2$",
    correct_option: "D",
    explanation_en: "Differentiate using the chain rule: $y' = \\frac{2}{2x + 1}$. Evaluating at $x = 0$ gives $y'(0) = 2$.",
  },
  {
    id: qid(136),
    subject: "math",
    topic: "Calculus Basics",
    difficulty: "hard",
    prompt_en: "What is the local minimum value of $f(x) = x^3 - 3x + 2$?",
    option_a: "$-2$",
    option_b: "$1$",
    option_c: "$0$",
    option_d: "$4$",
    correct_option: "C",
    explanation_en: "Set $f'(x) = 3x^2 - 3 = 0 \\implies x = \\pm 1$. Since $f''(x) = 6x$ and $f''(1) = 6 > 0$, the local minimum occurs at $x = 1$, where $f(1) = 1 - 3 + 2 = 0$.",
  },

  // 10. Probability & Combinatorics
  {
    id: qid(137),
    subject: "math",
    topic: "Probability & Combinatorics",
    difficulty: "easy",
    prompt_en: "In how many ways can a committee of $3$ students be selected from $7$ students?",
    option_a: "$21$",
    option_b: "$35$",
    option_c: "$42$",
    option_d: "$210$",
    correct_option: "B",
    explanation_en: "Order does not matter, so use combinations: $$\\binom{7}{3} = \\frac{7 \\times 6 \\times 5}{3 \\times 2 \\times 1} = 35.$$",
  },
  {
    id: qid(138),
    subject: "math",
    topic: "Probability & Combinatorics",
    difficulty: "medium",
    prompt_en: "Two fair six-sided dice are rolled. What is the probability that the sum of the numbers is $7$?",
    option_a: "$\\frac{1}{12}$",
    option_b: "$\\frac{1}{9}$",
    option_c: "$\\frac{1}{6}$",
    option_d: "$\\frac{7}{36}$",
    correct_option: "C",
    explanation_en: "There are $6$ favorable outcomes: $(1,6),(2,5),(3,4),(4,3),(5,2),(6,1)$ out of $36$ equally likely outcomes, giving $\\frac{6}{36} = \\frac{1}{6}$.",
  },
  {
    id: qid(139),
    subject: "math",
    topic: "Probability & Combinatorics",
    difficulty: "medium",
    prompt_en: "A bag contains $4$ red and $6$ blue balls. Two balls are drawn without replacement. What is the probability that both are red?",
    option_a: "$\\frac{4}{25}$",
    option_b: "$\\frac{1}{5}$",
    option_c: "$\\frac{1}{6}$",
    option_d: "$\\frac{2}{15}$",
    correct_option: "D",
    explanation_en: "Multiply conditional probabilities: $$P(\\text{both red}) = \\frac{4}{10} \\cdot \\frac{3}{9} = \\frac{12}{90} = \\frac{2}{15}.$$",
  },
  {
    id: qid(140),
    subject: "math",
    topic: "Probability & Combinatorics",
    difficulty: "hard",
    prompt_en: "What is the coefficient of $x^3$ in the binomial expansion of $(2x - 1)^5$?",
    option_a: "$80$",
    option_b: "$-80$",
    option_c: "$40$",
    option_d: "$-40$",
    correct_option: "A",
    explanation_en: "The $x^3$ term is $$\\binom{5}{3}(2x)^3(-1)^2 = 10 \\cdot 8x^3 \\cdot 1 = 80x^3,$$ so the coefficient is $80$.",
  },

  // 11. Inequalities
  {
    id: qid(141),
    subject: "math",
    topic: "Inequalities",
    difficulty: "easy",
    prompt_en: "Solve the inequality $|2x - 3| < 5$.",
    option_a: "$(-4, 1)$",
    option_b: "$(-1, 1)$",
    option_c: "$(-1, 4)$",
    option_d: "$(-4, 4)$",
    correct_option: "C",
    explanation_en: "Rewrite as $-5 < 2x - 3 < 5$. Add $3$: $-2 < 2x < 8$. Divide by $2$: $-1 < x < 4$, i.e., $(-1, 4)$.",
  },
  {
    id: qid(142),
    subject: "math",
    topic: "Inequalities",
    difficulty: "medium",
    prompt_en: "What is the solution set of $x^2 - 2x - 8 \\le 0$?",
    option_a: "$[-4, 2]$",
    option_b: "$(-2, 4)$",
    option_c: "$(-\\infty, -2] \\cup [4, \\infty)$",
    option_d: "$[-2, 4]$",
    correct_option: "D",
    explanation_en: "Factor: $(x - 4)(x + 2) \\le 0$. Since the parabola opens upward, it is non-positive between its roots: $x \\in [-2, 4]$.",
  },
  {
    id: qid(143),
    subject: "math",
    topic: "Inequalities",
    difficulty: "medium",
    prompt_en: "For $x > 0$, what is the minimum possible value of $x + \\frac{9}{x}$?",
    option_a: "$3$",
    option_b: "$6$",
    option_c: "$9$",
    option_d: "$10$",
    correct_option: "B",
    explanation_en: "By the AM-GM inequality, $$x + \\frac{9}{x} \\ge 2\\sqrt{x \\cdot \\frac{9}{x}} = 2\\sqrt{9} = 6,$$ with equality at $x = 3$.",
  },
  {
    id: qid(144),
    subject: "math",
    topic: "Inequalities",
    difficulty: "hard",
    prompt_en: "Solve the rational inequality $\\frac{x - 1}{x + 2} \\ge 0$.",
    option_a: "$(-\\infty, -2) \\cup [1, \\infty)$",
    option_b: "$(-\\infty, -2] \\cup [1, \\infty)$",
    option_c: "$(-2, 1]$",
    option_d: "$[-2, 1]$",
    correct_option: "A",
    explanation_en: "Critical points are $x = -2$ (excluded since denominator is $0$) and $x = 1$ (included). Testing signs on intervals gives $(-\\infty, -2) \\cup [1, \\infty)$.",
  },

  // 12. Complex Numbers
  {
    id: qid(145),
    subject: "math",
    topic: "Complex Numbers",
    difficulty: "easy",
    prompt_en: "Simplify $(2 + 3i)(1 - 2i)$, where $i^2 = -1$.",
    option_a: "$2 - i$",
    option_b: "$-4 - i$",
    option_c: "$8 + i$",
    option_d: "$8 - i$",
    correct_option: "D",
    explanation_en: "Expand: $2 - 4i + 3i - 6i^2 = 2 - i - 6(-1) = 8 - i$.",
  },
  {
    id: qid(146),
    subject: "math",
    topic: "Complex Numbers",
    difficulty: "medium",
    prompt_en: "What is the modulus $|z|$ of $z = \\frac{3 + 4i}{1 - i}$?",
    option_a: "$\\frac{5\\sqrt{2}}{2}$",
    option_b: "$\\frac{5}{2}$",
    option_c: "$5\\sqrt{2}$",
    option_d: "$\\sqrt{5}$",
    correct_option: "A",
    explanation_en: "Use $|z_1/z_2| = |z_1|/|z_2|$: $$|z| = \\frac{\\sqrt{3^2 + 4^2}}{\\sqrt{1^2 + (-1)^2}} = \\frac{5}{\\sqrt{2}} = \\frac{5\\sqrt{2}}{2}.$$",
  },
  {
    id: qid(147),
    subject: "math",
    topic: "Complex Numbers",
    difficulty: "medium",
    prompt_en: "What is the value of $i^{2026}$, where $i^2 = -1$?",
    option_a: "$1$",
    option_b: "$-1$",
    option_c: "$i$",
    option_d: "$-i$",
    correct_option: "B",
    explanation_en: "Since powers of $i$ repeat every $4$ and $2026 = 4(506) + 2$, we have $$i^{2026} = i^2 = -1.$$",
  },
  {
    id: qid(148),
    subject: "math",
    topic: "Complex Numbers",
    difficulty: "hard",
    prompt_en: "Evaluate $(1 + i)^4$, where $i^2 = -1$.",
    option_a: "$4$",
    option_b: "$4i$",
    option_c: "$-4$",
    option_d: "$-4i$",
    correct_option: "C",
    explanation_en: "First square: $(1 + i)^2 = 1 + 2i + i^2 = 2i$. Square again: $$(1 + i)^4 = (2i)^2 = 4i^2 = -4.$$",
  },
];

// Matches src/components/MathText.tsx tokenizer exactly.
const MATH_TOKEN_RE = /(\$\$[\s\S]+?\$\$|\$(?!\s)(?:\\.|[^$\\])+?(?<!\s)\$)/g;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function checkKatexField(label, text) {
  for (const m of text.matchAll(MATH_TOKEN_RE)) {
    const raw = m[0];
    const displayMode = raw.startsWith("$$");
    const expr = displayMode ? raw.slice(2, -2).trim() : raw.slice(1, -1).trim();
    katex.renderToString(expr, { displayMode, throwOnError: true, strict: false });
  }
  // Catch stray unclosed '$' that would break MathText rendering.
  const stripped = text.replace(MATH_TOKEN_RE, "");
  assert.ok(!stripped.includes("$"), `Unmatched '$' in ${label}: ${text}`);
}

function validateDataset() {
  assert.equal(QUESTIONS.length, 58, "Expected 58 total questions");
  assert.equal(MOCKS.length, 2, "Expected 2 mocks");

  const ids = new Set();
  const ansCounts = { A: 0, B: 0, C: 0, D: 0 };
  const diffCounts = { easy: 0, medium: 0, hard: 0 };
  const topicCounts = {};

  for (const q of QUESTIONS) {
    assert.match(q.id, UUID_RE, `Invalid UUID: ${q.id}`);
    assert.ok(!ids.has(q.id), `Duplicate question ID: ${q.id}`);
    ids.add(q.id);
    assert.ok(["math", "physics"].includes(q.subject));
    assert.ok(["easy", "medium", "hard"].includes(q.difficulty));
    assert.ok(["A", "B", "C", "D"].includes(q.correct_option));
    const opts = [q.option_a, q.option_b, q.option_c, q.option_d];
    assert.equal(new Set(opts).size, 4, `Duplicate option text in ${q.id}`);
    for (const [k, v] of Object.entries({
      prompt_en: q.prompt_en,
      option_a: q.option_a,
      option_b: q.option_b,
      option_c: q.option_c,
      option_d: q.option_d,
      explanation_en: q.explanation_en,
    })) {
      assert.ok(v && v.trim().length > 0, `Empty ${k} in ${q.id}`);
      checkKatexField(`${q.id}.${k}`, v);
    }
    ansCounts[q.correct_option]++;
    diffCounts[q.difficulty]++;
    const key = `${q.subject}:${q.topic}`;
    topicCounts[key] = (topicCounts[key] || 0) + 1;
  }

  const mockIds = new Set();
  const linked = new Set();
  for (const m of MOCKS) {
    assert.match(m.id, UUID_RE, `Invalid mock UUID: ${m.id}`);
    assert.ok(!mockIds.has(m.id), `Duplicate mock ID: ${m.id}`);
    mockIds.add(m.id);
    assert.equal(m.questionIds.length, m.question_count);
    assert.equal(new Set(m.questionIds).size, m.question_count);
    for (const id of m.questionIds) {
      assert.ok(ids.has(id), `Mock ${m.id} references unknown question ${id}`);
      linked.add(id);
    }
  }
  assert.equal(linked.size, QUESTIONS.length, "Every question must belong to a mock");

  return { total: QUESTIONS.length, ansCounts, diffCounts, topicCounts };
}

function sqlLit(val) {
  return `'${String(val).replaceAll("'", "''")}'`;
}

function buildSql() {
  const lines = [
    "-- MentorLink (CSCA) — Day 6 Mock Content Seed (generated from scripts/seed-day6.mjs)",
    "-- Safe to re-run: deterministic UUIDs + ON CONFLICT DO NOTHING.",
    "-- Execute in Supabase SQL Editor after 001_initial_schema.sql (and after at least one owner/mentor profile exists).",
    "",
    "do $seed$",
    "declare",
    "  v_author_id uuid;",
    "begin",
    "  select id",
    "  into v_author_id",
    "  from public.profiles",
    "  where role in ('owner', 'mentor')",
    "  order by case role when 'owner' then 0 else 1 end, created_at asc",
    "  limit 1;",
    "",
    "  if v_author_id is null then",
    "    raise exception 'No owner or mentor profile found in public.profiles. Promote an account first.';",
    "  end if;",
    "",
    "  -- 1. Questions (58 total: 10 Demo + 48 Full Math)",
    "  insert into public.questions (id, subject, topic, difficulty, prompt_en, option_a, option_b, option_c, option_d, author_id, is_archived)",
    "  values",
  ];

  QUESTIONS.forEach((q, idx) => {
    const sep = idx === QUESTIONS.length - 1 ? "" : ",";
    lines.push(
      `    (${sqlLit(q.id)}::uuid, ${sqlLit(q.subject)}::public.subject_type, ${sqlLit(q.topic)}, ${sqlLit(q.difficulty)}::public.difficulty_type, ${sqlLit(q.prompt_en)}, ${sqlLit(q.option_a)}, ${sqlLit(q.option_b)}, ${sqlLit(q.option_c)}, ${sqlLit(q.option_d)}, v_author_id, false)${sep}`
    );
  });
  lines.push("  on conflict (id) do nothing;", "");

  lines.push(
    "  -- 2. Isolated answer keys & explanations",
    "  insert into public.question_answers (question_id, correct_option, explanation_en)",
    "  values"
  );
  QUESTIONS.forEach((q, idx) => {
    const sep = idx === QUESTIONS.length - 1 ? "" : ",";
    lines.push(`    (${sqlLit(q.id)}::uuid, ${sqlLit(q.correct_option)}, ${sqlLit(q.explanation_en)})${sep}`);
  });
  lines.push("  on conflict (question_id) do nothing;", "");

  lines.push(
    "  -- 3. Published mocks",
    "  insert into public.mocks (id, title, subject, duration_minutes, question_count, is_published, author_id)",
    "  values"
  );
  MOCKS.forEach((m, idx) => {
    const sep = idx === MOCKS.length - 1 ? "" : ",";
    lines.push(
      `    (${sqlLit(m.id)}::uuid, ${sqlLit(m.title)}, ${sqlLit(m.subject)}::public.subject_type, ${m.duration_minutes}, ${m.question_count}, ${m.is_published}, v_author_id)${sep}`
    );
  });
  lines.push("  on conflict (id) do nothing;", "");

  lines.push(
    "  -- 4. Mock-question ordering",
    "  insert into public.mock_questions (mock_id, question_id, position)",
    "  values"
  );
  const mqRows = [];
  for (const m of MOCKS) {
    m.questionIds.forEach((qidVal, idx) => {
      mqRows.push(`    (${sqlLit(m.id)}::uuid, ${sqlLit(qidVal)}::uuid, ${idx + 1})`);
    });
  }
  lines.push(mqRows.join(",\n"));
  lines.push("  on conflict do nothing;", "end $seed$;", "");

  return lines.join("\n");
}

function loadEnvLocal() {
  if (!fs.existsSync(ENV_PATH)) return;
  for (const raw of fs.readFileSync(ENV_PATH, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

async function seedSupabase() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment/.env.local");
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: profiles, error: profErr } = await supabase
    .from("profiles")
    .select("id, role, created_at")
    .in("role", ["owner", "mentor"])
    .order("created_at", { ascending: true });
  if (profErr) throw profErr;

  const author =
    profiles?.find((p) => p.role === "owner") ??
    profiles?.find((p) => p.role === "mentor");
  if (!author) {
    throw new Error("No owner or mentor profile found in public.profiles. Promote an account first.");
  }

  const qRows = QUESTIONS.map(({ correct_option: _c, explanation_en: _e, ...q }) => ({
    ...q,
    author_id: author.id,
    is_archived: false,
  }));
  const aRows = QUESTIONS.map((q) => ({
    question_id: q.id,
    correct_option: q.correct_option,
    explanation_en: q.explanation_en,
  }));
  const mRows = MOCKS.map(({ questionIds: _ids, ...m }) => ({
    ...m,
    author_id: author.id,
  }));
  const mqRows = MOCKS.flatMap((m) =>
    m.questionIds.map((question_id, idx) => ({
      mock_id: m.id,
      question_id,
      position: idx + 1,
    }))
  );

  for (const [table, rows, onConflict] of [
    ["questions", qRows, "id"],
    ["question_answers", aRows, "question_id"],
    ["mocks", mRows, "id"],
    ["mock_questions", mqRows, "mock_id,question_id"],
  ]) {
    const { error } = await supabase
      .from(table)
      .upsert(rows, { onConflict, ignoreDuplicates: true });
    if (error) throw new Error(`Failed seeding ${table}: ${error.message}`);
  }

  console.log(`Seeded Supabase as ${author.role} (${author.id}): ${qRows.length} questions, ${mRows.length} mocks.`);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const stats = validateDataset();

  if (args.has("--sql")) {
    fs.mkdirSync(path.dirname(SQL_OUT), { recursive: true });
    fs.writeFileSync(SQL_OUT, buildSql(), "utf8");
    console.log(`Wrote ${path.relative(ROOT, SQL_OUT)} (${stats.total} questions, ${MOCKS.length} mocks).`);
    console.log("Answers:", stats.ansCounts, "Difficulties:", stats.diffCounts);
    return;
  }

  if (args.has("--check")) {
    console.log(`OK: ${stats.total} questions, ${MOCKS.length} mocks, KaTeX valid.`);
    console.log("Answers:", stats.ansCounts, "Difficulties:", stats.diffCounts);
    console.log("Topics:", stats.topicCounts);
    return;
  }

  await seedSupabase();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
