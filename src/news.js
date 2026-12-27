// Historikken på forsiden, nyeste først. Tilføj en ny udgave øverst, hver gang spillet bliver udgivet.
// GAME er det, der er ændret i selve spillet, og NEWS er det, der er nyt om botterne.
export const GAME = [
  {
    v: '0.1.109',
    day: '27. december 2026',
    L: ['Alle lander igen i udkanten af banen med lige langt imellem sig. Det er tilfældigt i hver runde, hvem der får hvilken plads.'],
  },
  {
    v: '0.1.108',
    day: '27. december 2026',
    L: [
      'Alle lander et tilfældigt sted på banen i hver runde. Man vælger ikke længere plads, og kampen starter med det samme.',
      'Våben, medkits og ammunition ligger nye steder i hver runde.',
      'Kameraet følger din egen bot, hver gang en runde starter.',
      'Snigskytteriflen giver 40 i skade. Før var det 62.',
      'Forsiden viser, hvad der er nyt i selve spillet.',
    ],
  },
  {
    v: '0.1.59',
    day: '27. december 2026',
    L: ['Forsiden viser version, udgivelsestid, de sidste vindere og nyt om botterne.'],
  },
  {
    v: '0.1.24',
    day: '27. december 2026',
    L: ['Scoreboard, når man holder Tab nede.', 'Det sidste drab bliver vist igen i slowmotion.', 'Nye regler. Alle gamle bots er slettet.'],
  },
  {
    v: '0.1.13',
    day: '27. december 2026',
    L: ['Spillet kan spilles på hjemmesiden.', 'Bedre kamera og en liste over drab.', 'Alle bots bliver scannet for snyd.'],
  },
  {
    v: '0.1.4',
    day: '27. december 2026',
    L: ['Ny bane: Fight cage.', 'Kampe med flere runder.', 'Start kampen med J.'],
  },
];
// joke er en sjov tekst om botten, og add er det, der er kommet til. Gør grin med botten, aldrig med den, der har lavet den.
export const NEWS = [
  {
    v: '0.1.117',
    day: '27. december 2026',
    L: [
      { name: 'Skattefar', color: '#9fb4bd', joke: 'Hed Straffefar før. Nu kommer han efter dig med propelkasket og restskat.', add: 'Nyt navn og en regnbuefarvet propelkasket, der drejer rundt.' },
      { name: 'Bobsvin', color: '#1f9d3a', joke: 'Ølhat, laserøjne og cigar. Laserne virker ikke, men det gør cigaren.', add: 'Laserøjne, en tændt cigar og opdateret.' },
      { name: 'Hård Banan', color: '#ffd92e', joke: 'Har fået ører. En banan, der lytter, er stadig en banan.', add: 'Hører, hvor skytten er, og lægger sniperen væk tæt på.' },
      { name: 'Not So Slow', color: '#3fa34d', joke: 'Er modig, lige til der kommer to. Så skal han pludselig hjem.', add: 'Stikker af, når flere kan ramme ham på én gang.' },
    ],
  },
  {
    v: '0.1.108',
    day: '27. december 2026',
    L: [
      { name: 'Bobsvin', color: '#1f9d3a', joke: 'Opdateret igen. Ølhatten sidder stadig skævt, og det er med vilje.', add: 'Opdateret.' },
      { name: 'Not So Slow', color: '#3fa34d', joke: 'Er holdt op med at gemme sig langs væggene. Huen skal jo ses.', add: 'Finder et våben, låser sig fast på én modstander og jager den.' },
      { name: 'Hård Banan', color: '#ffd92e', joke: 'Løber nu selv ind i røgen. Bananer er ikke kendt for deres dømmekraft.', add: 'Jager svage modstandere gennem røg.' },
      { name: 'Rustflækkeren', color: '#0000ff', joke: 'En tundåse, der er begyndt at gå. Udløbsdatoen kan ikke følge med.', add: 'Går nu, holder fast i sin duel og kender den nye sniperskade.' },
    ],
  },
  {
    v: '0.1.98',
    day: '27. december 2026',
    L: [
      { name: 'Straffefar', color: '#9fb4bd', joke: 'Hed Lortesål før. Navnet er væk, men lugten blev.', add: 'Nyt navn og nyt udseende.' },
      { name: 'Bobsvin', color: '#1f9d3a', joke: 'En svamp med ølhat. Nu har den både sporer og promille.', add: 'Nyt udseende og opdateret.' },
      { name: 'Hård Banan', color: '#ffd92e', joke: 'Skyder videre ind i røgen. Den stoler ikke på vejrudsigten.', add: 'Skyder gennem røg, kæmper rundt om fjenden og holder sig fra raketstyr.' },
      { name: 'Not So Slow', color: '#3fa34d', joke: 'Skyder nu altid. Selv når han flygter, er det med holdning.', add: 'Skyder på flugt, søger skjul med sniper og har fået rettet fire fejl.' },
      { name: 'Rustflækkeren', color: '#0000ff', joke: 'Verdens første tundåse med raketmotor. Holdbarheden er uændret.', add: 'Raketmotor, sniper først og trash talk efter hvert drab.' },
    ],
  },
  {
    v: '0.1.87',
    day: '27. december 2026',
    L: [
      { name: 'Lortesål', color: '#9fb4bd', joke: 'Stadig en grå kasse. Den kalder det minimalisme.', add: 'Opdateret.' },
      { name: 'Bobsvin', color: '#1f9d3a', joke: 'Er blevet rystet. Åbn den på eget ansvar.', add: 'Opdateret.' },
      { name: 'Rustflækkeren', color: '#0000ff', joke: 'En dåse med magnet. Nu hænger den fast på køleskabet.', add: 'Magnet, henter og bruger førstehjælp og slipper ikke sit bytte.' },
      { name: 'Hård Banan', color: '#ffd92e', joke: 'Er blevet kræsen. Tomme våben må andre rydde op efter.', add: 'Går først efter sniper og riffel og bruger førstehjælp ved 50 HP.' },
      { name: 'Not So Slow', color: '#3fa34d', joke: 'Har fået kill mode. Han havde den på vinyl først.', add: 'Magnet, hurtigere sving fra side til side og kill mode med riffel.' },
    ],
  },
  {
    v: '0.1.76',
    day: '27. december 2026',
    L: [
      { name: 'Lortesål', color: '#9fb4bd', joke: 'Er blevet til en grå kasse. Den nægter at udtale sig om hvorfor.', add: 'Opdateret.' },
      { name: 'Rustflækkeren', color: '#0000ff', joke: 'Var en kanin før. Nu er den tun på dåse. Ingen stiller spørgsmål.', add: 'Nyt udseende som rusten tundåse, kører på hjul og følger efter svækkede fjender.' },
      { name: 'Hård Banan', color: '#ffd92e', joke: 'Holder pause midt i en duel for at samle ting op. Duellen må vente.', add: 'Henter sniper og liv tæt på under en duel og bliver ved kanten.' },
      { name: 'Not So Slow', color: '#3fa34d', joke: 'Har lært at holde fast i én ting ad gangen. Hans terapeut er stolt.', add: 'Kører direkte efter en sniper tæt på og holder fast i sit mål.' },
    ],
  },
  {
    v: '0.1.67',
    day: '27. december 2026',
    L: [
      { name: 'Lortesål', color: '#c4161c', joke: 'Har fået hjul og en dobbeltgænger. Nu lugter der to steder.', add: 'Hjul, radar, reparation og dobbeltgænger. Går efter den nærmeste sniper og flygter under 40 HP.' },
      { name: 'Hård Banan', color: '#ffd92e', joke: 'Holder nu mund, til den har dræbt nogen. Det kalder den modenhed.', add: 'Tager aldrig raketstyr og taler kun efter et drab.' },
      { name: 'Rustflækkeren', color: '#0000ff', joke: 'Har rejst sig fra gulvet og lader, som om intet er sket.', add: 'Går igen, har teleport og spurt og går først efter SMG.' },
      { name: 'Not So Slow', color: '#3fa34d', joke: 'Holder 50 meters afstand. Det er ikke frygt, det er en livsstil.', add: 'Holder afstand med sniper, flygter, når han bliver ramt, og kaster røg under 40 HP.' },
    ],
  },
  {
    v: '0.1.59',
    day: '27. december 2026',
    L: [
      { name: 'Spillet', joke: 'Har fået versionsnummer, så man kan give en bestemt udgave skylden.', add: 'Version, historik og de sidste vindere på forsiden.' },
      { name: 'Lortesål', color: '#c4161c', joke: 'Kan ikke længere teleportere, så nu skal alle se den stikke af.', add: 'Spurt, reparation og magnet. Går efter sniper, så raketstyr, så riffel.' },
      { name: 'Bobsvin', color: '#1f9d3a', joke: 'En øl, der svæver. Normalt er det omvendt.', add: 'Svæver, undviger skud og bruger magnet, spurt og teleport.' },
      { name: 'Hård Banan', color: '#ffd92e', joke: 'Er begyndt at tale. Ingen havde spurgt frugten.', add: 'Taleboble med våben og skud, og en bemærkning efter hvert drab.' },
      { name: 'Not So Slow', color: '#3fa34d', joke: 'Fandt dig på radaren, før det blev mainstream.', add: 'Radar i stedet for teleport, og skyder oftere.' },
      { name: 'Rustflækkeren', color: '#0000ff', joke: 'Har sixpack, men kravler alligevel.', add: 'Kravler nu og har reparation, radar og spurt.' },
      { name: 'YEZ', color: '#b8ff29', joke: 'Har ikke ændret noget. Det kalder den selvtillid.', add: 'Ingen ændringer.' },
    ],
  },
  {
    v: '0.1.46',
    day: '27. december 2026',
    L: [
      { name: 'Not So Slow', color: '#3fa34d', joke: 'Kører langs væggene som til sit første skolebal.', add: 'Sniper først, og røg under 20 HP.' },
      { name: 'Hård Banan', color: '#ffd92e', joke: 'Hård udenpå, men løber efter plaster.', add: 'Healer tidligere og henter ammunition til sniperen.' },
      { name: 'Rustflækkeren', color: '#0000ff', joke: 'Kom tilbage fra træning med sixpack og dårligt humør.', add: 'Sixpack, vredt blik, hjul og undvigelse af skud.' },
    ],
  },
  {
    v: '0.1.38',
    day: '27. december 2026',
    L: [
      { name: 'Lortesål', color: '#c4161c', joke: 'Har lært at gemme sig. Lugten afslører den stadig.', add: 'Finder sniper og liv, gemmer sig og følger cirklen.' },
      { name: 'Bobsvin', color: '#1f9d3a', joke: 'Har opdaget, at man må bevæge sig.', add: 'Samler våben og ammunition op og går væk fra stormen.' },
    ],
  },
];
