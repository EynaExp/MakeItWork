import { useState, type FormEvent } from 'react';
import { Check, Plus } from 'lucide-react';
import { newPerson, type Group, type Person } from '../model';
import { Modal } from './Modal';
import { useGroups } from './GroupsContext';

export function PersonForm({ person, initialGroup = 'Work', onSave, onClose }: { person?: Person; initialGroup?: Group; onSave: (person: Person) => void; onClose: () => void }) {
  const { groups } = useGroups();
  const [draft, setDraft] = useState<Person>(() => person ? { ...person } : newPerson({ group: groups.some(group => group.name === initialGroup) ? initialGroup : groups[0].name }));
  const [tags, setTags] = useState(draft.tags.join(', '));
  const [error, setError] = useState('');
  const set = (key: keyof Person, value: string) => setDraft(prev => ({ ...prev, [key]: value }));
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.name.trim()) { setError('Add a name so you can find this person later.'); return; }
    const parsedTags = [...new Set(tags.split(',').map(t => t.trim()).filter(Boolean))];
    if (parsedTags.length > 100 || parsedTags.some(t => t.length > 100)) { setError('Use up to 100 tags, each 100 characters or fewer.'); return; }
    if (draft.website.trim()) {
      try { const url = new URL(draft.website.includes('://') ? draft.website : `https://${draft.website}`); if (!['https:', 'http:'].includes(url.protocol) || !url.hostname.includes('.')) throw new Error(); }
      catch { setError('Enter a valid website, such as example.com.'); return; }
    }
    onSave({ ...draft, name: draft.name.trim(), role: draft.role.trim(), company: draft.company.trim(), tags: parsedTags, website: draft.website.trim() });
  }
  return <Modal title={person ? 'Edit person' : 'Add person'} subtitle="Contact details, group, and notes." onClose={onClose} wide>
    <form onSubmit={submit}>
      <div className="form-body">
        <label className="field">Full name <span className="required">*</span><input autoFocus required maxLength={200} placeholder="e.g. Maya Chen" value={draft.name} onChange={e => set('name', e.target.value)} /></label>
        <div className="form-row"><label className="field">Role / what they do<input maxLength={500} placeholder="e.g. Creative director" value={draft.role} onChange={e => set('role', e.target.value)} /></label><label className="field">Company<input maxLength={500} placeholder="e.g. Studio North" value={draft.company} onChange={e => set('company', e.target.value)} /></label></div>
        <fieldset className="group-field"><legend>Group</legend>{groups.length > 8 ? <select className="group-select" aria-label="Group" value={draft.group} onChange={event => set('group', event.target.value)}>{groups.map(group => <option key={group.name} value={group.name}>{group.name}</option>)}</select> : <div className="group-choices">{groups.map(({ name: group, color }) => <button type="button" key={group} className={`group-choice ${draft.group === group ? 'chosen' : ''}`} aria-pressed={draft.group === group} onClick={() => set('group', group)}><span className="dot" style={{ background: color }} />{group}{draft.group === group && <Check size={12} />}</button>)}</div>}</fieldset>
        <div className="form-row"><label className="field">Email<input type="email" maxLength={500} placeholder="name@example.com" value={draft.email} onChange={e => set('email', e.target.value)} /></label><label className="field">Phone<input type="tel" maxLength={200} placeholder="+1 555 010 0123" value={draft.phone} onChange={e => set('phone', e.target.value)} /></label></div>
        <div className="form-row"><label className="field">Location<input maxLength={500} placeholder="City, country" value={draft.location} onChange={e => set('location', e.target.value)} /></label><label className="field">Website<input maxLength={2000} placeholder="example.com" value={draft.website} onChange={e => set('website', e.target.value)} /></label></div>
        <div className="field"><label htmlFor="person-tags">Skills & tags</label><input id="person-tags" aria-describedby="person-tags-hint" maxLength={10000} placeholder="Design, fundraising, knows a great plumber…" value={tags} onChange={e => setTags(e.target.value)} /><span id="person-tags-hint" className="field-hint">Separate tags with commas. Search these when you need a hand.</span></div>
        <div className="field"><label htmlFor="person-notes">Notes</label><textarea id="person-notes" maxLength={20000} rows={3} placeholder="How did you meet? What would you call them for?" value={draft.notes} onChange={e => set('notes', e.target.value)} /></div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
      <div className="modal-footer"><span>Only their name is required.</span><div><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="submit" className="button primary">{person ? <Check size={16} /> : <Plus size={16} />}{person ? 'Save changes' : 'Add person'}</button></div></div>
    </form>
  </Modal>;
}
