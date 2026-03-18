'use server'

import { FollowupDecision, Question } from '@/lib/types'

const MODEL = 'claude-sonnet-4-20250514'

export async function evaluateFollowup(
  question: Question,
  answer: string
): Promise<FollowupDecision> {
  const apiKey = process.env.ANTHROPIC_API_KEY

  if (!apiKey) {
    return { type: 'predefined_probe', text: question.predefinedProbe }
  }

  try {
    const prompt =
      `You are evaluating whether a survey respondent's answer is sufficient or needs a follow-up question.\n\n` +
      `Question: ${question.text}\n` +
      `Answer: ${answer}\n\n` +
      `Determine if the answer is sufficient (provides meaningful detail) or insufficient (too vague, too short, or off-topic).\n` +
      `If insufficient, generate a concise follow-up question in Spanish to elicit more detail.\n\n` +
      `Respond ONLY with valid JSON in this exact format:\n` +
      `{"sufficient": boolean, "followup": string | null}\n` +
      `Set "followup" to null when sufficient is true.`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 300,
        messages: [{ role: 'user', content: prompt }]
      })
    })

    if (!response.ok) throw new Error(`Claude API error: ${response.status}`)

    const data = await response.json()
    const decision = JSON.parse(data.content[0].text)

    if (decision.sufficient) return { type: 'none' }
    return { type: 'ai_generated', text: decision.followup }
  } catch {
    return { type: 'predefined_probe', text: question.predefinedProbe }
  }
}
