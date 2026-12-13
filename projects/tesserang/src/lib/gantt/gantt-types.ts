export type TngGanttId = string | number;
export type TngGanttScale = 'day' | 'week' | 'month';

export interface TngGanttTask {
  id: TngGanttId;
  name: string;
  /** First day of the task. A Date or an ISO string (YYYY-MM-DD). The type is kept when the task is edited. */
  start: Date | string;
  /** Last day of the task (inclusive). Defaults to `start`. */
  end?: Date | string;
  /** 0 to 100. */
  progress?: number;
  /** Id of the summary task this one belongs to. */
  parent?: TngGanttId;
  /** Ids of tasks that must finish before this one starts. */
  dependsOn?: TngGanttId[];
  /** Any CSS colour for the bar. */
  color?: string;
  /** Draws a diamond on `start` instead of a bar. */
  milestone?: boolean;
}

/** A task as laid out in the chart. */
export interface TngGanttRow {
  task: TngGanttTask;
  id: TngGanttId;
  index: number;
  depth: number;
  /** Day numbers (days since 1970-01-01), end inclusive. */
  s: number;
  e: number;
  progress: number;
  /** A summary row: its span and progress come from its children. */
  group: boolean;
  expanded: boolean;
}

export interface TngGanttChange {
  task: TngGanttTask;
  start: Date | string;
  end: Date | string;
}

export interface TngGanttLabels {
  task: string;
  today: string;
  day: string;
  week: string;
  month: string;
  expand: string;
  collapse: string;
  /** Text for a duration in days. */
  days: (n: number) => string;
}

export const TNG_GANTT_LABELS: TngGanttLabels = {
  task: 'Task',
  today: 'Today',
  day: 'Day',
  week: 'Week',
  month: 'Month',
  expand: 'Expand',
  collapse: 'Collapse',
  days: (n) => `${n}d`,
};
