export class TeamError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}
