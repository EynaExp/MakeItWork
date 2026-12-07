import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { defaultGroups, groupColor, type ContactGroup } from '../model';

const initial = defaultGroups();
const GroupsContext = createContext({ groups: initial, colorFor: (name: string) => groupColor(name, initial) });

export function GroupsProvider({ groups, children }: { groups: ContactGroup[]; children: ReactNode }) {
  const value = useMemo(() => ({ groups, colorFor: (name: string) => groupColor(name, groups) }), [groups]);
  return <GroupsContext.Provider value={value}>{children}</GroupsContext.Provider>;
}

export function useGroups() { return useContext(GroupsContext); }
