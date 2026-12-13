export const categories = [
  'beverages',
  'desserts',
  'burgers-sandwiches',
  'pasta-rolls',
  'pizzas-garlic-bread',
  'chinese-starters',
  'noodles-rice',
  'soups',
  'special-combos',
]

export const menu = [
  // Starters
  { id: 's1', category: 'starters', name: 'Paneer Tikka', desc: 'Char-grilled cottage cheese in smoked yogurt spice.', price: 2, image: '/images/paneer-tikka.jpg', isVeg: true },
  { id: 's2', category: 'starters', name: 'Chicken Seekh Kebab', desc: 'Hand-minced chicken, slow-roasted over charcoal.', price: 260, image: '/images/seekh-kebab.jpg', isVeg: false },
  { id: 's3', category: 'starters', name: 'Veg Spring Rolls', desc: 'Crispy rolls stuffed with cabbage and carrot.', price: 180, image: '/images/spring-rolls.jpg', isVeg: true },
  { id: 's4', category: 'starters', name: 'Chilli Chicken', desc: 'Wok-tossed chicken in a sweet-spicy soy glaze.', price: 240, image: '/images/chilli-chicken.jpg', isVeg: false },
  { id: 's5', category: 'starters', name: 'Hara Bhara Kebab', desc: 'Spinach and pea patties, pan-seared.', price: 200, image: '/images/hara-bhara-kebab.jpg', isVeg: true },
  { id: 's6', category: 'starters', name: 'Tandoori Chicken', desc: 'Charcoal-grilled, marinated overnight in yogurt spice.', price: 320, image: '/images/tandoori-chicken.jpg', isVeg: false },
  { id: 's7', category: 'starters', name: 'Corn Cheese Balls', desc: 'Crispy fried balls with sweet corn and cheese.', price: 190, image: '/images/corn-cheese-balls.jpg', isVeg: true },
  { id: 's8', category: 'starters', name: 'Fish Amritsari', desc: 'Batter-fried fish with carom seed spice.', price: 300, image: '/images/fish-amritsari.jpg', isVeg: false },
  { id: 's9', category: 'starters', name: 'Mushroom 65', desc: 'Deep-fried mushrooms tossed in curry leaf tempering.', price: 210, image: '/images/mushroom-65.jpg', isVeg: true },
  { id: 's10', category: 'starters', name: 'Chicken 65', desc: 'Spicy deep-fried chicken bites, South Indian style.', price: 250, image: '/images/chicken-65.jpg', isVeg: false },

  // Veg Mains
  { id: 'v1', category: 'veg-mains', name: 'Dal Makhani', desc: 'Slow-cooked black lentils finished with cream and butter.', price: 280, image: '/images/dal-makhani.jpg', isVeg: true },
  { id: 'v2', category: 'veg-mains', name: 'Paneer Butter Masala', desc: 'Cottage cheese in a rich, creamy tomato gravy.', price: 300, image: '/images/paneer-butter-masala.jpg', isVeg: true },
  { id: 'v3', category: 'veg-mains', name: 'Veg Kolhapuri', desc: 'Mixed vegetables in a spicy Kolhapuri masala.', price: 260, image: '/images/veg-kolhapuri.jpg', isVeg: true },
  { id: 'v4', category: 'veg-mains', name: 'Malai Kofta', desc: 'Paneer and potato dumplings in creamy cashew gravy.', price: 290, image: '/images/malai-kofta.jpg', isVeg: true },
  { id: 'v5', category: 'veg-mains', name: 'Chana Masala', desc: 'Chickpeas simmered in a tangy onion-tomato masala.', price: 220, image: '/images/chana-masala.jpg', isVeg: true },
  { id: 'v6', category: 'veg-mains', name: 'Palak Paneer', desc: 'Cottage cheese cubes in a smooth spinach gravy.', price: 270, image: '/images/palak-paneer.jpg', isVeg: true },
  { id: 'v7', category: 'veg-mains', name: 'Veg Biryani', desc: 'Fragrant basmati rice layered with mixed vegetables.', price: 250, image: '/images/veg-biryani.jpg', isVeg: true },
  { id: 'v8', category: 'veg-mains', name: 'Aloo Gobi', desc: 'Potatoes and cauliflower tossed in cumin-turmeric spice.', price: 200, image: '/images/aloo-gobi.jpg', isVeg: true },
  { id: 'v9', category: 'veg-mains', name: 'Paneer Lababdar', desc: 'Paneer in a velvety tomato-butter gravy.', price: 310, image: '/images/paneer-lababdar.jpg', isVeg: true },
  { id: 'v10', category: 'veg-mains', name: 'Mixed Veg Curry', desc: 'Seasonal vegetables in a light home-style gravy.', price: 230, image: '/images/mixed-veg-curry.jpg', isVeg: true },

  // Non-Veg Mains
  { id: 'n1', category: 'non-veg-mains', name: 'Butter Chicken', desc: 'Charcoal-grilled chicken in a rich, buttery tomato gravy.', price: 340, image: '/images/butter-chicken.jpg', isVeg: false },
  { id: 'n2', category: 'non-veg-mains', name: 'Mutton Rogan Josh', desc: 'Slow-braised mutton in a Kashmiri red chilli gravy.', price: 420, image: '/images/rogan-josh.jpg', isVeg: false },
  { id: 'n3', category: 'non-veg-mains', name: 'Fish Curry', desc: 'Fresh fish simmered in a tangy coconut-based curry.', price: 380, image: '/images/fish-curry.jpg', isVeg: false },
  { id: 'n4', category: 'non-veg-mains', name: 'Chicken Biryani', desc: 'Layered basmati rice with slow-cooked spiced chicken.', price: 320, image: '/images/chicken-biryani.jpg', isVeg: false },
  { id: 'n5', category: 'non-veg-mains', name: 'Egg Curry', desc: 'Boiled eggs simmered in a spiced onion-tomato gravy.', price: 220, image: '/images/egg-curry.jpg', isVeg: false },
  { id: 'n6', category: 'non-veg-mains', name: 'Chicken Chettinad', desc: 'Fiery South Indian style chicken curry.', price: 350, image: '/images/chicken-chettinad.jpg', isVeg: false },
  { id: 'n7', category: 'non-veg-mains', name: 'Mutton Kheema', desc: 'Minced mutton cooked with peas and warm spices.', price: 360, image: '/images/mutton-kheema.jpg', isVeg: false },
  { id: 'n8', category: 'non-veg-mains', name: 'Prawn Masala', desc: 'Prawns tossed in a coastal spice-tomato masala.', price: 400, image: '/images/prawn-masala.jpg', isVeg: false },
  { id: 'n9', category: 'non-veg-mains', name: 'Chicken Korma', desc: 'Chicken in a mild, creamy cashew-based gravy.', price: 330, image: '/images/chicken-korma.jpg', isVeg: false },
  { id: 'n10', category: 'non-veg-mains', name: 'Mutton Curry', desc: 'Home-style mutton curry slow-cooked with spices.', price: 410, image: '/images/mutton-curry.jpg', isVeg: false },

  // Juices
  { id: 'j1', category: 'juices', name: 'Fresh Lime Soda', desc: 'Sweet or salted, served chilled.', price: 90, image: '/images/lime-soda.jpg', isVeg: true },
  { id: 'j2', category: 'juices', name: 'Mango Smoothie', desc: 'Blended fresh Alphonso mango.', price: 140, image: '/images/mongo-smoothie.jpg', isVeg: true },
  { id: 'j3', category: 'juices', name: 'Watermelon Cooler', desc: 'Fresh watermelon juice with mint.', price: 110, image: '/images/watermelon-cooler.jpg', isVeg: true },
  { id: 'j4', category: 'juices', name: 'Orange Juice', desc: 'Freshly squeezed, no added sugar.', price: 100, image: '/images/orange-juice.jpg', isVeg: true },
  { id: 'j5', category: 'juices', name: 'Cold Coffee', desc: 'Blended coffee with milk and ice.', price: 130, image: '/images/cold-coffee.jpg', isVeg: true },
  { id: 'j6', category: 'juices', name: 'Pineapple Juice', desc: 'Sweet and tangy fresh pineapple.', price: 105, image: '/images/pineapple-juice.jpg', isVeg: true },
  { id: 'j7', category: 'juices', name: 'Mint Mojito', desc: 'Refreshing mint and lime cooler.', price: 120, image: '/images/mint-mojito.jpg', isVeg: true },
  { id: 'j8', category: 'juices', name: 'Papaya Smoothie', desc: 'Creamy blended fresh papaya.', price: 125, image: '/images/papaya-smoothie.jpg', isVeg: true },
  { id: 'j9', category: 'juices', name: 'Iced Tea', desc: 'Chilled black tea with a hint of lemon.', price: 95, image: '/images/iced-tea.jpg', isVeg: true },
  { id: 'j10', category: 'juices', name: 'Buttermilk', desc: 'Spiced chilled yogurt drink.', price: 80, image: '/images/buttermilk.jpg', isVeg: true },

  // Desserts
  { id: 'd1', category: 'desserts', name: 'Gulab Jamun', desc: 'Warm, syrup-soaked milk dumplings.', price: 120, image: '/images/gulab-jamun.jpg', isVeg: true },
  { id: 'd2', category: 'desserts', name: 'Rasmalai', desc: 'Soft paneer discs in saffron-cardamom milk.', price: 150, image: '/images/rasmalai.jpg', isVeg: true },
  { id: 'd3', category: 'desserts', name: 'Kheer', desc: 'Slow-cooked rice pudding with cardamom and nuts.', price: 110, image: '/images/kheer.jpg', isVeg: true },
  { id: 'd4', category: 'desserts', name: 'Gajar Halwa', desc: 'Grated carrot cooked in milk and ghee.', price: 140, image: '/images/gajar-halwa.jpg', isVeg: true },
  { id: 'd5', category: 'desserts', name: 'Jalebi', desc: 'Crispy, syrup-soaked spirals.', price: 100, image: '/images/jalebi.jpg', isVeg: true },
  { id: 'd6', category: 'desserts', name: 'Chocolate Brownie', desc: 'Warm brownie with molten chocolate center.', price: 160, image: '/images/chocolate-brownie.jpg', isVeg: true },
  { id: 'd7', category: 'desserts', name: 'Kulfi', desc: 'Traditional Indian ice cream, pistachio flavor.', price: 130, image: '/images/kulfi.jpg', isVeg: true },
  { id: 'd8', category: 'desserts', name: 'Rasgulla', desc: 'Soft, spongy cheese balls in light sugar syrup.', price: 115, image: '/images/rasgulla.jpg', isVeg: true },
  { id: 'd9', category: 'desserts', name: 'Fruit Custard', desc: 'Chilled custard loaded with seasonal fruits.', price: 125, image: '/images/fruit-custard.jpg', isVeg: true },
  { id: 'd10', category: 'desserts', name: 'Ice Cream Sundae', desc: 'Layered ice cream with nuts and chocolate sauce.', price: 145, image: '/images/ice-cream-sundae.jpg', isVeg: true },
]