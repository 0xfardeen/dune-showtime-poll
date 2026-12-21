const POLL_ID = process.env.POLL_ID || "dune-part-three-bashundhara";
const KEY = `poll:${POLL_ID}:votes`;

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redis(command) {
  const config = redisConfig();
  if (!config) return null;
  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Database error: ${response.status}`);
  const data = await response.json();
  return data.result;
}

function memoryStore() {
  if (!globalThis.__pollVotes) globalThis.__pollVotes = new Map();
  return globalThis.__pollVotes;
}

export async function saveVote(voterId, vote) {
  const value = JSON.stringify(vote);
  if (redisConfig()) {
    await redis(["HSET", KEY, voterId, value]);
  } else {
    memoryStore().set(voterId, value);
  }
}

export async function listVotes() {
  let values;
  if (redisConfig()) {
    const result = await redis(["HGETALL", KEY]);
    values = [];
    if (Array.isArray(result)) {
      for (let i = 1; i < result.length; i += 2) values.push(result[i]);
    } else if (result && typeof result === "object") {
      values = Object.values(result);
    }
  } else {
    values = [...memoryStore().values()];
  }
  return values
    .map((value) => {
      try { return JSON.parse(value); } catch { return null; }
    })
    .filter(Boolean);
}

export function usingPersistentStore() {
  return Boolean(redisConfig());
}
