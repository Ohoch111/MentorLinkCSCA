# MentorLink (подготовка к CSCA) — Техническое задание v1.1 (MVP)

**Версия:** 1.1 (по итогам интерактивного разбора)  
**Дата:** 22 декабря 2026  
**Стек:** Next.js (App Router) + Supabase (Free Tier, PostgreSQL + Auth + Storage) + Vercel (Hobby)  
**Язык интерфейса:** русский (все строки вынесены в единый словарь `src/lib/i18n/ru.ts` для будущего добавления EN)  
**Язык контента (задачи, варианты, разборы):** английский  

---

## 1. Цель и рамки MVP

**Цель:** дать ученикам платформу для прохождения пробных экзаменов CSCA по математике и физике в формате, максимально близком к реальному экзамену, с автоматической проверкой, анализом ошибок и прогрессом по темам. Менторы наполняют базу задач и отслеживают результаты своих групп.

### Формат экзамена (CSCA)
- **Предметы:** Mathematics (`math`), Physics (`physics`).
- **Формат вопроса:** один правильный ответ из 4 вариантов (`A / B / C / D`). Числового ввода и множественного выбора в v1 нет.
- **Пробный вариант:** фиксированный набор из **48 задач** (`Math Mock #1`, `Physics Mock #1`), собираемый вручную. Связь `mock_questions` (многие-ко-многим), чтобы в будущем те же задачи использовались в тренировке по темам.
- **Таймер:** **60 минут** на весь вариант, серверный (`started_at`, `expires_at`), без паузы.
- **Шкала оценивания:** линейная `round(verные / total * 100)` (для стандартного пробника `total = 48`) с обязательной подписью в UI **«примерный балл»**.
- **Контент задач:** английский язык, формулы через **LaTeX** (KaTeX) в условии, вариантах ответов и разборе; графики/чертежи — изображения (в условии и разборе).

### Вне скоупа v1.1
- Уроки, расписание, домашние задания.
- Уведомления (email/push/Telegram).
- Оплата и тарифы.
- Режим тренировки по темам без таймера *(схема БД уже готова под него)*.
- Автогенерация случайных пробников.
- Импорт задач пачкой (CSV/JSON) *(добавление в v1 идёт через форму по одной задаче)*.
- Обязательное подтверждение почты и восстановление пароля через кастомный SMTP *(подключается на следующем этапе)*.

---

## 2. Роли и права доступа (RBAC)

Роль хранится в таблице `profiles.role` (`student` | `mentor` | `owner`).
- При регистрации нового пользователя триггер БД всегда присваивает роль **`student`**.
- Аккаунт **`owner`** создаётся **вручную в БД** (SQL-запросом после первого входа).
- Роль **`mentor`** назначается и снимается только владельцем через панель владельца.

### Матрица прав доступа

| Действие | `student` | `mentor` | `owner` |
|---|---|---|---|
| Вход: Google OAuth (основной) / Email+пароль (запасной) | Да | Да | Да |
| Вступить в группу по инвайт-коду | Да (только роль `student`) | — | — |
| Просматривать и решать опубликованные пробники | Да | Да (превью) | Да |
| Видеть `correct_option` и `explanation` **во время** попытки | **Нет** | Свои/просмотр | Да |
| Видеть `correct_option` и `explanation` **после сдачи** попытки | Да (только для своих сданных попыток) | Да | Да |
| Перепроходить пробник повторно | Да (все попытки сохраняются) | — | — |
| Смотреть свой прогресс, историю и страницу ошибок | Да | — | — |
| Создавать задачи (форма с предпросмотром LaTeX и картинками) | Нет | Да | Да |
| Редактировать / удалять **свои** задачи | Нет | Да | Да |
| Просматривать и дублировать **чужие** задачи | Нет | Да | Да |
| Редактировать / удалять **чужие** задачи | Нет | Нет | Да |
| Создавать и редактировать пробники (наборы из 48 задач) | Нет | Да | Да |
| Создавать группы, назначать менторов | Нет | Нет | Да |
| Генерировать и отзывать инвайт-коды групп | Нет | Нет *(или просмотр своей — опц.)* | Да |
| Переносить ученика в другую группу | Нет | Нет | Да |
| Смотреть результаты учеников | Только свои | **Только своих групп** | **Всех** |
| Назначать / снимать роль `mentor` | Нет | Нет | Да |

