// Default rubrics seeded on first launch. After seeding they are ordinary,
// fully editable rows; `key` lets the app offer "Reset to default" and keeps
// later app updates from re-adding a default the user archived.

export type DefaultCriterion = { name: string; weight: number; description: string };
export type DefaultRubric = { key: string; name: string; criteria: DefaultCriterion[] };

const value = (description = 'Portion and quality for the price.'): DefaultCriterion => ({
  name: 'Value',
  weight: 1,
  description,
});

export const DEFAULT_RUBRICS: DefaultRubric[] = [
  {
    key: 'pizza',
    name: 'Pizza',
    criteria: [
      { name: 'Crust', weight: 3, description: 'Char, chew and structure. Holds up without being soggy or cracker-dry.' },
      { name: 'Sauce', weight: 2, description: 'Bright, balanced tomato flavor; not too sweet or too sparse.' },
      { name: 'Cheese', weight: 2, description: 'Quality, melt and stretch; the right amount without greasiness.' },
      { name: 'Toppings', weight: 2, description: 'Fresh, well-sourced and evenly distributed.' },
      value(),
    ],
  },
  {
    key: 'burger',
    name: 'Burger',
    criteria: [
      { name: 'Patty', weight: 3, description: 'Flavor, sear and seasoning; cooked to the right doneness.' },
      { name: 'Bun', weight: 2, description: 'Soft but sturdy and toasted; holds together to the last bite.' },
      { name: 'Toppings & sauce', weight: 2, description: 'Fresh toppings and a sauce that complements the patty rather than hiding it.' },
      { name: 'Juiciness', weight: 2, description: 'Moist and rich without being a greasy mess.' },
      value(),
    ],
  },
  {
    key: 'tacos',
    name: 'Tacos',
    criteria: [
      { name: 'Tortilla', weight: 2, description: 'Fresh, warm and pliable; bonus for house-made.' },
      { name: 'Protein', weight: 3, description: 'Well-seasoned, tender and the star of the taco.' },
      { name: 'Salsa', weight: 2, description: 'Fresh, with real heat and acidity that lifts the filling.' },
      { name: 'Freshness', weight: 2, description: 'Crisp onions, cilantro and garnishes; nothing tired.' },
      value(),
    ],
  },
  {
    key: 'pho',
    name: 'Pho',
    criteria: [
      { name: 'Broth depth & umami', weight: 3, description: 'Rich, savory, long-simmered flavor that lingers; not watery or just salty.' },
      { name: 'Broth clarity & aroma', weight: 2, description: 'Clear rather than cloudy, with star anise, cinnamon, charred onion and ginger coming through.' },
      { name: 'Noodles', weight: 2, description: 'Tender rice noodles, not mushy or clumped.' },
      { name: 'Meat', weight: 2, description: 'Quality and tenderness of the rare steak, brisket, tendon or chicken.' },
      { name: 'Herb & garnish plate', weight: 1, description: 'Fresh basil, bean sprouts, lime and chilies, served generously.' },
      value('Portion size for the price.'),
    ],
  },
  {
    key: 'ramen',
    name: 'Ramen',
    criteria: [
      { name: 'Broth', weight: 3, description: 'Rich, layered and well-seasoned for its style (tonkotsu, shoyu, miso…).' },
      { name: 'Noodles', weight: 2, description: 'Springy texture that holds up in the broth.' },
      { name: 'Toppings', weight: 2, description: 'Chashu, egg and garnishes done well.' },
      { name: 'Balance', weight: 2, description: 'Everything in the bowl works together; nothing overpowers.' },
      value(),
    ],
  },
  {
    key: 'sushi',
    name: 'Sushi',
    criteria: [
      { name: 'Fish quality', weight: 3, description: 'Fresh, clean-tasting, properly cut and served at the right temperature.' },
      { name: 'Rice', weight: 3, description: 'Well-seasoned and near body temperature; grains distinct but holding together.' },
      { name: 'Variety', weight: 1, description: 'Range and interest of the selection.' },
      { name: 'Presentation', weight: 1, description: 'Care in plating and assembly.' },
      value(),
    ],
  },
  {
    key: 'coffee',
    name: 'Coffee',
    criteria: [
      { name: 'Taste', weight: 3, description: 'Balanced, no burnt or sour notes; good milk texture if applicable.' },
      { name: 'Temperature', weight: 1, description: 'Served at a good drinking temperature.' },
      { name: 'Atmosphere', weight: 1, description: 'A pleasant place to sit, or a smooth grab-and-go.' },
      value(),
    ],
  },
];
