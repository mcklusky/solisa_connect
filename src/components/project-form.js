import { Form } from './dialog';
import { Field } from './ui';

export const PROJECTS = '/api/projects';

export function ProjectForm({ project, submitLabel, onSave, onClose }) {
  return <Form submitLabel={submitLabel} onCancel={onClose} onSubmit={async (values) => { await onSave(values); onClose(); }}>
    <Field label="Name" name="name" minLength={2} maxLength={120} defaultValue={project?.name} required autoFocus />
    <Field label="What is it for" name="description" maxLength={500} defaultValue={project?.description || ''} />
  </Form>;
}
