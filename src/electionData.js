// Real election data for the 16th Essex District
// Sources: OCPF primary results CSVs + Lawrence Nov 2025 municipal results PDF

// Precinct name mapping: ward/pct → our precinct naming convention
// Lawrence Wa = Ward A, We = Ward E, Wf = Ward F

export const PRIMARY_RESULTS = [
  // 2022 Democratic Primary: Paulino vs. Devers
  {
    year: 2022, type: 'State Rep Dem Primary',
    candidates: ['Francisco E. Paulino', 'Marcos A. Devers'],
    precincts: [
      { precinct: 'Lawrence Wa P02a', paulino: 0,   devers: 2,   total: 2   },
      { precinct: 'Lawrence Wa P03',  paulino: 95,  devers: 76,  total: 180 },
      { precinct: 'Lawrence Wa P04',  paulino: 115, devers: 104, total: 228 },
      { precinct: 'Lawrence We P01a', paulino: 4,   devers: 4,   total: 8   },
      { precinct: 'Lawrence We P02',  paulino: 154, devers: 167, total: 338 },
      { precinct: 'Lawrence We P03',  paulino: 101, devers: 131, total: 241 },
      { precinct: 'Lawrence We P04',  paulino: 123, devers: 117, total: 242 },
      { precinct: 'Lawrence Wf P01',  paulino: 114, devers: 169, total: 298 },
      { precinct: 'Lawrence Wf P02',  paulino: 124, devers: 103, total: 231 },
      { precinct: 'Lawrence Wf P03',  paulino: 85,  devers: 87,  total: 179 },
      { precinct: 'Lawrence Wf P04',  paulino: 91,  devers: 98,  total: 195 },
      { precinct: 'Methuen 03',       paulino: 179, devers: 118, total: 332 },
      { precinct: 'Methuen 07',       paulino: 260, devers: 130, total: 426 },
      { precinct: 'Methuen 13a',      paulino: 66,  devers: 44,  total: 119 },
    ],
    totals: { paulino: 1511, devers: 1350, total: 3019 },
  },
  // 2024 Democratic Primary: Paulino vs. Devers rematch
  {
    year: 2024, type: 'State Rep Dem Primary',
    candidates: ['Francisco E. Paulino', 'Marcos A. Devers'],
    precincts: [
      { precinct: 'Lawrence Wa P02a', paulino: 18,  devers: 9,   total: 27  },
      { precinct: 'Lawrence Wa P03',  paulino: 92,  devers: 80,  total: 182 },
      { precinct: 'Lawrence Wa P04',  paulino: 101, devers: 109, total: 221 },
      { precinct: 'Lawrence We P01a', paulino: 3,   devers: 4,   total: 8   },
      { precinct: 'Lawrence We P02',  paulino: 172, devers: 136, total: 314 },
      { precinct: 'Lawrence We P03',  paulino: 117, devers: 99,  total: 223 },
      { precinct: 'Lawrence We P04',  paulino: 136, devers: 104, total: 244 },
      { precinct: 'Lawrence Wf P01',  paulino: 133, devers: 119, total: 264 },
      { precinct: 'Lawrence Wf P02',  paulino: 104, devers: 75,  total: 184 },
      { precinct: 'Lawrence Wf P03',  paulino: 97,  devers: 80,  total: 177 },
      { precinct: 'Lawrence Wf P04',  paulino: 109, devers: 94,  total: 206 },
      { precinct: 'Methuen 03',       paulino: 191, devers: 56,  total: 252 },
      { precinct: 'Methuen 07',       paulino: 245, devers: 74,  total: 334 },
      { precinct: 'Methuen 13a',      paulino: 63,  devers: 43,  total: 111 },
    ],
    totals: { paulino: 1581, devers: 1082, total: 2747 },
  },
];

// Celina Reyes Nov 2025 Lawrence City Council At-Large results
// These are Lawrence-only (Methuen does not vote in Lawrence municipal)
// Ward letters A/B/C/D/E/F map to Lawrence wards — relevant ones are A, E, F (in our district)
// Reyes ran city-wide; we extract her results for the district-relevant wards
export const REYES_2025_MUNICIPAL = {
  race: 'Lawrence City Council At-Large',
  date: 'November 4, 2025',
  citywide: { reyes: 5310, total: 11379, pct: 22.99 },
  // Ward totals for district-relevant wards (A, E, F)
  wardTotals: [
    { ward: 'Ward A (Lawrence)', reyes: 818, total: 1834, pct: 44.6, note: 'Includes district precincts Wa P02a, P03, P04' },
    { ward: 'Ward E (Lawrence)', reyes: 1008, total: 2253, pct: 44.7, note: 'Includes district precincts We P01a, P02, P03, P04' },
    { ward: 'Ward F (Lawrence)', reyes: 781, total: 1733, pct: 45.1, note: 'Includes district precincts Wf P01, P02, P03, P04' },
  ],
  note: 'Reyes ran city-wide and placed 2nd overall (22.99%). In the 16th Essex district wards (A, E, F) she ran competitively at ~45% of votes cast. This is her strongest geographic overlap with the 2026 state rep race.',
};

// Summary history for the Win Number page
export const ELECTION_HISTORY = [
  {
    year: '2022 Primary', type: 'State Rep Dem Primary',
    totalVotes: 3019,
    paulinoVotes: 1511,
    paulinoPct: 50.1,
    opponent: 'Marcos A. Devers',
    winner: true,
    notes: 'Won narrowly (50.1%). Strong in Methuen, competitive Lawrence.'
  },
  {
    year: '2024 Primary', type: 'State Rep Dem Primary',
    totalVotes: 2747,
    paulinoVotes: 1581,
    paulinoPct: 57.5,
    opponent: 'Marcos A. Devers (rematch)',
    winner: true,
    notes: 'Improved to 57.5%. Methuen dominant (191, 245, 63). Lawrence mixed — lost Wa P04, won most others.'
  },
  {
    year: '2025 Municipal (context)', type: 'Lawrence City Council (Reyes)',
    totalVotes: 11379,
    paulinoVotes: 0,
    paulinoPct: 0,
    opponent: 'Celina Reyes ran city-wide',
    winner: false,
    notes: 'Reyes got 5,310 votes (22.99%) city-wide, ~45% in district-relevant wards A/E/F. Signals strong Lawrence name ID going into 2026.'
  },
];
