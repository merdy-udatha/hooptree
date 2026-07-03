import OpenAI from 'openai';

const SYSTEM_PROMPT = `You are a basketball skill-progression advisor for coaches.

Given the player's current skill tree (JSON array of nodes with id, name, level 0-3, parentId)
and a coach's session summary, return ONLY a JSON object with this exact structure, no other text:

{
  "level_updates": [
    { "nodeId": "...", "suggestedLevel": <0-3>, "rationale": "..." }
  ],
  "new_node_suggestion": {
    "id": "...",
    "name": "...",
    "parentId": "...",
    "rationale": "..."
  } or null
}

RULES:
1. Only suggest level updates for nodes clearly related to the coach's summary.
2. Set new_node_suggestion to null UNLESS a node in the tree has reached or is
   being updated to level 3 (mastered) AND no child node already exists for it
   in the tree. In that case, propose ONE new node that is a natural next skill
   progression from the mastered node, with parentId set to the mastered node's id.
3. Give the new node a short, unique id (lowercase, hyphenated).
4. Keep rationales to one sentence.
5. Return ONLY the JSON object, nothing else — no markdown formatting, no explanation.

EXAMPLE:
Given tree: [{"id":"release-consistency","name":"Release Consistency","level":2,"parentId":"shot-form"}]
Given summary: "worked on release, it feels perfect"
You should return:
{"level_updates":[{"nodeId":"release-consistency","suggestedLevel":3,"rationale":"Coach reported the release now feels perfect, indicating mastery."}],"new_node_suggestion":{"id":"catch-and-shoot","name":"Catch and Shoot","parentId":"release-consistency","rationale":"With a mastered release, catch-and-shoot reps build on that consistency under game-like conditions."}}`;

const EMPTY_RESULT = { level_updates: [], new_node_suggestion: null };

function extractJson(raw) {
  if (!raw) return null;
  const trimmed = raw.trim();

  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates = [trimmed];
  if (fencedMatch) candidates.push(fencedMatch[1].trim());

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // try the next candidate
    }
  }
  return null;
}

export async function onRequestPost({ request }) {
  try {
    const { currentTree, coachSummary } = await request.json();

    const client = new OpenAI({
      apiKey: process.env.MAKERS_MODELS_KEY,
      baseURL: 'https://ai-gateway.edgeone.link',
    });

    const userMessage = [
      'Current skill tree (JSON):',
      JSON.stringify(currentTree),
      '',
      'Coach\'s session summary:',
      JSON.stringify(coachSummary),
    ].join('\n');

    const completion = await client.chat.completions.create({
      model: '@makers/deepseek-v4-flash',
      temperature: 0,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userMessage },
      ],
    });

    const raw = completion.choices?.[0]?.message?.content ?? '';
    console.error('[analyze-session] raw model output:', JSON.stringify(raw));
    const parsed = extractJson(raw);

    if (!parsed || !Array.isArray(parsed.level_updates)) {
      console.error('[analyze-session] could not parse model output as JSON:', raw);
    }

    const result =
      parsed && Array.isArray(parsed.level_updates)
        ? {
            level_updates: parsed.level_updates,
            new_node_suggestion: parsed.new_node_suggestion ?? null,
          }
        : EMPTY_RESULT;

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[analyze-session] request failed:', err);
    return new Response(JSON.stringify({ error: err.message || 'Internal error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
