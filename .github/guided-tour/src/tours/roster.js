// Tour: the Roster, from the week board to booking leave.
//
// The format is described at the top of dispatcher-day.js. This tour starts on the
// Roster page and never saves a Shift, working days or leave. In the driver panel it
// has the visitor try bulk shift selection in the editor's draft (Select All, All Days,
// one weekday), points at Save without asking for it, and leaves through Cancel, which
// discards the draft, so the demo data stays as it was.
// Controls that come and go (the search field folds into an icon while a driver is
// open in a narrow window; leave buttons need the right role) are secondary notes,
// so the tour never waits for them.

export const roster = {
  id: 'roster',
  title: 'Who works when: the Roster',
  minWidth: 1024,
  steps: [
    {
      route: '/roster',
      page: 'Roster',
      advanceOn: 'next',
      prompts: [
        {
          target: 'roster-week-board',
          label: 'the week',
          kind: 'callout',
          side: 'top',
          text: 'Each column is one day: who is **available**, **on duty**, **free** or **on leave**.',
        },
        {
          target: 'roster-week-nav',
          label: 'Week',
          kind: 'callout',
          text: 'Go to another week, or click the dates to pick one.',
        },
      ],
    },
    {
      route: '/roster',
      page: 'Roster',
      advanceOn: 'next',
      // The tick boxes in front of each name only show on hover, so the tour does not point at them.
      prompts: [
        {
          target: 'roster-weekends',
          label: 'Weekends',
          kind: 'callout',
          text: 'Show or hide **Saturday** and **Sunday**.',
        },
        {
          target: 'roster-search',
          label: 'Search drivers',
          kind: 'callout',
          text: 'Find a driver by name.',
        },
      ],
    },
    {
      route: '/roster',
      page: 'Roster',
      advanceOn: 'click',
      skipWhen: 'roster-panel',
      prompts: [
        {
          // The name button only: the tick box beside it selects the driver instead.
          target: 'css:[data-testid^="roster-chip-"] button',
          label: "a driver's name",
          kind: 'hotspot',
          side: 'right',
          text: "Click a driver's name to see their week.",
        },
      ],
    },
    {
      // Straight after the step that opens the panel, so closing the panel brings that step back.
      route: '/roster',
      page: 'Roster',
      advanceOn: 'next',
      prompts: [
        {
          target: 'roster-panel-week',
          label: 'This week',
          kind: 'callout',
          side: 'left',
          text: 'The days this driver works this week.',
        },
        {
          target: 'roster-panel-shifts',
          label: 'Shift Assignments',
          kind: 'callout',
          side: 'left',
          text: 'Their **Shift Assignments**: where and when they deliver. **Assign Shifts** changes them.',
        },
      ],
    },
    {
      // Opens the editor in place; a role that may not assign Shifts has no button, and the
      // step shows "Can't find" rather than skipping, as for any other missing main control.
      route: '/roster',
      page: 'Roster',
      advanceOn: 'click',
      skipWhen: 'roster-shifts-bulk',
      prompts: [
        {
          target: 'roster-panel-assign-shifts',
          label: 'Assign Shifts',
          kind: 'hotspot',
          side: 'left',
          text: '**Assign Shifts** opens the shift days this driver can be given.',
        },
      ],
    },
    {
      // Skipped when every available day is on already: the button then reads Clear Selection.
      route: '/roster',
      page: 'Roster',
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="roster-shifts-select-all"][data-all="true"]',
      prompts: [
        {
          target: 'roster-shifts-select-all',
          label: 'Select All',
          kind: 'hotspot',
          side: 'left',
          text: 'Select all available shift days at once.',
        },
      ],
    },
    {
      route: '/roster',
      page: 'Roster',
      advanceOn: 'next',
      prompts: [
        {
          target: 'roster-shifts-count',
          label: 'shift days selected',
          kind: 'callout',
          side: 'left',
          text: 'Only available days count. A day on leave or outside working hours can’t be selected.',
        },
        // Only for a driver with a day that can't be selected (most drivers in the demo have one).
        {
          target: { testid: 'roster-shift-why-', match: 'prefix' },
          label: 'the reason',
          kind: 'callout',
          side: 'left',
          text: 'Each shift says why a day can’t be selected.',
          optional: true,
        },
      ],
    },
    {
      route: '/roster',
      page: 'Roster',
      advanceOn: 'next',
      prompts: [
        {
          target: 'roster-shifts-select-all',
          label: 'Select All',
          kind: 'callout',
          side: 'left',
          text: 'A shift that overlaps one the driver is already on is never selected in bulk.',
        },
        // Shown when the last bulk selection left an overlapping shift out.
        {
          target: 'roster-shifts-skipped',
          label: 'left out',
          kind: 'callout',
          side: 'left',
          text: 'This note names the shift that was left out, and why.',
          optional: true,
        },
      ],
    },
    {
      route: '/roster',
      page: 'Roster',
      advanceOn: 'click',
      prompts: [
        {
          target: { testid: 'roster-shift-all-', match: 'prefix' },
          label: 'All Days',
          kind: 'hotspot',
          side: 'left',
          text: 'Select or clear every day for this shift.',
        },
      ],
    },
    {
      route: '/roster',
      page: 'Roster',
      advanceOn: 'click',
      prompts: [
        {
          // A day that can't be selected is a disabled chip; the step points at one that can.
          target: 'css:[data-testid^="roster-shift-chip-"]:not(:disabled)',
          label: 'a weekday',
          kind: 'hotspot',
          side: 'left',
          text: "Adjust individual days to suit the driver's availability.",
        },
      ],
    },
    {
      route: '/roster',
      page: 'Roster',
      advanceOn: 'next',
      prompts: [
        {
          target: 'roster-shifts-save',
          label: 'Save',
          kind: 'callout',
          side: 'top',
          text: 'Review your selections and save the changes.',
        },
      ],
    },
    {
      // Over once the editor is closed: by Cancel and its discard below, or by a save.
      route: '/roster',
      page: 'Roster',
      advanceOn: 'click',
      skipWhen: 'css:[data-testid="unsaved-discard"], [data-testid="roster-panel-assign-shifts"]',
      prompts: [
        {
          target: 'roster-shifts-cancel',
          label: 'Cancel',
          kind: 'hotspot',
          side: 'top',
          text: '**Cancel** discards these selections, so this demo stays as it was.',
        },
      ],
    },
    {
      route: '/roster',
      page: 'Roster',
      advanceOn: 'click',
      skipWhen: 'roster-panel-assign-shifts',
      prompts: [
        {
          target: 'unsaved-discard',
          label: 'Discard Changes And Leave',
          kind: 'hotspot',
          side: 'bottom',
          text: '**Discard Changes And Leave** closes the editor without saving.',
        },
      ],
    },
    {
      route: '/roster',
      page: 'Roster',
      advanceOn: 'click',
      prompts: [
        {
          target: 'roster-driver-leave',
          label: 'Driver Leave',
          kind: 'hotspot',
          text: '**Driver Leave** shows bookings for the selected fleet and month.',
        },
        // Placed with the step that leaves the page rather than with the panel notes: in a short
        // window the panel's foot is too close to its Shifts for two prompts.
        {
          target: 'roster-panel-create-leave',
          label: 'Create Leave',
          kind: 'callout',
          side: 'top',
          text: '**Create Leave** opens a leave request for this driver. **Change Working Days** manages their usual schedule.',
        },
      ],
    },
    {
      route: '/roster/driver-leave',
      page: 'Driver Leave',
      advanceOn: 'next',
      prompts: [
        {
          target: 'dl-status',
          label: 'Status',
          kind: 'callout',
          text: 'Filter leave bookings in this fleet and month by their status.',
        },
        {
          target: 'dl-create',
          label: 'Create Leave',
          kind: 'callout',
          side: 'left',
          text: '**Create Leave** opens a form for a driver’s days off. The booking appears after it’s saved.',
        },
        {
          target: { testid: 'dl-driver-', match: 'prefix' },
          label: 'a booking',
          kind: 'callout',
          text: 'One row per booking: driver, dates, reason and status.',
        },
      ],
    },
  ],
  end: {
    title: "That's the Roster",
    text: "You have seen who works each day, a driver's week and shift assignments, and where leave is booked. Explore freely: this demo changes no real data.",
  },
};
