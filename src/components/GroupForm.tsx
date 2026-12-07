import { useState, type FormEvent } from 'react';
import { Check, Plus } from 'lucide-react';
import { type ContactGroup } from '../model';
import { Modal } from './Modal';

const choices = [
  { color: '#42695b', name: 'Green' }, { color: '#546c94', name: 'Blue' },
  { color: '#95602b', name: 'Amber' }, { color: '#8d506b', name: 'Rose' },
  { color: '#765b91', name: 'Violet' }, { color: '#a24d39', name: 'Terracotta' },
  { color: '#726a5f', name: 'Stone' }, { color: '#367781', name: 'Teal' },
];

export function GroupForm({ groups, onSave, onClose }: { groups: ContactGroup[]; onSave: (name: string, color: string) => void; onClose: () => void }) {
  const [name, setName] = useState('');
  const [color, setColor] = useState(choices[groups.length % choices.length].color);
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    try { onSave(name, color); } catch (error) { setError(error instanceof Error ? error.message : 'Could not create this group.'); }
  }
  return <Modal title="New group" subtitle="Organize people by a shared connection, team, or purpose." onClose={onClose}>
    <form onSubmit={submit}><div className="form-body">
      <label className="field">Group name<input autoFocus required maxLength={40} placeholder="e.g. Clients or University" value={name} onChange={event => { setName(event.target.value); setError(''); }} /></label>
      <fieldset className="group-field"><legend>Color</legend><div className="color-choices">{choices.map(choice => <button type="button" key={choice.color} aria-label={choice.name} aria-pressed={color === choice.color} className={`color-choice ${color === choice.color ? 'chosen' : ''}`} style={{ background: choice.color }} onClick={() => setColor(choice.color)}>{color === choice.color && <Check size={16} />}</button>)}</div></fieldset>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div><div className="modal-footer"><span /><div><button className="button secondary" type="button" onClick={onClose}>Cancel</button><button className="button primary" type="submit"><Plus size={16} />Create group</button></div></div></form>
  </Modal>;
}