### Правила групп и инвайт-кодов
- Владелец создаёт группу (например, `CSCA-Spring-A`) и привязывает к ней одного или нескольких менторов.
- У каждой группы могут быть короткие инвайт-коды (`invite_codes`), например `MATH-7K2P`.
- Код привязан к конкретной группе, может иметь флаг `is_active = false` (отзыв кода) и опционально `expires_at` / `max_uses`.
- Ввод кода **всегда** присваивает пользователю членство в группе как ученику (`student`) и не может повысить роль.
- Владелец может вручную перевести ученика в другую группу.

---

## 3. Схема базы данных (Supabase / PostgreSQL)

Ключевой принцип безопасности: **правильные ответы и разборы вынесены в отдельную таблицу `question_answers`**, к которой у учеников нет прямого `SELECT` ни в каком состоянии. Выдача разбора происходит строго через серверную функцию после `status = 'submitted'`.

### 3.1. Таблицы

```sql
-- 1. Профили пользователей (расширение auth.users)
create type user_role as enum ('student', 'mentor', 'owner');
create type subject_type as enum ('math', 'physics');
create type difficulty_type as enum ('easy', 'medium', 'hard');
create type attempt_status as enum ('in_progress', 'submitted', 'expired');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  role user_role not null default 'student',
  created_at timestamptz not null default now()
);

-- 2. Группы
create table groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- 3. Участники групп (ученики и менторы)
-- Для ученика в MVP предполагается 1 активная группа (при переносе обновляем/архивируем).
create table group_members (
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  member_role user_role not null check (member_role in ('student', 'mentor')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index idx_group_members_user on group_members(user_id);

-- 4. Инвайт-коды групп
create table group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  code text not null unique,
  is_active boolean not null default true,
  max_uses int,
  used_count int not null default 0,
  expires_at timestamptz,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- 5. Банк задач (публичная часть — БЕЗ правильного ответа и разбора)
create table questions (
  id uuid primary key default gen_random_uuid(),
  subject subject_type not null,
  topic text not null,
  difficulty difficulty_type not null default 'medium',
  prompt_en text not null,             -- текст + LaTeX
  image_url text,                      -- график/чертеж (Supabase Storage)
  option_a text not null,              -- текст + LaTeX
  option_b text not null,
  option_c text not null,
  option_d text not null,
  author_id uuid not null references profiles(id),
  source_question_id uuid references questions(id) on delete set null, -- если дубликат
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_questions_subject_topic on questions(subject, topic);
create index idx_questions_author on questions(author_id);

-- 6. Секретная часть задач (правильный ответ + разбор)
create table question_answers (
  question_id uuid primary key references questions(id) on delete cascade,
  correct_option char(1) not null check (correct_option in ('A', 'B', 'C', 'D')),
  explanation_en text not null default '',
  explanation_image_url text,
  updated_at timestamptz not null default now()
);

-- 7. Пробные варианты (mocks)
create table mocks (
  id uuid primary key default gen_random_uuid(),
  title text not null,                 -- например, "Math Mock #1"
  subject subject_type not null,
  duration_minutes int not null default 60,
  question_count int not null default 48,
  is_published boolean not null default false,
  author_id uuid not null references profiles(id),
  created_at timestamptz not null default now()
);

-- 8. Состав пробника (многие-ко-многим — задел под режим тренировки)
create table mock_questions (
  mock_id uuid not null references mocks(id) on delete cascade,
  question_id uuid not null references questions(id) on delete restrict,
  position int not null,
  primary key (mock_id, question_id),
  unique (mock_id, position)
);

-- 9. Попытки прохождения
create table attempts (
  id uuid primary key default gen_random_uuid(),
  mock_id uuid not null references mocks(id) on delete restrict,
  user_id uuid not null references profiles(id) on delete cascade,
  status attempt_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  time_spent_sec int,
  total_questions int not null,
  correct_count int,
  score int,                           -- round(correct_count / total_questions * 100)
  created_at timestamptz not null default now()
);
create index idx_attempts_user_mock on attempts(user_id, mock_id, started_at desc);
create index idx_attempts_status_expires on attempts(status, expires_at) where status = 'in_progress';

-- 10. Ответы внутри попытки (иммутабельный снимок после сдачи)
create table attempt_answers (
  attempt_id uuid not null references attempts(id) on delete cascade,
  question_id uuid not null references questions(id) on delete restrict,
  selected_option char(1) check (selected_option in ('A', 'B', 'C', 'D')),
  -- Заполняются ТОЛЬКО в момент завершения попытки (снимок на момент сдачи):
  is_correct boolean,
  correct_option_snapshot char(1) check (correct_option_snapshot in ('A', 'B', 'C', 'D')),
  topic_snapshot text,
  answered_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);
create index idx_attempt_answers_correct on attempt_answers(attempt_id, is_correct);

-- 11. Сервисная таблица для keep-alive (чтобы Supabase Free не засыпал)
create table system_heartbeat (
  id int primary key default 1,
  last_ping timestamptz not null default now()
);
```

