// Discovery: the first client conversation becomes scope, assumptions and an estimate a team can check.
// The model proposes modules and hours; the arithmetic, contingency and checks are done in code.

export type Module = { name: string; requirement: string; low: number; high: number };
export type Scope = { summary: string; modules: Module[]; assumptions: string[]; openQuestions: string[] };
export type Estimate = Scope & { totals: { low: number; high: number; withContingency: { low: number; high: number } } };
export type Model = (system: string, prompt: string) => Promise<string>;

const SYSTEM = `You are a delivery lead doing discovery for a software project.
From the conversation, list the modules of work, each tied to a stated client need, with a low and high
estimate in hours for an experienced engineer. Anything the client did not say becomes an assumption or an
open question, never a silent decision. Reply with JSON only:
{"summary": string, "modules": [{"name": string, "requirement": string, "low": number, "high": number}],
 "assumptions": [string], "openQuestions": [string]}`;

export function check(scope: Scope): string[] {
  const errors: string[] = [];
  if (!scope.summary?.trim()) errors.push('summary is empty');
  if (!Array.isArray(scope.modules) || !scope.modules.length) errors.push('no modules');
  for (const m of scope.modules ?? []) {
    if (!(m.low > 0 && m.high >= m.low)) errors.push(`${m.name}: low must be > 0 and high >= low`);
    if (m.high > m.low * 3) errors.push(`${m.name}: range ${m.low}-${m.high}h is too wide to plan with; split it`);
    if (!m.requirement?.trim()) errors.push(`${m.name}: not tied to a client need`);
  }
  return errors;
}

/** Contingency grows with uncertainty: 10% base plus 2.5% per open question, capped at 30%. Rounded up. */
export function totals(scope: Scope) {
  const low = scope.modules.reduce((n, m) => n + m.low, 0);
  const high = scope.modules.reduce((n, m) => n + m.high, 0);
  const rate = Math.min(0.10 + 0.025 * scope.openQuestions.length, 0.30);
  return { low, high, withContingency: { low: Math.ceil(low * (1 + rate)), high: Math.ceil(high * (1 + rate)) } };
}

export async function discover(model: Model, conversation: string): Promise<Estimate> {
  let prompt = `Conversation:\n${conversation}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const reply = await model(SYSTEM, prompt);
    const json = reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1);
    let scope: Scope;
    try {
      scope = JSON.parse(json);
    } catch {
      prompt += '\n\nYour last reply was not valid JSON. Reply with the JSON object only.';
      continue;
    }
    const errors = check(scope);
    if (!errors.length) return { ...scope, totals: totals(scope) };
    prompt += `\n\nFix these problems and reply again:\n${errors.map((e) => `- ${e}`).join('\n')}`;
  }
  throw new Error('discovery could not produce a usable estimate; a person should take this one');
}
