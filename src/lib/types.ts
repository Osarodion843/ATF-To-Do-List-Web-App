/** A row of the `list_summaries` view: a list with its item counts. */
export type ListSummary = {
  id: string;
  name: string;
  created_at: string;
  open_count: number;
  total_count: number;
};

/** A to-do item. */
export type Item = {
  id: string;
  list_id: string;
  text: string;
  done: boolean;
  /** UTC ISO timestamp, or null when the item has no due date. */
  due_at: string | null;
  created_at: string;
};

/** An open item due soon or overdue, with the list it belongs to. */
export type DueItem = {
  id: string;
  text: string;
  due_at: string;
  list_id: string;
  list_name: string;
};

/** Result of a form-driven server action. */
export type ActionState = {
  ok?: boolean;
  error?: string;
  /** Echoed back so a rejected input keeps what the user typed. */
  value?: string;
};