### 3.2. Триггер создания профиля
При появлении записи в `auth.users` автоматически создаётся строка в `profiles` с `role = 'student'`. Пользователь не может изменить своё поле `role` через клиентский API (ограничивается RLS-политикой `UPDATE` или запретом на `UPDATE` колонки `role`).

```sql
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), 'student');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure handle_new_user();
```

### 3.3. Ключевые RPC-функции (`SECURITY DEFINER`)
Выполняются атомарно на стороне Postgres, защищают ответы от утечки и снижают число запросов с клиента:

1. `redeem_invite_code(p_code text)` — проверяет `is_active`, `expires_at`, `max_uses`, добавляет `auth.uid()` в `group_members` с `member_role = 'student'` (переносит из старой группы при необходимости), увеличивает `used_count`.
2. `start_or_resume_attempt(p_mock_id uuid)` — если у пользователя уже есть `in_progress` попытка:
   - если `now() >= expires_at` → автозавершает её через `finalize_attempt` и создаёт новую (или возвращает завершённую);
   - если время не вышло → возвращает текущую попытку, `expires_at` и уже сохранённые `selected_option`.
   - Если активной попытки нет → создаёт новую с `expires_at = now() + interval '60 minutes'`.
3. `save_answer(p_attempt_id uuid, p_question_id uuid, p_option char)` — проверяет, что попытка принадлежит `auth.uid()`, `status = 'in_progress'` и `now() < expires_at`. Делает `INSERT ... ON CONFLICT (attempt_id, question_id) DO UPDATE`.
4. `submit_attempt(p_attempt_id uuid)` — атомарно завершает попытку:
   - проверяет владельца попытки (и что она ещё `in_progress`);
   - для всех вопросов пробника (даже неотвеченных) фиксирует `correct_option_snapshot`, `is_correct`, `topic_snapshot` из `question_answers` и `questions`;
   - считает `correct_count`, `score = round(correct_count::numeric / total_questions * 100)`, `time_spent_sec = least(extract(epoch from now() - started_at)::int, duration_minutes * 60)`;
   - меняет `status` на `'submitted'` (или `'expired'`, если `now() >= expires_at`).
5. `get_attempt_review(p_attempt_id uuid)` — возвращает вопросы, `selected_option`, `is_correct`, `correct_option_snapshot` и `explanation_en` **только если** попытка принадлежит `auth.uid()` (или ментору его группы / владельцу) **и** `status in ('submitted', 'expired')`.
6. `duplicate_question(p_question_id uuid)` — позволяет ментору создать копию чужой задачи со своим `author_id` и `source_question_id`.

### 3.4. Логика Row Level Security (RLS)

Во всех таблицах схемы `public` обязательно включить `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`.

Вспомогательная функция `current_user_role()` (`STABLE SECURITY DEFINER`) возвращает `role` текущего `auth.uid()` (кешируется в рамках запроса).

