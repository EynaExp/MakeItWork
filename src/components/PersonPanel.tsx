import { ArrowUpRight, BriefcaseBusiness, ChevronRight, Link2, Mail, MapPin, Pencil, Phone, Plus, Star, Trash2, X } from 'lucide-react';
import { initials, type Network, type Person, type Relationship } from '../model';
import { useGroups } from './GroupsContext';

export function Avatar({ person, large = false }: { person: Person; large?: boolean }) {
  const { colorFor } = useGroups();
  const color = colorFor(person.group);
  return <span className={`avatar ${large ? 'avatar-large' : ''}`} style={{ background: `${color}18`, color }}>{initials(person.name)}</span>;
}

export function PersonPanel({ person, network, onClose, onEdit, onDelete, onFavorite, onConnect, onSelect, onRelationship, onTag }: { person: Person; network: Network; onClose: () => void; onEdit: () => void; onDelete: () => void; onFavorite: () => void; onConnect: () => void; onSelect: (id: string) => void; onRelationship: (r: Relationship) => void; onTag: (tag: string) => void }) {
  const { colorFor } = useGroups();
  const color = colorFor(person.group);
  const relationships = network.relationships.filter(r => r.source === person.id || r.target === person.id);
  return <aside className="person-panel" aria-label={`${person.name}'s details`}>
    <div className="panel-top"><span>Person details</span><div><button className={`icon-button ${person.favorite ? 'is-favorite' : ''}`} aria-label={person.favorite ? 'Remove from favorites' : 'Add to favorites'} onClick={onFavorite}><Star size={17} fill={person.favorite ? 'currentColor' : 'none'} /></button><button className="icon-button" onClick={onClose} aria-label="Close person details"><X size={18} /></button></div></div>
    <div className="panel-scroll">
      <div className="profile-intro"><Avatar person={person} large /><span className="group-badge" style={{ color, background: `${color}13` }}><span className="dot" style={{ background: color }} />{person.group}</span><h2>{person.name}</h2><p>{person.role || 'A person in your network'}</p>{person.company && <span className="profile-company"><BriefcaseBusiness size={13} />{person.company}</span>}</div>
      <div className="profile-actions"><button className="button secondary" onClick={onEdit}><Pencil size={14} />Edit person</button><button className="button primary-soft" onClick={onConnect}><Link2 size={14} />Connect</button></div>
      {(person.email || person.phone || person.location || person.website) && <div className="contact-block">{person.email && <div><Mail size={15} /><span>{person.email}</span></div>}{person.phone && <div><Phone size={15} /><span>{person.phone}</span></div>}{person.location && <div><MapPin size={15} /><span>{person.location}</span></div>}{person.website && <div><ArrowUpRight size={15} /><span>{person.website}</span></div>}</div>}
      <section className="profile-section"><h3>Skills & tags <span>{person.tags.length}</span></h3>{person.tags.length ? <div className="tags">{person.tags.map(tag => <button className="tag" key={tag} onClick={() => onTag(tag)}>{tag}</button>)}</div> : <button className="empty-link" onClick={onEdit}>+ Add what they’re good at</button>}</section>
      <section className="profile-section"><h3><span className="section-heading">Notes</span><button className="icon-button small" aria-label="Edit notes" onClick={onEdit}><Pencil size={13} /></button></h3>{person.notes ? <p className="person-notes">{person.notes}</p> : <button className="empty-link" onClick={onEdit}>Add notes</button>}</section>
      <section className="profile-section"><h3>Connections <span>{relationships.length}</span><button className="icon-button small" onClick={onConnect} aria-label="Add connection for this person"><Plus size={15} /></button></h3><div className="connection-list">{relationships.map(r => {
        const other = network.people.find(p => p.id === (r.source === person.id ? r.target : r.source))!;
        return <div className="connection-item" key={r.id}><button className="connection-person" onClick={() => onSelect(other.id)}><Avatar person={other} /><span><strong>{other.name}</strong><small>{other.role || other.group}</small></span><ChevronRight size={14} /></button><button className="relationship-pill" onClick={() => onRelationship(r)} title="Edit this connection">{r.label}<Pencil size={10} /></button></div>;
      })}{!relationships.length && <p className="empty-copy">No connections yet. Link them to someone they know.</p>}</div></section>
      <button className="delete-person" onClick={onDelete}><Trash2 size={14} />Remove person</button>
    </div>
  </aside>;
}
