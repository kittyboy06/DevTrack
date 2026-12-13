import { useEffect, useState } from 'react';
import { useAuth } from '../app/AuthContext.jsx';
import { useOrg } from '../app/OrgContext.jsx';
import { taskApi } from '../api/resources.js';
import { ErrorBanner, Modal } from '../components/FeedbackStates.jsx';
import { formatUtcDate } from '../components/StatusBadge.jsx';

export function TaskModal({
  open,
  onClose,
  task,
  defaultProjectId,
  defaultStatus = 'todo',
  projects = [],
  members = [],
  onSaved
}) {
  const { user } = useAuth();
  const { isLeadOrAdmin } = useOrg();

  const [project, setProject] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState('medium');
  const [status, setStatus] = useState('todo');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const isArchivedProject = Boolean(task?.project?.isArchived);
  const isAssignedMember = Boolean(task && task.assignee?._id === user?._id);
  const canEditAll = !isArchivedProject && isLeadOrAdmin;
  const canEditStatusOnly = !isArchivedProject && !isLeadOrAdmin && isAssignedMember;
  const canSubmit = task ? canEditAll || canEditStatusOnly : isLeadOrAdmin;

  useEffect(() => {
    if (!open) {
      return;
    }
    setError(null);
    if (task) {
      setProject(task.project?._id || task.project || '');
      setTitle(task.title || '');
      setDescription(task.description || '');
      setAssignee(task.assignee?._id || '');
      setPriority(task.priority || 'medium');
      setStatus(task.status || 'todo');
      setDueDate(task.dueDate ? formatUtcDate(task.dueDate) : '');
    } else {
      const firstActive = projects.find((p) => !p.isArchived);
      setProject(defaultProjectId || firstActive?._id || '');
      setTitle('');
      setDescription('');
      setAssignee('');
      setPriority('medium');
      setStatus(defaultStatus || 'todo');
      setDueDate('');
    }
  }, [open, task, defaultProjectId, defaultStatus, projects]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) {
      return;
    }
    setError(null);
    setSaving(true);
    try {
      if (task) {
        const body = canEditAll
          ? {
              title,
              description,
              assignee: assignee || null,
              priority,
              status,
              dueDate: dueDate || null
            }
          : { status };
        await taskApi.update(task._id, body);
      } else {
        await taskApi.create({
          project,
          title,
          description,
          assignee: assignee || null,
          priority,
          status,
          dueDate: dueDate || null
        });
      }
      onClose();
      if (onSaved) {
        await onSaved();
      }
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!task || !canEditAll) {
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await taskApi.remove(task._id);
      onClose();
      if (onSaved) {
        await onSaved();
      }
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const activeProjects = projects.filter((p) => !p.isArchived);

  return (
    <Modal open={open} title={task ? 'Task details' : 'New task'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="dt-form">
        <ErrorBanner error={error} />

        {isArchivedProject && (
          <p className="dt-muted" style={{ margin: 0 }}>
            This task belongs to an archived project and is read-only.
          </p>
        )}
        {task && !isArchivedProject && !canSubmit && (
          <p className="dt-muted" style={{ margin: 0 }}>
            Members can update status only on tasks assigned to them.
          </p>
        )}

        {!task && (
          <div className="dt-field">
            <label htmlFor="task-project">Project</label>
            <select
              id="task-project"
              required
              value={project}
              onChange={(e) => setProject(e.target.value)}
            >
              {activeProjects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="dt-field">
          <label htmlFor="task-title">Title</label>
          <input
            id="task-title"
            type="text"
            required
            minLength={3}
            maxLength={120}
            disabled={Boolean(task && !canEditAll)}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Implement cursor pagination"
          />
        </div>

        <div className="dt-field">
          <label htmlFor="task-desc">Description</label>
          <textarea
            id="task-desc"
            rows={3}
            maxLength={2000}
            disabled={Boolean(task && !canEditAll)}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Acceptance criteria or implementation notes"
          />
        </div>

        <div className="dt-form-grid">
          <div className="dt-field">
            <label htmlFor="task-status">Status</label>
            <select
              id="task-status"
              disabled={!canSubmit}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="backlog">Backlog</option>
              <option value="todo">To do</option>
              <option value="in-progress">In progress</option>
              <option value="in-review">In review</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div className="dt-field">
            <label htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
              disabled={Boolean(task && !canEditAll)}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        <div className="dt-form-grid">
          <div className="dt-field">
            <label htmlFor="task-assignee">Assignee</label>
            <select
              id="task-assignee"
              disabled={Boolean(task && !canEditAll)}
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.user._id} value={m.user._id}>
                  {m.user.name}
                </option>
              ))}
            </select>
          </div>

          <div className="dt-field">
            <label htmlFor="task-due">Due date</label>
            <input
              id="task-due"
              type="date"
              disabled={Boolean(task && !canEditAll)}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>

        <div className="dt-form-actions dt-form-actions-split">
          {task && canEditAll ? (
            <button
              type="button"
              className="dt-btn dt-btn-secondary dt-danger-text"
              disabled={saving}
              onClick={handleDelete}
            >
              Delete task
            </button>
          ) : (
            <span />
          )}
          <div className="dt-form-actions">
            <button type="button" className="dt-btn dt-btn-secondary" onClick={onClose}>
              {canSubmit ? 'Cancel' : 'Close'}
            </button>
            {canSubmit && (
              <button type="submit" className="dt-btn dt-btn-primary" disabled={saving}>
                {saving ? 'Saving...' : task ? 'Save task' : 'Create task'}
              </button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