| Таблица | `SELECT` | `INSERT` | `UPDATE` | `DELETE` |
|---|---|---|---|---|
| `profiles` | свой профиль; `mentor` — профили учеников своих групп; `owner` — все | только триггер | свой `full_name` (без `role`); `owner` — всё (в т.ч. `role`) | нет |
| `groups` | `owner` — все; `mentor`/`student` — только свои | `owner` | `owner` | `owner` |
| `group_members` | `owner` — все; `mentor` — свои группы; `student` — своё членство | `owner` / RPC `redeem_invite_code` | `owner` | `owner` |
| `group_invites` | `owner` | `owner` | `owner` | `owner` |
| `questions` | все авторизованные (для опубликованных пробников / каталога) | `mentor`, `owner` | `author_id = auth.uid()` или `owner` | `author_id = auth.uid()` или `owner` |
| **`question_answers`** | **только `mentor` (автор задачи / просмотр) и `owner`. `student` — ЗАПРЕЩЕНО** | `mentor`, `owner` | владелец задачи или `owner` | владелец задачи или `owner` |
| `mocks` | `is_published = true` — все; черновики — `mentor`, `owner` | `mentor`, `owner` | `author_id = auth.uid()` или `owner` | `author_id = auth.uid()` или `owner` |
| `mock_questions` | если пробник доступен пользователю | `mentor`, `owner` | `mentor`, `owner` | `mentor`, `owner` |
| `attempts` | свой `user_id`; `mentor` — ученики своих групп; `owner` — все | через RPC | через RPC | `owner` |
| `attempt_answers` | свой `attempt_id`; `mentor` — ученики своих групп; `owner` — все | через RPC | через RPC | `owner` |
| `system_heartbeat` | закрыто (доступ только через service role в `/api/cron/keepalive`) | — | — | — |

---

## 4. Архитектура и страницы Next.js

### 4.1. Структура проекта (App Router)
```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx               # Вход: Google OAuth + Email/пароль
│   │   └── join/page.tsx                # Ввод инвайт-кода группы (для ученика)
│   ├── auth/callback/route.ts           # Callback для Supabase Google OAuth
│   ├── (student)/
│   │   ├── dashboard/page.tsx           # Главная ученика: список пробников, последний результат
│   │   ├── mocks/[id]/page.tsx          # Экран прохождения пробника (таймер, 48 вопросов, палитра)
│   │   ├── attempts/[id]/page.tsx       # Итоги попытки + разбор каждого вопроса
│   │   └── progress/page.tsx            # Мои ошибки и прогресс по темам (график баллов)
│   ├── (mentor)/
│   │   ├── mentor/page.tsx              # Таблица результатов групп (последний/лучший/кол-во попыток)
│   │   ├── mentor/students/[id]/page.tsx# Карточка ученика: все попытки + график
│   │   ├── mentor/questions/page.tsx    # Банк задач (мои + чужие с кнопкой «Дублировать»)
│   │   ├── mentor/questions/new/page.tsx# Форма создания задачи с живым предпросмотром LaTeX + загрузка PNG/WebP
│   │   └── mentor/mocks/page.tsx        # Сборка и публикация фиксированных пробников (48 задач)
│   ├── (owner)/
│   │   └── admin/page.tsx               # Управление группами, инвайт-кодами, менторами, перенос учеников
│   └── api/
│       └── cron/keepalive/route.ts      # Пинг Supabase (защищён CRON_SECRET)
├── components/
│   ├── MathText.tsx                     # Рендер текста с LaTeX через KaTeX (inline $...$ и block $$...$$)
│   ├── ExamTimer.tsx                    # Клиентский обратный отсчёт от серверного expires_at
│   └── QuestionCard.tsx                 # Адаптивная карточка задачи для мобильных и десктопа
├── lib/
│   ├── supabase/ (client.ts, server.ts, middleware.ts)
│   └── i18n/ru.ts                       # Единый словарь всех строк интерфейса
└── middleware.ts                        # Защита маршрутов и редиректы по роли
```

### 4.2. Технические решения и защита от узких мест

