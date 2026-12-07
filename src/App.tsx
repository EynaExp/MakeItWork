import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReactFlowProvider, type Connection } from '@xyflow/react';
import { ArrowDownToLine, ArrowRight, ArrowUpFromLine, Check, CheckCheck, CircleHelp, LayoutGrid, Link2, List, LoaderCircle, Network as NetworkIcon, Plus, Search, Settings2, ShieldCheck, Star, Users, X } from 'lucide-react';
import { addGroup, autoLayout, emptyNetwork, filterNetwork, findPeople, groupColor, parseNetwork, removePerson, type Group, type Network, type Person, type Relationship } from './model';
import { demoNetwork } from './demo';
import { exportBackup, loadNetwork, saveNetwork } from './storage';
import { Modal } from './components/Modal';
import { PersonForm } from './components/PersonForm';
import { RelationshipForm } from './components/RelationshipForm';
import { Avatar, PersonPanel } from './components/PersonPanel';
import { NetworkGraph } from './components/NetworkGraph';
import { GroupsView } from './components/GroupsView';
import { GroupsProvider } from './components/GroupsContext';
import { GroupForm } from './components/GroupForm';

type Dialog = { type: 'person'; person?: Person; group?: Group } | { type: 'group' } | { type: 'relationship'; relationship?: Relationship; source?: string; target?: string } | { type: 'delete'; person: Person } | { type: 'delete-relationship'; relationship: Relationship } | { type: 'new' } | { type: 'import'; network: Network } | { type: 'help' } | { type: 'settings' } | null;

export function App() { return <ReactFlowProvider><NetworkApp /></ReactFlowProvider>; }

