-- MentorLink (CSCA) — Day 6 Mock Content Seed (generated from scripts/seed-day6.mjs)
-- Safe to re-run: deterministic UUIDs + ON CONFLICT DO NOTHING.
-- Execute in Supabase SQL Editor after 001_initial_schema.sql (and after at least one owner/mentor profile exists).

do $seed$
declare
  v_author_id uuid;
begin
  select id
  into v_author_id
  from public.profiles
  where role in ('owner', 'mentor')
  order by case role when 'owner' then 0 else 1 end, created_at asc
  limit 1;

  if v_author_id is null then
    raise exception 'No owner or mentor profile found in public.profiles. Promote an account first.';
  end if;

  -- 1. Questions (58 total: 10 Demo + 48 Full Math)
  insert into public.questions (id, subject, topic, difficulty, prompt_en, option_a, option_b, option_c, option_d, author_id, is_archived)
  values
    ('22222222-0006-4000-8000-000000000001'::uuid, 'math'::public.subject_type, 'Algebra', 'easy'::public.difficulty_type, 'If $3(2x - 4) = 2(x + 6)$, what is the value of $x$?', '$4$', '$6$', '$8$', '$12$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000002'::uuid, 'math'::public.subject_type, 'Quadratics', 'easy'::public.difficulty_type, 'What is the sum of the roots of the quadratic equation $2x^2 - 7x + 3 = 0$?', '$\frac{7}{2}$', '$-\frac{7}{2}$', '$\frac{3}{2}$', '$7$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000003'::uuid, 'math'::public.subject_type, 'Trigonometry', 'medium'::public.difficulty_type, 'If $\sin\theta = \frac{3}{5}$ and $\frac{\pi}{2} < \theta < \pi$, what is $\cos\theta$?', '$\frac{4}{5}$', '$\frac{3}{4}$', '$-\frac{3}{4}$', '$-\frac{4}{5}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000004'::uuid, 'math'::public.subject_type, 'Logarithms & Exponentials', 'medium'::public.difficulty_type, 'Solve for $x > 1$: $\log_2(x - 1) + \log_2(x + 1) = 3$.', '$\sqrt{7}$', '$2$', '$3$', '$4$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000005'::uuid, 'math'::public.subject_type, 'Calculus Basics', 'hard'::public.difficulty_type, 'Evaluate the definite integral $$\int_0^2 (3x^2 - 2x + 1)\,dx.$$', '$6$', '$8$', '$10$', '$12$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000006'::uuid, 'physics'::public.subject_type, 'Kinematics', 'easy'::public.difficulty_type, 'A car starts from rest and accelerates uniformly at $a = 2\,\text{m/s}^2$ for $t = 5\,\text{s}$. How far does it travel?', '$10\,\text{m}$', '$20\,\text{m}$', '$25\,\text{m}$', '$50\,\text{m}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000007'::uuid, 'physics'::public.subject_type, 'Newton''s Laws', 'easy'::public.difficulty_type, 'A $4\,\text{kg}$ block on a frictionless horizontal surface experiences a net horizontal force of $12\,\text{N}$. What is its acceleration?', '$0.33\,\text{m/s}^2$', '$4\,\text{m/s}^2$', '$48\,\text{m/s}^2$', '$3\,\text{m/s}^2$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000008'::uuid, 'physics'::public.subject_type, 'Work & Energy', 'medium'::public.difficulty_type, 'A $2\,\text{kg}$ ball is thrown vertically upward with speed $v = 10\,\text{m/s}$. Taking $g = 10\,\text{m/s}^2$ and neglecting air resistance, what maximum height does it reach?', '$2.5\,\text{m}$', '$5\,\text{m}$', '$10\,\text{m}$', '$20\,\text{m}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000009'::uuid, 'physics'::public.subject_type, 'Electric Circuits', 'medium'::public.difficulty_type, 'Two resistors of $6\,\Omega$ and $3\,\Omega$ are connected in parallel across a $12\,\text{V}$ battery. What total current is drawn from the battery?', '$6\,\text{A}$', '$1.33\,\text{A}$', '$3\,\text{A}$', '$4\,\text{A}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000010'::uuid, 'physics'::public.subject_type, 'Waves & Optics', 'hard'::public.difficulty_type, 'Light travels from glass ($n_1 = 1.5$) into air ($n_2 = 1.0$). What is the critical angle $\theta_c$ for total internal reflection?', '$\arcsin\left(\frac{1}{3}\right)$', '$\arcsin\left(\frac{2}{3}\right)$', '$\arccos\left(\frac{2}{3}\right)$', '$\arctan\left(\frac{2}{3}\right)$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000101'::uuid, 'math'::public.subject_type, 'Algebra', 'easy'::public.difficulty_type, 'Simplify the rational expression $\frac{x^2 - 9}{x^2 - 5x + 6}$ for $x \neq 2, 3$.', '$\frac{x + 3}{x - 2}$', '$\frac{x - 3}{x - 2}$', '$\frac{x + 3}{x + 2}$', '$\frac{x - 3}{x + 2}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000102'::uuid, 'math'::public.subject_type, 'Algebra', 'easy'::public.difficulty_type, 'If $x + \frac{1}{x} = 4$, what is the value of $x^2 + \frac{1}{x^2}$?', '$12$', '$14$', '$16$', '$18$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000103'::uuid, 'math'::public.subject_type, 'Algebra', 'medium'::public.difficulty_type, 'If $(x, y)$ satisfies $2x + y = 7$ and $x - 3y = -7$, what is $x + y$?', '$3$', '$4$', '$5$', '$6$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000104'::uuid, 'math'::public.subject_type, 'Algebra', 'hard'::public.difficulty_type, 'What is the remainder when $P(x) = x^3 - 2x^2 + 4x - 5$ is divided by $(x - 2)$?', '$-5$', '$-1$', '$1$', '$3$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000105'::uuid, 'math'::public.subject_type, 'Quadratics', 'easy'::public.difficulty_type, 'What is the discriminant of $3x^2 - 5x + 2 = 0$?', '$-1$', '$1$', '$25$', '$49$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000106'::uuid, 'math'::public.subject_type, 'Quadratics', 'medium'::public.difficulty_type, 'If $\alpha$ and $\beta$ are the roots of $x^2 - 6x + 4 = 0$, find $\alpha^2 + \beta^2$.', '$28$', '$32$', '$36$', '$40$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000107'::uuid, 'math'::public.subject_type, 'Quadratics', 'medium'::public.difficulty_type, 'What are the coordinates of the vertex of the parabola $f(x) = x^2 - 4x + 7$?', '$(-2, 19)$', '$(-2, 3)$', '$(2, 7)$', '$(2, 3)$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000108'::uuid, 'math'::public.subject_type, 'Quadratics', 'hard'::public.difficulty_type, 'For which value(s) of $k$ does $x^2 + kx + 9 = 0$ have exactly one real root?', '$k = 3$ or $k = -3$', '$k = 6$ only', '$k = 6$ or $k = -6$', '$k = 9$ or $k = -9$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000109'::uuid, 'math'::public.subject_type, 'Functions', 'easy'::public.difficulty_type, 'What is the domain of $f(x) = \frac{\sqrt{x - 2}}{x - 5}$?', '$(2, \infty)$', '$[2, \infty)$', '$(2, 5) \cup (5, \infty)$', '$[2, 5) \cup (5, \infty)$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000110'::uuid, 'math'::public.subject_type, 'Functions', 'easy'::public.difficulty_type, 'Given $f(x) = 2x + 3$, what is $f^{-1}(7)$?', '$1$', '$\frac{5}{2}$', '$2$', '$17$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000111'::uuid, 'math'::public.subject_type, 'Functions', 'medium'::public.difficulty_type, 'If $f(x) = x^2 - 1$ and $g(x) = 3x + 2$, evaluate $(f \circ g)(1)$.', '$24$', '$2$', '$5$', '$26$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000112'::uuid, 'math'::public.subject_type, 'Functions', 'medium'::public.difficulty_type, 'Which of the following functions is an odd function on $\mathbb{R}$?', '$f(x) = x^2 + 1$', '$f(x) = x^3 - 5x$', '$f(x) = x^3 + 2$', '$f(x) = |x|$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000113'::uuid, 'math'::public.subject_type, 'Trigonometry', 'easy'::public.difficulty_type, 'What is the exact value of $\sin\left(\frac{5\pi}{6}\right)$?', '$-\frac{1}{2}$', '$\frac{\sqrt{3}}{2}$', '$\frac{1}{2}$', '$-\frac{\sqrt{3}}{2}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000114'::uuid, 'math'::public.subject_type, 'Trigonometry', 'medium'::public.difficulty_type, 'What is the fundamental period of $y = 3\cos\left(2x - \frac{\pi}{4}\right)$?', '$\frac{\pi}{2}$', '$\pi$', '$2\pi$', '$4\pi$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000115'::uuid, 'math'::public.subject_type, 'Trigonometry', 'medium'::public.difficulty_type, 'Simplify $\frac{1 - \cos 2x}{\sin 2x}$ where $\sin 2x \neq 0$.', '$\tan x$', '$\cot x$', '$\sin x$', '$\cos x$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000116'::uuid, 'math'::public.subject_type, 'Trigonometry', 'hard'::public.difficulty_type, 'How many solutions does $\cos(2x) = \frac{1}{2}$ have on the interval $[0, 2\pi)$?', '$1$', '$2$', '$3$', '$4$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000117'::uuid, 'math'::public.subject_type, 'Logarithms & Exponentials', 'easy'::public.difficulty_type, 'Evaluate $\log_3(81) - \log_2\left(\frac{1}{8}\right)$.', '$7$', '$1$', '$-1$', '$12$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000118'::uuid, 'math'::public.subject_type, 'Logarithms & Exponentials', 'medium'::public.difficulty_type, 'Solve for $x$: $4^x = 8^{x - 1}$.', '$-3$', '$1$', '$2$', '$3$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000119'::uuid, 'math'::public.subject_type, 'Logarithms & Exponentials', 'medium'::public.difficulty_type, 'If $\ln a = 2$ and $\ln b = 5$, what is $\ln\left(\frac{a^3}{\sqrt{b}}\right)$?', '$\frac{1}{2}$', '$\frac{17}{2}$', '$\frac{7}{2}$', '$\frac{11}{2}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000120'::uuid, 'math'::public.subject_type, 'Logarithms & Exponentials', 'hard'::public.difficulty_type, 'Find all real solutions to $e^{2x} - 5e^x + 6 = 0$.', '$x = 2$ or $x = 3$', '$x = \ln 2$ or $x = \ln 3$', '$x = \ln 5$ or $x = \ln 6$', '$x = \ln 6$ only', v_author_id, false),
    ('22222222-0006-4000-8000-000000000121'::uuid, 'math'::public.subject_type, 'Sequences & Series', 'easy'::public.difficulty_type, 'In an arithmetic sequence with first term $a_1 = 5$ and common difference $d = 3$, what is $a_{10}$?', '$29$', '$32$', '$35$', '$38$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000122'::uuid, 'math'::public.subject_type, 'Sequences & Series', 'easy'::public.difficulty_type, 'What is the sum of the first $20$ positive integers, $1 + 2 + 3 + \dots + 20$?', '$190$', '$200$', '$220$', '$210$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000123'::uuid, 'math'::public.subject_type, 'Sequences & Series', 'medium'::public.difficulty_type, 'Evaluate the sum of the infinite geometric series $6 + 3 + \frac{3}{2} + \frac{3}{4} + \dots$.', '$9$', '$10$', '$12$', '$15$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000124'::uuid, 'math'::public.subject_type, 'Sequences & Series', 'hard'::public.difficulty_type, 'In a real geometric progression, $a_2 = 6$ and $a_5 = 48$. What is the first term $a_1$?', '$3$', '$2$', '$4$', '$1.5$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000125'::uuid, 'math'::public.subject_type, 'Coordinate Geometry', 'easy'::public.difficulty_type, 'What is the distance between points $A(-1, 2)$ and $B(5, 10)$?', '$8$', '$9$', '$10$', '$12$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000126'::uuid, 'math'::public.subject_type, 'Coordinate Geometry', 'medium'::public.difficulty_type, 'Find the equation of the line passing through $(1, 4)$ and perpendicular to $y = -\frac{1}{2}x + 3$.', '$y = 2x + 2$', '$y = 2x + 6$', '$y = -\frac{1}{2}x + \frac{9}{2}$', '$y = -2x + 6$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000127'::uuid, 'math'::public.subject_type, 'Coordinate Geometry', 'medium'::public.difficulty_type, 'What are the center and radius of the circle $x^2 + y^2 - 6x + 4y - 3 = 0$?', 'Center $(-3, 2)$, $r = 4$', 'Center $(3, -2)$, $r = 4$', 'Center $(3, -2)$, $r = 16$', 'Center $(-3, 2)$, $r = \sqrt{10}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000128'::uuid, 'math'::public.subject_type, 'Coordinate Geometry', 'hard'::public.difficulty_type, 'What is the perpendicular distance from the point $(3, 4)$ to the line $3x - 4y + 5 = 0$?', '$\frac{1}{5}$', '$1$', '$2$', '$\frac{2}{5}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000129'::uuid, 'math'::public.subject_type, 'Vectors', 'easy'::public.difficulty_type, 'Given $\vec{u} = (2, -3)$ and $\vec{v} = (4, 1)$, compute the dot product $\vec{u} \cdot \vec{v}$.', '$-5$', '$11$', '$3$', '$5$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000130'::uuid, 'math'::public.subject_type, 'Vectors', 'easy'::public.difficulty_type, 'What is the magnitude of the 3D vector $\vec{a} = (3, -4, 12)$?', '$13$', '$11$', '$15$', '$19$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000131'::uuid, 'math'::public.subject_type, 'Vectors', 'medium'::public.difficulty_type, 'For what value of $k$ are the vectors $\vec{u} = (k, 2)$ and $\vec{v} = (3, -6)$ perpendicular?', '$-4$', '$2$', '$4$', '$6$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000132'::uuid, 'math'::public.subject_type, 'Vectors', 'medium'::public.difficulty_type, 'What is the angle between $\vec{u} = (1, 0)$ and $\vec{v} = (1, \sqrt{3})$?', '$30^\circ$', '$60^\circ$', '$45^\circ$', '$120^\circ$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000133'::uuid, 'math'::public.subject_type, 'Calculus Basics', 'easy'::public.difficulty_type, 'Evaluate $$\lim_{x \to 3} \frac{x^2 - 9}{x - 3}.$$', '$6$', '$0$', '$3$', 'Does not exist', v_author_id, false),
    ('22222222-0006-4000-8000-000000000134'::uuid, 'math'::public.subject_type, 'Calculus Basics', 'medium'::public.difficulty_type, 'If $f(x) = x^3 e^x$, what is $f''(1)$?', '$3e$', '$4e$', '$2e$', '$e$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000135'::uuid, 'math'::public.subject_type, 'Calculus Basics', 'medium'::public.difficulty_type, 'What is the slope of the tangent line to $y = \ln(2x + 1)$ at $x = 0$?', '$0$', '$\frac{1}{2}$', '$1$', '$2$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000136'::uuid, 'math'::public.subject_type, 'Calculus Basics', 'hard'::public.difficulty_type, 'What is the local minimum value of $f(x) = x^3 - 3x + 2$?', '$-2$', '$1$', '$0$', '$4$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000137'::uuid, 'math'::public.subject_type, 'Probability & Combinatorics', 'easy'::public.difficulty_type, 'In how many ways can a committee of $3$ students be selected from $7$ students?', '$21$', '$35$', '$42$', '$210$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000138'::uuid, 'math'::public.subject_type, 'Probability & Combinatorics', 'medium'::public.difficulty_type, 'Two fair six-sided dice are rolled. What is the probability that the sum of the numbers is $7$?', '$\frac{1}{12}$', '$\frac{1}{9}$', '$\frac{1}{6}$', '$\frac{7}{36}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000139'::uuid, 'math'::public.subject_type, 'Probability & Combinatorics', 'medium'::public.difficulty_type, 'A bag contains $4$ red and $6$ blue balls. Two balls are drawn without replacement. What is the probability that both are red?', '$\frac{4}{25}$', '$\frac{1}{5}$', '$\frac{1}{6}$', '$\frac{2}{15}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000140'::uuid, 'math'::public.subject_type, 'Probability & Combinatorics', 'hard'::public.difficulty_type, 'What is the coefficient of $x^3$ in the binomial expansion of $(2x - 1)^5$?', '$80$', '$-80$', '$40$', '$-40$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000141'::uuid, 'math'::public.subject_type, 'Inequalities', 'easy'::public.difficulty_type, 'Solve the inequality $|2x - 3| < 5$.', '$(-4, 1)$', '$(-1, 1)$', '$(-1, 4)$', '$(-4, 4)$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000142'::uuid, 'math'::public.subject_type, 'Inequalities', 'medium'::public.difficulty_type, 'What is the solution set of $x^2 - 2x - 8 \le 0$?', '$[-4, 2]$', '$(-2, 4)$', '$(-\infty, -2] \cup [4, \infty)$', '$[-2, 4]$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000143'::uuid, 'math'::public.subject_type, 'Inequalities', 'medium'::public.difficulty_type, 'For $x > 0$, what is the minimum possible value of $x + \frac{9}{x}$?', '$3$', '$6$', '$9$', '$10$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000144'::uuid, 'math'::public.subject_type, 'Inequalities', 'hard'::public.difficulty_type, 'Solve the rational inequality $\frac{x - 1}{x + 2} \ge 0$.', '$(-\infty, -2) \cup [1, \infty)$', '$(-\infty, -2] \cup [1, \infty)$', '$(-2, 1]$', '$[-2, 1]$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000145'::uuid, 'math'::public.subject_type, 'Complex Numbers', 'easy'::public.difficulty_type, 'Simplify $(2 + 3i)(1 - 2i)$, where $i^2 = -1$.', '$2 - i$', '$-4 - i$', '$8 + i$', '$8 - i$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000146'::uuid, 'math'::public.subject_type, 'Complex Numbers', 'medium'::public.difficulty_type, 'What is the modulus $|z|$ of $z = \frac{3 + 4i}{1 - i}$?', '$\frac{5\sqrt{2}}{2}$', '$\frac{5}{2}$', '$5\sqrt{2}$', '$\sqrt{5}$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000147'::uuid, 'math'::public.subject_type, 'Complex Numbers', 'medium'::public.difficulty_type, 'What is the value of $i^{2026}$, where $i^2 = -1$?', '$1$', '$-1$', '$i$', '$-i$', v_author_id, false),
    ('22222222-0006-4000-8000-000000000148'::uuid, 'math'::public.subject_type, 'Complex Numbers', 'hard'::public.difficulty_type, 'Evaluate $(1 + i)^4$, where $i^2 = -1$.', '$4$', '$4i$', '$-4$', '$-4i$', v_author_id, false)
  on conflict (id) do nothing;

  -- 2. Isolated answer keys & explanations
  insert into public.question_answers (question_id, correct_option, explanation_en)
  values
    ('22222222-0006-4000-8000-000000000001'::uuid, 'B', 'Expand both sides: $6x - 12 = 2x + 12$. Subtract $2x$ and add $12$: $$4x = 24 \implies x = 6.$$'),
    ('22222222-0006-4000-8000-000000000002'::uuid, 'A', 'By Vieta''s formulas, for $ax^2 + bx + c = 0$, the sum of the roots is $$r_1 + r_2 = -\frac{b}{a} = -\frac{-7}{2} = \frac{7}{2}.$$'),
    ('22222222-0006-4000-8000-000000000003'::uuid, 'D', 'In Quadrant II, $\cos\theta < 0$. Using $\sin^2\theta + \cos^2\theta = 1$: $$\cos\theta = -\sqrt{1 - \left(\frac{3}{5}\right)^2} = -\sqrt{\frac{16}{25}} = -\frac{4}{5}.$$'),
    ('22222222-0006-4000-8000-000000000004'::uuid, 'C', 'Combine the logarithms: $\log_2((x - 1)(x + 1)) = 3$, so $$x^2 - 1 = 2^3 = 8 \implies x^2 = 9.$$ Since $x > 1$, $x = 3$.'),
    ('22222222-0006-4000-8000-000000000005'::uuid, 'A', 'Find the antiderivative $F(x) = x^3 - x^2 + x$. Then $$F(2) - F(0) = (8 - 4 + 2) - 0 = 6.$$'),
    ('22222222-0006-4000-8000-000000000006'::uuid, 'C', 'With initial velocity $v_0 = 0$, the displacement is $$s = v_0 t + \frac{1}{2}at^2 = \frac{1}{2}(2)(5^2) = 25\,\text{m}.$$'),
    ('22222222-0006-4000-8000-000000000007'::uuid, 'D', 'By Newton''s second law $F_{\text{net}} = ma$: $$a = \frac{F_{\text{net}}}{m} = \frac{12}{4} = 3\,\text{m/s}^2.$$'),
    ('22222222-0006-4000-8000-000000000008'::uuid, 'B', 'By conservation of mechanical energy, $\frac{1}{2}mv^2 = mgh$, so $$h = \frac{v^2}{2g} = \frac{100}{20} = 5\,\text{m}.$$'),
    ('22222222-0006-4000-8000-000000000009'::uuid, 'A', 'The equivalent resistance is $R_{\text{eq}} = \frac{6 \cdot 3}{6 + 3} = 2\,\Omega$. By Ohm''s law, $$I = \frac{V}{R_{\text{eq}}} = \frac{12}{2} = 6\,\text{A}.$$'),
    ('22222222-0006-4000-8000-000000000010'::uuid, 'B', 'By Snell''s law at the critical angle ($\theta_2 = 90^\circ$): $$\sin\theta_c = \frac{n_2}{n_1} = \frac{1.0}{1.5} = \frac{2}{3} \implies \theta_c = \arcsin\left(\frac{2}{3}\right).$$'),
    ('22222222-0006-4000-8000-000000000101'::uuid, 'A', 'Factor numerator and denominator: $$\frac{(x - 3)(x + 3)}{(x - 2)(x - 3)} = \frac{x + 3}{x - 2} \quad (x \neq 2, 3).$$'),
    ('22222222-0006-4000-8000-000000000102'::uuid, 'B', 'Square both sides: $\left(x + \frac{1}{x}\right)^2 = x^2 + 2 + \frac{1}{x^2} = 16$, hence $$x^2 + \frac{1}{x^2} = 16 - 2 = 14.$$'),
    ('22222222-0006-4000-8000-000000000103'::uuid, 'C', 'From the first equation, $y = 7 - 2x$. Substitute into the second: $x - 3(7 - 2x) = -7 \implies 7x = 14 \implies x = 2$. Then $y = 3$, so $x + y = 5$.'),
    ('22222222-0006-4000-8000-000000000104'::uuid, 'D', 'By the Remainder Theorem, the remainder is $$P(2) = 2^3 - 2(2^2) + 4(2) - 5 = 8 - 8 + 8 - 5 = 3.$$'),
    ('22222222-0006-4000-8000-000000000105'::uuid, 'B', 'Compute $\Delta = b^2 - 4ac = (-5)^2 - 4(3)(2) = 25 - 24 = 1$.'),
    ('22222222-0006-4000-8000-000000000106'::uuid, 'A', 'By Vieta''s formulas, $\alpha + \beta = 6$ and $\alpha\beta = 4$. Thus $$\alpha^2 + \beta^2 = (\alpha + \beta)^2 - 2\alpha\beta = 36 - 8 = 28.$$'),
    ('22222222-0006-4000-8000-000000000107'::uuid, 'D', 'Complete the square: $$f(x) = (x - 2)^2 - 4 + 7 = (x - 2)^2 + 3.$$ The vertex is $(2, 3)$.'),
    ('22222222-0006-4000-8000-000000000108'::uuid, 'C', 'Exactly one real root requires $\Delta = 0$: $$k^2 - 4(1)(9) = 0 \implies k^2 = 36 \implies k = \pm 6.$$'),
    ('22222222-0006-4000-8000-000000000109'::uuid, 'D', 'We need $x - 2 \ge 0$ (so $x \ge 2$) and $x - 5 \neq 0$ (so $x \neq 5$). Thus the domain is $[2, 5) \cup (5, \infty)$.'),
    ('22222222-0006-4000-8000-000000000110'::uuid, 'C', 'We want $x$ such that $f(x) = 7$: $$2x + 3 = 7 \implies 2x = 4 \implies x = 2.$$'),
    ('22222222-0006-4000-8000-000000000111'::uuid, 'A', 'First compute $g(1) = 3(1) + 2 = 5$. Then $$f(g(1)) = f(5) = 5^2 - 1 = 24.$$'),
    ('22222222-0006-4000-8000-000000000112'::uuid, 'B', 'A function is odd if $f(-x) = -f(x)$. For $f(x) = x^3 - 5x$, $$f(-x) = (-x)^3 - 5(-x) = -(x^3 - 5x) = -f(x).$$'),
    ('22222222-0006-4000-8000-000000000113'::uuid, 'C', 'Since $\frac{5\pi}{6} = \pi - \frac{\pi}{6}$ is in Quadrant II, $$\sin\left(\frac{5\pi}{6}\right) = \sin\left(\frac{\pi}{6}\right) = \frac{1}{2}.$$'),
    ('22222222-0006-4000-8000-000000000114'::uuid, 'B', 'For $y = A\cos(Bx + C)$, the period is $$T = \frac{2\pi}{|B|} = \frac{2\pi}{2} = \pi.$$'),
    ('22222222-0006-4000-8000-000000000115'::uuid, 'A', 'Use the double-angle identities $1 - \cos 2x = 2\sin^2 x$ and $\sin 2x = 2\sin x\cos x$: $$\frac{2\sin^2 x}{2\sin x\cos x} = \frac{\sin x}{\cos x} = \tan x.$$'),
    ('22222222-0006-4000-8000-000000000116'::uuid, 'D', 'As $x \in [0, 2\pi)$, $2x \in [0, 4\pi)$. Thus $2x \in \left\{\frac{\pi}{3}, \frac{5\pi}{3}, \frac{7\pi}{3}, \frac{11\pi}{3}\right\}$, giving $4$ distinct solutions for $x$.'),
    ('22222222-0006-4000-8000-000000000117'::uuid, 'A', 'Since $3^4 = 81$ and $2^{-3} = \frac{1}{8}$, we have $$4 - (-3) = 7.$$'),
    ('22222222-0006-4000-8000-000000000118'::uuid, 'D', 'Rewrite with base $2$: $2^{2x} = 2^{3(x - 1)}$. Equating exponents gives $$2x = 3x - 3 \implies x = 3.$$'),
    ('22222222-0006-4000-8000-000000000119'::uuid, 'C', 'Apply log laws: $$\ln\left(\frac{a^3}{b^{1/2}}\right) = 3\ln a - \frac{1}{2}\ln b = 3(2) - \frac{5}{2} = 6 - 2.5 = \frac{7}{2}.$$'),
    ('22222222-0006-4000-8000-000000000120'::uuid, 'B', 'Let $u = e^x > 0$. Then $u^2 - 5u + 6 = (u - 2)(u - 3) = 0$, so $e^x = 2$ or $e^x = 3$, giving $x = \ln 2$ or $x = \ln 3$.'),
    ('22222222-0006-4000-8000-000000000121'::uuid, 'B', 'Use $a_n = a_1 + (n - 1)d$: $$a_{10} = 5 + 9(3) = 5 + 27 = 32.$$'),
    ('22222222-0006-4000-8000-000000000122'::uuid, 'D', 'By the arithmetic sum formula: $$S_{20} = \frac{20(20 + 1)}{2} = 10 \times 21 = 210.$$'),
    ('22222222-0006-4000-8000-000000000123'::uuid, 'C', 'Here $a_1 = 6$ and $r = \frac{1}{2}$ with $|r| < 1$, so $$S_\infty = \frac{a_1}{1 - r} = \frac{6}{1 - 1/2} = 12.$$'),
    ('22222222-0006-4000-8000-000000000124'::uuid, 'A', 'Divide: $\frac{a_5}{a_2} = r^3 = \frac{48}{6} = 8$, so $r = 2$. Then $$a_1 = \frac{a_2}{r} = \frac{6}{2} = 3.$$'),
    ('22222222-0006-4000-8000-000000000125'::uuid, 'C', 'Apply the distance formula: $$AB = \sqrt{(5 - (-1))^2 + (10 - 2)^2} = \sqrt{6^2 + 8^2} = \sqrt{100} = 10.$$'),
    ('22222222-0006-4000-8000-000000000126'::uuid, 'A', 'The perpendicular slope is $m = 2$. Using point-slope form: $$y - 4 = 2(x - 1) \implies y = 2x + 2.$$'),
    ('22222222-0006-4000-8000-000000000127'::uuid, 'B', 'Complete the square: $$(x - 3)^2 + (y + 2)^2 = 3 + 9 + 4 = 16.$$ The center is $(3, -2)$ and radius is $r = 4$.'),
    ('22222222-0006-4000-8000-000000000128'::uuid, 'D', 'Use the point-to-line distance formula: $$d = \frac{|3(3) - 4(4) + 5|}{\sqrt{3^2 + (-4)^2}} = \frac{|9 - 16 + 5|}{5} = \frac{2}{5}.$$'),
    ('22222222-0006-4000-8000-000000000129'::uuid, 'D', 'Multiply corresponding components and add: $$\vec{u} \cdot \vec{v} = (2)(4) + (-3)(1) = 8 - 3 = 5.$$'),
    ('22222222-0006-4000-8000-000000000130'::uuid, 'A', 'Compute the Euclidean norm: $$|\vec{a}| = \sqrt{3^2 + (-4)^2 + 12^2} = \sqrt{9 + 16 + 144} = \sqrt{169} = 13.$$'),
    ('22222222-0006-4000-8000-000000000131'::uuid, 'C', 'Perpendicular vectors have dot product $0$: $$3k + 2(-6) = 0 \implies 3k = 12 \implies k = 4.$$'),
    ('22222222-0006-4000-8000-000000000132'::uuid, 'B', 'Using $\cos\theta = \frac{\vec{u} \cdot \vec{v}}{|\vec{u}||\vec{v}|}$: $$\cos\theta = \frac{1}{1 \cdot \sqrt{1 + 3}} = \frac{1}{2} \implies \theta = 60^\circ.$$'),
    ('22222222-0006-4000-8000-000000000133'::uuid, 'A', 'Factor the numerator and cancel $(x - 3)$ for $x \neq 3$: $$\lim_{x \to 3} (x + 3) = 6.$$'),
    ('22222222-0006-4000-8000-000000000134'::uuid, 'B', 'By the product rule, $f''(x) = 3x^2 e^x + x^3 e^x = (3x^2 + x^3)e^x$. Thus $$f''(1) = (3 + 1)e = 4e.$$'),
    ('22222222-0006-4000-8000-000000000135'::uuid, 'D', 'Differentiate using the chain rule: $y'' = \frac{2}{2x + 1}$. Evaluating at $x = 0$ gives $y''(0) = 2$.'),
    ('22222222-0006-4000-8000-000000000136'::uuid, 'C', 'Set $f''(x) = 3x^2 - 3 = 0 \implies x = \pm 1$. Since $f''''(x) = 6x$ and $f''''(1) = 6 > 0$, the local minimum occurs at $x = 1$, where $f(1) = 1 - 3 + 2 = 0$.'),
    ('22222222-0006-4000-8000-000000000137'::uuid, 'B', 'Order does not matter, so use combinations: $$\binom{7}{3} = \frac{7 \times 6 \times 5}{3 \times 2 \times 1} = 35.$$'),
    ('22222222-0006-4000-8000-000000000138'::uuid, 'C', 'There are $6$ favorable outcomes: $(1,6),(2,5),(3,4),(4,3),(5,2),(6,1)$ out of $36$ equally likely outcomes, giving $\frac{6}{36} = \frac{1}{6}$.'),
    ('22222222-0006-4000-8000-000000000139'::uuid, 'D', 'Multiply conditional probabilities: $$P(\text{both red}) = \frac{4}{10} \cdot \frac{3}{9} = \frac{12}{90} = \frac{2}{15}.$$'),
    ('22222222-0006-4000-8000-000000000140'::uuid, 'A', 'The $x^3$ term is $$\binom{5}{3}(2x)^3(-1)^2 = 10 \cdot 8x^3 \cdot 1 = 80x^3,$$ so the coefficient is $80$.'),
    ('22222222-0006-4000-8000-000000000141'::uuid, 'C', 'Rewrite as $-5 < 2x - 3 < 5$. Add $3$: $-2 < 2x < 8$. Divide by $2$: $-1 < x < 4$, i.e., $(-1, 4)$.'),
    ('22222222-0006-4000-8000-000000000142'::uuid, 'D', 'Factor: $(x - 4)(x + 2) \le 0$. Since the parabola opens upward, it is non-positive between its roots: $x \in [-2, 4]$.'),
    ('22222222-0006-4000-8000-000000000143'::uuid, 'B', 'By the AM-GM inequality, $$x + \frac{9}{x} \ge 2\sqrt{x \cdot \frac{9}{x}} = 2\sqrt{9} = 6,$$ with equality at $x = 3$.'),
    ('22222222-0006-4000-8000-000000000144'::uuid, 'A', 'Critical points are $x = -2$ (excluded since denominator is $0$) and $x = 1$ (included). Testing signs on intervals gives $(-\infty, -2) \cup [1, \infty)$.'),
    ('22222222-0006-4000-8000-000000000145'::uuid, 'D', 'Expand: $2 - 4i + 3i - 6i^2 = 2 - i - 6(-1) = 8 - i$.'),
    ('22222222-0006-4000-8000-000000000146'::uuid, 'A', 'Use $|z_1/z_2| = |z_1|/|z_2|$: $$|z| = \frac{\sqrt{3^2 + 4^2}}{\sqrt{1^2 + (-1)^2}} = \frac{5}{\sqrt{2}} = \frac{5\sqrt{2}}{2}.$$'),
    ('22222222-0006-4000-8000-000000000147'::uuid, 'B', 'Since powers of $i$ repeat every $4$ and $2026 = 4(506) + 2$, we have $$i^{2026} = i^2 = -1.$$'),
    ('22222222-0006-4000-8000-000000000148'::uuid, 'C', 'First square: $(1 + i)^2 = 1 + 2i + i^2 = 2i$. Square again: $$(1 + i)^4 = (2i)^2 = 4i^2 = -4.$$')
  on conflict (question_id) do nothing;

  -- 3. Published mocks
  insert into public.mocks (id, title, subject, duration_minutes, question_count, is_published, author_id)
  values
    ('11111111-0006-4000-8000-000000000001'::uuid, 'CSCA Demo Mock — Math & Physics (10Q)', 'math'::public.subject_type, 15, 10, true, v_author_id),
    ('11111111-0006-4000-8000-000000000002'::uuid, 'CSCA Math Full Mock #1 (48Q)', 'math'::public.subject_type, 60, 48, true, v_author_id)
  on conflict (id) do nothing;

  -- 4. Mock-question ordering
  insert into public.mock_questions (mock_id, question_id, position)
  values
    ('11111111-0006-4000-8000-000000000001'::uuid, '22222222-0006-4000-8000-000000000001'::uuid, 1),
    ('11111111-0006-4000-8000-000000000001'::uuid, '22222222-0006-4000-8000-000000000002'::uuid, 2),
    ('11111111-0006-4000-8000-000000000001'::uuid, '22222222-0006-4000-8000-000000000003'::uuid, 3),
    ('11111111-0006-4000-8000-000000000001'::uuid, '22222222-0006-4000-8000-000000000004'::uuid, 4),
    ('11111111-0006-4000-8000-000000000001'::uuid, '22222222-0006-4000-8000-000000000005'::uuid, 5),
    ('11111111-0006-4000-8000-000000000001'::uuid, '22222222-0006-4000-8000-000000000006'::uuid, 6),
    ('11111111-0006-4000-8000-000000000001'::uuid, '22222222-0006-4000-8000-000000000007'::uuid, 7),
    ('11111111-0006-4000-8000-000000000001'::uuid, '22222222-0006-4000-8000-000000000008'::uuid, 8),
    ('11111111-0006-4000-8000-000000000001'::uuid, '22222222-0006-4000-8000-000000000009'::uuid, 9),
    ('11111111-0006-4000-8000-000000000001'::uuid, '22222222-0006-4000-8000-000000000010'::uuid, 10),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000101'::uuid, 1),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000102'::uuid, 2),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000103'::uuid, 3),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000104'::uuid, 4),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000105'::uuid, 5),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000106'::uuid, 6),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000107'::uuid, 7),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000108'::uuid, 8),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000109'::uuid, 9),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000110'::uuid, 10),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000111'::uuid, 11),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000112'::uuid, 12),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000113'::uuid, 13),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000114'::uuid, 14),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000115'::uuid, 15),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000116'::uuid, 16),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000117'::uuid, 17),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000118'::uuid, 18),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000119'::uuid, 19),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000120'::uuid, 20),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000121'::uuid, 21),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000122'::uuid, 22),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000123'::uuid, 23),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000124'::uuid, 24),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000125'::uuid, 25),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000126'::uuid, 26),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000127'::uuid, 27),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000128'::uuid, 28),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000129'::uuid, 29),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000130'::uuid, 30),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000131'::uuid, 31),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000132'::uuid, 32),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000133'::uuid, 33),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000134'::uuid, 34),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000135'::uuid, 35),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000136'::uuid, 36),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000137'::uuid, 37),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000138'::uuid, 38),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000139'::uuid, 39),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000140'::uuid, 40),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000141'::uuid, 41),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000142'::uuid, 42),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000143'::uuid, 43),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000144'::uuid, 44),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000145'::uuid, 45),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000146'::uuid, 46),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000147'::uuid, 47),
    ('11111111-0006-4000-8000-000000000002'::uuid, '22222222-0006-4000-8000-000000000148'::uuid, 48)
  on conflict do nothing;
end $seed$;
