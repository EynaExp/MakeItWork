export const GROUPS = ['Work', 'Friends', 'Family', 'Community', 'Other'] as const;
export type Group = string;
export const COLORS: Record<Group, string> = {
  Work: '#42695b', Friends: '#95602b', Family: '#8d506b', Community: '#546c94', Other: '#726a5f',
};

export interface ContactGroup { name: string; color: string; }
export function defaultGroups(): ContactGroup[] { return GROUPS.map(name => ({ name, color: COLORS[name] })); }
export function groupColor(name: string, groups: ContactGroup[]): string { return groups.find(group => group.name === name)?.color || COLORS[name] || COLORS.Other; }

export interface Person {
  id: string;
  name: string;
  role: string;
  company: string;
  group: Group;
  email: string;
  phone: string;
  location: string;
  website: string;
  notes: string;
  tags: string[];
  favorite: boolean;
  position: { x: number; y: number };
}

export interface Relationship {
  id: string;
  source: string;
  target: string;
  label: string;
  notes: string;
}

export interface Network {
  version: 1;
  name: string;
  demo: boolean;
  groups: ContactGroup[];
  people: Person[];
  relationships: Relationship[];
}

export function newPerson(partial: Partial<Person> = {}): Person {
  return { id: crypto.randomUUID(), name: '', role: '', company: '', group: 'Work', email: '', phone: '', location: '', website: '', notes: '', tags: [], favorite: false, position: { x: 0, y: 0 }, ...partial };
}

export function emptyNetwork(): Network {
  return { version: 1, name: 'My network', demo: false, groups: defaultGroups(), people: [], relationships: [] };
}

export function addGroup(network: Network, name: string, color: string): Network {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Enter a group name.');
  if (trimmed.length > 40) throw new Error('Group names can have up to 40 characters.');
  if (trimmed.toLocaleLowerCase() === 'all') throw new Error('Choose a name other than “All”.');
  if (network.groups.some(group => group.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase())) throw new Error('A group with this name already exists.');
  if (!/^#[\da-f]{6}$/i.test(color)) throw new Error('Choose a valid group color.');
  if (network.groups.length >= 100) throw new Error('You can create up to 100 groups.');
  return { ...network, groups: [...network.groups, { name: trimmed, color }] };
}

export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() || '?';
}

export function removePerson(network: Network, id: string): Network {
  return { ...network, people: network.people.filter(p => p.id !== id), relationships: network.relationships.filter(r => r.source !== id && r.target !== id) };
}

export function findPeople(network: Network, query: string, group: Group | 'All', favorites = false): Person[] {
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return network.people.filter(person => {
    const haystack = [person.name, person.role, person.company, person.location, person.email, person.phone, person.website, person.notes, ...person.tags].join(' ').toLocaleLowerCase();
    return (group === 'All' || person.group === group) && (!favorites || person.favorite) && terms.every(term => haystack.includes(term));
  });
}

export function filterNetwork(network: Network, group: Group | 'All', favorites = false): Network {
  if (group === 'All' && !favorites) return network;
  const people = network.people.filter(person => (group === 'All' || person.group === group) && (!favorites || person.favorite));
  const ids = new Set(people.map(person => person.id));
  return { ...network, people, relationships: network.relationships.filter(connection => ids.has(connection.source) && ids.has(connection.target)) };
}

