/** Feste Gruppen der Einkaufsliste in der Reihenfolge, in der eingekauft wird. */
export const EINKAUF_GRUPPEN = [
  'Obst',
  'Gemüse',
  'Brot',
  'Fleisch',
  'Wurst',
  'Käse',
  'Joghurt',
  'Müsli',
  'Backen',
  'Süßes',
  'Tee',
  'Reis',
  'Nudeln',
  'Würzen & Fertiges',
  'Konserven',
  'Hygiene',
  'Salzgebäck',
  'Tiefkühl',
  'Getränke',
  'Sonstiges',
] as const;

export type EinkaufGruppe = (typeof EINKAUF_GRUPPEN)[number];

export const GRUPPE_EMOJI: Record<EinkaufGruppe, string> = {
  Obst: '🍎',
  Gemüse: '🥕',
  Brot: '🍞',
  Fleisch: '🥩',
  Wurst: '🥓',
  Käse: '🧀',
  Joghurt: '🥛',
  Müsli: '🥣',
  Backen: '🧁',
  Süßes: '🍫',
  Tee: '🍵',
  Reis: '🍚',
  Nudeln: '🍝',
  'Würzen & Fertiges': '🧂',
  Konserven: '🥫',
  Hygiene: '🧴',
  Salzgebäck: '🥨',
  Tiefkühl: '🧊',
  Getränke: '🥤',
  Sonstiges: '🛒',
};

/**
 * Stichwörter zum Raten der Gruppe (kleingeschrieben, Teilwort reicht).
 * Reihenfolge zählt: spezifischere Gruppen stehen vor allgemeinen (z. B. „Tiefkühlpizza“ vor „Pizza“).
 * Eine einmal von Hand gewählte Gruppe merkt sich die App über den Verlauf, das hier ist nur der Start.
 */
export const STICHWOERTER: [EinkaufGruppe, string[]][] = [
  ['Tiefkühl', ['tiefkühl', 'tk-', 'tk ', ' eis ', 'eiscreme', 'pizza', 'pommes', 'fischstäbchen', 'spinat tk', 'erbsen tk', 'kroketten']],
  ['Salzgebäck', ['chips', 'flips', 'salzstangen', 'brezel', 'cracker', 'erdnüsse', 'nüsse', 'nachos', 'popcorn']],
  ['Tee', ['tee']],
  ['Würzen & Fertiges', ['maggi', 'knorr', 'brühe', 'fix ', 'fix für', 'soße', 'sauce', 'ketchup', 'senf', 'mayo', 'gewürz', 'salz', 'pfeffer', 'paprikapulver', 'curry', 'essig', ' öl', 'olivenöl', 'rapsöl', 'sonnenblumenöl', 'suppe', 'würze', 'pesto', 'tütensuppe']],
  ['Konserven', ['dose', 'konserve', 'mais', 'kidney', 'bohnen', 'kichererbsen', 'tomatenmark', 'passierte', 'gehackte tomaten', 'thunfisch', 'oliven', 'gurken im glas', 'sauerkraut']],
  ['Hygiene', ['zahnpasta', 'zahnbürste', 'duschgel', 'shampoo', 'deo', 'seife', 'klopapier', 'toilettenpapier', 'taschentücher', 'spülmittel', 'waschmittel', 'tabs', 'müllbeutel', 'handcreme', 'bodylotion', 'sonnencreme', 'rasier', 'watte', 'tampons', 'binden', 'putzmittel', 'schwamm', 'küchenrolle']],
  ['Getränke', ['wasser', 'saft', 'cola', 'limo', 'bier', ' wein', 'rotwein', 'weißwein', 'rosé', 'sekt', 'schorle', 'sprudel', 'eistee', 'kaffee', ' mate', 'energy']],
  ['Müsli', ['müsli', 'haferflocken', 'cornflakes', 'granola', 'porridge', 'flakes', 'flocken']],
  ['Backen', ['mehl', 'zucker', 'backpulver', 'hefe', 'vanille', 'puderzucker', 'speisestärke', 'kakao', 'streusel', 'backpapier', 'natron']],
  ['Süßes', ['schoko', 'gummibär', 'haribo', 'kekse', 'bonbon', 'nutella', 'süßigkeit', 'riegel', 'praline', 'marmelade', 'honig', 'kuchen']],
  ['Reis', ['reis', 'couscous', 'bulgur', 'quinoa', 'linsen']],
  ['Nudeln', ['nudel', 'spaghetti', 'penne', 'fusilli', 'lasagne', 'tortellini', 'gnocchi', 'spätzle', 'pasta']],
  ['Käse', ['käse', 'gouda', 'mozzarella', 'feta', 'parmesan', 'camembert', 'brie', 'frischkäse', 'halloumi', 'emmentaler', 'cheddar']],
  ['Joghurt', ['joghurt', 'quark', 'milch', 'sahne', 'butter', 'skyr', 'pudding', 'schmand', 'creme fraiche', 'crème fraîche', 'buttermilch', 'eier', 'margarine', 'kefir']],
  ['Wurst', ['wurst', 'salami', 'schinken', 'aufschnitt', 'speck', 'bacon', 'würstchen', 'wiener', 'leberwurst', 'mortadella', 'lachs']],
  ['Fleisch', ['fleisch', 'hack', 'hähnchen', 'huhn', ' pute', 'putenbrust', 'steak', 'schnitzel', 'gulasch', 'filet', 'bratwurst', 'rind', 'schwein', 'fisch']],
  ['Brot', ['brot', 'brötchen', 'toast', 'baguette', 'croissant', 'wraps', 'tortilla', 'knäcke', 'ciabatta']],
  ['Gemüse', ['tomate', 'gurke', 'paprika', 'zwiebel', 'knoblauch', 'kartoffel', 'möhre', 'karotte', 'salat', 'brokkoli', 'zucchini', 'aubergine', 'pilze', 'champignon', 'spinat', 'lauch', 'porree', 'kohl', 'sellerie', 'radieschen', 'ingwer', 'kürbis', 'avocado', 'frühlingszwiebel', 'rucola', 'blumenkohl', 'süßkartoffel', 'petersilie', 'basilikum', 'schnittlauch']],
  ['Obst', ['apfel', 'äpfel', 'banane', ' birne', 'orange', 'mandarine', 'zitrone', 'limette', 'traube', 'erdbeere', 'himbeere', 'heidelbeere', 'blaubeere', 'kiwi', 'mango', 'ananas', 'melone', 'pfirsich', 'nektarine', 'kirsche', 'pflaume', 'beeren', 'granatapfel']],
];