1. **Серверный таймер и обрыв сети:**
   - При старте/возобновлении клиент получает `expires_at` (ISO UTC) с сервера и вычисляет локальное смещение `serverNow - clientNow`.
   - При выборе варианта (`A/B/C/D`) сразу уходит `save_answer`. UI показывает лёгкий статус: *«Сохранено»* / *«Сохранение...»* / *«Нет сети — повторим»* (локальная очередь в `localStorage` для автоматической доотправки при появлении интернета).
   - По достижении `00:00` вызывается `submit_attempt`. Если вкладка была закрыта, при следующем открытии `start_or_resume_attempt` или страница попытки видит `now() >= expires_at` и автоматически завершает её по уже сохранённым ответам.

2. **Мобильная версия (Mobile-first):**
   - Крупные кликабельные карточки вариантов ответов (высота ≥ 48px), формулы с `overflow-x: auto`, чтобы длинные выражения не ломали вёрстку.
   - Компактная закреплённая шапка во время экзамена: `Таймер` + `Номер вопроса / 48` + кнопка `Сетка вопросов` (выдвижная шторка с отмеченными ответами и кнопкой «Завершить»).

3. **LaTeX и картинки:**
   - **KaTeX** (легче и быстрее MathJax на телефонах).
   - Картинки графиков хранятся в Supabase Storage (публичный бакет `question-images` с правами загрузки только у `mentor`/`owner`). Рекомендация для формы: ограничение размера файла ≤ 500 KB (оптимально WebP/PNG ≤ 150 KB), `Cache-Control: public, max-age=31536000, immutable`.

4. **Предотвращение засыпания Supabase Free Tier:**
   - Бесплатный проект приостанавливается после 7 дней бездействия.
   - **Решение:** Vercel Cron (`vercel.json`) раз в сутки вызывает `GET /api/cron/keepalive` с заголовком `Authorization: Bearer <CRON_SECRET>`. Роут выполняет лёгкий `UPDATE system_heartbeat SET last_ping = now() WHERE id = 1` через service role.
   - *Резервный вариант (если Hobby-тариф Vercel будет меняться):* GitHub Actions workflow с `schedule: cron: '0 9 */3 * *'`, делающий тот же защищённый запрос.

5. **Оптимизация под 100 одновременных пользователей (Supabase Free Tier):**
   - Все запросы с клиента и Next.js идут через PostgREST (`supabase-js`), а не прямыми TCP-коннектами к порту `5432` (если когда-то понадобится ORM — только Supavisor Transaction Pooler, порт `6543`).
   - Средняя нагрузка при 100 одновременно решающих: `100 × 48 / 3600 ≈ 1.3 req/sec` на сохранение ответов (с пиками до `15–20 req/sec` на старте и финише пробника).
   - Условия задач пробника отдаются одним запросом на старте (`mocks` + `mock_questions` + `questions` без `question_answers`), с заголовком кеширования там, где допустимо.
   - В RLS нет вложенных тяжёлых `JOIN`-подзапросов на горячем пути `save_answer`.

---

## 5. Пошаговый план на первую неделю (к промежуточной проверке)

**Цель недели 1:** сквозной рабочий MVP (вариант А) с мобильной адаптацией, аккуратным базовым дизайном и готовыми демо-данными (1 короткий пробник на 10 задач + 1 полный на 48 задач).

| День | Задачи | Результат дня |
|---|---|---|
| **День 1** | Инициализация Next.js + Tailwind + Supabase; создание всех таблиц, индексов, триггера `profiles`, RLS-политик и бакета `question-images`; создание `owner` вручную; словарь `ru.ts`. | Готовая защищённая БД и пустой проект на Vercel. |
| **День 2** | Настройка Google OAuth + запасной вход Email/пароль; `middleware.ts` с редиректами по ролям; экран `/join` (инвайт-код) и базовая страница `/admin` (создать группу, выдать/отозвать код, назначить ментора). | Работает вход, роли и привязка учеников к группе. |
| **День 3** | Компонент `MathText` (KaTeX) и `QuestionCard`; панель ментора `/mentor/questions` (создание/редактирование своих задач, предпросмотр LaTeX, загрузка картинок, дублирование чужих); `/mentor/mocks` (сборка пробника). | Ментор может завести задачу с формулами/графиком и собрать пробник. |
| **День 4** | RPC `start_or_resume_attempt`, `save_answer`, `submit_attempt`, `get_attempt_review`; экран ученика `/dashboard` и прохождение пробника `/mocks/[id]` с серверным таймером, автосохранением и мобильной сеткой вопросов. | Ученик может пройти пробник с телефона, обновить страницу и не потерять прогресс. |
| **День 5** | Страница результата и разбора `/attempts/[id]`; страница ошибок и прогресса по темам `/progress`; таблица результатов группы `/mentor` и карточка ученика `/mentor/students/[id]` с графиком. | Замкнут весь цикл обучения и контроля. |
| **День 6** | Внесение контента через форму: **демо-пробник (10 задач)** и **полный пробник (48 задач)**; подключение `/api/cron/keepalive`; проверка вёрстки на мобильном (360–390px) и десктопе. | Реальные задачи в системе, проект не засыпает. |
| **День 7** | Проверка безопасности (DevTools, RLS под `student` и чужим `mentor`), нагрузочный тест на 100 одновременных пользователей, фикс критичных багов, подготовка к демо. | **Демо-версия готова к промежуточной проверке.** |

