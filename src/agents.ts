// Agent teammates: each role takes its next ticket, does the work with its own brief, and hands it
// back for a person to review. One step per call, so a scheduler (cron, a queue) can drive it.

import type { Board, Role, Ticket } from './board.ts';

export type Model = (system: string, prompt: string) => Promise<string>;

export const BRIEFS: Record<Role, string> = {
  discovery: 'Turn the conversation into scope, assumptions and an estimate.',
  ba: 'Write the requirement with acceptance criteria a client can check, and list open questions.',
  pm: 'Produce the sprint plan, risks and a status update. Flag anything late or blocked.',
  dev: 'Describe the change, the files it touches and the evidence that it works (tests run, output).',
  qa: 'Test against the acceptance criteria. Report results and bugs with steps, expected and actual.',
  devops: 'Write the release notes and the deploy checklist, including how to roll back.',
};

export async function step(board: Board, role: Role, model: Model): Promise<Ticket | null> {
  const ticket = board.nextFor(role);
  if (!ticket) return null;
  const rework = ticket.status === 'changes_requested';
  board.pickUp(ticket.id, { type: 'agent', role });
  const lastReview = [...ticket.history].reverse().find((h) => h.event.startsWith('changes_requested'));
  const prompt = [
    `Ticket #${ticket.id} (${ticket.kind}): ${ticket.title}`,
    rework && ticket.output ? `Your previous hand-back:\n${ticket.output}` : '',
    rework && lastReview ? `The reviewer asked for changes: ${lastReview.event.replace(/^changes_requested:\s*/, '')}` : '',
  ].filter(Boolean).join('\n\n');
  const output = await model(`You are the ${role} agent on a software delivery team. ${BRIEFS[role]}`, prompt);
  return board.handBack(ticket.id, output);
}
