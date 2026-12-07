import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Pencil, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { roleSchema } from '@shared/schemas/index.js';
import {
  ADMIN_ONLY_AREAS,
  PERMISSIONS,
  PERMISSION_GROUPS,
  PERMISSION_LABELS,
  cleanPermissions,
} from '@shared/permissions.js';
import { api } from '@/api/client.js';
import { useApi } from '@/hooks/useApi.js';
import { useForm } from '@/hooks/useForm.js';
import { useToast } from '@/context/ToastContext.jsx';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Loader,
  Modal,
  PageHeader,
  Switch,
  TextInput,
} from '@/components/ui/index.js';

/** Parts of the system that are always for admins only, shown locked so nobody expects to find them. */
function AdminOnlyList() {
  return (
    <div className="role-admin-only">
      <div className="row" style={{ gap: 8 }}>
        <Lock size={15} />
        <strong>Always admin only</strong>
      </div>
      <p className="small muted" style={{ margin: '4px 0 8px' }}>
        These can never be given to a role, so company-sensitive data stays with admins.
      </p>
      <ul className="small">
        {ADMIN_ONLY_AREAS.map((area) => (
          <li key={area}>{area}</li>
        ))}
      </ul>
    </div>
  );
}

function RoleModal({ role, onClose, onSaved }) {
  const toast = useToast();
  const form = useForm(roleSchema, {
    name: role?.name ?? '',
    description: role?.description ?? '',
    permissions: role?.permissions ?? [],
  });
  const selected = form.values.permissions;

  const toggle = (key, on) => {
    let next = on ? [...selected, key] : selected.filter((p) => p !== key);
    // Adding and editing items includes seeing the item list.
    if (on && key === PERMISSIONS.ITEMS_MANAGE) next.push(PERMISSIONS.ITEMS_VIEW);
    if (!on && key === PERMISSIONS.ITEMS_VIEW) next = next.filter((p) => p !== PERMISSIONS.ITEMS_MANAGE);
    form.setValue('permissions', cleanPermissions(next));
  };

  const submit = form.handleSubmit(async (data) => {
    const saved = role ? await api.put(`/roles/${role.id}`, data) : await api.post('/roles', data);
    toast.success(role ? 'Role updated' : 'Role created', saved.name);
    onSaved();
  });

  return (
    <Modal
      open
      onClose={onClose}
      busy={form.submitting}
      size="lg"
      title={role ? `Edit role · ${role.name}` : 'New role'}
      description="Tick what users with this role may use. Changes apply to them straight away."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} loading={form.submitting}>
            {role ? 'Save changes' : 'Create role'}
          </Button>
        </>
      }
    >
      <form className="stack" onSubmit={submit} noValidate>
        <div className="grid-2">
          <TextInput label="Role name" required placeholder="e.g. Store keeper" {...form.bind('name')} />
          <TextInput label="Description" placeholder="Optional" {...form.bind('description')} />
        </div>
        <div className="role-grid">
          {PERMISSION_GROUPS.map((group) => (
            <div key={group.title} className="role-group">
              <div className="form-section-title">{group.title}</div>
              <div className="stack-sm">
                {group.items.map((item) => (
                  <div key={item.key} className="role-permission">
                    <Switch
                      checked={selected.includes(item.key)}
                      onChange={(on) => toggle(item.key, on)}
                      label={item.label}
                      description={item.description}
                    />
                    {item.sensitive && <Badge tone="warning">Shows buying prices</Badge>}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <AdminOnlyList />
        </div>
        {form.errors.permissions && <Alert tone="danger">{form.errors.permissions}</Alert>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

/** Roles for staff accounts and what each one may use. Admins only. */
export function RolesPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data: roles, loading, error, reload } = useApi('/roles');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const saved = () => {
    setEditing(null);
    reload();
  };

  const remove = async () => {
    try {
      await api.delete(`/roles/${deleting.id}`);
      toast.success('Role deleted', deleting.name);
      setDeleting(null);
      reload();
    } catch (err) {
      toast.fromError(err, 'Could not delete');
      throw err;
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Roles & access"
        description="Admins have full access. Staff can use only what their role allows. Create a role, tick what it can use, then give it to users."
        actions={
          <>
            <Button icon={Users} onClick={() => navigate('/users')}>
              Users
            </Button>
            <Button variant="primary" icon={Plus} onClick={() => setEditing('new')}>
              New role
            </Button>
          </>
        }
      />

      {loading && !roles && <Loader />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {roles && roles.length === 0 && (
        <EmptyState icon={ShieldCheck} title="No roles yet" message="Create a role to give staff access." />
      )}

      <div className="role-cards">
        {roles?.map((role) => (
          <div key={role.id} className="card role-card">
            <div className="row-between" style={{ alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ margin: 0 }}>{role.name}</h3>
                {role.description && <div className="small muted">{role.description}</div>}
              </div>
              <div className="row" style={{ gap: 4 }}>
                <Button
                  size="sm"
                  variant="ghost"
                  iconOnly
                  icon={Pencil}
                  title="Edit"
                  onClick={() => setEditing(role)}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  iconOnly
                  icon={Trash2}
                  title={role.userCount ? 'Move its users to another role first' : 'Delete'}
                  disabled={role.userCount > 0}
                  onClick={() => setDeleting(role)}
                />
              </div>
            </div>
            <div className="small muted" style={{ margin: '8px 0' }}>
              {role.userCount} user{role.userCount === 1 ? '' : 's'}
            </div>
            <div className="row-wrap" style={{ gap: 6 }}>
              {role.permissions.length ? (
                role.permissions.map((p) => <Badge key={p}>{PERMISSION_LABELS[p]}</Badge>)
              ) : (
                <span className="small muted">No access yet. Click edit to choose what this role can use.</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {roles && (
        <div className="card" style={{ padding: 16 }}>
          <AdminOnlyList />
        </div>
      )}

      {editing && (
        <RoleModal role={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={saved} />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        danger
        title="Delete role"
        message={deleting ? `Delete the role "${deleting.name}"? This cannot be undone.` : ''}
        confirmLabel="Delete"
      />
    </div>
  );
}
