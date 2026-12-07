import { defaultGroups, newPerson, type Network } from './model';

export function demoNetwork(): Network {
  return {
    version: 1, name: 'My network', demo: true,
    groups: defaultGroups(),
    people: [
      newPerson({ id: 'alex', name: 'Alex Morgan', role: 'Product designer', company: 'Independent', group: 'Work', location: 'Portland, OR', email: 'alex@example.com', tags: ['Design', 'Strategy'], notes: 'This is an example network. Start your own from the sidebar when you’re ready.', favorite: true, position: { x: 430, y: 300 } }),
      newPerson({ id: 'maya', name: 'Maya Chen', role: 'Creative director', company: 'Studio North', group: 'Work', email: 'maya@example.com', location: 'San Francisco, CA', phone: '+1 415 555 0142', tags: ['Design', 'Branding', 'Freelance'], notes: 'Met at the design meetup last spring. Great person to call for brand strategy and creative projects.\n\nShe introduced me to Oliver. Open to collaborating on a new project this year.', favorite: true, position: { x: 85, y: 100 } }),
      newPerson({ id: 'oliver', name: 'Oliver Park', role: 'Frontend engineer', company: 'Orbit', group: 'Work', email: 'oliver@example.com', location: 'Seattle, WA', tags: ['Development', 'Web', 'Freelance'], notes: 'Builds thoughtful, accessible websites. Maya recommended him for the studio project.', position: { x: 475, y: 35 } }),
      newPerson({ id: 'sarah', name: 'Sarah Wilson', role: 'Photographer', company: 'Independent', group: 'Friends', location: 'Portland, OR', email: 'sarah@example.com', tags: ['Photography', 'Creative'], notes: 'A friend from university. Available for portraits, events, and product shoots.', favorite: true, position: { x: 825, y: 165 } }),
      newPerson({ id: 'james', name: 'James Morgan', role: 'Architect', company: 'Fieldwork', group: 'Family', location: 'Austin, TX', tags: ['Architecture', 'Interiors'], notes: 'My brother. Knows local contractors and people working in sustainable architecture.', position: { x: 795, y: 460 } }),
      newPerson({ id: 'nina', name: 'Nina Patel', role: 'Community organizer', company: 'The Common Room', group: 'Community', location: 'Portland, OR', email: 'nina@example.com', tags: ['Events', 'Community'], notes: 'Organizes the monthly neighborhood gathering and creative workshops.', position: { x: 415, y: 570 } }),
      newPerson({ id: 'leo', name: 'Leo Bennett', role: 'Founder', company: 'Good Things', group: 'Work', location: 'Brooklyn, NY', email: 'leo@example.com', tags: ['Startups', 'Strategy'], notes: 'We worked together on the Good Things launch. Happy to make introductions to early-stage founders.', position: { x: 65, y: 425 } }),
    ],
    relationships: [
      { id: 'r1', source: 'alex', target: 'maya', label: 'Collaborates with', notes: 'Brand and product projects.' },
      { id: 'r2', source: 'maya', target: 'oliver', label: 'Worked with', notes: 'Studio North website.' },
      { id: 'r3', source: 'alex', target: 'oliver', label: 'Knows', notes: 'Introduced by Maya.' },
      { id: 'r4', source: 'alex', target: 'sarah', label: 'Friends', notes: 'Met at university.' },
      { id: 'r5', source: 'alex', target: 'james', label: 'Family', notes: 'Brothers.' },
      { id: 'r6', source: 'sarah', target: 'james', label: 'Worked with', notes: 'Photographed the Fieldwork studio.' },
      { id: 'r7', source: 'alex', target: 'nina', label: 'Knows', notes: 'Local creative community.' },
      { id: 'r8', source: 'nina', target: 'leo', label: 'Knows', notes: 'Met at a community event.' },
      { id: 'r9', source: 'alex', target: 'leo', label: 'Worked with', notes: 'Good Things launch.' },
      { id: 'r10', source: 'maya', target: 'leo', label: 'Collaborates with', notes: 'Brand consulting.' },
    ],
  };
}
