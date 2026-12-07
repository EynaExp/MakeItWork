import { ArrowRight, Plus } from 'lucide-react';
import { type Group, type Person } from '../model';
import { Avatar } from './PersonPanel';
import { useGroups } from './GroupsContext';

export function GroupsView({ people, allPeople, onOpenGroup, onSelect, onAdd }: { people: Person[]; allPeople: Person[]; onOpenGroup: (group: Group) => void; onSelect: (id: string) => void; onAdd: (group: Group) => void }) {
  const { groups } = useGroups();
  return <div className="groups-view" aria-label="Your groups">
    <div className="groups-grid">{groups.map(({ name: group, color }) => {
      const members = people.filter(person => person.group === group).sort((a, b) => a.name.localeCompare(b.name));
      const total = allPeople.filter(person => person.group === group).length;
      return <section className="group-card" key={group} aria-label={`${group} group`}>
        <header><span className="dot" style={{ background: color }} /><h2>{group}</h2><span className="group-member-count">{members.length === total ? total : `${members.length} of ${total}`}</span></header>
        <div className="group-members">{members.slice(0, 5).map(person => <button className="group-member" key={person.id} onClick={() => onSelect(person.id)}><Avatar person={person} /><span><strong>{person.name}</strong><small>{person.role || person.company || 'No role added'}</small></span><ArrowRight size={14} /></button>)}{!members.length && <p className="group-empty">{total ? 'No matching people.' : 'No people in this group yet.'}</p>}{members.length > 5 && <span className="group-more">+ {members.length - 5} more people</span>}</div>
        <footer><button className="group-open" onClick={() => onOpenGroup(group)}>Show in graph<ArrowRight size={14} /></button><button className="icon-button" onClick={() => onAdd(group)} aria-label={`Add person to ${group}`} title={`Add person to ${group}`}><Plus size={16} /></button></footer>
      </section>;
    })}</div>
  </div>;
}
