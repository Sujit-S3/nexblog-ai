export const generateAnthropic = async ({ prompt, systemInstruction = '', model = 'claude-3-5-haiku-latest' }) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not configured in environment variables');
  const start = Date.now();
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model, max_tokens: 4096, system: systemInstruction || undefined,
      messages: [{ role: 'user', content: prompt }] }),
  });
  if (!response.ok) throw new Error(`Anthropic API error (${response.status}): ${await response.text()}`);
  const data = await response.json();
  const output = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  const tokensIn = data.usage?.input_tokens || Math.ceil((prompt.length + systemInstruction.length) / 4);
  const tokensOut = data.usage?.output_tokens || Math.ceil(output.length / 4);
  return { output, model: data.model || model, provider: 'anthropic', tokensIn, tokensOut,
    latencyMs: Date.now() - start, costUsd: 0 };
};
