/** Club colours for the PUMO characters and the scoreboard. */
export const clubs = [
  ['MLL','RCD Mallorca','#dc1231','#171523'],
  ['BAR','FC Barcelona','#183c99','#ac1548'],
  ['RMA','Real Madrid','#ffffff','#6742b4'],
  ['ATM','Atlético de Madrid','#db1834','#ffffff'],
  ['ATH','Athletic Club','#ffffff','#d21330'],
  ['BET','Real Betis','#099456','#ffffff'],
  ['SEV','Sevilla FC','#ffffff','#ba1034'],
  ['VAL','Valencia CF','#ffffff','#ff8100'],
  ['VIL','Villarreal CF','#ffdf00','#143a77'],
  ['RSO','Real Sociedad','#156bc9','#ffffff'],
  ['ESP','RCD Espanyol','#ffffff','#196cc2'],
  ['GIR','Girona FC','#d92442','#ffffff'],
  ['LPA','UD Las Palmas','#ffe338','#1648b6'],
  ['PUM','PUMO FC','#883df0','#ffcf2e']
].map(([code,name,main,accent])=>({code,name,main,accent}));

/** The chosen opponent opens the cup. Every subsequent round has a new rival. */
export function fixtures(home:string, first:string) {
  const others=clubs.filter(c=>c.code!==home && c.code!==first);
  const opponent=clubs.find(c=>c.code===first && c.code!==home);
  return opponent ? [opponent,...others] : others;
}
