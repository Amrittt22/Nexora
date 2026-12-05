import type { Dispatch, SetStateAction } from 'react'

type SortField = 'createdAt' | 'updatedAt' | 'dueDate' | 'title' | 'priority'

export function TaskPaginationBar({
  page,
  pageSize,
  totalTasks,
  totalPages,
  sortBy,
  sortOrder,
  isLoadingPage,
  onPageChange,
  onPageSizeChange,
  onSortByChange,
  onSortOrderToggle,
}: {
  page: number
  pageSize: number
  totalTasks: number
  totalPages: number
  sortBy: SortField
  sortOrder: 'asc' | 'desc'
  isLoadingPage: boolean
  onPageChange: Dispatch<SetStateAction<number>>
  onPageSizeChange: (size: number) => void
  onSortByChange: (sortBy: SortField) => void
  onSortOrderToggle: () => void
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 text-sm text-quiet">
        <span>
          {totalTasks === 0
            ? 'No tasks'
            : `Showing ${(page - 1) * pageSize + 1}–${Math.min(
                page * pageSize,
                totalTasks,
              )} of ${totalTasks}`}
        </span>

        <select
          aria-label="Tasks per page"
          value={pageSize}
          onChange={(event) => {
            onPageSizeChange(Number(event.target.value))
            onPageChange(1)
          }}
          className="rounded-md border border-line bg-panel px-2 py-1"
        >
          <option value={10}>10 per page</option>
          <option value={20}>20 per page</option>
          <option value={50}>50 per page</option>
          <option value={100}>100 per page</option>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-sm text-quiet" htmlFor="task-sort">
          Sort:
        </label>

        <select
          id="task-sort"
          value={sortBy}
          onChange={(event) => {
            onSortByChange(event.target.value as SortField)
            onPageChange(1)
          }}
          className="rounded-md border border-line bg-panel px-2 py-1 text-sm"
        >
          <option value="createdAt">Created date</option>
          <option value="updatedAt">Updated date</option>
          <option value="dueDate">Due date</option>
          <option value="title">Title</option>
          <option value="priority">Priority</option>
        </select>

        <button
          type="button"
          onClick={() => {
            onSortOrderToggle()
            onPageChange(1)
          }}
          className="rounded-md border border-line px-3 py-1 text-sm"
          aria-label={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}
        >
          {sortOrder === 'asc' ? 'Ascending ↑' : 'Descending ↓'}
        </button>

        <button
          type="button"
          disabled={page <= 1 || isLoadingPage}
          onClick={() => onPageChange((current) => current - 1)}
          className="rounded-md border border-line px-3 py-1 text-sm disabled:opacity-40"
        >
          Previous
        </button>

        <span
          className="text-sm text-quiet"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          Page {page} of {Math.max(1, totalPages)}
        </span>

        <button
          type="button"
          disabled={page >= totalPages || isLoadingPage}
          onClick={() => onPageChange((current) => current + 1)}
          className="rounded-md border border-line px-3 py-1 text-sm disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  )
}
