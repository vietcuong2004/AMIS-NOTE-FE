import React, { useMemo, useState } from 'react';
import { Plus, RotateCw, Search } from 'lucide-react';
import {
  DocumentTask,
  DocumentTaskStatus,
  formatTaskDateDisplay,
} from '../utils/documentTasksStore';

interface DocumentTasksTabProps {
  tasks: DocumentTask[];
  onCreateTask: () => void;
  onOpenTask: (task: DocumentTask) => void;
  onUpdateStatus: (taskId: string, status: DocumentTaskStatus) => void;
  onRefresh?: () => void;
}

const STATUS_CONFIG: Record<
  DocumentTaskStatus,
  { label: string; dotClass: string; pillClass: string; next: DocumentTaskStatus }
> = {
  todo: {
    label: 'Chưa thực hiện',
    dotClass: 'bg-gray-400',
    pillClass: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
    next: 'in_progress',
  },
  in_progress: {
    label: 'Đang thực hiện',
    dotClass: 'bg-[#1f59b6]',
    pillClass: 'bg-blue-50 text-[#1f59b6] hover:bg-blue-100',
    next: 'done',
  },
  done: {
    label: 'Hoàn thành',
    dotClass: 'bg-[#00a859]',
    pillClass: 'bg-emerald-50 text-[#00a859] hover:bg-emerald-100',
    next: 'todo',
  },
};

export const DocumentTasksTab: React.FC<DocumentTasksTabProps> = ({
  tasks,
  onCreateTask,
  onOpenTask,
  onUpdateStatus,
  onRefresh,
}) => {
  const [query, setQuery] = useState('');

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter((task) => {
      const haystack = `${task.title} ${task.description} ${task.assignee?.name ?? ''} ${task.tags.join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [tasks, query]);

  return (
    <div
      data-doc-tasks-tab
      className="flex flex-1 min-w-0 flex-col overflow-y-auto bg-[var(--ui-subtle)]/35 px-4 py-4 sm:px-6"
    >
      <div className="flex flex-1 min-h-0 w-full flex-col space-y-3">
        <h2 className="text-base sm:text-lg font-bold text-[var(--ui-text)]">
          Công việc liên quan
        </h2>

        {/* Full-width white card container */}
        <div className="flex flex-1 min-h-0 flex-col rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 space-y-3 shadow-2xs">
          {/* Toolbar: Search on left | + Tạo công việc & Refresh on right */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-64">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-muted)]"
              />
              <input
                type="search"
                aria-label="Tìm kiếm công việc"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm kiếm"
                className="w-full rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] pl-8 pr-3 py-1.5 text-xs text-[var(--ui-text)] placeholder:text-[var(--ui-muted)] focus:border-[#1f59b6] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCreateTask}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1f59b6] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#194b9b] transition-colors cursor-pointer"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Tạo công việc</span>
              </button>
              <button
                type="button"
                aria-label="Làm mới danh sách công việc"
                title="Làm mới"
                onClick={() => {
                  setQuery('');
                  onRefresh?.();
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-text-secondary)] hover:bg-[var(--ui-hover)] transition-colors cursor-pointer"
              >
                <RotateCw aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Tasks table */}
          <div className="flex-1 overflow-auto rounded-md border border-[var(--ui-border)] bg-[var(--ui-surface)]">
            <table className="w-full min-w-[780px] table-fixed border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--ui-border)] bg-[var(--ui-subtle)]/60 text-[var(--ui-text)]">
                  <th className="relative w-14 px-3 py-2.5 font-semibold text-center after:pointer-events-none after:absolute after:right-0 after:top-1/2 after:h-3.5 after:w-px after:-translate-y-1/2 after:bg-[var(--ui-border)]">
                    STT
                  </th>
                  <th className="relative w-[22%] px-3 py-2.5 font-semibold after:pointer-events-none after:absolute after:right-0 after:top-1/2 after:h-3.5 after:w-px after:-translate-y-1/2 after:bg-[var(--ui-border)]">
                    Tên công việc
                  </th>
                  <th className="relative w-[34%] px-3 py-2.5 font-semibold after:pointer-events-none after:absolute after:right-0 after:top-1/2 after:h-3.5 after:w-px after:-translate-y-1/2 after:bg-[var(--ui-border)]">
                    Mô tả
                  </th>
                  <th className="relative w-[16%] px-3 py-2.5 font-semibold after:pointer-events-none after:absolute after:right-0 after:top-1/2 after:h-3.5 after:w-px after:-translate-y-1/2 after:bg-[var(--ui-border)]">
                    Tình trạng công việc
                  </th>
                  <th className="relative w-[12%] px-3 py-2.5 font-semibold after:pointer-events-none after:absolute after:right-0 after:top-1/2 after:h-3.5 after:w-px after:-translate-y-1/2 after:bg-[var(--ui-border)]">
                    Hạn hoàn thành
                  </th>
                  <th className="w-[16%] px-3 py-2.5 font-semibold">
                    Người thực hiện
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center text-xs text-[var(--ui-muted)]"
                    >
                      {tasks.length === 0
                        ? 'Chưa có công việc nào được tạo từ tài liệu này. Bấm "+ Tạo công việc" hoặc bôi đen / bấm chuột phải vào nội dung để tạo công việc.'
                        : 'Không tìm thấy công việc phù hợp.'}
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task, idx) => {
                    const statusCfg = STATUS_CONFIG[task.status];
                    return (
                      <tr
                        key={task.id}
                        data-task-row={task.id}
                        className="border-b border-[var(--ui-border)] hover:bg-[var(--ui-hover)]/40 transition-colors"
                      >
                        <td className="px-3 py-2.5 text-center text-[var(--ui-text-secondary)]">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => onOpenTask(task)}
                            title={task.title}
                            className="block w-full truncate text-left font-medium text-[#1f59b6] hover:underline cursor-pointer"
                          >
                            {task.title}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-[var(--ui-text-secondary)] truncate" title={task.description}>
                          {task.description}
                        </td>
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            title="Bấm để chuyển tình trạng"
                            onClick={() => onUpdateStatus(task.id, statusCfg.next)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${statusCfg.pillClass}`}
                          >
                            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${statusCfg.dotClass}`} />
                            <span>{statusCfg.label}</span>
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-[var(--ui-text-secondary)] whitespace-nowrap">
                          {formatTaskDateDisplay(task.dueDate)}
                        </td>
                        <td className="px-3 py-2.5">
                          {task.assignee ? (
                            <div className="flex items-center gap-2 min-w-0" title={task.assignee.name}>
                              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-200 text-[10px] font-semibold text-gray-700">
                                {task.assignee.avatar ? (
                                  <img
                                    src={task.assignee.avatar}
                                    alt={task.assignee.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  task.assignee.name.charAt(0).toUpperCase()
                                )}
                              </span>
                              <span className="truncate text-[var(--ui-text)]">
                                {task.assignee.name}
                              </span>
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