function NetworkApp() {
  const [network, setNetwork] = useState<Network | null>(null);
  const [loadError, setLoadError] = useState('');
  const [saveStatus, setSaveStatus] = useState<'saving' | 'saved' | 'error'>('saved');
  const [saveError, setSaveError] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<Group | 'All'>('All');
  const [favorites, setFavorites] = useState(false);
  const [view, setView] = useState<'graph' | 'list' | 'groups'>('graph');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [toast, setToast] = useState('');
  const [fitKey, setFitKey] = useState(0);
  const [retrySave, setRetrySave] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const saveSequence = useRef(0);
  const persisted = useRef<Network | null>(null);

  useEffect(() => {
    let active = true;
    loadNetwork().then(data => {
      if (!active) return;
      const initial = data || demoNetwork();
      persisted.current = data;
      setNetwork(initial);
    }).catch(error => { if (active) setLoadError(error instanceof Error ? error.message : 'Unable to read your saved network.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!network || (network === persisted.current && retrySave === 0)) return;
    const sequence = ++saveSequence.current;
    setSaveStatus('saving');
    saveNetwork(network).then(() => {
      if (sequence === saveSequence.current) { persisted.current = network; setSaveStatus('saved'); setSaveError(''); }
    }).catch(error => {
      if (sequence === saveSequence.current) { setSaveStatus('error'); setSaveError(error instanceof Error ? error.message : 'Unable to save.'); }
    });
  }, [network, retrySave]);

  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 4500); return () => clearTimeout(timer); }, [toast]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !dialog) { event.preventDefault(); searchRef.current?.focus(); }
      if (event.key.toLowerCase() === 'n' && !typing && !dialog && !event.ctrlKey && !event.metaKey && network) { event.preventDefault(); setDialog({ type: 'person' }); }
      if (event.key === '?' && !typing && !dialog && network) { event.preventDefault(); setDialog({ type: 'help' }); }
      if (event.key === 'Escape' && !dialog) { setSelectedId(null); searchRef.current?.blur(); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dialog, network]);

  const matched = useMemo(() => network ? findPeople(network, query, group, favorites) : [], [network, query, group, favorites]);
  const matchingIds = useMemo(() => new Set(matched.map(p => p.id)), [matched]);
  const filtering = !!query.trim() || group !== 'All' || favorites;
  const selected = network?.people.find(p => p.id === selectedId);
  const visibleNetwork = useMemo(() => network ? filterNetwork(network, group, favorites) : null, [network, group, favorites]);
  const COLORS = useMemo(() => Object.fromEntries(network?.groups.map(group => [group.name, group.color]) || []), [network?.groups]);

  const closeDialog = useCallback(() => setDialog(null), []);
  function resetFilters() { setQuery(''); setGroup('All'); setFavorites(false); }
  function showAll() { resetFilters(); setSelectedId(null); setView('graph'); setFitKey(k => k + 1); }
  function openGroup(next: Group | 'All') { setGroup(next); setFavorites(false); setQuery(''); setSelectedId(null); setView('graph'); setFitKey(k => k + 1); }
  function selectPerson(id: string | null) { setSelectedId(id); }
  function updatePerson(person: Person) {
    if (!network) return;
    const existing = network.people.some(p => p.id === person.id);
    const savedPerson = existing ? person : { ...person, position: { x: (network.people.length % 4) * 290, y: Math.floor(network.people.length / 4) * 180 } };
    setNetwork({ ...network, people: existing ? network.people.map(p => p.id === person.id ? savedPerson : p) : [...network.people, savedPerson] });
    setSelectedId(person.id); setDialog(null); resetFilters();
    if (!existing) setFitKey(k => k + 1);
    setToast(existing ? 'Details updated.' : `${person.name} is now in your network.`);
  }
  function updateRelationship(relationship: Relationship) {
    if (!network) return;
    const existing = network.relationships.some(r => r.id === relationship.id);
    setNetwork({ ...network, relationships: existing ? network.relationships.map(r => r.id === relationship.id ? relationship : r) : [...network.relationships, relationship] });
    setDialog(null); setToast(existing ? 'Connection updated.' : 'Connection added.');
  }
  function connect(connection: Connection) {
    if (connection.source === connection.target) { setToast('Choose two different people to connect.'); return; }
    const existing = network?.relationships.find(r => (r.source === connection.source && r.target === connection.target) || (r.target === connection.source && r.source === connection.target));
    setDialog(existing ? { type: 'relationship', relationship: existing } : { type: 'relationship', source: connection.source, target: connection.target });
  }
  async function doExport() {
    if (!network) return;
    try { if (await exportBackup(network)) setToast('Your network backup has been exported.'); }
    catch (error) { setToast(`Export failed: ${error instanceof Error ? error.message : 'Please try again.'}`); }
  }
  function prepareImport(data: unknown) {
    try { setDialog({ type: 'import', network: parseNetwork(data) }); }
    catch (error) { setToast(error instanceof Error ? error.message : 'Could not read this backup.'); }
  }
  async function doImport() {
    setDialog(null);
    if (window.humanChart) {
      try { const data = await window.humanChart.importBackup(); if (data !== null) prepareImport(data); }
      catch (error) { setToast(`Import failed: ${error instanceof Error ? error.message : 'Could not read the file.'}`); }
    } else importRef.current?.click();
  }
  function replaceNetwork(next: Network) {
    setNetwork(next); setSelectedId(null); resetFilters(); setDialog(null); setFitKey(k => k + 1); setView('graph');
  }

  if (loadError) return <main className="loading-screen"><img src="./icon.svg" alt="" /><h1>We couldn’t open your network.</h1><p>{loadError}</p><p>Your saved file has not been changed. See the README for its location and recovery instructions.</p><button className="button primary" onClick={() => window.location.reload()}>Try again</button></main>;
  if (!network || !visibleNetwork) return <main className="loading-screen"><img src="./icon.svg" alt="" /><LoaderCircle className="spinner" size={22} /><p>Loading network…</p></main>;

  return <GroupsProvider groups={network.groups}><div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={showAll} aria-label="HumanChart home"><img src="./icon.svg" alt="" /><span>HumanChart</span></button>
      <div className="sidebar-main">
      <nav aria-label="Main navigation">
        <button className={`nav-item ${!favorites && view === 'graph' && group === 'All' ? 'active' : ''}`} onClick={showAll}><NetworkIcon size={17} />Network</button>
        <button className={`nav-item ${!favorites && view === 'list' && group === 'All' ? 'active' : ''}`} onClick={() => { resetFilters(); setSelectedId(null); setView('list'); }}><Users size={17} />All people<span className="nav-count">{network.people.length}</span></button>
        <button className={`nav-item ${view === 'groups' ? 'active' : ''}`} onClick={() => { resetFilters(); setSelectedId(null); setView('groups'); }}><LayoutGrid size={17} />Groups overview</button>
        <button className={`nav-item ${favorites ? 'active' : ''}`} onClick={() => { setFavorites(true); setGroup('All'); setQuery(''); setSelectedId(null); if (view === 'groups') setView('list'); setFitKey(k => k + 1); }}><Star size={17} />Favorites<span className="nav-count">{network.people.filter(p => p.favorite).length}</span></button>
      </nav>
      <div className="nav-caption"><span>Groups</span><button className="icon-button small" aria-label="Create a group" title="New group" onClick={() => setDialog({ type: 'group' })}><Plus size={14} /></button></div>
      <nav aria-label="Filter by group">{network.groups.map(({ name: g, color }) => <button key={g} className={`nav-item group-nav ${group === g ? 'active' : ''}`} onClick={() => openGroup(group === g ? 'All' : g)}><span className="dot" style={{ background: color }} /><span className="group-nav-name">{g}</span><span className="nav-count">{network.people.filter(p => p.group === g).length}</span></button>)}</nav>
      </div>
      <div className="sidebar-bottom">
        <button className="nav-item help-item" onClick={() => setDialog({ type: 'help' })}><CircleHelp size={17} />Help</button>
        <button className="nav-item help-item" onClick={() => setDialog({ type: 'settings' })}><Settings2 size={17} />Settings & backups</button>
        <span className={`save-status ${saveStatus === 'error' ? 'save-failed' : ''}`} role="status">{saveStatus === 'saved' ? <CheckCheck size={14} /> : saveStatus === 'saving' ? <LoaderCircle size={14} className="spinner" /> : <X size={14} />}{saveStatus === 'saved' ? 'Saved on this device' : saveStatus === 'saving' ? 'Saving…' : 'Save failed'}</span>
      </div>
    </aside>

    <main className="main-content">
      <header className="page-header"><div><h1>{view === 'groups' ? 'Groups' : favorites ? 'Favorites' : group !== 'All' ? group : view === 'list' ? 'People' : 'Network'}</h1><p>{view === 'groups' ? `${network.groups.length} groups · ${network.people.length} people` : `${visibleNetwork.people.length} people · ${visibleNetwork.relationships.length} connections`}{group !== 'All' && <span> within this group</span>}</p></div><div className="header-actions"><button className="button export-button" onClick={doExport}><ArrowDownToLine size={16} /><span>Export</span></button><button className="button primary" onClick={() => setDialog(view === 'groups' ? { type: 'group' } : { type: 'person', group: group === 'All' ? undefined : group })}><Plus size={16} />{view === 'groups' ? 'New group' : 'Add person'}</button></div></header>
      {saveStatus === 'error' && <div className="save-error" role="alert"><span>Your latest changes are not saved: {saveError}</span><button onClick={() => setRetrySave(k => k + 1)}>Retry</button><button onClick={doExport}>Export a backup</button></div>}
      <div className="network-toolbar"><div className="view-switch" aria-label="Network view"><button className={view === 'graph' ? 'selected' : ''} aria-pressed={view === 'graph'} onClick={() => { setView('graph'); setFitKey(k => k + 1); }}><NetworkIcon size={16} />Graph view</button><button className={view === 'list' ? 'selected' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={16} />People</button><button className={view === 'groups' ? 'selected' : ''} aria-pressed={view === 'groups'} onClick={() => { resetFilters(); setSelectedId(null); setView('groups'); }}><LayoutGrid size={16} />Groups</button></div><div className="toolbar-spacer" /><label className="search-box"><Search size={16} /><input ref={searchRef} value={query} onChange={e => setQuery(e.target.value)} aria-label="Search people, skills, or notes" placeholder="Search people or skills" />{query ? <button aria-label="Clear search" onClick={() => setQuery('')}><X size={14} /></button> : <kbd>Ctrl K</kbd>}</label><button className="button connect-button" onClick={() => network.people.length < 2 ? setToast('Add at least two people to create a connection.') : setDialog({ type: 'relationship', source: selectedId || undefined })}><Link2 size={16} /><span>Add connection</span></button></div>
      {network.demo && <div className="example-bar"><span>Example network</span><button onClick={() => setDialog({ type: 'new' })}>Start your network<ArrowRight size={14} /></button></div>}
      {filtering && <div className="filter-bar">{group !== 'All' && <span className="filter-chip"><span className="dot" style={{ background: groupColor(group, network.groups) }} />{group}</span>}{favorites && <span className="filter-chip">Favorites</span>}<span className="match-count">{matched.length} {matched.length === 1 ? 'match' : 'matches'}</span><button className="clear-filter" onClick={() => { resetFilters(); setFitKey(k => k + 1); }}>Clear filters<X size={12} /></button></div>}
      <div className="network-body">
        <div className="network-workspace">
          {view === 'groups' ? <GroupsView people={matched} allPeople={network.people} onOpenGroup={openGroup} onSelect={selectPerson} onAdd={g => setDialog({ type: 'person', group: g })} /> : !network.people.length ? <div className="empty-state"><h2>Add your first person</h2><p>Keep their details here, then connect them to people they know.</p><button className="button primary" onClick={() => setDialog({ type: 'person' })}><Plus size={16} />Add your first person</button><button className="text-button" onClick={() => replaceNetwork(demoNetwork())}>Explore an example<ArrowRight size={14} /></button></div> : view === 'graph' ? <><NetworkGraph network={visibleNetwork} matchingIds={matchingIds} filtering={!!query.trim()} selectedId={selectedId} onSelect={selectPerson} onMove={(id, position) => setNetwork(prev => prev ? { ...prev, people: prev.people.map(p => p.id === id ? { ...p, position } : p) } : prev)} onConnect={connect} onRelationship={r => setDialog({ type: 'relationship', relationship: r })} onLayout={() => { const arranged = new Map(autoLayout(visibleNetwork.people, visibleNetwork.relationships).map(p => [p.id, p.position])); setNetwork({ ...network, people: network.people.map(p => arranged.has(p.id) ? { ...p, position: arranged.get(p.id)! } : p) }); setFitKey(k => k + 1); }} fitKey={fitKey} />{filtering && !matched.length && <div className="no-graph-results"><strong>No people found</strong><span>Try a different group or search.</span><button onClick={() => { resetFilters(); setFitKey(k => k + 1); }}>Clear filters</button></div>}</> : <div className="people-view"><div className="people-grid">{[...matched].sort((a, b) => a.name.localeCompare(b.name)).map(person => <button key={person.id} className={`person-list-card ${selectedId === person.id ? 'list-card-selected' : ''}`} onClick={() => selectPerson(person.id)}><div className="list-card-top"><Avatar person={person} /><span className="list-card-group" style={{ color: COLORS[person.group] }}><span className="dot" style={{ background: COLORS[person.group] }} />{person.group}</span>{person.favorite && <Star size={13} className="is-favorite" fill="currentColor" />}</div><strong>{person.name}</strong><p>{[person.role, person.company].filter(Boolean).join(' · ') || 'No role added'}</p><div className="list-card-tags">{person.tags.slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}</div></button>)}</div>{!matched.length && <div className="list-empty"><h2>No people found</h2><p>Try a different group or search.</p><button className="button secondary" onClick={resetFilters}>Clear filters</button></div>}</div>}
        </div>
        {selected && <PersonPanel key={selected.id} person={selected} network={network} onClose={() => setSelectedId(null)} onEdit={() => setDialog({ type: 'person', person: selected })} onDelete={() => setDialog({ type: 'delete', person: selected })} onFavorite={() => setNetwork({ ...network, people: network.people.map(p => p.id === selected.id ? { ...p, favorite: !p.favorite } : p) })} onConnect={() => network.people.length < 2 ? setToast('Add another person before creating a connection.') : setDialog({ type: 'relationship', source: selected.id })} onSelect={selectPerson} onRelationship={r => setDialog({ type: 'relationship', relationship: r })} onTag={tag => { setQuery(tag); setGroup('All'); setFavorites(false); }} />}
      </div>
    </main>
    <input ref={importRef} type="file" accept=".json,application/json" hidden aria-label="Import HumanChart backup" onChange={async event => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; if (file.size > 25 * 1024 * 1024) { setToast('Choose a backup smaller than 25 MB.'); return; } try { prepareImport(JSON.parse(await file.text())); } catch { setToast('This file is not valid JSON. Choose a HumanChart backup.'); } }} />
    {toast && <div className="toast" role="status"><Check size={16} /><span>{toast}</span><button aria-label="Dismiss notification" onClick={() => setToast('')}><X size={14} /></button></div>}
    {dialog?.type === 'person' && <PersonForm person={dialog.person} initialGroup={dialog.group} onSave={updatePerson} onClose={closeDialog} />}
    {dialog?.type === 'group' && <GroupForm groups={network.groups} onSave={(name, color) => { setNetwork(addGroup(network, name, color)); resetFilters(); setSelectedId(null); setView('groups'); closeDialog(); setToast(`${name.trim()} group created.`); }} onClose={closeDialog} />}
    {dialog?.type === 'relationship' && <RelationshipForm people={network.people} relationships={network.relationships} relationship={dialog.relationship} source={dialog.source} target={dialog.target} onSave={updateRelationship} onDelete={relationship => setDialog({ type: 'delete-relationship', relationship })} onClose={closeDialog} />}
    {dialog?.type === 'delete' && <Modal title={`Remove ${dialog.person.name}?`} subtitle="Their details and all of their connections will be removed." onClose={closeDialog}><div className="confirm-body"><p>The other people in your network will stay. Export a backup first if you’d like to keep a copy.</p></div><div className="modal-footer"><span /><div><button className="button secondary" onClick={closeDialog}>Keep person</button><button className="button danger" onClick={() => { setNetwork(removePerson(network, dialog.person.id)); setSelectedId(null); closeDialog(); setToast('Person removed from your network.'); }}>Remove person</button></div></div></Modal>}
    {dialog?.type === 'delete-relationship' && <Modal title="Remove this connection?" subtitle="Both people will stay in your network." onClose={closeDialog}><div className="confirm-body"><p>This removes the relationship label and its notes.</p></div><div className="modal-footer"><span /><div><button className="button secondary" onClick={closeDialog}>Keep connection</button><button className="button danger" onClick={() => { setNetwork({ ...network, relationships: network.relationships.filter(r => r.id !== dialog.relationship.id) }); closeDialog(); setToast('Connection removed.'); }}>Remove connection</button></div></div></Modal>}
    {dialog?.type === 'new' && <Modal title={network.demo ? 'Make it your world.' : 'Start a fresh network?'} subtitle={network.demo ? 'Replace the example with a blank canvas for your people.' : 'This replaces your current network. Export a backup to keep a copy.'} onClose={closeDialog}><div className="confirm-body"><div className="start-network-icon"><NetworkIcon size={32} strokeWidth={1.4} /></div><p>{network.demo ? 'Start with yourself or someone you know. Add the details that matter, then draw the connections between them.' : `Your ${network.people.length} people and ${network.relationships.length} connections will be removed from this device’s current network.`}</p></div><div className="modal-footer"><span /><div><button className="button secondary" onClick={closeDialog}>Go back</button><button className="button primary" onClick={() => { replaceNetwork(emptyNetwork()); setDialog({ type: 'person' }); }}><Plus size={15} />{network.demo ? 'Start my network' : 'Create blank network'}</button></div></div></Modal>}
    {dialog?.type === 'import' && <Modal title="Bring your network back." subtitle="Review the backup before replacing your current network." onClose={closeDialog}><div className="confirm-body"><div className="import-stats"><span><strong>{dialog.network.people.length}</strong> people</span><span><strong>{dialog.network.relationships.length}</strong> connections</span></div><p>This replaces the people and connections currently on this device. Export your current network first if you want to keep it.</p><button className="button secondary" onClick={doExport}><ArrowDownToLine size={15} />Export current network</button></div><div className="modal-footer"><span /><div><button className="button secondary" onClick={closeDialog}>Cancel</button><button className="button primary" onClick={() => { replaceNetwork(dialog.network); setToast('Your network has been imported.'); }}><ArrowUpFromLine size={15} />Replace & import</button></div></div></Modal>}
    {dialog?.type === 'help' && <Modal title="A little guidance." subtitle="Make sense of the people in your world." onClose={closeDialog}><div className="help-body"><div><span><Users size={19} /></span><section><h3>Start with the people</h3><p>Add someone’s name, what they do, and the little details you want to remember. Click their card to see or edit their profile.</p></section></div><div><span><Link2 size={19} /></span><section><h3>Connect the dots</h3><p>Click “Add connection” and choose two people. Or drag from a dot on one card to a dot on another. Add a label to describe how they know each other.</p></section></div><div><span><Search size={19} /></span><section><h3>Find the right person</h3><p>Search for a name, company, skill, location, or something in your notes. Click a circle or a tag to explore a smaller part of your network.</p></section></div><div><span><LayoutGrid size={19} /></span><section><h3>Make room for perspective</h3><p>Drag cards to organize your map. Scroll to zoom, drag the canvas to move, and use the bottom controls to fit or arrange the whole network.</p></section></div><div className="keyboard-shortcuts"><span><kbd>N</kbd>Add a person</span><span><kbd>Ctrl K</kbd>Search</span><span><kbd>Esc</kbd>Close details</span></div><p className="help-privacy"><ShieldCheck size={16} />Everything stays on this device. Export backups to keep another copy.</p></div><div className="modal-footer"><span /><button className="button primary" onClick={closeDialog}>Got it<ArrowRight size={15} /></button></div></Modal>}
    {dialog?.type === 'settings' && <Modal title="Your network, your space." subtitle="HumanChart 1.0 · Made for your personal connections." onClose={closeDialog}><div className="settings-body"><div className="privacy-card"><ShieldCheck size={24} /><div><strong>Private by default</strong><p>Your contacts are saved {window.humanChart ? 'in a local file on this computer' : 'in this browser on this device'}. No accounts, cloud sync, or external services.</p></div></div><h3>Keep a copy</h3><p>Backups include all people, notes, connections, and card positions. Keep them somewhere you trust.</p><div className="backup-actions"><button className="button secondary" onClick={doExport}><ArrowDownToLine size={16} />Export backup</button><button className="button secondary" onClick={doImport}><ArrowUpFromLine size={16} />Import backup</button></div><div className="settings-divider" /><h3>A fresh perspective</h3><p>Clear the current network and start with a blank canvas. Export a backup first to keep your people.</p><button className="button danger-outline" onClick={() => setDialog({ type: 'new' })}>Start a new network</button></div><div className="modal-footer"><span>Saved automatically after each change.</span><button className="button secondary" onClick={closeDialog}>Done</button></div></Modal>}
  </div></GroupsProvider>;
}
