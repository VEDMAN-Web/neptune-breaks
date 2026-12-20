import type { Spot } from './db';

/** Ready-made spot lists for team breaks (city names only). Hosts can also type their own. */
const make = (rows: Array<[string, string, string]>): Spot[] => rows.map(([key, name, color]) => ({ key, name, color }));

export const SPOT_PRESETS: Record<string, { label: string; spots: Spot[] }> = {
  football: { label: 'Football · 32 teams', spots: make([
    ['ARI', 'Arizona', '#97233F'], ['ATL', 'Atlanta', '#A71930'], ['BAL', 'Baltimore', '#241773'], ['BUF', 'Buffalo', '#00338D'],
    ['CAR', 'Carolina', '#0085CA'], ['CHI', 'Chicago', '#0B162A'], ['CIN', 'Cincinnati', '#FB4F14'], ['CLE', 'Cleveland', '#311D00'],
    ['DAL', 'Dallas', '#003594'], ['DEN', 'Denver', '#FB4F14'], ['DET', 'Detroit', '#0076B6'], ['GB', 'Green Bay', '#203731'],
    ['HOU', 'Houston', '#03202F'], ['IND', 'Indianapolis', '#002C5F'], ['JAX', 'Jacksonville', '#006778'], ['KC', 'Kansas City', '#C8102E'],
    ['LV', 'Las Vegas', '#232323'], ['LAC', 'LA (AFC)', '#0080C6'], ['LAR', 'LA (NFC)', '#003594'], ['MIA', 'Miami', '#008E97'],
    ['MIN', 'Minnesota', '#4F2683'], ['NE', 'New England', '#002244'], ['NO', 'New Orleans', '#9F8958'], ['NYJ', 'NY (AFC)', '#125740'],
    ['NYG', 'NY (NFC)', '#0B2265'], ['PHI', 'Philadelphia', '#004C54'], ['PIT', 'Pittsburgh', '#101820'], ['SF', 'San Francisco', '#AA0000'],
    ['SEA', 'Seattle', '#002244'], ['TB', 'Tampa Bay', '#D50A0A'], ['TEN', 'Tennessee', '#0C2340'], ['WAS', 'Washington', '#5A1414'],
  ]) },
  basketball: { label: 'Basketball · 30 teams', spots: make([
    ['ATL', 'Atlanta', '#C8102E'], ['BOS', 'Boston', '#007A33'], ['BKN', 'Brooklyn', '#000000'], ['CHA', 'Charlotte', '#1D1160'],
    ['CHI', 'Chicago', '#CE1141'], ['CLE', 'Cleveland', '#860038'], ['DAL', 'Dallas', '#00538C'], ['DEN', 'Denver', '#0E2240'],
    ['DET', 'Detroit', '#C8102E'], ['GSW', 'Golden State', '#1D428A'], ['HOU', 'Houston', '#CE1141'], ['IND', 'Indiana', '#002D62'],
    ['LAC', 'LA (1)', '#C8102E'], ['LAL', 'LA (2)', '#552583'], ['MEM', 'Memphis', '#5D76A9'], ['MIA', 'Miami', '#98002E'],
    ['MIL', 'Milwaukee', '#00471B'], ['MIN', 'Minnesota', '#0C2340'], ['NOP', 'New Orleans', '#0C2340'], ['NYK', 'New York', '#006BB6'],
    ['OKC', 'Oklahoma City', '#007AC1'], ['ORL', 'Orlando', '#0077C0'], ['PHI', 'Philadelphia', '#006BB6'], ['PHX', 'Phoenix', '#1D1160'],
    ['POR', 'Portland', '#E03A3E'], ['SAC', 'Sacramento', '#5A2D81'], ['SAS', 'San Antonio', '#C4CED4'], ['TOR', 'Toronto', '#CE1141'],
    ['UTA', 'Utah', '#002B5C'], ['WAS', 'Washington', '#002B5C'],
  ]) },
  baseball: { label: 'Baseball · 30 teams', spots: make([
    ['ARI', 'Arizona', '#A71930'], ['ATL', 'Atlanta', '#CE1141'], ['BAL', 'Baltimore', '#DF4601'], ['BOS', 'Boston', '#BD3039'],
    ['CHC', 'Chicago (1)', '#0E3386'], ['CWS', 'Chicago (2)', '#27251F'], ['CIN', 'Cincinnati', '#C6011F'], ['CLE', 'Cleveland', '#00385D'],
    ['COL', 'Colorado', '#333366'], ['DET', 'Detroit', '#0C2340'], ['HOU', 'Houston', '#EB6E1F'], ['KC', 'Kansas City', '#004687'],
    ['LAA', 'LA (1)', '#BA0021'], ['LAD', 'LA (2)', '#005A9C'], ['MIA', 'Miami', '#00A3E0'], ['MIL', 'Milwaukee', '#12284B'],
    ['MIN', 'Minnesota', '#002B5C'], ['NYM', 'New York (1)', '#002D72'], ['NYY', 'New York (2)', '#0C2340'], ['OAK', 'Oakland', '#003831'],
    ['PHI', 'Philadelphia', '#E81828'], ['PIT', 'Pittsburgh', '#27251F'], ['SD', 'San Diego', '#2F241D'], ['SF', 'San Francisco', '#FD5A1E'],
    ['SEA', 'Seattle', '#0C2C56'], ['STL', 'St. Louis', '#C41E3A'], ['TB', 'Tampa Bay', '#092C5C'], ['TEX', 'Texas', '#003278'],
    ['TOR', 'Toronto', '#134A8E'], ['WSH', 'Washington', '#AB0003'],
  ]) },
};

/** Turns "Name" lines (or "KEY Name") typed by a host into spots. */
export function customSpots(text: string): Spot[] {
  const palette = ['#5B45F0', '#0A7D70', '#C2410C', '#C04BD8', '#1A4FA0', '#8A3F0C'];
  const seen = new Set<string>();
  return text.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 60).flatMap((line, i) => {
    const m = /^([A-Z0-9]{2,4})\s+(.+)$/.exec(line);
    const name = (m ? m[2] : line).slice(0, 30);
    let key = (m ? m[1] : name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3)).toUpperCase() || `S${i + 1}`;
    while (seen.has(key)) key = `${key.slice(0, 3)}${i}`;
    seen.add(key);
    return [{ key, name, color: palette[i % palette.length] }];
  });
}
