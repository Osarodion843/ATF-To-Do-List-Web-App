/** A row of the `list_summaries` view: a list with its item counts. */
export type ListSummary = {
  id: string;
  name: string;
  created_at: string;
  open_count: number;
  total_count: number;
};

/** Result of a form-driven server action. */
export type ActionState = {
  ok?: boolean;
  error?: string;
  /** Echoed back so a rejected input keeps what the user typed. */
  value?: string;
};
