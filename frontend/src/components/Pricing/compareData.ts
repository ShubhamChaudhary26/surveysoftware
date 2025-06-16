// compareData.ts
export const planNames = ['Free', 'Basic', 'Pro', 'Enterprise'];

export const compareSections = [
  {
    title: 'Active presentations',
    data: [
      { feature: 'Participants per month', plans: ['50', 'Unlimited', 'Unlimited', 'Unlimited'] },
      { feature: 'Slide types', plans: ['23', 'Unlimited', 'Unlimited', 'Unlimited'] },
      { feature: 'Q&A', plans: [true, true, true, true] },
      { feature: 'Import presentations', plans: [false, true, true, true] },
      { feature: 'Make presentations private', plans: [false, true, true, true] },
      { feature: 'Participant names', plans: [false, false, true, true] },
      { feature: 'Verify participants with SSO', plans: [false, false, false, true] },
    ],
  },
  {
    title: 'Branding & customization',
    data: [
      { feature: 'Quick layouts', plans: [true, true, true, true] },
      { feature: 'Custom colors', plans: [false, false, true, true] },
      { feature: 'Custom themes', plans: [false, false, true, true] },
      { feature: 'Company branding', plans: [false, false, true, true] },
      { feature: 'Add your own logotype', plans: [false, false, true, true] },
    ],
  },
  {
    title: 'Teams',
    data: [
      { feature: 'Collaborative workspace', plans: [true, true, true, true] },
      { feature: 'Workspace roles', plans: [false, true, true, true] },
      { feature: 'Maximum number of Member lite', plans: ['N/A', '20', '20', 'Custom'] },
      { feature: 'Edit workspace presentations together with your team members', plans: [true, true, true, true] },
      { feature: 'Invite anyone to edit a private presentation', plans: [false, false, true, true] },
      { feature: 'Private sharing permissions', plans: [false, false, true, true] },
      { feature: 'Create presentation templates', plans: [false, false, true, true] },
      { feature: 'Create groups', plans: [false, false, false, true] },
      { feature: 'Workspace insights', plans: [false, false, false, true] },
    ],
  },
];
