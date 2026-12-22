export const ru = {
  appName: "MentorLink — подготовка к CSCA",
  tagline: "Пробные варианты по математике и физике с таймером и разбором ошибок.",
  approxScoreLabel: "примерный балл",

  nav: {
    dashboard: "Пробники",
    progress: "Ошибки и прогресс",
    joinGroup: "Вступить в группу",
    mentorPanel: "Панель ментора",
    questions: "Банк задач",
    mocks: "Пробные варианты",
    adminPanel: "Панель владельца",
    login: "Войти",
    logout: "Выйти",
  },

  roles: {
    student: "Ученик",
    mentor: "Ментор",
    owner: "Владелец",
  },

  subjects: {
    math: "Математика",
    physics: "Физика",
  },

  difficulty: {
    easy: "Лёгкая",
    medium: "Средняя",
    hard: "Сложная",
  },

  attemptStatus: {
    in_progress: "В процессе",
    submitted: "Завершена",
    expired: "Время вышло",
  },

  buttons: {
    start: "Начать",
    resume: "Продолжить",
    submit: "Завершить попытку",
    save: "Сохранить",
    cancel: "Отмена",
    create: "Создать",
    edit: "Редактировать",
    duplicate: "Дублировать",
    delete: "Удалить",
    review: "Разбор ошибок",
    back: "Назад",
    retry: "Повторить",
    loginWithGoogle: "Войти через Google",
    loginWithEmail: "Войти по почте",
  },

  errors: {
    generic: "Что-то пошло не так. Попробуйте ещё раз.",
    unauthorized: "Требуется вход в аккаунт.",
    forbidden: "Недостаточно прав для этого действия.",
    notFound: "Страница или запись не найдена.",
    invalidInvite: "Инвайт-код недействителен или отозван.",
    networkOffline: "Нет сети — ответ сохранится и отправится позже.",
    timeExpired: "Время вышло. Попытка завершена автоматически.",
  },
} as const;
