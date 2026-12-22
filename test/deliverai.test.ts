import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Board, BoardError } from '../src/board.ts';
import { step } from '../src/agents.ts';
import { check, discover, totals } from '../src/discovery.ts';
import type { Scope } from '../src/discovery.ts';

const clock = () => new Date('2026-12-22T09:00:00Z');

test('each agent role picks up only the tickets that fit it', () => {
  const board = new Board(clock);
  const req = board.add('Clinic booking requirements', 'requirement');
  const bug = board.add('Reminder SMS sent twice', 'bug');
  assert.equal(board.nextFor('ba')?.id, req.id);
  assert.equal(board.nextFor('dev')?.id, bug.id);
  assert.equal(board.nextFor('qa'), undefined);
  assert.throws(() => board.pickUp(req.id, { type: 'agent', role: 'qa' }), BoardError);
});

test('agent work waits for a person, and changes come back to the same agent first', async () => {
  const board = new Board(clock);
  board.add('Fix double reminder', 'bug');
  board.add('Add export button', 'build');
  const prompts: string[] = [];
  const model = async (_s: string, p: string) => { prompts.push(p); return `change for: ${p.split('\n')[0]}`; };

  const first = await step(board, 'dev', model);
  assert.equal(first?.status, 'in_review');
  assert.throws(() => board.handBack(first!.id, 'x', true), /cannot go from in_review/);

  board.review(first!.id, 'Priya', false, 'add a test for the duplicate case');
  const again = await step(board, 'dev', model);
  assert.equal(again?.id, first!.id);                                     // rework before new work
  assert.match(prompts[1], /add a test for the duplicate case/);

  board.review(first!.id, 'Priya', true);
  assert.equal(board.get(first!.id).status, 'done');
});

test('agents cannot close their own work; people do not review their own', () => {
  const board = new Board(clock);
  const t = board.add('Release 1.4', 'release');
  board.pickUp(t.id, { type: 'agent', role: 'devops' });
  assert.throws(() => board.handBack(t.id, 'notes', true), /reviewed by a person/);

  const own = board.add('Write deploy doc', 'environment');
  board.pickUp(own.id, { type: 'person', name: 'Arjun' });
  board.handBack(own.id, 'docs/deploy.md');
  assert.throws(() => board.review(own.id, 'Arjun', true), /own work/);
});

test('summary puts people and agents on one board', async () => {
  const board = new Board(clock);
  board.add('Plan sprint 3', 'planning');
  const t = board.add('Login page', 'build');
  board.pickUp(t.id, { type: 'person', name: 'Arjun' });
  await step(board, 'pm', async () => 'Sprint 3 plan');
  assert.deepEqual(board.summary(), {
    Arjun: { todo: 0, in_progress: 1, in_review: 0, changes_requested: 0, done: 0 },
    'agent:pm': { todo: 0, in_progress: 0, in_review: 1, changes_requested: 0, done: 0 },
  });
});

const scope: Scope = {
  summary: 'Online booking for four clinics',
  modules: [
    { name: 'Booking flow', requirement: 'Patients book online', low: 40, high: 70 },
    { name: 'SMS reminders', requirement: 'Cut no-shows', low: 12, high: 20 },
  ],
  assumptions: ['No payments in phase one'],
  openQuestions: ['Go-live date?', 'Keep Google Calendar as the source of truth?'],
};

test('estimate totals add contingency that grows with open questions', () => {
  assert.deepEqual(totals(scope), { low: 52, high: 90, withContingency: { low: 60, high: 104 } });
  assert.deepEqual(check(scope), []);
  assert.deepEqual(check({ ...scope, modules: [{ name: 'Admin', requirement: '', low: 10, high: 80 }] }), [
    'Admin: range 10-80h is too wide to plan with; split it',
    'Admin: not tied to a client need',
  ]);
});

test('discovery asks the model again with the problems, then returns checked totals', async () => {
  const replies = [
    JSON.stringify({ ...scope, modules: [{ name: 'Everything', requirement: 'all', low: 10, high: 200 }] }),
    `Here it is:\n${JSON.stringify(scope)}`,
  ];
  const prompts: string[] = [];
  const est = await discover(async (_s, p) => { prompts.push(p); return replies.shift()!; }, 'Dana: patients call to book...');
  assert.equal(est.totals.withContingency.high, 104);
  assert.match(prompts[1], /too wide to plan with/);
});
