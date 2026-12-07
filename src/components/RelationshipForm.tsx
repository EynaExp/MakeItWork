import { useState, type FormEvent } from 'react';
import { ArrowLeftRight, Check, Trash2 } from 'lucide-react';
import { type Person, type Relationship } from '../model';
import { Modal } from './Modal';

export function RelationshipForm({ people, relationships, relationship, source, target, onSave, onDelete, onClose }: { people: Person[]; relationships: Relationship[]; relationship?: Relationship; source?: string; target?: string; onSave: (r: Relationship) => void; onDelete: (r: Relationship) => void; onClose: () => void }) {
  const [from, setFrom] = useState(relationship?.source || source || people[0]?.id || '');
  const [to, setTo] = useState(relationship?.target || target || '');
  const [label, setLabel] = useState(relationship?.label || 'Knows');
  const [notes, setNotes] = useState(relationship?.notes || '');
  const [error, setError] = useState('');
  const labelSuggestions = [...new Map([
    ...relationships.map(connection => connection.label),
    'Knows', 'Friends', 'Family', 'Worked with', 'Collaborates with', 'Introduced by', 'Mentors', 'Neighbors',
  ].map(name => name.trim()).filter(Boolean).map(name => [name.toLocaleLowerCase(), name])).values()];
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!from || !to || from === to) { setError('Choose two different people to connect.'); return; }
    if (relationships.some(r => r.id !== relationship?.id && ((r.source === from && r.target === to) || (r.source === to && r.target === from)))) { setError('These people are already connected. Click their connection to edit it.'); return; }
    if (!label.trim()) { setError('Give this connection a label.'); return; }
    onSave({ id: relationship?.id || crypto.randomUUID(), source: from, target: to, label: label.trim(), notes });
  }
  return <Modal title={relationship ? 'Edit connection' : 'Add connection'} subtitle="How do these two people know each other?" onClose={onClose}>
    <form onSubmit={submit}>
      <div className="form-body">
        <label className="field">First person<select required value={from} onChange={e => setFrom(e.target.value)}><option value="">Choose a person</option>{people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <div className="connection-divider"><span /><ArrowLeftRight size={18} /><span /></div>
        <label className="field">Second person<select required value={to} onChange={e => setTo(e.target.value)}><option value="">Choose a person</option>{people.filter(p => p.id !== from).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label className="field">Relationship name<input required maxLength={200} list="relationship-labels" aria-describedby="relationship-name-hint" value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Business partner or School friend" /><datalist id="relationship-labels">{labelSuggestions.map(name => <option value={name} key={name} />)}</datalist></label>
        <p className="field-hint" id="relationship-name-hint">Type any name or choose a suggestion. Names used in your network appear as suggestions for other connections.</p>
        <div className="field"><label htmlFor="relationship-notes">Connection notes</label><textarea id="relationship-notes" rows={3} maxLength={20000} placeholder="Where they met, what they worked on, who introduced them…" value={notes} onChange={e => setNotes(e.target.value)} /></div>
        <p className="field-hint">Connections are mutual. Use the notes for directional details, such as who introduced whom.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
      <div className="modal-footer">{relationship ? <button className="button danger-text" type="button" onClick={() => onDelete(relationship)}><Trash2 size={15} />Remove</button> : <span />}<div><button className="button secondary" type="button" onClick={onClose}>Cancel</button><button className="button primary" type="submit"><Check size={16} />{relationship ? 'Save changes' : 'Add connection'}</button></div></div>
    </form>
  </Modal>;
}