// Backups are untrusted input. Reconstruct known fields instead of copying objects.
export function parseNetwork(input: unknown): Network {
  const fail = (message: string): never => { throw new Error(message); };
  if (!input || typeof input !== 'object' || Array.isArray(input)) return fail('This file is not a HumanChart backup.');
  const data = input as Record<string, unknown>;
  if (data.version !== 1 || !Array.isArray(data.people) || !Array.isArray(data.relationships)) return fail('Unsupported backup. Choose a HumanChart version 1 JSON file.');
  if (data.people.length > 10000 || data.relationships.length > 50000) return fail('This backup is too large (maximum 10,000 people and 50,000 connections).');
  const text = (v: unknown, field: string, max = 20000): string => {
    if (typeof v !== 'string' || v.length > max) return fail(`Invalid ${field} in backup.`);
    return v;
  };
  const rawGroups = data.groups === undefined ? defaultGroups() : data.groups;
  if (!Array.isArray(rawGroups) || !rawGroups.length || rawGroups.length > 100) return fail('A backup must contain between 1 and 100 groups.');
  const groupNames = new Set<string>(), normalizedNames = new Set<string>();
  const groups: ContactGroup[] = rawGroups.map((raw: unknown) => {
    if (!raw || typeof raw !== 'object') return fail('Invalid group in backup.');
    const group = raw as Record<string, unknown>;
    const name = text(group.name, 'group name', 40).trim(), color = text(group.color, 'group color', 7);
    const normalized = name.toLocaleLowerCase();
    if (!name || normalized === 'all' || normalizedNames.has(normalized)) return fail('The backup contains an empty, reserved, or duplicate group name.');
    if (!/^#[\da-f]{6}$/i.test(color)) return fail('Invalid group color in backup.');
    groupNames.add(name); normalizedNames.add(normalized);
    return { name, color };
  });
  const ids = new Set<string>();
  const people = data.people.map((raw: unknown) => {
    if (!raw || typeof raw !== 'object') return fail('Invalid person in backup.');
    const p = raw as Record<string, unknown>;
    const id = text(p.id, 'person ID', 200);
    if (!id || ids.has(id)) return fail('The backup contains empty or duplicate person IDs.');
    ids.add(id);
    const name = text(p.name, 'name', 200).trim();
    if (!name) return fail('Every person needs a name.');
    if (typeof p.group !== 'string' || !groupNames.has(p.group)) return fail('Unknown contact group.');
    if (!Array.isArray(p.tags) || p.tags.length > 100) return fail('Invalid tags.');
    const position = p.position as { x?: unknown; y?: unknown } | undefined;
    if (!position || typeof position.x !== 'number' || typeof position.y !== 'number' || !Number.isFinite(position.x) || !Number.isFinite(position.y) || Math.abs(position.x) > 1e6 || Math.abs(position.y) > 1e6) return fail('Invalid graph position.');
    return {
      id, name, group: p.group as Group,
      role: text(p.role, 'role', 500), company: text(p.company, 'company', 500),
      email: text(p.email, 'email', 500), phone: text(p.phone, 'phone', 200),
      location: text(p.location, 'location', 500), website: text(p.website, 'website', 2000),
      notes: text(p.notes, 'notes'), tags: p.tags.map(t => text(t, 'tag', 100)),
      favorite: p.favorite === true, position: { x: position.x, y: position.y },
    } satisfies Person;
  });
  const edgeIds = new Set<string>();
  const pairs = new Set<string>();
  const relationships = data.relationships.map((raw: unknown) => {
    if (!raw || typeof raw !== 'object') return fail('Invalid connection.');
    const r = raw as Record<string, unknown>;
    const id = text(r.id, 'connection ID', 200);
    const source = text(r.source, 'connection source', 200), target = text(r.target, 'connection target', 200);
    const pair = JSON.stringify([source, target].sort());
    if (!id || edgeIds.has(id) || !ids.has(source) || !ids.has(target) || source === target || pairs.has(pair)) return fail('The backup contains an invalid or duplicate connection.');
    edgeIds.add(id); pairs.add(pair);
    const label = text(r.label, 'connection label', 200).trim();
    if (!label) return fail('Every connection needs a label.');
    return { id, source, target, label, notes: text(r.notes, 'connection notes') };
  });
  return { version: 1, name: text(data.name, 'network name', 200).trim() || 'My network', demo: data.demo === true, groups, people, relationships };
}

export function autoLayout(people: Person[], relationships: Relationship[]): Person[] {
  if (!people.length) return people;
  // Place the best-connected person centrally, then use rings for a predictable layout.
  const degree = new Map(people.map(p => [p.id, 0]));
  relationships.forEach(r => { degree.set(r.source, (degree.get(r.source) || 0) + 1); degree.set(r.target, (degree.get(r.target) || 0) + 1); });
  const ordered = [...people].sort((a, b) => (degree.get(b.id) || 0) - (degree.get(a.id) || 0));
  const positions = new Map<string, { x: number; y: number }>();
  positions.set(ordered[0].id, { x: 0, y: 0 });
  let index = 1, ring = 1;
  while (index < ordered.length) {
    const count = Math.min(ring * 6, ordered.length - index);
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + i * 2 * Math.PI / count;
      positions.set(ordered[index++].id, { x: Math.round(Math.cos(angle) * ring * 340), y: Math.round(Math.sin(angle) * ring * 220) });
    }
    ring++;
  }
  return people.map(p => ({ ...p, position: positions.get(p.id)! }));
}
