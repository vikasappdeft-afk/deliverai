// One board for people and agents. Agents pick up tickets that fit their role and hand work back;
// nothing an agent produced moves forward until a person accepts it.

export type Role = 'discovery' | 'ba' | 'pm' | 'dev' | 'qa' | 'devops';
export type Kind = 'discovery' | 'requirement' | 'planning' | 'build' | 'bug' | 'test' | 'release' | 'environment';
export type Status = 'todo' | 'in_progress' | 'in_review' | 'changes_requested' | 'done';
export type Assignee = { type: 'agent'; role: Role } | { type: 'person'; name: string };

export type Ticket = {
  id: number;
  title: string;
  kind: Kind;
  status: Status;
  assignee: Assignee | null;
  output?: string;
  history: { at: string; by: string; event: string }[];
};

/** Which ticket kinds each agent role picks up. */
export const PICKS_UP: Record<Role, Kind[]> = {
  discovery: ['discovery'],
  ba: ['requirement'],
  pm: ['planning'],
  dev: ['build', 'bug'],
  qa: ['test'],
  devops: ['release', 'environment'],
};

const MOVES: Record<Status, Status[]> = {
  todo: ['in_progress'],
  in_progress: ['in_review', 'todo'],
  in_review: ['done', 'changes_requested'],
  changes_requested: ['in_progress'],
  done: [],
};

export class BoardError extends Error {}

export class Board {
  tickets: Ticket[] = [];
  private nextId = 1;
  now: () => Date;

  constructor(now: () => Date = () => new Date()) {
    this.now = now;
  }

  add(title: string, kind: Kind): Ticket {
    const t: Ticket = { id: this.nextId++, title, kind, status: 'todo', assignee: null, history: [] };
    this.tickets.push(t);
    this.note(t, 'board', 'created');
    return t;
  }

  get(id: number): Ticket {
    const t = this.tickets.find((x) => x.id === id);
    if (!t) throw new BoardError(`no ticket ${id}`);
    return t;
  }

  /** The next ticket an agent role should take: changes requested on its own work first, then the oldest fit. */
  nextFor(role: Role): Ticket | undefined {
    const mine = (t: Ticket) => t.assignee?.type === 'agent' && t.assignee.role === role;
    return this.tickets.find((t) => t.status === 'changes_requested' && mine(t))
      ?? this.tickets.find((t) => t.status === 'todo' && !t.assignee && PICKS_UP[role].includes(t.kind));
  }

  pickUp(id: number, who: Assignee): Ticket {
    const t = this.get(id);
    if (who.type === 'agent' && !PICKS_UP[who.role].includes(t.kind)) {
      throw new BoardError(`${who.role} agent does not pick up ${t.kind} tickets`);
    }
    if (t.assignee && label(t.assignee) !== label(who)) throw new BoardError(`ticket ${id} belongs to ${label(t.assignee)}`);
    this.move(t, 'in_progress', label(who));
    t.assignee = who;
    return t;
  }

  /** Hand work back. Agent work always goes to review; a person may close their own ticket directly. */
  handBack(id: number, output: string, closeDirectly = false): Ticket {
    const t = this.get(id);
    if (!t.assignee) throw new BoardError(`ticket ${id} has no assignee`);
    if (!output.trim()) throw new BoardError('hand-back needs the work or the evidence, not an empty note');
    t.output = output;
    this.move(t, 'in_review', label(t.assignee));
    if (closeDirectly) {
      if (t.assignee.type === 'agent') throw new BoardError('agent work must be reviewed by a person');
      this.move(t, 'done', label(t.assignee));
    }
    return t;
  }

  review(id: number, reviewer: string, accept: boolean, note = ''): Ticket {
    const t = this.get(id);
    if (t.status !== 'in_review') throw new BoardError(`ticket ${id} is not waiting for review`);
    if (t.assignee?.type === 'person' && t.assignee.name === reviewer) throw new BoardError('people do not review their own work');
    this.move(t, accept ? 'done' : 'changes_requested', reviewer, note);
    return t;
  }

  /** Status in one place: counts by status, split between people and agents. */
  summary() {
    const rows: Record<string, Record<Status, number>> = {};
    for (const t of this.tickets) {
      const who = !t.assignee ? 'unassigned' : t.assignee.type === 'agent' ? `agent:${t.assignee.role}` : t.assignee.name;
      rows[who] ??= { todo: 0, in_progress: 0, in_review: 0, changes_requested: 0, done: 0 };
      rows[who][t.status] += 1;
    }
    return rows;
  }

  private move(t: Ticket, to: Status, by: string, note = '') {
    if (!MOVES[t.status].includes(to)) throw new BoardError(`ticket ${t.id} cannot go from ${t.status} to ${to}`);
    t.status = to;
    this.note(t, by, note ? `${to}: ${note}` : to);
  }

  private note(t: Ticket, by: string, event: string) {
    t.history.push({ at: this.now().toISOString(), by, event });
  }
}

export const label = (a: Assignee) => (a.type === 'agent' ? `${a.role} agent` : a.name);
