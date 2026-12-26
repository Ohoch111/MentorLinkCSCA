import http from 'k6/http';
import { check, fail, sleep } from 'k6';
import { Counter, Rate } from 'k6/metrics';

// MentorLink (CSCA) MVP load test (section 6 of mentorlink_plan_v1.1.md).
// Default: 100 VUs simultaneously start a mock, save 48 answers (~15-20 req/s), and submit.

const SUPABASE_URL = (__ENV.SUPABASE_URL || '').replace(/\/+$/, '');
const ANON_KEY = __ENV.SUPABASE_ANON_KEY || '';
const MOCK_ID = __ENV.MOCK_ID || '';
const QUESTIONS_COUNT = parseInt(__ENV.QUESTIONS_COUNT || '48', 10);
const VUS = parseInt(__ENV.VUS || '100', 10);
// 5000ms ±20% across 100 VUs averages ~18 req/s (inside the 15-20 req/s target peak).
const SLEEP_MS = parseInt(__ENV.SLEEP_MS || '5000', 10);
const AUTH_TOKEN = __ENV.AUTH_TOKEN || '';
const TEST_EMAIL_PREFIX = __ENV.TEST_EMAIL_PREFIX || '';
const TEST_EMAIL_DOMAIN = __ENV.TEST_EMAIL_DOMAIN || 'example.com';
const TEST_PASSWORD = __ENV.TEST_PASSWORD || '';

// Loaded in init context (required by k6); empty if AUTH_TOKENS_FILE is unset.
const TOKENS = __ENV.AUTH_TOKENS_FILE ? JSON.parse(open(__ENV.AUTH_TOKENS_FILE)) : [];
const OPTIONS_ABCD = ['A', 'B', 'C', 'D'];

export const errors = new Rate('errors');
export const saveAnswerOk = new Counter('save_answer_ok');
export const expectedSaves = new Counter('expected_saves');

export const options = {
  scenarios: {
    exam_flow: {
      executor: 'per-vu-iterations',
      vus: VUS,
      iterations: 1,
      maxDuration: '15m',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000'],
    checks: ['rate>0.99'],
    errors: ['rate<0.01'],
  },
};

function headers(token) {
  return {
    apikey: ANON_KEY,
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

function safeJson(res) {
  try {
    return res.json();
  } catch (_) {
    return null;
  }
}

function signIn(email, password) {
  const res = http.post(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    JSON.stringify({ email, password }),
    { headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' }, tags: { name: 'auth_login' } }
  );
  const body = safeJson(res);
  const ok = check(res, {
    'auth login 200': (r) => r.status === 200,
    'auth access_token present': () => Boolean(body && body.access_token),
  });
  errors.add(ok ? 0 : 1);
  return ok ? body.access_token : null;
}

function getVuToken(vu) {
  if (TOKENS.length > 0) return TOKENS[(vu - 1) % TOKENS.length];
  if (AUTH_TOKEN) return AUTH_TOKEN;
  return signIn(`${TEST_EMAIL_PREFIX}${vu}@${TEST_EMAIL_DOMAIN}`, TEST_PASSWORD);
}

export function setup() {
  if (!SUPABASE_URL || !ANON_KEY || !MOCK_ID) {
    fail('Missing required env vars: SUPABASE_URL, SUPABASE_ANON_KEY, MOCK_ID');
  }
  const hasAuth = TOKENS.length > 0 || Boolean(AUTH_TOKEN) || Boolean(TEST_EMAIL_PREFIX && TEST_PASSWORD);
  if (!hasAuth) {
    fail('Provide AUTH_TOKENS_FILE, AUTH_TOKEN, or TEST_EMAIL_PREFIX + TEST_PASSWORD');
  }

  const setupToken = TOKENS.length > 0 ? TOKENS[0] : AUTH_TOKEN || signIn(`${TEST_EMAIL_PREFIX}1@${TEST_EMAIL_DOMAIN}`, TEST_PASSWORD);
  if (!setupToken) fail('Failed to obtain setup JWT token');

  // mock_questions RLS requires an authenticated JWT.
  const res = http.get(
    `${SUPABASE_URL}/rest/v1/mock_questions?mock_id=eq.${encodeURIComponent(MOCK_ID)}&select=question_id&order=position.asc`,
    { headers: headers(setupToken), tags: { name: 'fetch_mock_questions' } }
  );
  const rows = safeJson(res);
  if (res.status !== 200 || !Array.isArray(rows) || rows.length === 0) {
    fail(`Failed to fetch mock_questions for ${MOCK_ID} (status=${res.status})`);
  }

  return { questionIds: rows.slice(0, QUESTIONS_COUNT).map((r) => r.question_id) };
}

export default function (data) {
  const token = getVuToken(__VU);
  if (!token) return;
  const reqHeaders = headers(token);

  // 1. Start or resume attempt
  const startRes = http.post(
    `${SUPABASE_URL}/rest/v1/rpc/start_or_resume_attempt`,
    JSON.stringify({ p_mock_id: MOCK_ID }),
    { headers: reqHeaders, tags: { name: 'start_or_resume_attempt' } }
  );
  const startBody = safeJson(startRes);
  const attemptId = startBody && startBody.attempt ? startBody.attempt.id : null;
  const startOk = check(startRes, {
    'start_or_resume 200': (r) => r.status === 200,
    'attempt id returned': () => Boolean(attemptId),
  });
  errors.add(startOk ? 0 : 1);
  if (!startOk) return;

  // 2. Save all answers (48 by default)
  for (let i = 0; i < data.questionIds.length; i++) {
    expectedSaves.add(1);
    const saveRes = http.post(
      `${SUPABASE_URL}/rest/v1/rpc/save_answer`,
      JSON.stringify({
        p_attempt_id: attemptId,
        p_question_id: data.questionIds[i],
        p_option: OPTIONS_ABCD[i % 4],
      }),
      { headers: reqHeaders, tags: { name: 'save_answer' } }
    );
    const saveBody = safeJson(saveRes);
    const saveOk = check(saveRes, {
      'save_answer 200': (r) => r.status === 200,
      'save_answer ok=true': () => Boolean(saveBody && saveBody.ok === true),
    });
    if (saveOk) {
      saveAnswerOk.add(1);
      errors.add(0);
    } else {
      errors.add(1);
    }

    if (SLEEP_MS > 0 && i < data.questionIds.length - 1) {
      const jitter = 0.8 + Math.random() * 0.4;
      sleep((SLEEP_MS * jitter) / 1000);
    }
  }

  // 3. Submit attempt
  const submitRes = http.post(
    `${SUPABASE_URL}/rest/v1/rpc/submit_attempt`,
    JSON.stringify({ p_attempt_id: attemptId }),
    { headers: reqHeaders, tags: { name: 'submit_attempt' } }
  );
  const submitBody = safeJson(submitRes);
  const submitOk = check(submitRes, {
    'submit_attempt 200': (r) => r.status === 200,
    'attempt finalized': () =>
      Boolean(submitBody && (submitBody.status === 'submitted' || submitBody.status === 'expired')),
  });
  errors.add(submitOk ? 0 : 1);
}