---

## 6. Чек-лист приёмки MVP

### Безопасность и права доступа
- [ ] В DevTools (Network и Response) во время `in_progress` попытки **нет** полей `correct_option` и `explanation`.
- [ ] Прямой запрос `supabase.from('question_answers').select('*')` от лица `student` возвращает 0 строк / ошибку доступа.
- [ ] Попытка нового пользователя изменить себе `profiles.role` на `mentor`/`owner` блокируется БД.
- [ ] Отозванный инвайт-код не позволяет вступить в группу.
- [ ] `mentor` видит только учеников **своих** групп и не может редактировать/удалять чужие задачи (только дублировать).
- [ ] Редактирование задачи после сдачи попытки **не меняет** `is_correct` и `score` в старых попытках.

### Таймер, автопроверка и прогресс
- [ ] При перезагрузке страницы / закрытии и повторном открытии вкладки таймер не сбрасывается и не ставится на паузу; выбранные ответы сохраняются.
- [ ] При обрыве сети на момент клика ответ восстанавливается и отправляется после возврата связи.
- [ ] По истечении 60 минут попытка автоматически завершается и оцениваются все сохранённые ответы.
- [ ] Балл считается по формуле `round(верные / всего * 100)` с подписью «примерный балл».
- [ ] Повторное прохождение создаёт новую попытку; в таблице ментора отображаются *последний*, *лучший* балл и *кол-во попыток*.

### Интерфейс, LaTeX и мобильная версия
- [ ] Все тексты интерфейса на русском языке и берутся из `src/lib/i18n/ru.ts`.
- [ ] Задачи и формулы LaTeX (дроби, степени, корни, индексы, векторы) корректно отображаются на iOS/Android и десктопе без горизонтальной прокрутки всей страницы.
- [ ] Графики и чертежи загружаются быстро и не превышают лимит размера.
- [ ] На экране 375px удобно выбирать A/B/C/D и переключаться между 48 вопросами одной рукой.

### Инфраструктура и нагрузка (100 одновременных пользователей)
- [ ] Настроен `cron` `/api/cron/keepalive` (Supabase Free не уходит в паузу).
- [ ] Проведён нагрузочный тест (например, через **k6**) по сценарию:
  - **100 виртуальных пользователей (VU)** одновременно открывают пробник, сохраняют ответы (48 кликов с реалистичной паузой / стресс-пик 15–20 req/sec) и сдают вариант.
  - Целевые метрики: **error rate < 1%**, **p95 ответа сервера < 1000 ms**, **0 потерь сохранённых ответов**, **нет исчерпания лимита соединений Supabase**.
  - Результат теста (скриншот/лог k6) приложен к отчёту перед запуском.

---

## 7. Что дальше (после v1.1)
1. **Тренировка по темам без таймера** (используем ту же таблицу `questions` и `question_answers`).
2. **Импорт задач пачкой (CSV/JSON)** с валидацией полей и предпросмотром.
3. **Автогенерация случайных пробников** из банка задач по заданным темам и сложности.
4. **Собственный SMTP** (Resend/Brevo) для подтверждения почты и восстановления пароля.
5. **Английский интерфейс** (добавление `src/lib/i18n/en.ts` и переключателя языка).
