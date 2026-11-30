import * as fb from './fb.js';

const CFG = window.KINN_CONFIG || {};
const VERSION = '3.13.1';
const APP = 'KinnFit';
const TERMS_VERSION = '2026-10-23';

// ---------------- food list (approximate values per typical serving; check against the Indian Food Composition Tables) ----------------
const FOODS = [
 ['Roti / chapati','1 roti',120,3,18,3.5],['Phulka (no ghee)','1 phulka',80,2.5,15,0.5],['Plain paratha','1 paratha',260,5,36,10],['Aloo paratha','1 paratha',300,6,40,12],
 ['Plain rice','1 cup cooked',200,4,44,0.5],['Brown rice','1 cup cooked',215,5,45,1.8],['Jeera rice','1 cup',250,4.5,45,6],['Veg biryani','1 plate',400,9,60,13],['Chicken biryani','1 plate',500,25,55,18],
 ['Dal tadka','1 katori',150,9,20,4],['Dal makhani','1 katori',280,10,25,15],['Rajma','1 katori',200,10,28,5],['Chole','1 katori',220,10,30,7],['Sambar','1 katori',130,6,18,4],['Rasam','1 katori',60,2,8,2],
 ['Paneer butter masala','1 katori',350,14,12,27],['Palak paneer','1 katori',280,13,10,21],['Paneer bhurji','1 katori',300,18,8,22],['Mixed veg sabzi','1 katori',150,4,15,8],['Aloo gobi','1 katori',170,4,20,8],['Bhindi fry','1 katori',160,3,14,10],
 ['Chicken curry','1 katori',250,24,6,15],['Butter chicken','1 katori',400,25,10,28],['Egg curry','2 eggs',260,14,8,19],['Fish curry','1 katori',230,22,6,13],['Grilled chicken breast','100 g',165,31,0,3.6],
 ['Boiled egg','1 egg',78,6.3,0.6,5.3],['Omelette','2 eggs',190,13,2,14],['Curd / dahi','1 katori',90,5,7,5],['Raita','1 katori',100,4,8,5],['Buttermilk (chaas)','1 glass',40,2,4,1.5],
 ['Idli','1 idli',40,2,8,0.2],['Plain dosa','1 dosa',170,4,28,5],['Masala dosa','1 dosa',350,7,48,14],['Uttapam','1 uttapam',200,6,32,5],['Medu vada','1 vada',130,4,14,7],['Upma','1 bowl',250,6,35,9],['Poha','1 bowl',250,5,42,7],
 ['Coconut chutney','2 tbsp',70,1,3,6],['Pongal','1 bowl',300,8,40,12],['Bisi bele bath','1 bowl',300,9,45,9],['Ragi mudde','1 ball',200,5,44,1],
 ['Samosa','1 samosa',260,4,30,14],['Pav bhaji','1 plate',400,10,55,16],['Vada pav','1 vada pav',290,6,40,12],['Pani puri','6 puris',180,3,30,6],['Instant noodles','1 pack',350,8,50,14],['Veg sandwich','1 sandwich',250,7,35,9],
 ['Banana','1 banana',105,1.3,27,0.4],['Apple','1 apple',95,0.5,25,0.3],['Milk (toned)','1 glass',145,8,12,7],['Masala chai','1 cup',90,3,12,3],['Filter coffee','1 cup',80,3,10,3],
 ['Whey protein','1 scoop',120,24,3,1.5],['Peanut butter','1 tbsp',95,4,3,8],['Soya chunks','50 g dry',170,26,16,0.3],['Sprouts salad','1 bowl',120,8,18,1],['Roasted chana','30 g',110,6,18,2],['Almonds','10 almonds',70,2.6,2.5,6],['Oats','40 g dry',150,5,27,3],
 ['Gulab jamun','1 piece',150,2,25,5],['Fresh lime soda (sweet)','1 glass',100,0,25,0],
 ['Dal baati churma','1 plate',650,16,80,30],['Baati (with ghee)','1 baati',230,4,28,11],['Churma','1 katori',300,4,40,14],['Gatte ki sabzi','1 katori',220,8,18,13],['Ker sangri','1 katori',180,5,15,11],['Bajra roti','1 roti',130,3.5,22,3],['Kadhi','1 katori',160,6,12,9],['Ghee','1 tsp',45,0,0,5],
 // --- more Indian ---
 ['Dhokla','2 pieces',150,5,22,4],['Thepla','1 thepla',150,4,20,6],['Khichdi','1 bowl',280,10,45,6],['Rava idli','1 idli',70,2,12,1.5],['Appam','1 appam',120,2,24,2],['Chicken tikka','4 pieces',250,30,5,12],['Tandoori roti','1 roti',150,4,28,2],['Butter naan','1 naan',260,6,40,9],['Garlic naan','1 naan',280,7,42,10],
 ['Kheer','1 katori',250,6,38,8],['Sweet lassi','1 glass',220,6,35,6],['Moong dal','1 katori',150,9,20,3],['Chana masala','1 katori',230,10,32,7],['Egg bhurji','2 eggs',200,13,4,15],['Veg pulao','1 plate',300,6,48,9],['Misal pav','1 plate',400,14,50,15],['Rajma chawal','1 plate',450,15,70,10],['Tomato soup','1 bowl',120,3,18,4],
 // --- Western & international ---
 ['Margherita pizza','1 slice',200,8,26,7],['Veg burger','1 burger',350,10,45,14],['Chicken burger','1 burger',400,22,40,18],['Pasta in red sauce','1 plate',350,10,55,10],['Pasta in white sauce','1 plate',450,12,50,22],['Veg fried rice','1 plate',330,7,55,9],['Chicken fried rice','1 plate',400,18,52,12],
 ['Veg wrap / roll','1 wrap',300,9,40,12],['Chicken wrap','1 wrap',380,22,38,15],['Grilled cheese sandwich','1 sandwich',350,12,33,19],['Pancakes','2 pancakes',350,8,45,15],['Cornflakes with milk','1 bowl',200,7,35,4],['Greek yogurt','1 cup',120,10,9,4],['Fruit salad','1 bowl',120,2,28,0.5],
 ['French fries','1 medium',320,4,42,16],['Chicken nuggets','6 pieces',270,14,18,16],['Caesar salad','1 bowl',360,10,12,30],['Grilled salmon','100 g',200,22,0,12],['Tuna (in water)','100 g',110,24,0,1],['Steak (lean beef)','100 g',250,26,0,15],['Hummus','2 tbsp',80,2,6,5],['Boiled potato','1 medium',110,3,26,0.1],['Burrito bowl','1 bowl',500,20,60,18],
 // --- fried rice & noodles ---
 ['Egg fried rice','1 plate',360,12,52,11],['Schezwan fried rice','1 plate',380,9,56,13],['Hakka noodles (veg)','1 plate',340,8,52,11],['Chicken hakka noodles','1 plate',410,20,50,14],['Chow mein','1 plate',390,12,54,14],['Veg manchurian','1 plate',320,8,38,15],['Chilli chicken','1 plate',350,26,18,18],['Chilli paneer','1 plate',340,16,20,20],['Spring rolls','2 rolls',200,5,24,10],['Momos (veg)','6 pieces',220,6,34,7],['Momos (chicken)','6 pieces',250,14,30,8],
 // --- around the world ---
 ['Shawarma / chicken roll','1 roll',420,24,40,18],['Falafel wrap','1 wrap',380,12,46,16],['Chicken biryani (Hyderabadi)','1 plate',550,28,58,20],['Sushi roll','6 pieces',250,9,38,6],['Ramen bowl','1 bowl',450,18,58,15],['Pad thai','1 plate',430,16,55,16],['Green curry with rice','1 plate',480,18,55,20],['Pho (beef)','1 bowl',380,22,48,8],['Tacos (2)','2 tacos',340,14,34,16],['Quesadilla','1 piece',380,15,36,19],['Shakshuka','1 bowl',280,15,14,18],['Greek gyro','1 gyro',430,22,38,22],['Beef kebab','1 skewer',230,22,4,14],['Paella','1 plate',420,20,52,14],['Dumpling soup','1 bowl',300,14,40,9],['Bibimbap','1 bowl',490,20,62,16],['Teriyaki chicken bowl','1 bowl',470,28,55,14],['Fish & chips','1 plate',620,28,58,32],['Falafel plate','1 plate',380,14,40,18],['Couscous with veg','1 bowl',300,9,52,6]
,

 // ===== expanded food library (v3.10) =====
 ['Egg white (boiled)','1 white',17,3.6,0.2,0.06],['Egg whites (3)','3 whites',51,11,0.7,0.2],['Egg yolk','1 yolk',55,2.7,0.6,4.5],['Scrambled eggs','2 eggs',200,13,2,15],['Fried egg','1 egg',90,6,0.4,7],
 ['Poached egg','1 egg',72,6,0.4,5],['Egg bhurji (no oil)','2 eggs',160,13,3,10],['Masala omelette','2 eggs',220,13,4,16],['Half-boiled egg','1 egg',78,6.3,0.6,5.3],['Boiled egg whites (2)','2 whites',34,7.2,0.5,0.1],
 ['Duck egg (boiled)','1 egg',130,9,1,9.5],['Quail eggs (5)','5 eggs',70,6,0.2,5],['Egg salad','1 bowl',280,13,5,23],['Chicken breast (boiled)','100 g',165,31,0,3.6],['Chicken thigh (grilled)','100 g',210,26,0,11],
 ['Chicken leg (roasted)','1 leg',180,24,0,9],['Chicken drumstick','1 piece',120,14,0,7],['Chicken wings (2)','2 wings',160,15,0,11],['Chicken keema','1 katori',280,22,6,19],['Chicken 65','6 pieces',300,24,14,16],
 ['Chicken lollipop','4 pieces',320,22,12,20],['Chicken shawarma plate','1 plate',520,34,36,26],['Chicken sausage','2 links',170,12,2,13],['Grilled chicken salad','1 bowl',300,30,12,14],['Chicken soup','1 bowl',150,12,10,6],
 ['Chicken kathi roll','1 roll',400,22,42,16],['Roast chicken (quarter)','1 piece',320,35,0,20],['Chicken momos (steamed)','6 pieces',250,16,30,8],['Chicken seekh kebab','2 skewers',300,26,6,19],['Mutton curry','1 katori',300,22,6,21],
 ['Mutton rogan josh','1 katori',330,23,8,23],['Mutton seekh kebab','2 skewers',330,24,4,24],['Keema matar','1 katori',320,20,10,22],['Beef steak (grilled)','150 g',370,39,0,23],['Pork chop','100 g',230,26,0,14],
 ['Bacon (2 strips)','2 strips',90,6,0.2,7],['Ham slice','2 slices',90,12,1,4],['Lamb chops (2)','2 chops',300,26,0,22],['Beef burger patty','100 g',250,26,0,17],['Grilled fish fillet','100 g',180,22,0,9],
 ['Fried fish','1 piece',250,18,10,15],['Fish tikka','4 pieces',220,26,4,11],['Prawns (grilled)','100 g',99,24,0.2,0.3],['Prawn curry','1 katori',240,20,8,14],['Tandoori prawns','6 pieces',180,24,2,8],
 ['Crab masala','1 katori',200,20,6,11],['Fish fry (Amritsari)','1 piece',280,18,14,17],['Pomfret fry','1 fish',260,26,2,16],['Sardines (canned)','100 g',208,25,0,11],['Mackerel (grilled)','100 g',260,24,0,18],
 ['Squid (grilled)','100 g',175,28,3,7],['Paneer (raw)','50 g',130,9,2,10],['Grilled paneer tikka','4 pieces',260,16,6,19],['Paneer bhurji (dry)','1 katori',280,18,6,21],['Matar paneer','1 katori',300,13,14,20],
 ['Kadai paneer','1 katori',320,15,12,24],['Shahi paneer','1 katori',380,14,14,30],['Tofu (firm)','100 g',145,17,3,9],['Tofu stir-fry','1 bowl',220,16,12,13],['Soya chunks curry','1 katori',220,20,16,8],
 ['Soya keema','1 katori',230,22,14,9],['Tempeh','100 g',190,19,8,11],['Soy milk','1 glass',100,7,8,4],['Toor dal','1 katori',150,9,20,3],['Masoor dal','1 katori',140,9,20,2],
 ['Chana dal','1 katori',160,9,22,3],['Urad dal','1 katori',170,10,22,4],['Dal fry','1 katori',180,9,22,7],['Panchmel dal','1 katori',170,10,22,5],['Kala chana','1 katori',180,10,28,3],
 ['Lobia (black-eyed peas)','1 katori',170,10,28,2],['Green moong curry','1 katori',160,11,24,2],['Kidney beans (boiled)','1 katori',190,12,32,1],['Chickpeas (boiled)','1 katori',190,11,30,3],['Hummus bowl','1 bowl',220,8,20,13],
 ['Lentil soup','1 bowl',180,12,24,3],['Mixed sprouts (steamed)','1 bowl',140,10,22,1],['Curd rice','1 bowl',280,8,44,8],['Lemon rice','1 bowl',300,6,48,10],['Tomato rice','1 bowl',300,6,48,10],
 ['Tamarind rice','1 bowl',320,6,52,10],['Ghee rice','1 bowl',330,6,50,13],['Egg biryani','1 plate',480,18,58,18],['Mutton biryani','1 plate',600,28,60,26],['Prawn biryani','1 plate',520,24,58,20],
 ['Veg fried quinoa','1 bowl',300,10,45,9],['Quinoa (cooked)','1 cup',220,8,39,4],['Millet khichdi','1 bowl',260,9,44,5],['Dalia (broken wheat)','1 bowl',220,7,42,3],['Oats porridge','1 bowl',220,8,36,5],
 ['Masala oats','1 bowl',230,8,38,5],['Muesli with milk','1 bowl',280,10,44,8],['Red rice (cooked)','1 cup',215,5,45,1.5],['Steamed rice (small)','0.5 cup',100,2,22,0.3],['Khichuri (Bengali)','1 bowl',320,12,48,9],
 ['Multigrain roti','1 roti',110,3.5,19,2.5],['Jowar roti','1 roti',120,3,24,1],['Missi roti','1 roti',160,5,24,5],['Rumali roti','1 roti',100,3,20,1],['Lachha paratha','1 paratha',300,6,40,14],
 ['Gobi paratha','1 paratha',280,6,38,12],['Paneer paratha','1 paratha',320,11,38,14],['Onion kulcha','1 kulcha',260,7,42,8],['Bhatura','1 piece',300,6,42,13],['Puri','1 puri',85,1.5,10,4.5],
 ['Whole wheat bread','2 slices',140,6,24,2],['White bread','2 slices',150,5,28,2],['Brown bread toast','2 slices',140,6,24,2],['Garlic bread','2 slices',220,6,28,10],['Croissant','1 piece',270,5,31,14],
 ['Bagel (plain)','1 bagel',250,10,48,1.5],['English muffin','1 muffin',130,5,26,1],['Pita bread','1 pita',165,6,33,1],['Rava dosa','1 dosa',220,4,34,8],['Set dosa (2)','2 pieces',240,6,40,6],
 ['Onion dosa','1 dosa',230,5,34,9],['Ghee roast dosa','1 dosa',320,6,40,15],['Mysore masala dosa','1 dosa',400,8,50,18],['Paper dosa','1 dosa',150,3,26,4],['Rava upma','1 bowl',250,6,36,9],
 ['Vermicelli upma','1 bowl',240,6,38,8],['Lemon sevai','1 bowl',260,5,44,8],['Curd vada','2 vada',260,7,26,14],['Rasam rice','1 bowl',240,6,40,6],['Sambar rice','1 bowl',280,8,44,7],
 ['Kesari bath','1 bowl',300,4,48,12],['Akki roti','1 roti',160,3,30,4],['Neer dosa (3)','3 pieces',180,4,34,3],['Puttu','1 cup',180,4,38,2],['Idiyappam (3)','3 nests',180,4,38,2],
 ['Kuzhi paniyaram (6)','6 pieces',220,6,30,9],['Bhel puri','1 plate',250,6,40,8],['Sev puri','1 plate',280,6,38,12],['Dahi puri','1 plate',280,7,38,11],['Aloo tikki (2)','2 pieces',250,5,34,11],
 ['Ragda pattice','1 plate',350,10,50,13],['Kachori','1 piece',190,4,22,10],['Dabeli','1 piece',230,5,34,9],['Frankie (veg)','1 roll',320,8,44,12],['Spring onion pakora','6 pieces',240,5,24,14],
 ['Onion bhaji','6 pieces',250,5,26,15],['Paneer pakora','4 pieces',280,12,16,19],['Bread pakora','2 pieces',280,6,30,16],['Mirchi bajji','3 pieces',230,5,26,13],['Cutlet (veg)','2 pieces',220,5,28,10],
 ['Chicken cutlet','2 pieces',260,16,18,13],['French toast','2 slices',300,9,34,14],['Maggi masala','1 pack',350,8,50,14],['Pasta salad','1 bowl',280,8,40,10],['Popcorn (plain)','1 bowl',120,4,24,2],
 ['Caramel popcorn','1 bowl',190,2,36,5],['Nachos with cheese','1 plate',420,10,42,24],['Potato wedges','1 serving',280,4,40,12],['Corn chaat','1 bowl',180,5,32,4],['Sweet corn cup','1 cup',150,5,30,3],
 ['Baingan bharta','1 katori',160,3,14,10],['Lauki sabzi','1 katori',90,2,10,5],['Tinda masala','1 katori',120,3,12,7],['Karela fry','1 katori',140,3,12,9],['Methi aloo','1 katori',180,4,22,9],
 ['Jeera aloo','1 katori',170,3,24,8],['Mushroom masala','1 katori',180,6,12,12],['Veg kolhapuri','1 katori',220,6,18,14],['Mix veg curry','1 katori',160,4,16,9],['Cabbage poriyal','1 katori',110,3,12,6],
 ['Beans poriyal','1 katori',120,4,12,6],['Capsicum sabzi','1 katori',140,3,14,8],['Palak sabzi','1 katori',120,4,10,7],['Sarson ka saag','1 katori',180,6,14,11],['Undhiyu','1 katori',250,6,24,15],
 ['Avial','1 katori',180,4,14,12],['Veg stew (Kerala)','1 katori',200,4,16,13],['Dum aloo','1 katori',240,5,24,14],['Stuffed capsicum','1 piece',180,5,18,10],['Ratatouille','1 bowl',150,4,18,7],
 ['Green salad','1 bowl',40,2,8,0.3],['Cucumber salad','1 bowl',30,1,6,0.2],['Kachumber salad','1 bowl',60,2,10,1.5],['Carrot salad','1 bowl',80,2,16,1],['Beetroot salad','1 bowl',90,2,18,1],
 ['Coleslaw','1 bowl',160,2,12,12],['Corn & bean salad','1 bowl',180,8,28,4],['Quinoa salad','1 bowl',240,8,34,8],['Chickpea salad','1 bowl',220,10,28,8],['Greek salad','1 bowl',230,6,12,18],
 ['Fruit bowl','1 bowl',130,2,32,0.5],['Tomato cucumber salad','1 bowl',50,2,9,1],['Orange','1 orange',62,1.2,15,0.2],['Mango','1 mango',200,2.8,50,1.3],['Grapes','1 cup',104,1.1,27,0.2],
 ['Watermelon','1 cup',46,0.9,12,0.2],['Papaya','1 cup',60,0.7,15,0.2],['Pomegranate','1 cup',144,3,33,2],['Pineapple','1 cup',82,0.9,22,0.2],['Guava','1 guava',68,2.6,14,1],
 ['Pear','1 pear',100,0.6,27,0.2],['Kiwi','1 kiwi',42,0.8,10,0.4],['Strawberries','1 cup',49,1,12,0.5],['Blueberries','1 cup',85,1.1,21,0.5],['Chikoo (sapota)','1 fruit',90,0.5,20,1.1],
 ['Custard apple','1 fruit',150,3,36,0.6],['Dates (3)','3 dates',80,0.7,20,0.1],['Figs (2 dried)','2 figs',95,1,24,0.4],['Muskmelon','1 cup',54,1.3,13,0.3],['Litchi (6)','6 pieces',40,0.5,10,0.2],
 ['Jackfruit (ripe)','1 cup',155,2.4,38,1],['Dragon fruit','1 cup',60,1.2,13,0.4],['Avocado (half)','1/2 fruit',160,2,9,15],['Coconut (fresh)','50 g',180,1.7,8,17],['Raisins','30 g',90,1,22,0.2],
 ['Prunes (4)','4 prunes',90,0.8,24,0.1],['Cashews','10 cashews',90,3,5,7],['Walnuts (4 halves)','4 halves',100,2.3,2,10],['Pistachios','20 pieces',80,3,4,6.5],['Peanuts (roasted)','30 g',170,7,5,14],
 ['Mixed nuts','30 g',180,5,6,15],['Sunflower seeds','1 tbsp',50,2,2,4],['Pumpkin seeds','1 tbsp',55,2.5,2,4.5],['Chia seeds','1 tbsp',60,2,5,4],['Flax seeds','1 tbsp',55,2,3,4],
 ['Almond butter','1 tbsp',100,3.4,3,9],['Nutella','1 tbsp',100,1,11,6],['Trail mix','30 g',150,4,14,9],['Makhana (roasted)','1 bowl',120,4,22,1],['Dry fruit laddu','1 piece',160,4,14,10],
 ['Full-cream milk','1 glass',160,8,12,8],['Skimmed milk','1 glass',90,9,13,0.4],['Paneer (low-fat)','50 g',90,10,2,5],['Cheese slice','1 slice',70,4,1,5.5],['Mozzarella','30 g',85,6,1,6],
 ['Cottage cheese (low-fat)','1 cup',160,28,6,2],['Flavoured yogurt','1 cup',150,6,24,3],['Cold coffee','1 glass',200,6,28,7],['Hot chocolate','1 cup',190,8,27,6],['Green tea','1 cup',2,0,0.5,0],
 ['Black coffee','1 cup',5,0.3,1,0],['Lemon water','1 glass',15,0,4,0],['Coconut water','1 glass',45,2,9,0.5],['Orange juice','1 glass',110,2,26,0.3],['Mango shake','1 glass',250,6,42,7],
 ['Banana shake','1 glass',230,7,38,6],['Protein shake (water)','1 scoop',120,24,3,1.5],['Mass gainer','1 scoop',350,20,55,5],['Buttermilk (masala)','1 glass',45,2,5,1.5],['Thandai','1 glass',260,6,32,12],
 ['Badam milk','1 glass',220,7,28,9],['Energy drink','1 can',110,0,28,0],['Cola (regular)','1 can',140,0,39,0],['Diet cola','1 can',1,0,0,0],['Beer','1 can',150,1.6,13,0],
 ['Red wine','1 glass',125,0,4,0],['Rasgulla','2 pieces',200,6,38,3],['Jalebi','2 pieces',300,2,54,10],['Ladoo (besan)','1 piece',180,3,22,9],['Barfi','1 piece',170,3,22,8],
 ['Soan papdi','1 piece',150,2,22,7],['Halwa (gajar)','1 katori',300,4,34,16],['Moong dal halwa','1 katori',350,6,36,20],['Rabri','1 katori',280,7,30,14],['Ice cream (vanilla)','1 scoop',140,2.5,17,7],
 ['Chocolate ice cream','1 scoop',150,3,18,8],['Kulfi','1 piece',180,4,20,10],['Brownie','1 piece',250,3,32,13],['Chocolate cake','1 slice',350,4,50,15],['Cheesecake','1 slice',320,6,26,22],
 ['Donut (glazed)','1 piece',260,3,31,14],['Chocolate (30 g)','30 g',160,2,18,9],['Mysore pak','1 piece',200,2,22,12],['Kaju katli','2 pieces',160,3,16,9],['Payasam','1 katori',240,5,36,9],
 ['Shrikhand','1 katori',250,6,34,10],['Fruit custard','1 bowl',200,5,34,5],['Gajar halwa (no sugar)','1 katori',200,4,22,10],['Cheese pizza (2 slices)','2 slices',420,16,52,16],['Pepperoni pizza slice','1 slice',250,11,27,11],
 ['Double cheeseburger','1 burger',480,25,38,26],['Veg hot dog','1 piece',280,8,36,11],['Chicken hot dog','1 piece',320,14,34,15],['Club sandwich','1 sandwich',420,20,40,20],['Grilled veg sandwich','1 sandwich',300,9,40,12],
 ['Chicken sandwich','1 sandwich',380,24,38,14],['Mac and cheese','1 bowl',450,16,48,22],['Baked beans on toast','1 plate',350,14,52,9],['Fish burger','1 burger',420,20,42,19],['Onion rings','1 serving',280,4,36,14],
 ['Chicken popcorn','1 serving',300,18,22,16],['Veg frankie roll','1 roll',330,8,46,12],['Falafel (6)','6 pieces',330,12,30,18],['Gyro wrap (veg)','1 wrap',360,10,44,16],['Sweet corn soup','1 bowl',150,4,28,3],
 ['Hot & sour soup','1 bowl',120,5,16,4],['Manchow soup','1 bowl',140,4,20,5],['Chicken clear soup','1 bowl',90,10,4,3],['Lemon coriander soup','1 bowl',80,3,12,2],['Mushroom soup','1 bowl',160,5,16,9],
 ['Minestrone soup','1 bowl',150,6,22,4],['Pumpkin soup','1 bowl',140,3,20,6],['Broccoli soup','1 bowl',160,5,14,10],['Dal shorba','1 bowl',120,7,16,2],['Olive oil','1 tbsp',120,0,0,14],
 ['Butter','1 tbsp',100,0.1,0,11],['Mayonnaise','1 tbsp',90,0.1,0.5,10],['Tomato ketchup','1 tbsp',20,0.2,5,0],['Green chutney','2 tbsp',30,1,3,1.5],['Tamarind chutney','2 tbsp',60,0.3,15,0.1],
 ['Pickle (achar)','1 tbsp',40,0.3,2,3.5],['Papad (roasted)','1 piece',35,2,5,0.4],['Fryums','1 serving',120,2,16,6],['Jaggery (gur)','20 g',76,0.1,20,0.1],['Honey','1 tbsp',64,0,17,0],
 ['Sugar','1 tsp',16,0,4,0],['Cheese spread','1 tbsp',50,2,1,4],['Schezwan sauce','1 tbsp',30,0.5,5,1],['Aloo poha','1 bowl',270,5,44,8],['Kanda poha','1 bowl',260,5,42,8],
 ['Sabudana khichdi','1 bowl',300,5,48,11],['Vegetable upma','1 bowl',260,6,38,9],['Besan chilla (2)','2 chillas',220,10,22,10],['Moong dal chilla (2)','2 chillas',200,12,24,6],['Oats chilla','2 chillas',210,9,28,7],
 ['Egg paratha','1 paratha',320,12,34,15],['Peanut butter toast','2 slices',280,10,30,14],['Banana oatmeal','1 bowl',260,8,46,5],['Idli sambar (3)','3 idlis',240,8,42,4],['Pesarattu','1 dosa',200,10,28,6],
 ['Thalipeeth','1 piece',220,7,32,8],['Handvo','1 slice',200,6,26,8],['Protein bar','1 bar',220,20,22,7],['Boiled chicken salad','1 bowl',280,32,10,12],['Tuna salad','1 bowl',250,28,8,12],
 ['Egg white omelette','3 whites',80,16,2,1],['Paneer salad','1 bowl',260,16,10,17],['Chickpea & tuna bowl','1 bowl',330,28,30,10],['Grilled tofu bowl','1 bowl',320,20,34,12],['Protein pancakes','2 pancakes',260,20,28,8],
 ['Overnight oats','1 jar',300,12,45,8],['Smoothie bowl','1 bowl',330,12,52,8],['Cottage cheese bowl','1 bowl',220,24,12,8],['Boiled egg & toast','1 plate',230,13,24,9],['Litti chokha','2 litti',380,10,56,13],
 ['Sattu paratha','1 paratha',280,11,38,9],['Puran poli','1 piece',280,6,48,8],['Thalipeeth (jowar)','1 piece',210,6,30,8],['Pithla bhakri','1 plate',360,10,48,14],['Kosha mangsho','1 katori',340,24,8,24],
 ['Shorshe ilish','1 katori',300,22,4,22],['Aloo posto','1 katori',220,5,20,14],['Macher jhol','1 katori',220,22,6,12],['Luchi (2)','2 pieces',180,3,22,9],['Cholar dal','1 katori',200,9,28,6],
 ['Dhokla (khaman)','3 pieces',160,5,24,4],['Khandvi','4 rolls',140,5,14,7],['Sev tameta nu shaak','1 katori',230,6,22,13],['Methi thepla (2)','2 pieces',260,7,34,11],['Fafda','1 serving',250,6,26,13],
 ['Pesarattu upma','1 plate',300,12,40,10],['Bisibelebath (large)','1 bowl',380,11,56,12],['Ragi dosa','1 dosa',150,4,28,3],['Ragi malt','1 glass',180,5,34,2],['Kori rotti','1 plate',420,22,48,16],
 ['Neer dosa & chutney','3 pieces',240,5,38,7],['Pav bhaji (extra butter)','1 plate',520,12,60,26],['Misal pav (large)','1 plate',480,16,58,18],['Vada pav (double)','2 pieces',420,9,56,16],['Dabeli (2)','2 pieces',360,8,52,13],
 ['Kothu parotta','1 plate',520,18,58,22],['Chicken chettinad','1 katori',300,26,8,18],['Fish moilee','1 katori',260,22,8,15],['Appam & stew','2 appams',320,8,44,12],['Puttu & kadala','1 plate',380,12,56,11],
 ['Malabar parotta (2)','2 pieces',360,8,48,15],['Chicken caesar wrap','1 wrap',450,28,38,20],['Beef taco bowl','1 bowl',520,26,52,22],['Veggie buddha bowl','1 bowl',420,14,58,14],['Poke bowl','1 bowl',450,26,52,14],
 ['Chicken teriyaki noodles','1 plate',480,26,58,15],['Katsu curry (chicken)','1 plate',650,28,70,28],['Miso soup','1 bowl',80,6,8,3],['Edamame','1 cup',190,17,15,8],['California roll (6)','6 pieces',255,7,38,7],
 ['Salmon nigiri (4)','4 pieces',210,18,20,6],['Spaghetti bolognese','1 plate',480,22,58,16],['Lasagna','1 slice',450,22,38,24],['Risotto (mushroom)','1 plate',430,10,58,16],['Gnocchi','1 plate',400,10,62,12],
 ['Chicken fajitas','1 plate',470,30,40,20],['Enchiladas','2 pieces',480,20,48,22],['Shakshuka (2 eggs)','1 pan',300,16,16,18],['Kebab platter','1 plate',520,34,20,32],['Grilled halloumi','80 g',260,16,2,21],
 ['Falafel bowl','1 bowl',450,16,52,20],['Greek yogurt parfait','1 cup',260,14,34,6],['Avocado toast','1 slice',260,7,26,15],['Burrito (chicken)','1 burrito',580,28,62,24],['Quesadilla (chicken)','1 piece',450,24,36,22],
 ['Pad see ew','1 plate',470,16,60,18],['Tom yum soup','1 bowl',180,12,14,8],['Butter chicken (restaurant)','1 katori',480,28,14,34],['Dal makhani (restaurant)','1 katori',350,12,28,20],['Boiled veg bowl','1 bowl',120,5,20,2],
 ['Steamed broccoli','1 cup',55,4,11,0.6],['Steamed sweet potato','1 medium',115,2,27,0.1],['Grilled zucchini','1 cup',40,2,7,1],['Roasted chickpeas','30 g',120,6,18,3],['Boiled corn','1 cob',120,4,26,1.5],
 ['Apple with peanut butter','1 serving',200,5,28,9],['Carrot sticks & hummus','1 serving',160,5,18,8],['Cucumber raita','1 katori',80,3,7,4],['Boiled egg & fruit','1 plate',180,8,20,7],['Low-fat curd','1 katori',70,6,8,1.5],
 ['Sprout chaat','1 bowl',160,10,24,2],['Grilled paneer salad','1 bowl',280,18,10,18],['Vegetable juice','1 glass',70,2,14,0.5],['Beetroot carrot juice','1 glass',90,2,20,0.4],['ABC juice','1 glass',110,2,26,0.5],
 ['Masala chaas','1 glass',45,2,5,1.5],['Jeera water','1 glass',10,0,2,0],['Methi water','1 glass',8,0.4,1.5,0.1],['Amla juice','1 shot',15,0.2,3,0],['Banana bread','1 slice',210,3,34,7],
 ['Muffin (blueberry)','1 muffin',260,4,38,10],['Cookie (choc chip)','1 cookie',160,2,22,8],['Rusk (2)','2 pieces',110,2,20,2],['Khari biscuit (4)','4 pieces',180,3,20,10],['Cream biscuit (3)','3 pieces',160,2,24,6],
 ['Marie biscuit (4)','4 pieces',120,2,22,3],['Digestive biscuit (2)','2 pieces',140,2,20,6],['Granola bar','1 bar',190,4,28,7],['Energy balls (2)','2 pieces',180,5,20,9],['Waffle','1 waffle',290,6,34,15],
 ['Pancake with syrup','2 pancakes',420,8,62,16],['Cinnamon roll','1 piece',330,5,48,14],['Samosa (mini, 3)','3 pieces',240,4,28,12],['Veg puff','1 piece',270,5,28,15],['Egg puff','1 piece',300,9,28,17],
 ['Chicken puff','1 piece',320,12,28,18],['Paneer roll','1 roll',360,14,40,16],
].map((f,i)=>({id:'f'+i,name:f[0],serving:f[1],kcal:f[2],p:f[3],c:f[4],f:f[5]}));
// Exercise library: [id, name, muscle group, equipment, low reps, high reps, weight step (kg), unit]
// Equipment: bb barbell, db dumbbell, mc machine, cb cable, bw bodyweight, kb kettlebell
const EX_GROUPS = ['Chest','Back','Shoulders','Legs','Arms','Core','Full body'];
const EQUIP = {bb:'Barbell',db:'Dumbbell',mc:'Machine',cb:'Cable',bw:'Bodyweight',kb:'Kettlebell'};
const EXERCISES = [
 ['bench','Bench press','Chest','bb',8,12,2.5],['incbench','Incline bench press','Chest','bb',8,12,2.5],['decbench','Decline bench press','Chest','bb',8,12,2.5],
 ['dbbench','Dumbbell bench press','Chest','db',8,12,2],['incdb','Incline dumbbell press','Chest','db',8,12,2],['dbfly','Dumbbell fly','Chest','db',10,15,1],
 ['pecdeck','Pec deck / chest fly machine','Chest','mc',10,15,2.5],['chestpress','Machine chest press','Chest','mc',8,12,2.5],['cablecross','Cable crossover','Chest','cb',10,15,2.5],
 ['pushup','Push-ups','Chest','bw',10,25,2.5],['dips','Dips','Chest','bw',6,15,2.5],
 ['dead','Deadlift','Back','bb',5,8,5],['pull','Lat pulldown','Back','cb',8,12,2.5],['pullup','Pull-ups','Back','bw',5,12,2.5],['chinup','Chin-ups','Back','bw',5,12,2.5],
 ['row','Barbell row','Back','bb',8,12,2.5],['dbrow','One-arm dumbbell row','Back','db',8,12,2],['cablerow','Seated cable row','Back','cb',8,12,2.5],
 ['tbar','T-bar row','Back','bb',8,12,2.5],['machrow','Machine row','Back','mc',8,12,2.5],['straightpd','Straight-arm pulldown','Back','cb',10,15,2.5],
 ['backext','Back extension','Back','bw',10,20,2.5],['facepull','Face pull','Shoulders','cb',12,20,2.5],
 ['ohp','Overhead press','Shoulders','bb',6,10,2.5],['dbohp','Dumbbell shoulder press','Shoulders','db',8,12,2],['arnold','Arnold press','Shoulders','db',8,12,2],
 ['machohp','Machine shoulder press','Shoulders','mc',8,12,2.5],['latraise','Lateral raise','Shoulders','db',12,20,1],['cablelat','Cable lateral raise','Shoulders','cb',12,20,1.25],
 ['frontraise','Front raise','Shoulders','db',10,15,1],['reardelt','Rear delt fly','Shoulders','db',12,20,1],['uprow','Upright row','Shoulders','bb',10,12,2.5],['shrug','Shrugs','Shoulders','db',10,15,2],
 ['squat','Back squat','Legs','bb',6,10,5],['frontsquat','Front squat','Legs','bb',6,10,5],['goblet','Goblet squat','Legs','db',10,15,2],['legpress','Leg press','Legs','mc',8,15,5],
 ['hack','Hack squat','Legs','mc',8,12,5],['rdl','Romanian deadlift','Legs','bb',8,12,5],['sumo','Sumo deadlift','Legs','bb',5,8,5],['lunge','Walking lunges','Legs','db',10,16,2],
 ['bss','Bulgarian split squat','Legs','db',8,12,2],['stepup','Step-ups','Legs','db',10,15,2],['legext','Leg extension','Legs','mc',10,15,2.5],['legcurl','Leg curl','Legs','mc',10,15,2.5],
 ['hipthrust','Hip thrust','Legs','bb',8,12,5],['glutebridge','Glute bridge','Legs','bw',12,20,2.5],['calf','Standing calf raise','Legs','mc',10,20,5],['seatcalf','Seated calf raise','Legs','mc',12,20,2.5],
 ['bwsquat','Bodyweight squat','Legs','bw',15,30,2.5],
 ['curl','Barbell curl','Arms','bb',8,12,2.5],['dbcurl','Dumbbell curl','Arms','db',8,12,1],['hammer','Hammer curl','Arms','db',8,12,1],['preacher','Preacher curl','Arms','mc',8,12,2.5],
 ['cablecurl','Cable curl','Arms','cb',10,15,2.5],['inclinecurl','Incline dumbbell curl','Arms','db',8,12,1],['pushdown','Tricep pushdown','Arms','cb',10,15,2.5],
 ['ohext','Overhead tricep extension','Arms','db',10,15,1],['skull','Skull crushers','Arms','bb',8,12,2.5],['cgbench','Close-grip bench press','Arms','bb',8,12,2.5],
 ['benchdip','Bench dips','Arms','bw',10,20,2.5],['wristcurl','Wrist curl','Arms','db',12,20,1],
 ['plank','Plank','Core','bw',30,90,2.5,'sec'],['sideplank','Side plank','Core','bw',20,60,2.5,'sec'],['crunch','Crunches','Core','bw',15,30,2.5],['legraise','Hanging leg raise','Core','bw',8,15,2.5],
 ['cablecrunch','Cable crunch','Core','cb',10,15,2.5],['abwheel','Ab wheel rollout','Core','bw',6,15,2.5],['russian','Russian twist','Core','bw',20,40,1],['mountain','Mountain climbers','Core','bw',20,40,2.5],
 ['kbswing','Kettlebell swing','Full body','kb',12,20,4],['clean','Power clean','Full body','bb',3,5,2.5],['thruster','Dumbbell thruster','Full body','db',8,12,2],
 ['burpee','Burpees','Full body','bw',10,20,2.5],['farmer','Farmer’s walk (seconds)','Full body','db',30,60,2,'sec'],['boxjump','Box jumps','Full body','bw',8,15,2.5],
 ['surya','Surya Namaskar (rounds)','Full body','bw',4,12,1],['skipex','Skipping (seconds)','Full body','bw',60,180,10,'sec']
].map(e=>({id:e[0],name:e[1],group:e[2],kind:e[3],lo:e[4],hi:e[5],inc:e[6],unit:e[7]||'reps'}));
const DEFAULT_GYM = ['bench','squat','dead','ohp','pull','row'];
const QUICK = [['food','Log food','What did you eat?','var(--peach)'],['gym','Log a gym set','Pick an exercise','var(--lav)'],['weight','Log weight','Today’s weigh-in','#FFD66B'],['win','Share an achievement','Friends will see it','#B8E1FF']];
const SLOTS = ['Breakfast','Lunch','Snack','Dinner'];
const ACTIVITY = [['Mostly sitting',1.2],['Light (1–3 days a week)',1.375],['Moderate (3–5 days)',1.55],['Very active (6–7 days)',1.725]];
const GOALS = [['lose','Lose fat',-400],['keep','Stay where I am',0],['gain','Build muscle',250]];
const FEEDBACK_TYPES = ['Idea','Bug','Slow loading','Lost data','Stats','Something else'];
const REPORT_REASONS = ['Child sexual abuse or exploitation','This person is under 18','Threats or violence','Harassment or bullying','Sexual content or nudity','Scam, money or selling','Pretending to be someone else','Body shaming','Unsafe health advice','Spam','Something else'];
const NUDGES = ['👋 Let’s move today?','🔥 Keep the streak going!','🏃 Walk later? I’m in.'];

// ---------------- helpers ----------------
const $ = (s,el=document)=>el.querySelector(s);
const esc = s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Pick an image file from the device.
function pickImage(cb,opt){const i=document.createElement('input');i.type='file';i.accept='image/*';if(opt&&opt.camera){i.capture='environment';}i.onchange=()=>{const f=i.files&&i.files[0];i.value='';if(f)cb(f);};i.click();}
// Shrink + compress an image to a small JPEG data URL. Square center-crop for avatars; fit-to-max for photos.
function shrinkImage(file,opt){opt=opt||{};const square=!!opt.square,max=opt.max||256,maxBytes=opt.maxBytes||0;let q=opt.quality||0.72;
  return new Promise((resolve,reject)=>{
    if(!file||!/^image\//.test(file.type)){reject(new Error('Please pick an image.'));return;}
    const img=new Image(),url=URL.createObjectURL(file);
    img.onload=()=>{URL.revokeObjectURL(url);try{
      const w=img.naturalWidth,h=img.naturalHeight; if(!w||!h){reject(new Error('Couldn’t read that image.'));return;}
      const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
      if(square){const s=Math.min(w,h);cv.width=cv.height=max;ctx.drawImage(img,(w-s)/2,(h-s)/2,s,s,0,0,max,max);}
      else{const sc=Math.min(1,max/Math.max(w,h));cv.width=Math.max(1,Math.round(w*sc));cv.height=Math.max(1,Math.round(h*sc));ctx.drawImage(img,0,0,cv.width,cv.height);}
      let data=cv.toDataURL('image/jpeg',q),guard=0;
      if(maxBytes){while(data.length>maxBytes&&q>0.4&&guard++<6){q-=0.1;data=cv.toDataURL('image/jpeg',q);}}
      if(maxBytes&&data.length>maxBytes){reject(new Error('That image is too large even after shrinking. Try a different one.'));return;}
      resolve(data);
    }catch(e){reject(e);}};
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Couldn’t read that image.'));};
    img.src=url;
  });
}
// ---- profile photo cropper: drag to move, slider to zoom; the canvas IS the output (what you see is what you get) ----
let cropImg=null, cropSt=null;
function openCropper(file){
  if(!file||!/^image\//.test(file.type)){toast('Please pick an image.');return;}
  const img=new Image(), url=URL.createObjectURL(file);
  img.onload=()=>{URL.revokeObjectURL(url); if(!img.naturalWidth||!img.naturalHeight){toast('Couldn’t read that image.');return;} cropImg=img; cropSt=null; view.sheet={type:'avcrop'}; renderLayer();};
  img.onerror=()=>{URL.revokeObjectURL(url); toast('Couldn’t read that image.');};
  img.src=url;
}
function cropClamp(){const cv=document.getElementById('cropcv'); if(!cv||!cropSt)return; const iw=cropImg.naturalWidth*cropSt.scale, ih=cropImg.naturalHeight*cropSt.scale; if(cropSt.tx>0)cropSt.tx=0; if(cropSt.ty>0)cropSt.ty=0; if(cropSt.tx<cv.width-iw)cropSt.tx=cv.width-iw; if(cropSt.ty<cv.width-ih)cropSt.ty=cv.width-ih;}
function cropDraw(){const cv=document.getElementById('cropcv'); if(!cv||!cropImg||!cropSt)return; const x=cv.getContext('2d'); x.clearRect(0,0,cv.width,cv.height); x.imageSmoothingQuality='high'; x.drawImage(cropImg, cropSt.tx, cropSt.ty, cropImg.naturalWidth*cropSt.scale, cropImg.naturalHeight*cropSt.scale);}
function initCrop(){
  const cv=document.getElementById('cropcv'); if(!cv||!cropImg) return;
  const iw=cropImg.naturalWidth, ih=cropImg.naturalHeight, min=Math.max(cv.width/iw, cv.width/ih);
  if(!cropSt){cropSt={scale:min, min:min, tx:(cv.width-iw*min)/2, ty:(cv.width-ih*min)/2}; cropClamp();}
  const zoom=document.getElementById('cropzoom');
  if(zoom){zoom.min='1'; zoom.max='4'; zoom.step='0.01'; zoom.value=String(cropSt.scale/cropSt.min);
    zoom.oninput=()=>{const ns=cropSt.min*(+zoom.value||1), c=cv.width/2; cropSt.tx=c-(c-cropSt.tx)*(ns/cropSt.scale); cropSt.ty=c-(c-cropSt.ty)*(ns/cropSt.scale); cropSt.scale=ns; cropClamp(); cropDraw();};}
  let drag=false, lx=0, ly=0;
  cv.onpointerdown=e=>{drag=true; lx=e.clientX; ly=e.clientY; try{cv.setPointerCapture(e.pointerId);}catch(_){}};
  cv.onpointermove=e=>{if(!drag)return; const r=cv.getBoundingClientRect(), sx=cv.width/r.width; cropSt.tx+=(e.clientX-lx)*sx; cropSt.ty+=(e.clientY-ly)*sx; lx=e.clientX; ly=e.clientY; cropClamp(); cropDraw();};
  cv.onpointerup=cv.onpointercancel=()=>{drag=false;};
  cropDraw();
}
function cropResult(){const cv=document.getElementById('cropcv'); if(!cv)return null; let q=0.72, data=cv.toDataURL('image/jpeg',q), g=0; while(data.length>52000&&q>0.4&&g++<6){q-=0.1; data=cv.toDataURL('image/jpeg',q);} return data.length>52000?null:data;}
const dayKey = d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
const addDays = (k,n)=>{const [y,m,d]=k.split('-').map(Number);return dayKey(new Date(y,m-1,d+n));};
const today = ()=>dayKey(new Date());
const fmt = n=>Math.round(n).toLocaleString('en-IN');
const r1 = n=>Math.round(n*10)/10;
// Estimated 1-rep max. Only trustworthy up to about 12 reps, so higher reps count as 12 (light high-rep sets can't fake a "new best").
const e1rm = (w,r)=>w*(1+Math.min(r,12)/30);
// Numbers typed with a comma (72,4) are read as 72.4.
const num = v=>parseFloat(String(v==null?'':v).trim().replace(',','.'));
const bmiOf = (kg,cm)=>kg/((cm/100)*(cm/100));
const minHealthyKg = cm=>Math.ceil(18.5*(cm/100)*(cm/100)*10)/10;
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const short = k=>{const [,m,d]=k.split('-').map(Number);return d+' '+MON[m-1];};
const pairId = (a,b)=>a<b?a+'_'+b:b+'_'+a;
const rid = ()=>{const c='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';let s='';const a=crypto.getRandomValues(new Uint8Array(20));a.forEach(x=>s+=c[x%62]);return s;};
const ls = {get(k){try{return localStorage.getItem(k);}catch(e){return null;}}, set(k,v){try{localStorage.setItem(k,v);}catch(e){}}, del(k){try{localStorage.removeItem(k);}catch(e){}}};
const COLORS = ['var(--lime)','var(--peach)','var(--lav)','#FFD66B','#9EE6D0','#FFB3D9'];
const colorFor = uid=>{let h=0;for(const c of String(uid))h=(h*31+c.charCodeAt(0))>>>0;return COLORS[h%COLORS.length];};
function timeLabel(ms){if(!ms)return '';const d=new Date(ms);if(dayKey(d)===today())return d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});if(dayKey(d)===addDays(today(),-1))return 'Yesterday';return d.getDate()+' '+MON[d.getMonth()];}
function authError(e){
  const c=(e&&e.code)||'';
  if(c.includes('email-already-in-use')) return 'An account with this email already exists. Log in instead.';
  if(c.includes('invalid-email')) return 'That email address doesn’t look right.';
  if(c.includes('weak-password')) return 'Use at least 8 characters for your password.';
  if(c.includes('invalid-credential')||c.includes('wrong-password')||c.includes('user-not-found')) return 'Email or password is wrong. Try again or reset your password.';
  if(c.includes('too-many-requests')) return 'Too many tries. Wait a few minutes and try again.';
  if(c.includes('network')) return 'No internet connection. Check it and try again.';
  if(c.includes('requires-recent-login')) return 'For safety, enter your password again.';
  return 'Something went wrong ('+(c||'unknown')+'). Try again.';
}

// ---------------- state ----------------
let U = null;                 // signed-in user
let S = emptyState();         // the user's own data
let social = {friends:[], pubs:{}, pubsAt:0, reqIn:[], reqOut:[], chats:[], msgs:[], myCode:'', feed:[], feedLoaded:false, chatPlans:[], allPlans:[], nearby:[], myNearby:null, admin:null};
let view = {screen:'loading', authMode:'signin', authMsg:'', tab:'home', kinSeg:'feed', foodSlot:slotForNow(), search:'', exOpen:null, gW:null, gR:null, sheet:null, chat:null, msgAction:null};
let deleting = false;          // true while the account is being deleted: no more saves
const busy = new Set();        // actions in progress, so a double tap can't run them twice
async function once(key, fn){ if(busy.has(key)) return; busy.add(key); try{ return await fn(); } finally { setTimeout(()=>busy.delete(key),350); } }
let unsubs = [], msgUnsub = null, pendingWrites = 0, online = navigator.onLine;
let importOffer = false;

function emptyState(){return {profile:null, theme:ls.get('kinn-theme')||'auto', custom:[], blocked:[], food:{}, weights:{}, sessions:[], acts:[], flags:{}, challenge:null, shareFeed:true, nearbyPrefs:null, stats:null, favFoods:[], templates:[], restSec:90, avatar:null, water:{}, sleep:{}, wins:[], favFriends:[], notifSeenAt:0, bgoal:null, shareBday:false, private:true};}
function applyTheme(){const r=document.documentElement;if(S.theme==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',S.theme);}
let toastT; function toast(msg){const el=$('#toast');el.innerHTML=msg?`<div class="toast" role="status">${esc(msg)}</div>`:'';clearTimeout(toastT);if(msg)toastT=setTimeout(()=>toast(''),2800);}

// ---------------- saving ----------------
// Every save changes only what changed (one food entry, one set, one field), so two phones never wipe each other's logs.
function dayWrite(k, data){
  if(!U||deleting) return Promise.resolve();
  const p=fb.set(`users/${U.uid}/days/${k}`, data, true).catch(e=>{if(U&&!deleting)toast('Couldn’t save. '+authError(e));});
  p.then(()=>shareSoon(k)); schedulePublish(); pushStatusSoon(); return p;
}
const actRaw = a=>a._raw||(a.id?{id:a.id,kind:a.kind,min:a.min}:{kind:a.kind,min:a.min});
function addFoodEntry(k,e){S.food[k]=(S.food[k]||[]).concat([e]);return dayWrite(k,{food:fb.arrAdd(e)});}
function rmFoodEntry(k,e){S.food[k]=(S.food[k]||[]).filter(x=>x!==e&&x.id!==e.id);return dayWrite(k,{food:fb.arrDel(e)});}
function addSet(k,x){let s=S.sessions.find(z=>z.date===k);if(!s){s={date:k,sets:[]};S.sessions.push(s);S.sessions.sort((a,b)=>a.date<b.date?-1:1);}s.sets.push(x);return dayWrite(k,{sets:fb.arrAdd(x)});}
function rmSet(k,x){const s=S.sessions.find(z=>z.date===k);if(s)s.sets=s.sets.filter(y=>y!==x);return dayWrite(k,{sets:fb.arrDel(x)});}
function addAct(k,kind,min,id){const raw={id:id||('a'+Date.now()),kind:kind,min:min};S.acts.push({date:k,kind:kind,min:min,id:raw.id,_raw:raw});return dayWrite(k,{acts:fb.arrAdd(raw)});}
function rmAct(a){S.acts=S.acts.filter(x=>x!==a);return dayWrite(a.date,{acts:fb.arrDel(actRaw(a))});}
// Profile and settings: write only the fields that changed (nested maps merge field by field).
function saveUser(patch){
  if(!U||deleting||!patch) return Promise.resolve();
  return fb.set(`users/${U.uid}`, patch, true).catch(()=>{});
}
let pubTimer, lastPub='';
function schedulePublish(){clearTimeout(pubTimer);pubTimer=setTimeout(publish,1500);}
let lastAtPub=0;
function publish(){
  if(!U||!social.myCode||deleting) return;
  const a=activity();
  // lastAt is a moment in time, so friends in other time zones see the right "today"; lastMoved is the last day with a workout or activity.
  if(a.lastActive===today()) lastAtPub=Date.now();
  const body={name:myName(), code:social.myCode, lastActive:a.lastActive, lastMoved:lastMovedDay(), streak:a.streak, weekMin:weekMinutes(), avatar:avString(), noNudge:S.noNudge===true}; if(S.photo) body.photo=S.photo;
  if(S.username) body.username=S.username;
  if(S.private===true) body.private=true;
  if(lastAtPub) body.lastAt=lastAtPub;
  if(S.shareBday===true&&S.profile&&S.profile.dob) body.bday=S.profile.dob.slice(5);
  const key=JSON.stringify(Object.assign({},body,{lastAt:0,photo:S.photo?'y':''}))+'|'+today();
  if(key===lastPub) return; lastPub=key;
  fb.set(`public/${U.uid}`, Object.assign(body,{updatedAt:fb.now()})).catch(()=>{});
  if([3,7,14,30,50,100].includes(a.streak)&&a.lastActive===today()){const k='kinn-ms-'+U.uid+'-'+a.streak+'-'+today();if(!ls.get(k)){ls.set(k,'1');setTimeout(()=>{toast('🔥 '+a.streak+'-day streak! Keep it going.');confetti();},400);}}
  scheduleStats();
}
function lastMovedDay(){for(let i=0;i<60;i++){const k=addDays(today(),-i);if(movedOn(k))return k;}return '';}
function myName(){return ((S.profile&&S.profile.name)||(U&&U.name)||'Friend').slice(0,40);}
// Names that pretend to be the app or its team aren't allowed (same check as the database rules).
// Objectionable words (TS-18). Checked before sending and masked when shown, so text sent from an old version is hidden too.
const BAD_WORDS='fuck\\w*|motherfuck\\w*|cunts?|bitch\\w*|whores?|sluts?|cocks?|puss(?:y|ies)|nigg(?:er|a)s?|fag(?:got)?s?|retards?|rap(?:e|ed|es|ing|ist|ists)|kys|kill ?your ?self|send ?nudes?|chutiy\\w*|madarchod\\w*|ma?dar ?chod|b(?:e|a)?h?e?n ?chod\\w*|bhosd\\w*|randi\\w*|gaand\\w*|gandu\\w*|lund|lauda|lavda|loda|harami\\w*';
const BAD_SRC='(^|[^a-z])('+BAD_WORDS+')(?=[^a-z]|$)';
function plainWords(t){return String(t||'').toLowerCase().replace(/0/g,'o').replace(/[1!]/g,'i').replace(/3/g,'e').replace(/[4@]/g,'a').replace(/[5$]/g,'s').replace(/7/g,'t');}
function hasBadWords(t){return new RegExp(BAD_SRC,'i').test(plainWords(t));}
// plainWords keeps the length, so a match in the plain copy masks the same letters in the original.
function maskBad(t){t=String(t||'');const plain=plainWords(t);if(!new RegExp(BAD_SRC,'i').test(plain))return t;const out=t.split(''),re=new RegExp(BAD_SRC,'gi');let m;while((m=re.exec(plain))){const st=m.index+m[1].length;for(let i=st;i<st+m[2].length;i++)out[i]='•';if(!m[0].length)re.lastIndex++;}return out.join('');}
const BAD_MSG='That has words that aren’t allowed on KinnFit. Please reword it.';
function badName(n){const l=String(n||'').toLowerCase();return /^ *kinn *$/.test(l)||/(kinnfit|kinn ?team|official|admin|moderator|support)/.test(l)||hasBadWords(n);}

// ---------------- loading ----------------
async function loadAll(){
  stopVerifyWatch(); view.screen='loading'; render();
  try{
    // Load the profile, stats and the last 5 weeks of logs at the same time (faster first screen, fewer database reads).
    const recentFrom=addDays(today(),-35);
    const [u0,st,rows]=await Promise.all([fb.get(`users/${U.uid}`),fb.get('stats/'+U.uid).catch(()=>null),fb.list(`users/${U.uid}/days`,{idFrom:recentFrom})]);
    let u=u0;
    if(!u){u={termsVersion:TERMS_VERSION, termsAcceptedAt:fb.now(), adult:true, createdAt:fb.now()};await fb.set(`users/${U.uid}`,u,true);}
    S=emptyState();
    applyUserDoc(u);
    S.pendingDob=u.dob||null;
    S.stats=st||{joined:u.createdAt?dayKey(u.createdAt):today()};
    rows.forEach(addDayRow);
    S.sessions.sort((a,b)=>a.date<b.date?-1:1);
    social.myCode=(u.code&&u.codeV===2)?u.code:await claimCode(u.code);
    try{await claimUsername();}catch(e){}
    if(S.profile&&(!S.challenge||(S.challenge.v!==2&&!S.challenge.hidden))){S.challenge={start:today(),v:2};saveUser({challenge:S.challenge});}
    startListeners(); scheduleStats();
    try{const old=JSON.parse(ls.get('kinn-tracker-v1')||'null');importOffer=!!(old&&!old.sample&&(Object.keys(old.food||{}).length||(old.sessions||[]).length||Object.keys(old.weights||{}).length))&&!ls.get('kinn-imported-'+U.uid);}catch(e){importOffer=false;}
    try{ls.del('kinn-workout-'+today());const wk=JSON.parse(ls.get(workoutKey())||'null');if(wk&&wk.ex)view.workout=wk;}catch(e){}
    view.screen='app'; view.tab='home';
    if(!S.profile){view.sheet={type:'onboard',draft:{name:U.name||'',sex:'m',age:21,height:170,weight:70,activity:1,goal:'keep'}};}
    applyTheme(); render(); renderLayer();
    schedulePublish();
    loadOlderDays();
    pushSync(); if(pendingGo&&S.profile) setTimeout(()=>handleGo(pendingGo),300);
    loadMyNearby(u);
    // An invite link is remembered in this browser and in the account, so verifying the email in another tab doesn't lose it.
    let pend=null; try{pend=sessionStorage.getItem('kinn-add')||ls.get('kinn-add');}catch(e){}
    pend=pend||u.inviteCode||null;
    if(pend){try{sessionStorage.removeItem('kinn-add');}catch(e){} ls.del('kinn-add'); if(u.inviteCode) saveUser({inviteCode:fb.delField()}); view.tab='people';render();addFriend(pend,true);}
  }catch(e){
    console.error(e);
    view.screen='error'; view.authMsg=(e&&e.message)||String(e); render();
  }
}
function applyUserDoc(u){
  if(!u) return;
  if(u.profile){S.profile=u.profile; if(S.profile.dob) S.profile.age=ageOn(S.profile.dob);}
  if(u.theme) S.theme=u.theme;
  S.custom=u.custom||[]; S.blocked=u.blocked||[]; S.customEx=u.customEx||[]; if(Array.isArray(u.gym)) S.gym=u.gym;
  S.flags=u.flags||{}; S.photo=(typeof u.photo==='string'&&u.photo.slice(0,11)==='data:image/')?u.photo:null; S.pushOff=Array.isArray(u.pushOff)?u.pushOff:[]; S.remN=u.remN===1?1:2; S.challenge=u.challenge||null; S.favFoods=u.favFoods||[]; S.templates=u.templates||[]; S.restSec=u.restSec==null?90:u.restSec; S.avatar=u.avatar||null; S.wins=u.wins||[]; S.favFriends=u.favFriends||[]; S.notifSeenAt=u.notifSeenAt||0; S.sentN=u.sentN||[]; S.shareFeed=u.shareFeed!==false; S.nearbyPrefs=u.nearbyPrefs||null; S.bgoal=u.bgoal||null; S.shareBday=u.shareBday===true; S.shareWeight=u.shareWeight===true; S.reads=u.reads||{}; S.noNudge=u.noNudge===true; S.homeArea=u.homeArea||null; S.hAsks=u.hAsks||[]; S.myCmts=u.myCmts||[]; S.username=(typeof u.username==='string')?u.username:null; S.private=u.private!==false;
}
function clearDay(k){delete S.food[k];delete S.weights[k];delete S.water[k];delete S.sleep[k];S.sessions=S.sessions.filter(s=>s.date!==k);S.acts=S.acts.filter(a=>a.date!==k);}
function addDayRow(r){
  const k=r.id;
  if(r.food&&r.food.length) S.food[k]=r.food;
  if(r.weight!=null) S.weights[k]=r.weight;
  if(r.water) S.water[k]=r.water; if(r.sleep!=null) S.sleep[k]=r.sleep;
  if(r.sets&&r.sets.length) S.sessions.push({date:k,sets:r.sets});
  (r.acts||[]).forEach(a=>S.acts.push({date:k,kind:a.kind,min:a.min,id:a.id,_raw:a}));
}
// Older logs (streaks, gym bests) come from this phone's saved copy when possible, so opening the app doesn't re-read months of data.
async function loadOlderDays(){
  try{
    const cut=addDays(today(),-35);
    const rows=await fb.list(`users/${U.uid}/days`,{idFrom:addDays(today(),-180),idTo:cut,cacheFirst:true}); let n=0;
    rows.forEach(r=>{if(r.id<cut){clearDay(r.id);addDayRow(r);n++;}});
    if(n){S.sessions.sort((a,b)=>a.date<b.date?-1:1);lastPub='';schedulePublish();render();}
  }catch(e){}
}
async function claimCode(old){
  // Fully random 8-character codes (no name in them), so nobody can guess someone's code.
  const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for(let i=0;i<8;i++){
    let c=''; const r=crypto.getRandomValues(new Uint8Array(8)); r.forEach(x=>c+=A[x%A.length]);
    try{ if(await fb.get('codes/'+c)) continue; await fb.set('codes/'+c,{uid:U.uid}); await fb.set(`users/${U.uid}`,{code:c,codeV:2},true);
      if(old&&old!==c) fb.del('codes/'+old).catch(()=>{});
      return c; }catch(e){ /* taken, try again */ }
  }
  if(old) return old;
  throw new Error('Could not create a friend code. Check your connection and reload.');
}
// Usernames: lowercase letters, digits and underscore, 3–20 chars. Used for exact-match friend search.
function slugName(s){return String(s||'').toLowerCase().replace(/[^a-z0-9_]+/g,'').slice(0,20);}
function okUsername(n){return /^[a-z0-9_]{3,20}$/.test(n||'');}
async function claimUsername(){
  // Already have a handle? Make sure the registry still points to us, then keep it.
  if(okUsername(S.username)){
    try{const r=await fb.get('usernames/'+S.username); if(!r) await fb.set('usernames/'+S.username,{uid:U.uid});}catch(e){}
    return S.username;
  }
  // Seed from the first name, auto-numbering duplicates: pranil, pranil1, pranil2…
  let base=slugName((myName().split(' ')[0])||''); if(base.length<3) base=('kinn'+base).slice(0,20);
  for(let i=0;i<80;i++){
    const name=(i===0?base:(base+i)).slice(0,20); if(name.length<3) continue;
    try{ if(await fb.get('usernames/'+name)) continue; await fb.set('usernames/'+name,{uid:U.uid});
      S.username=name; await fb.set(`users/${U.uid}`,{username:name},true); return name; }catch(e){ /* taken in a race, try next */ }
  }
  return null;
}
// Change your handle later: claim the new one (create-only), then free the old one.
async function changeUsername(next){
  next=slugName(next); if(!okUsername(next)) return {err:'Use 3–20 letters, numbers or _.'};
  if(next===S.username) return {ok:true,name:next};
  try{ if(await fb.get('usernames/'+next)) return {err:'@'+next+' is taken. Try another.'}; }catch(e){}
  try{ await fb.set('usernames/'+next,{uid:U.uid}); }catch(e){ return {err:'@'+next+' is taken. Try another.'}; }
  const old=S.username; S.username=next; await fb.set(`users/${U.uid}`,{username:next},true);
  if(old&&old!==next) fb.del('usernames/'+old).catch(()=>{});
  lastPub=''; schedulePublish(); return {ok:true,name:next};
}
function workoutKey(){return 'kinn-workout-'+(U?U.uid:'')+'-'+today();}
function stopListeners(){unsubs.forEach(f=>{try{f();}catch(e){}});unsubs=[];partnerUnsubs.forEach(f=>{try{f();}catch(e){}});partnerUnsubs=[];if(msgUnsub){msgUnsub();msgUnsub=null;}}
function startListeners(){
  stopListeners();
  const err=e=>console.warn('listener',e);
  unsubs.push(fb.watch('friends',{where:[['members','array-contains',U.uid]]},rows=>{
    const prevF=social.friends||[];
    social.friends=rows.map(r=>r.members.find(m=>m!==U.uid)).filter(Boolean);
    // If the person you're linked with stops being your friend, the couple link ends too.
    const pd=social.partnerDoc||social.partnerOut||social.partnerReq, po=pd&&pd.members.find(m=>m!==U.uid); if(po&&prevF.includes(po)&&!social.friends.includes(po)) fb.del('partners/'+pd.id).catch(()=>{});
    refreshPubs(true); loadFeed(true);
  },err));
  unsubs.push(fb.watch('requests',{where:[['to','==',U.uid]]},rows=>{social.reqIn=rows.filter(r=>!S.blocked.includes(r.from));autoMatchRequests();render();},err));
  watchNotifs();
  setTimeout(()=>loadHuddles(false),1500); // fills the Club card on Kin and People
  watchPartner();
  unsubs.push(fb.watch('requests',{where:[['from','==',U.uid]]},rows=>{social.reqOut=rows;autoMatchRequests();render();},err));
  unsubs.push(fb.watch('chats',{where:[['members','array-contains',U.uid]]},rows=>{
    const before=social.chats||[];
    social.chats=rows.sort((a,b)=>(b.lastAt||0)-(a.lastAt||0));
    if(view.chat&&!rows.find(c=>c.id===view.chat)&&!view.chatPendingCreate){
      const was=before.find(c=>c.id===view.chat); closeChat();
      if(was&&was.type==='group'&&view.leaving!==was.id) toast('You were removed from '+(was.name||'the group')+'.');
    }
    render(); if(view.chat){renderChatHead();renderPlans();} refreshAllPlans(false);
  },err));
  // Changes made on your other phone or tab show up here too.
  unsubs.push(fb.watch(`users/${U.uid}/days`,{idFrom:addDays(today(),-2)},rows=>{
    if(deleting) return; rows.forEach(r=>{clearDay(r.id);addDayRow(r);}); S.sessions.sort((a,b)=>a.date<b.date?-1:1); render();
  },err));
  unsubs.push(fb.watchDoc(`users/${U.uid}`,u=>{if(!u||deleting)return;const keepDob=S.pendingDob;applyUserDoc(u);S.pendingDob=keepDob;if(!view.sheet)render();},err));
}
let notifLimit=60;
function watchNotifs(){
  if(social.notifUnsub){try{social.notifUnsub();}catch(e){}}
  social.notifUnsub=fb.watch(`notifs/${U.uid}/items`,{orderBy:['at','desc'],limit:notifLimit},rows=>{social.notifs=rows;render();},e=>console.warn(e));
  unsubs.push(social.notifUnsub);
}
// Two people who add each other at the same moment become friends straight away.
async function autoMatchRequests(){
  for(const r of social.reqIn){
    // Auto-connect only when you both added each other. Invite-link requests wait for your OK (LC-05).
    const connect=social.reqOut.some(o=>o.to===r.from);
    if(connect&&!social.friends.includes(r.from)&&!S.blocked.includes(r.from)&&!busy.has('match'+r.from)){busy.add('match'+r.from);try{await acceptReq(r.from,true);}finally{setTimeout(()=>busy.delete('match'+r.from),3000);}}
  }
  // A request to someone who is already a friend is left over: tidy it up.
  social.reqOut.filter(o=>social.friends.includes(o.to)).forEach(o=>fb.del(`requests/${U.uid}_${o.to}`).catch(()=>{}));
}
async function refreshPubs(force){
  if(!force && Date.now()-social.pubsAt<60000) return;
  social.pubsAt=Date.now();
  const ids=[...new Set(social.friends.concat(social.reqOut.map(r=>r.to)))];
  await Promise.all(ids.map(async id=>{try{const p=await fb.get('public/'+id);if(p)social.pubs[id]=p;}catch(e){}}));
  render();
}

// ---------------- calculations ----------------
function foodOf(id){return FOODS.find(f=>f.id===id)||S.custom.find(f=>f.id===id);}
function dayTotals(k){const t={kcal:0,p:0,c:0,f:0};(S.food[k]||[]).forEach(e=>{const f=foodOf(e.food);if(!f)return;t.kcal+=f.kcal*e.qty;t.p+=f.p*e.qty;t.c+=f.c*e.qty;t.f+=f.f*e.qty;});return t;}
function bmr(p){return 10*p.weight+6.25*p.height-5*p.age+(p.sex==='f'?-161:5);}
function weightSeries(n){const out=[];const t=today();for(let i=n-1;i>=0;i--){const k=addDays(t,-i);out.push({k:k,w:S.weights[k]});}return out;}
function avg7(k){let s=0,c=0;for(let i=0;i<7;i++){const w=S.weights[addDays(k,-i)];if(w){s+=w;c++;}}return c?s/c:null;}
function realBurn(){
  const t=today(); const pts=[]; let intake=0, days=0;
  for(let i=21;i>=1;i--){const k=addDays(t,-i);const tot=dayTotals(k).kcal;if(tot>500){intake+=tot;days++;} if(S.weights[k]) pts.push([21-i,S.weights[k]]);}
  if(days<14||pts.length<14) return null;
  const n=pts.length, mx=pts.reduce((a,p)=>a+p[0],0)/n, my=pts.reduce((a,p)=>a+p[1],0)/n;
  let num=0,den=0; pts.forEach(p=>{num+=(p[0]-mx)*(p[1]-my);den+=(p[0]-mx)*(p[0]-mx);});
  const slope=num/den;
  return {burn:intake/days - slope*7700, intake:intake/days, slope:slope, days:days};
}
// Calorie plan: maintenance (what you burn) minus a deficit band for your pace, never below a safe floor.
const PACES={lose:[['gentle','Gentle',200,300],['steady','Steady',400,600],['fast','Faster',650,850]],gain:[['lean','Lean',150,250],['standard','Standard',250,400]]};
function paceOf(p){const l=PACES[p.goal];if(!l)return null;return l.find(x=>x[0]===p.pace)||l[p.goal==='lose'?1:0];}
const r10=n=>Math.round(n/10)*10;
function targets(){
  const p0=S.profile, under=p0.goal==='lose'&&bmiOf(p0.weight,p0.height)<18.5;
  // Someone already underweight never gets a calorie deficit, even if an old profile says "Lose fat".
  const p=under?Object.assign({},p0,{goal:'keep'}):p0, b=bmr(p), formula=b*ACTIVITY[p.activity][1], rb=realBurn(), maint=rb?rb.burn:formula;
  const floor=Math.max(Math.round(b), p.sex==='f'?1200:1500), pace=paceOf(p);
  let kLo,kHi,capped=false;
  if(p.goal==='lose'){
    let dLo=pace[2], dHi=pace[3]; const maxD=Math.round(maint*0.25);
    if(dHi>maxD){dHi=maxD;dLo=Math.min(dLo,maxD-100);capped=true;}
    kLo=r10(maint-dHi); kHi=r10(maint-dLo);
    if(kLo<floor){kLo=r10(floor);capped=true;} if(kHi<kLo+100) kHi=kLo+100;
  } else if(p.goal==='gain'){ kLo=r10(maint+pace[2]); kHi=r10(maint+pace[3]); }
  else { kLo=r10(maint-100); kHi=r10(maint+100); }
  const kcal=r10((kLo+kHi)/2), diff=kcal-maint, kgWeek=Math.abs(diff)*7/7700;
  const h=p.height/100, bmi=p.weight/(h*h), pw=bmi>=30?Math.min(p.weight,p.targetWeight||Math.round(25*h*h)):p.weight;
  const [pf,plo,phi]=p.goal==='keep'?[1.6,1.4,1.8]:[1.8,1.6,2.2];
  const protein=Math.round(pw*pf), pLo=Math.round(pw*plo), pHi=Math.round(pw*phi);
  const fat=Math.round(kcal*0.25/9), carbs=Math.max(0,Math.round((kcal-protein*4-fat*9)/4));
  let eta=null;
  if(!under&&!(p.goal==='lose'&&kLo>=maint-60)&&p.targetWeight&&kgWeek>0.05&&((p.goal==='lose'&&p.targetWeight<p.weight)||(p.goal==='gain'&&p.targetWeight>p.weight))){
    const weeks=Math.abs(p.weight-p.targetWeight)/kgWeek; const d=new Date(); d.setDate(d.getDate()+Math.round(weeks*7)); eta={weeks:weeks,date:d};
  }
  const floorBlocks=p.goal==='lose'&&kLo>=maint-60;
  return {bmr:b, formula:formula, rb:rb, maint:maint, kcal:kcal, kLo:kLo, kHi:kHi, diff:diff, kgWeek:floorBlocks?0:kgWeek, pace:pace, capped:capped, floor:floor, under:under, floorBlocks:floorBlocks,
    p:protein, pLo:pLo, pHi:pHi, pw:pw, bmi:bmi, c:carbs, f:fat, eta:eta};
}
function kcalLeft(T,d){
  if(d.kcal<T.kLo) return fmt(T.kLo-d.kcal)+'–'+fmt(T.kHi-d.kcal)+' kcal left today';
  if(d.kcal<=T.kHi) return 'You’re in your range for today 👍';
  return 'Over by '+fmt(d.kcal-T.kHi)+' kcal. No stress, tomorrow is a new day.';
}
function exHistory(id){
  const ex=exOf(id)||{kind:'bb'};
  return S.sessions.filter(s=>s.sets.some(x=>x.ex===id)).map(s=>{const sets=s.sets.filter(x=>x.ex===id);const bw=bwMode(ex,sets);return {date:s.date,bw:bw,best:bw?Math.max(...sets.map(x=>x.r)):Math.max(...sets.map(x=>e1rm(x.w,x.r))),sets:sets};});
}
function nextFor(ex){
  const h=exHistory(ex.id); if(!h.length) return null;
  // Base advice on the heaviest working sets of the last session (back-off and drop sets don't pull the weight down).
  const all=h[h.length-1].sets, w=Math.max(...all.map(x=>x.w||0)), last=all.filter(x=>(x.w||0)===w), reps=last.map(x=>x.r);
  const u=ex.unit==='sec'?' sec':'';
  if(ex.unit==='sec'){const r=Math.max(...reps)+5;return {w:w,r:r,text:'Next time: hold '+r+' sec'};}
  if(reps.every(r=>r>=ex.hi)){
    if(ex.kind==='bw'&&!w) return {w:0,r:ex.hi+2,text:'Next time: '+(ex.hi+2)+' reps, or add a little weight'};
    return {w:r1(w+ex.inc),r:ex.lo,text:'Next time: '+r1(w+ex.inc)+' kg × '+ex.lo+' (every set hit '+ex.hi+')'};
  }
  const r=Math.min(ex.hi,Math.min(...reps)+1);
  if(!w&&ex.kind!=='bw') return {w:startW(ex),r:ex.lo,text:'Next time: add the weight you use, like '+startW(ex)+' kg × '+ex.lo};
  return {w:w,r:r,text:'Next time: '+(w?w+' kg × ':'bodyweight × ')+r+u+' on every set'};
}
function plateau(ex){
  const h=exHistory(ex.id); if(h.length<4) return false;
  const cut=addDays(today(),-21);
  const before=h.filter(x=>x.date<cut).map(x=>x.best), recent=h.filter(x=>x.date>=cut).map(x=>x.best);
  return before.length && recent.length>=3 && Math.max(...recent) <= Math.max(...before)+0.01;
}
function weekMinutes(){
  const from=addDays(today(),-6); let m=0;
  S.sessions.forEach(s=>{if(s.date>=from) m+=s.sets.length*3;});
  S.acts.forEach(a=>{if(a.date>=from) m+=a.min;});
  return m;
}
function activeOn(k){return !!((S.food[k]&&S.food[k].length)||S.weights[k]!=null||S.sessions.some(s=>s.date===k&&s.sets.length)||S.acts.some(a=>a.date===k));}
function activity(){
  let last=''; for(let i=0;i<180;i++){const k=addDays(today(),-i);if(activeOn(k)){last=k;break;}}
  let streak=0, k=activeOn(today())?today():addDays(today(),-1);
  while(activeOn(k)&&streak<999){streak++;k=addDays(k,-1);}
  return {lastActive:last, streak:streak};
}
function exOf(id){return EXERCISES.find(e=>e.id===id)||(S.customEx||[]).find(e=>e.id===id);}
function startW(ex){return {bb:20,db:5,mc:10,cb:10,kb:8,bw:0}[ex.kind]??10;}
function myGym(){return (S.gym||DEFAULT_GYM).map(exOf).filter(Boolean);}
function bwMode(ex,sets){return (ex.kind==='bw'||ex.unit==='sec')&&sets.every(x=>!x.w);}
function setText(ex,x){if(ex.unit==='sec')return (x.w?x.w+' kg · ':'')+x.r+' sec';return (x.w?x.w+' kg × ':(ex.kind==='bw'?'BW × ':''))+x.r;}
function todaySession(){const t=today();let s=S.sessions.find(x=>x.date===t);if(!s){s={date:t,sets:[]};S.sessions.push(s);}return s;}
// What friends see. "Moved" means a workout or activity; logging food or water only counts as "checked in".
// Times are shown in the viewer's own time zone, and old streaks and minutes aren't shown as if they were current.
function lastDayOf(p){if(!p)return '';if(p.lastAt&&p.lastActive)return dayKey(p.lastAt);return p.lastActive||'';}
function movedDayOf(p){if(!p)return '';if(p.lastMoved===undefined)return p.lastActive||'';if(p.lastMoved&&p.lastMoved===p.lastActive)return lastDayOf(p);return p.lastMoved||'';}
function statusOf(p){
  if(!p||!p.lastActive) return {text:'Not active yet', on:false, moved:false};
  const last=lastDayOf(p), mv=movedDayOf(p), t=today(), y=addDays(t,-1);
  if(mv===t||(mv&&mv>=t)) return {text:'Moved today', on:true, moved:true};
  if(last>=t) return {text:'Checked in today', on:false, checked:true, moved:false};
  if(mv===y) return {text:'Moved yesterday', on:false, moved:false};
  if(last===y) return {text:'Checked in yesterday', on:false, moved:false};
  return {text:'Last active '+short(last), on:false, moved:false, days:Math.round((new Date(t)-new Date(last))/864e5)};
}
// A streak only counts if they were active today or yesterday; weekly minutes only if they were active this week.
function liveStreak(p){const l=lastDayOf(p);return p&&l>=addDays(today(),-1)?(p.streak||0):0;}
function liveWeekMin(p){const l=lastDayOf(p);return p&&l>=addDays(today(),-6)?(p.weekMin||0):0;}
function unreadCount(){
  let n=0; social.chats.forEach(c=>{const seen=readAt(c.id); if(c.lastAt&&c.lastBy&&c.lastBy!==U.uid&&c.lastAt>seen&&!isHiddenChat(c)) n++;});
  return n;
}
function isHiddenChat(c){return c.type==='dm'&&c.members.some(m=>S.blocked.includes(m));}
function chatTitle(c){if(c.type==='group')return c.name||'Group';const o=Object.keys(c.names||{}).find(k=>k!==U.uid)||c.members.find(m=>m!==U.uid);return (social.pubs[o]&&social.pubs[o].name)||(c.names&&c.names[o])||'Friend';}
function otherOf(c){return c.members.find(m=>m!==U.uid)||Object.keys(c.names||{}).find(k=>k!==U.uid);}

// ---------------- icons ----------------
const ICON = {
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/></svg>',
  food:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 4-3 7h3v11"/></svg>',
  gym:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
  people:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9.5" r="2.6"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.6c3 0 5.5 2.2 5.5 5.4"/></svg>',
  track:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 20h16M7 20v-7M12 20V6M17 20v-10"/></svg>',
  chats:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5h16v10.5H9l-5 4z"/></svg>',
  kin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9.5" r="2.6"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.6c3 0 5.5 2.2 5.5 5.4"/></svg>',
  arrow:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  back:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  send:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  cal:'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M12 13.5v4M10 15.5h4"/></svg>',
  bell:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>',
  alerts:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.6 10.4C8 6.3 9.6 4.6 12 4.6s4 1.7 3.4 5.8"/><path d="M7.4 21h9.2c1.2 0 1.9-.8 2-1.9.3-1.3.4-2.6.1-3.9a6.8 6.8 0 0 0-13.4 0c-.3 1.3-.2 2.6.1 3.9.1 1.1.8 1.9 2 1.9z"/><path d="M2.8 9.5c.3-1.9 1.2-3.5 2.6-4.7M21.2 9.5c-.3-1.9-1.2-3.5-2.6-4.7"/></svg>',
  find:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
  dots:'<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  lock:'<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
};
const GICON = {
  run:'<circle cx="15.2" cy="5.3" r="1.9"/><path d="M15.6 8.4 12.4 11l.6 3.6 2.6 2 .5 3.9M12.6 11 9 10.4l-1.9 2M15.6 11.2l3.5 1 .6 2.9"/>',
  walk:'<circle cx="13" cy="5.3" r="1.9"/><path d="M13 8 11.9 13.2l2 2 .6 4.7M11.9 13.2 9 14.3M14 13.2l3 .5M11.2 20l1-3.2M16 20l-1-3.3"/>',
  bike:'<circle cx="6.2" cy="16" r="3.1"/><circle cx="17.8" cy="16" r="3.1"/><path d="M6.2 16 10.4 9.8h4.8l-2.8 6.2M10.4 9.8 9.2 7H7M14.6 9.8 17.8 16"/>',
  skip:'<circle cx="12" cy="5.3" r="1.9"/><path d="M12 8v5.6M9.3 20l2.7-6 2.7 6M8.2 10.2 6.4 12a7 7 0 0 0 11.2 0l-1.8-1.8"/>',
  swim:'<circle cx="16.6" cy="6.4" r="1.6"/><path d="M4 15.6c1.3 1 2.7 1 4 0s2.7-1 4 0 2.7 1 4 0M7.5 13.3l4-3-3.2-2.1 3.7-1.2"/>',
  yoga:'<circle cx="12" cy="4.6" r="1.7"/><path d="M12 7.4v3.3l-4 2.3M12 10.7l4 2.3M7 20l5-4.7 5 4.7"/>',
  hike:'<circle cx="13.6" cy="4.8" r="1.7"/><path d="M13.6 7.5 11.7 12l2.3 2 .7 6M11.7 12 8.2 13.2M14 12l3 1.1M5.2 20l6-5M17 8.5v6"/>',
  sport:'<circle cx="12" cy="12" r="8"/><path d="M12 4c2.2 2.4 2.2 13.2 0 16M12 4c-2.2 2.4-2.2 13.2 0 16M4.4 9.2h15.2M4.4 14.8h15.2"/>',
  dumbbell:'<path d="M3 9.5v5M6 7.5v9M18 7.5v9M21 9.5v5M6.2 12h11.6"/>',
  flame:'<path d="M12.5 3c.8 3 3.8 4.2 3.8 7.8a4.3 4.3 0 0 1-8.6 0c0-1.6.7-2.7 1.3-3.2.2 1 .8 1.6 1.5 1.8-.3-2.3.3-4.4 2-6.2Z"/>',
  drop:'<path d="M12 3.6C14.4 7 17.8 10 17.8 13.6a5.8 5.8 0 0 1-11.6 0C6.2 10 9.6 7 12 3.6Z"/>',
  trophy:'<path d="M8 4h8v3.5a4 4 0 0 1-8 0Z"/><path d="M8 5.2H5.4v.8a3 3 0 0 0 3 3M16 5.2h2.6v.8a3 3 0 0 1-3 3"/><path d="M12 11.5V16M9.2 20h5.6M10 20c0-2 .6-3.8 2-3.8s2 1.8 2 3.8"/>',
  medal:'<circle cx="12" cy="14.6" r="4.3"/><path d="M8.6 11 6.6 4M15.4 11l2-7M10 4h4M12 12.8v3.6M10.4 14.6h3.2" opacity="1"/>',
  timer:'<circle cx="12" cy="13.3" r="6.8"/><path d="M12 13.3V9.4M10 3.4h4M18.2 7l1.4-1.4"/>',
  clock:'<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  cake:'<path d="M5 20.5h14M6.5 20.5v-6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v6M9 12.5V10M12 12.5V10M15 12.5V10"/><path d="M4.8 16.6c1.1.9 2.2.9 3.3 0s2.2-.9 3.3 0 2.2.9 3.3 0 2.2-.9 3.3 0"/>',
  pin:'<path d="M12 20.6s5.8-5 5.8-9.6A5.8 5.8 0 0 0 6.2 11c0 4.6 5.8 9.6 5.8 9.6Z"/><circle cx="12" cy="10.8" r="2.1"/>',
  users:'<circle cx="9" cy="8.4" r="2.9"/><path d="M3.7 19.4c0-3 2.4-4.9 5.3-4.9s5.3 1.9 5.3 4.9"/><path d="M16 6.1a3 3 0 0 1 0 5.5"/><path d="M17.2 14.7c2.2.5 3.8 2.2 3.8 4.7"/>',
  chat:'<path d="M20 11.4a7.3 7 0 0 1-10.7 6.2L4.5 19l1.3-4.1A7 7 0 0 1 5 11.4 7.3 7 0 0 1 12.3 4.5 7.3 7 0 0 1 20 11.4Z"/>',
  camera:'<rect x="3.5" y="7.2" width="17" height="12" rx="3"/><circle cx="12" cy="13.2" r="3.1"/><path d="M8.6 7.2 9.8 5h4.4l1.2 2.2"/>',
  star:'<path d="M12 4.2l2.3 4.7 5.1.7-3.7 3.6.9 5.1L12 16l-4.6 2.4.9-5.1-3.7-3.6 5.1-.7Z"/>',
  chart:'<path d="M5 20V10.5M12 20V5M19 20v-7"/>',
  heart:'<path d="M12 20S4.2 15.2 4.2 9.6A3.9 3.9 0 0 1 12 7a3.9 3.9 0 0 1 7.8 2.6C19.8 15.2 12 20 12 20Z"/>',
  sparkle:'<path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6Z"/><path d="M18 15l.7 1.8L20.5 17.5l-1.8.7L18 20l-.7-1.8L15.5 17.5l1.8-.7Z"/>',
  food:'<path d="M7 3v8.2M5 3v4.2a2 2 0 0 0 4 0V3M7 11.2V21M16.2 3c-1.6 0-2.7 2.2-2.7 5.2s1.1 4.8 2.7 4.8V21"/>',
  scale:'<path d="M4.5 15a7.5 7.5 0 0 1 15 0"/><path d="M12 15l3-4.2"/><path d="M4.8 15h14.4"/><rect x="3.5" y="18" width="17" height="2.5" rx="1.2"/>',
  flag:'<path d="M6 3.2v17.6M6 4.2h11l-2.2 3.3L17 10.8H6"/>'
};
function gi(name, filled){ const d=GICON[name]; if(!d) return ''; return `<svg class="gi" width="1em" height="1em" viewBox="0 0 24 24" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-width="${filled?0:1.9}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; }
function photoOf(uid){ if(U&&uid===U.uid) return S.photo||null; const p=social.pubs[uid]; if(p&&p.photo) return p.photo; const n=(social.nearby||[]).find(x=>x.id===uid); if(n&&n.photo) return n.photo; return null; }
const av = (uid,name,size=40,on=false)=>{const ph=photoOf(uid),A=avatarOf(uid);
  const inner=ph?`<img class="avimg" src="${esc(ph)}" alt="" draggable="false">`:(A?A.e:esc((name||'?')[0].toUpperCase()));
  return `<span class="av" style="width:${size}px;height:${size}px;background:${ph?'var(--s2)':(A?A.c:colorFor(uid))};font-size:${Math.round(size*(A?.52:.4))}px;overflow:hidden">${inner}${on?'<span class="on" aria-label="Active today"></span>':''}</span>`;};

// ---------------- auth screens ----------------
function legalLinks(){return `<a href="terms.html">Terms</a> · <a href="privacy.html">Privacy</a> · <a href="guidelines.html">Community guidelines</a>`;}
function vAuth(){
  const m=view.authMode, msg=view.authMsg?`<p class="formmsg${view.authOk?' ok':''}" role="alert">${esc(view.authMsg)}</p>`:'';
  let form='';
  if(m==='signin') form=`<form id="f-signin" class="stack">
      <label class="label" for="si-email">Email</label><input class="input" id="si-email" type="email" autocomplete="email" required>
      <label class="label" for="si-pw">Password</label><input class="input" id="si-pw" type="password" autocomplete="current-password" required>
      ${msg}<button class="cta" type="submit">Log in ${ICON.arrow}</button></form>
      <button class="linkbtn" data-act="authmode" data-mode="forgot">Forgot password?</button>
      <div class="authswitch">New to KinnFit? <button class="linkbtn" data-act="authmode" data-mode="signup">Create an account</button></div>`;
  else if(m==='signup') form=`<form id="f-signup" class="stack">
      <label class="label" for="su-name">First name</label><input class="input" id="su-name" autocomplete="given-name" maxlength="40" required>
      <label class="label" for="su-email">Email</label><input class="input" id="su-email" type="email" autocomplete="email" required>
      <label class="label" for="su-pw">Password (8 or more characters)</label><input class="input" id="su-pw" type="password" autocomplete="new-password" minlength="8" required>
      <label class="label" for="su-dob">Date of birth</label><input class="input" id="su-dob" type="date" min="1925-01-01" required><span class="small-note" style="margin-top:-6px">KinnFit is for people aged 18 and over.</span>
      <label class="check"><input type="checkbox" id="su-terms" required><span>I agree to the <a href="terms.html" target="_blank" rel="noopener">Terms</a>, <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a> and <a href="guidelines.html" target="_blank" rel="noopener">Community guidelines</a> (no abuse, harassment, hate or sexual content: accounts that break them are removed), and to KinnFit storing my logs to run the app</span></label>
      ${msg}<button class="cta" type="submit">Create account ${ICON.arrow}</button></form>
      <div class="authswitch">Already have an account? <button class="linkbtn" data-act="authmode" data-mode="signin">Log in</button></div>`;
  else form=`<form id="f-forgot" class="stack"><p class="sub">Enter your email and we’ll send a link to set a new password.</p>
      <label class="label" for="fp-email">Email</label><input class="input" id="fp-email" type="email" autocomplete="email" required>
      ${msg}<button class="cta" type="submit">Send reset link ${ICON.arrow}</button></form>
      <button class="linkbtn" data-act="authmode" data-mode="signin">Back to log in</button>`;
  return `<div class="authwrap"><div class="authhero"><span class="wordmark" style="font-size:40px">kinnfit</span>
    <h1>${m==='signup'?'Make your account':m==='forgot'?'Reset your password':'Move with your people.'}</h1>
    <p class="sub">Track food, lifts and weight, and see when your friends are moving too. Beta for the first 100 members.</p></div>
    <div class="card">${form}</div><p class="small-note center">${legalLinks()}</p></div>`;
}
function vVerify(){
  return `<div class="authwrap"><div class="authhero"><span class="wordmark" style="font-size:40px">kinnfit</span><h1>Check your inbox</h1>
    <p class="sub">We sent a link to <b>${esc(U.email)}</b>. Tap it, then come back here. Can’t see it? Look in Spam or Promotions.</p></div>
    <div class="card stack">${view.authMsg?`<p class="formmsg${view.authOk?' ok':''}" role="alert">${esc(view.authMsg)}</p>`:''}
    <button class="cta" data-act="verified">I’ve verified my email ${ICON.arrow}</button>
    <button class="cta ghost" data-act="resend">Send the email again</button>
    <button class="linkbtn" data-act="signout">Use a different email</button></div></div>`;
}
function vSetup(){
  return `<div class="authwrap"><div class="authhero"><span class="wordmark" style="font-size:40px">kinnfit</span><h1>Almost live</h1>
    <p class="sub">This copy of KinnFit isn’t connected to a database yet. Open <b>config.js</b>, paste your Firebase web app settings, and upload the folder again.</p></div></div>`;
}

// ---------------- app views ----------------
function syncText(){if(!online)return 'Offline · saved on this phone';if(pendingWrites>0)return 'Saving…';return '';}
function header(title, sub){
  const st=syncText(), n=unreadNotifs();
  const me=`<button class="meav${S.photo?' hasphoto':''}" data-act="tab" data-tab="me" aria-label="Profile and settings" ${view.tab==='me'?'aria-current="page"':''} style="${S.photo?'':(S.avatar?'background:'+S.avatar.c+';font-size:20px':'')}">${S.photo?`<img class="avimg" src="${esc(S.photo)}" alt="" draggable="false">`:(S.avatar?S.avatar.e:esc(myName()[0].toUpperCase()))}</button>`;
  const bell=`<button class="bell" data-act="tab" data-tab="alerts" aria-label="Notifications${n?', '+n+' new':''}" ${view.tab==='alerts'?'aria-current="page"':''}>${ICON.alerts}${n?`<span class="badge">${n>9?'9+':n}</span>`:''}</button>`;
  const mid=title?`<h1 class="ptitle">${title}</h1>`:`<span class="wordmark">kinnfit</span>`;
  return `<div class="top ${title?'':'home'}">${mid}<span class="topright">${bell}${me}</span></div>`+(st?`<span class="syncpill" style="align-self:center;margin-top:-8px">${esc(st)}</span>`:'')+(title&&sub?`<p class="sub" style="margin-top:-6px">${sub}</p>`:'');
}
function vToday(){
  const T=targets(), d=dayTotals(today()), mins=weekMinutes(), pct=Math.min(100,Math.round(mins/150*100));
  const w7=avg7(today()), w7prev=avg7(addDays(today(),-7)), needP=T.p-d.p;
  const nextEx=myGym().map(e=>({e:e,n:nextFor(e)})).filter(x=>x.n)[0];
  const fr=social.friends.map(id=>({id, p:social.pubs[id]})).filter(x=>x.p).sort((a,b)=>(b.p.lastActive||'')>(a.p.lastActive||'')?1:-1);
  const activeN=fr.filter(x=>statusOf(x.p).on).length;
  return trackHead()+comebackCard()+runLauncher()+`
  <section class="block lime" aria-label="Weekly movement goal">
    <div class="row" style="align-items:flex-start;margin-top:6px"><span class="big num">${pct}</span><span style="font-size:24px;font-weight:800;margin-top:6px">%</span></div>
    <span style="font-size:18px;font-weight:700;letter-spacing:-.02em;margin-top:8px">weekly movement goal</span>
    <span class="row" style="gap:6px;font-size:12.5px;font-weight:600;opacity:.75">${fmt(mins)} of 150 active minutes in the last 7 days</span>
    <button class="cta" data-act="sheet" data-sheet="activity" style="margin-top:8px">Log activity ${ICON.arrow}</button>
  </section>
  ${todayActsCard()}
  ${starterCard()}
  ${dailyCard()}
  <section class="card" aria-label="Today’s food">
    <div class="row between"><span class="label">Eaten today</span><button class="label" data-act="tab" data-tab="food" style="color:var(--accent)">Log food</button></div>
    <div class="row" style="align-items:baseline;gap:6px"><span class="num" style="font-size:40px;font-weight:800;letter-spacing:-.05em;line-height:1">${fmt(d.kcal)}</span><span class="label">/ ${fmt(T.kLo)}–${fmt(T.kHi)} kcal</span></div>
    ${kcalBar(T,d)}
    <span class="small-note">${kcalLeft(T,d)}</span>
    ${macroRow(d,T)}
  </section>
  ${needP>40&&d.kcal>0?`<div class="tip">Protein is at ${fmt(d.p)} g of ${T.p} g. Paneer bhurji, 3 eggs or a bowl of soya chunks later today closes most of the gap.</div>`:''}
  <div class="grid2">
    <button class="card" data-act="tab" data-tab="gym" style="text-align:left;gap:6px"><span class="label">Next lift</span><span style="font-weight:800;font-size:15px">${nextEx?esc(nextEx.e.name):'Log your first set'}</span><span class="small-note" style="color:var(--accent)">${nextEx?esc(nextEx.n.text.replace('Next time: ','')):'Log workout'}</span></button>
    <button class="card" data-act="tab" data-tab="progress" style="text-align:left;gap:6px"><span class="label">Weight, 7-day avg</span><span class="num" style="font-weight:800;font-size:15px">${w7?r1(w7)+' kg':'Not logged'}</span><span class="small-note" style="color:${w7&&w7prev&&w7<w7prev?'var(--good)':'var(--muted)'}">${w7&&w7prev?kgDiff(w7,w7prev,'last week'):'Log a few days to see a trend'}</span></button>
  </div>`;
}
function kgDiff(a,b,what){const d=r1(a-b);return Math.abs(d)<0.05?'Same as '+what:(d<0?'−':'+')+Math.abs(d)+' kg vs '+what;}
function todayActsCard(){
  const list=S.acts.filter(a=>a.date===today()); if(!list.length) return '';
  return `<section class="card" aria-label="Today’s activities"><h2 style="font-size:17px">Today’s activities</h2><div class="list">${list.map(a=>`<div class="item"><div class="grow"><div class="name">${esc(a.kind)}</div><div class="meta">${a.min} min${a.id&&String(a.id).startsWith('win-')?' · from an achievement':''}</div></div><button class="x" data-act="rmact" data-id="${esc(a.id||'')}" data-kind="${esc(a.kind)}" data-min="${a.min}" aria-label="Remove ${esc(a.kind)}">×</button></div>`).join('')}</div></section>`;
}
function kcalBar(T,d){const max=T.kHi*1.15, pos=v=>Math.min(100,v/max*100);
  return `<div class="kbar" role="img" aria-label="${fmt(d.kcal)} of a ${fmt(T.kLo)} to ${fmt(T.kHi)} kcal range"><span class="krange" style="left:${pos(T.kLo)}%;width:${pos(T.kHi)-pos(T.kLo)}%"></span><span class="kfill ${d.kcal>T.kHi?'over':''}" style="width:${pos(d.kcal)}%"></span></div>`;}
function macroRow(d,T){
  const m=[['Protein','p','var(--indigo)'],['Carbs','c','var(--coral)'],['Fat','f','#9BCB2E']];
  return `<div class="grid3">${m.map(x=>`<div style="display:flex;flex-direction:column;gap:5px"><span class="label">${x[0]}</span><span class="num" style="font-weight:800;font-size:14px">${fmt(d[x[1]])} / ${T[x[1]]} g</span><div class="bar" style="height:5px"><span style="width:${Math.min(100,T[x[1]]?d[x[1]]/T[x[1]]*100:0)}%;background:${x[2]}"></span></div></div>`).join('')}</div>`;
}
function allYesterdayBtn(k){
  const prev=(S.food[addDays(k,-1)]||[]).filter(e=>foodOf(e.food));
  if(!prev.length) return '';
  const kc=prev.reduce((s,e)=>s+foodOf(e.food).kcal*e.qty,0);
  return `<button class="cta ghost" data-act="sameallyday" style="justify-content:space-between"><span>⟳ Same as yesterday — all meals</span><span class="small-note">${prev.length} items · ${fmt(kc)} kcal</span></button>`;
}
function foodDateBar(k){
  const future=k>today(), past=k<today();
  return `<div class="card datebar">
    <button class="datenav" data-act="fooddate" data-d="-1" aria-label="Previous day">‹</button>
    <label class="datectr"><b>${foodDateLabel(k)}</b>${future?'<span class="dtag plan">Pre-plan</span>':past?'<span class="dtag past">Past day</span>':''}<input type="date" id="fdinput" value="${k}" min="${addDays(today(),-365)}" max="${addDays(today(),60)}" aria-label="Pick a date"></label>
    <button class="datenav" data-act="fooddate" data-d="1" aria-label="Next day" ${k>=addDays(today(),60)?'disabled':''}>›</button>
  </div>`;
}
function vFood(){
  const k=fdate(), T=targets(), d=dayTotals(k), entries=S.food[k]||[];
  return trackHead()+
  foodDateBar(k)+`
  <section class="card">
    <div class="row" style="align-items:baseline;gap:6px"><span class="num" style="font-size:34px;font-weight:800;letter-spacing:-.045em;line-height:1">${fmt(d.kcal)}</span><span class="label">of ${fmt(T.kLo)}–${fmt(T.kHi)} kcal ${k===today()?'today':''}</span></div>
    ${kcalBar(T,d)}
    <span class="small-note">${kcalLeft(T,d)}</span>
    ${macroRow(d,T)}
  </section>`+
  allYesterdayBtn(k)+
  (k===today()?monthDietCard():'')+
  SLOTS.map(slot=>mealCard(slot,entries,k)).join('');
}
function monthDietCard(){
  const T=targets(), now=new Date(today()+'T00:00:00'), y=now.getFullYear(), mo=now.getMonth();
  const daysIn=new Date(y,mo+1,0).getDate(); const MN=['January','February','March','April','May','June','July','August','September','October','November','December'][mo];
  let logged=0,onTrack=0,kcalSum=0,protSum=0,cells='';
  for(let dd=1;dd<=daysIn;dd++){
    const k=y+'-'+String(mo+1).padStart(2,'0')+'-'+String(dd).padStart(2,'0'), fut=k>today();
    const entries=S.food[k];
    if(entries&&entries.length){ const t=dayTotals(k); logged++; kcalSum+=t.kcal; protSum+=t.p;
      const cls=t.kcal>T.kHi?'over':(t.kcal>=T.kLo?'good':'under'); if(t.kcal<=T.kHi) onTrack++;
      cells+=`<span class="mdcell ${cls}" title="${dd}: ${fmt(t.kcal)} kcal"></span>`;
    } else cells+=`<span class="mdcell ${fut?'fut':'none'}"></span>`;
  }
  const avgK=logged?Math.round(kcalSum/logged):0, avgP=logged?Math.round(protSum/logged):0;
  const verdict=!logged?'Log your meals to see how your month is going.':(onTrack>=logged*0.8?'Great consistency this month 💪':onTrack>=logged*0.5?'A solid month — keep it steady.':'A few heavy days — aim for your range.');
  return `<details class="card mdcard"><summary><div class="row between" style="width:100%"><h2 style="font-size:16px;margin:0">📅 ${MN} diet</h2><span class="pill">${logged?onTrack+'/'+logged+' on track':'no days yet'}</span></div></summary>
    <div class="mdgrid">${cells}</div>
    <div class="planrows" style="margin-top:4px"><div><span>Days logged</span><b class="num">${logged} of ${daysIn}</b></div><div><span>Avg calories</span><b class="num">${fmt(avgK)} <small style="color:var(--muted);font-weight:600">/ ${fmt(T.kLo)}–${fmt(T.kHi)}</small></b></div><div><span>Avg protein</span><b class="num">${avgP} / ${T.p} g</b></div></div>
    <span class="small-note">${esc(verdict)}</span>
    <span class="small-note"><span class="mdkey good"></span> in range · <span class="mdkey over"></span> over · <span class="mdkey under"></span> under</span>
  </details>`;
}
function mealCard(slot,entries,k){
  const es=entries.filter(e=>e.slot===slot);
  const kc=es.reduce((a,e)=>a+(foodOf(e.food)?foodOf(e.food).kcal*e.qty:0),0);
  const adding=view.foodAdding===slot, q=view.search.trim().toLowerCase();
  const mine=S.custom.filter(f=>!f.hidden);
  const results=adding&&q?FOODS.concat(mine).filter(f=>f.name.toLowerCase().includes(q)).slice(0,8):[];
  const shortQ=view.search.trim().length>22?view.search.trim().slice(0,20)+'…':view.search.trim();
  const entryList=es.length?`<div class="list">${es.map(e=>{const f=foodOf(e.food);if(!f)return'';return `<div class="item"><div class="grow"><div class="name">${esc(f.name)}</div><div class="meta">${e.qty} × ${esc(f.serving)} · ${fmt(f.kcal*e.qty)} kcal · ${r1(f.p*e.qty)} g protein</div></div><button class="x" data-act="rmfood" data-id="${esc(e.id)}" aria-label="Remove ${esc(f.name)}">×</button></div>`;}).join('')}</div>`:'';
  let add;
  if(adding){
    const favs=(S.favFoods||[]).map(id=>foodOf(id)).filter(Boolean), rec=recentFoods();
    const qchip=(f,qy,star)=>`<button class="chip qchip" data-act="qfood" data-food="${esc(f.id)}" data-qty="${qy}">${star?gi('star',1)+' ':''}${esc(f.name)}${qy!==1?' ×'+qy:''}</button>`;
    add=`<div class="addfoodbox">
      <input id="search" class="input" placeholder="Search dishes — roti, dal, idli…" value="${esc(view.search)}" autocomplete="off">
      ${!q&&(favs.length||rec.length)?`${favs.length?`<div class="chips">${favs.map(f=>qchip(f,lastQtyOf(f.id),true)).join('')}</div>`:''}${rec.length?`<span class="label">Recent</span><div class="chips">${rec.map(x=>qchip(x.f,x.qty,false)).join('')}</div>`:''}`:''}
      ${q?`<div class="list">${results.map(f=>`<div class="item"><div class="grow"><div class="name">${esc(f.name)}</div><div class="meta">${esc(f.serving)} · ${fmt(f.kcal)} kcal · ${r1(f.p)} g protein</div></div><button class="chip" data-act="pick" data-food="${f.id}">Add</button></div>`).join('')}<div class="small-note">${results.length?'Not listed? ':'No match. '}<button data-act="sheet" data-sheet="custom" style="color:var(--accent);font-weight:800">Add “${esc(shortQ)}” yourself</button></div></div>`:''}
      <button class="linkbtn" data-act="foodadddone" style="align-self:flex-start">Done</button>
    </div>`;
  } else {
    add=`<button class="cta ghost small" data-act="foodadd" data-slot="${slot}" style="justify-content:center">+ Add food</button>${!es.length?sameAsYesterday(slot,k):''}`;
  }
  return `<section class="card mealcard" aria-label="${slot}"><div class="row between"><h2 style="font-size:17px">${slot}</h2><span class="label num">${fmt(kc)} kcal</span></div>${entryList}${add}</section>`;
}
function calRange(days){let kc=0,d=0;for(let i=0;i<days;i++){const k=addDays(today(),-i),e=S.food[k];if(e&&e.length){kc+=dayTotals(k).kcal;d++;}}return {kc:Math.round(kc),d,avg:d?Math.round(kc/d):0};}
function reportChart(pts,col,band){
  if(!pts||pts.length<2) return '<p class="sub">Not enough data yet to show a trend — keep logging.</p>';
  const W=700,H=190,padL=46,padR=16,padT=14,padB=30, vals=pts.map(p=>p.v);
  let lo=Math.min(...vals),hi=Math.max(...vals); if(band){lo=Math.min(lo,band[0]);hi=Math.max(hi,band[1]);}
  const g=(hi-lo)*0.12||10; lo=Math.floor(lo-g); hi=Math.ceil(hi+g); if(hi<=lo)hi=lo+1;
  const x=i=>padL+(W-padL-padR)*(i/(pts.length-1)), y=v=>H-padB-(v-lo)/(hi-lo)*(H-padT-padB);
  const line=pts.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+','+y(p.v).toFixed(1)).join(' ');
  const area=line+` L${x(pts.length-1).toFixed(1)},${H-padB} L${x(0).toFixed(1)},${H-padB} Z`;
  const bandR=band?`<rect x="${padL}" y="${y(band[1]).toFixed(1)}" width="${W-padL-padR}" height="${Math.max(1,y(band[0])-y(band[1])).toFixed(1)}" fill="#2F7D22" opacity="0.08"/><text x="${W-padR-2}" y="${(y(band[1])-3).toFixed(1)}" font-size="9" fill="#2F7D22" text-anchor="end">target</text>`:'';
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="font-family:inherit;max-width:100%">
    ${bandR}
    <line x1="${padL}" x2="${W-padR}" y1="${y(hi).toFixed(1)}" y2="${y(hi).toFixed(1)}" stroke="#eee"/><line x1="${padL}" x2="${W-padR}" y1="${y(lo).toFixed(1)}" y2="${y(lo).toFixed(1)}" stroke="#eee"/>
    <text x="6" y="${(y(hi)+4).toFixed(1)}" font-size="10" fill="#999">${fmt(hi)}</text><text x="6" y="${(y(lo)+4).toFixed(1)}" font-size="10" fill="#999">${fmt(lo)}</text>
    <path d="${area}" fill="${col}" opacity="0.12"/><path d="${line}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(pts.length-1).toFixed(1)}" cy="${y(pts[pts.length-1].v).toFixed(1)}" r="3.6" fill="${col}"/>
    <text x="${padL}" y="${H-9}" font-size="10" fill="#999">${esc(pts[0].label)}</text><text x="${W-padR}" y="${H-9}" font-size="10" fill="#999" text-anchor="end">${esc(pts[pts.length-1].label)}</text>
  </svg>`;
}
function downloadReport(){
  const p=S.profile||{}, name=esc(myName()), T=targets();
  const wk=calRange(7), mo=calRange(30), yr=calRange(365);
  const sess=S.sessions.filter(s=>s.sets&&s.sets.length);
  const totalSets=sess.reduce((a,s)=>a+s.sets.length,0);
  const totalVol=Math.round(sess.reduce((a,s)=>a+s.sets.reduce((x,y)=>x+((y.w||0)*(y.r||0)),0),0));
  const byEx={}; sess.forEach(s=>s.sets.forEach(x=>{(byEx[x.ex]=byEx[x.ex]||[]).push(x);}));
  const exRows=Object.keys(byEx).map(id=>{const ex=exOf(id);if(!ex)return '';const sets=byEx[id];const bestW=Math.max(0,...sets.map(x=>x.w||0));return `<tr><td>${esc(ex.name)}</td><td>${esc(ex.group)}</td><td>${sets.length}</td><td>${bestW?bestW+' kg':'BW'}</td></tr>`;}).filter(Boolean).join('');
  // progress data
  const calPts=[]; for(let i=29;i>=0;i--){const k=addDays(today(),-i);if(S.food[k]&&S.food[k].length)calPts.push({label:short(k),v:Math.round(dayTotals(k).kcal)});}
  const wkeys=Object.keys(S.weights||{}).filter(k=>k>=addDays(today(),-120)).sort(); const wPts=wkeys.map(k=>({label:short(k),v:r1(S.weights[k])}));
  const volByDay={}; sess.slice().sort((a,b)=>a.date<b.date?-1:1).forEach(s=>{volByDay[s.date]=Math.round(s.sets.reduce((x,y)=>x+((y.w||0)*(y.r||0)),0));});
  const volPts=Object.keys(volByDay).slice(-20).map(k=>({label:short(k),v:volByDay[k]}));
  const css='body{font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#16161d;margin:0;padding:28px;max-width:760px}h1{font-size:24px;margin:0 0 2px}h2{font-size:16px;margin:26px 0 8px;border-bottom:2px solid #5759F5;padding-bottom:4px}h3{font-size:13px;margin:16px 0 4px;color:#4648E0}.sub{color:#666;font-size:13px;margin:0 0 4px}.cards{display:flex;gap:10px;margin-top:8px}.c{flex:1;border:1px solid #e3e0d8;border-radius:10px;padding:12px}.c b{font-size:24px}.c u{font-size:12px;text-decoration:none;color:#666}.c span{display:block;color:#666;font-size:11px;font-weight:700;text-transform:uppercase}table{width:100%;border-collapse:collapse;font-size:12.5px}td,th{text-align:left;padding:5px 6px;border-bottom:1px solid #eee}th{color:#666;font-size:11px;text-transform:uppercase}svg{break-inside:avoid}@media print{a{display:none}}';
  const rangeCard=(t,r)=>`<div class="c"><span>${t}</span><b>${fmt(r.avg)}</b> <u>kcal/day</u><br><span style="text-transform:none;font-weight:600;margin-top:5px">avg over ${r.d} logged day${r.d===1?'':'s'}</span></div>`;
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>KinnFit report — ${name}</title><style>${css}</style></head><body>
    <h1>KinnFit — ${name}</h1><p class="sub">Generated ${new Date().toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})} · ${p.height||'–'} cm · ${r1(S.weights[today()]||p.weight||0)} kg</p>
    <h2>Calories — daily average</h2><div class="cards">${rangeCard('This week',wk)}${rangeCard('This month',mo)}${rangeCard('This year',yr)}</div>
    <h3>Calories per day — last 30 days</h3>${reportChart(calPts,'#5759F5',[T.kLo,T.kHi])}
    ${wPts.length>=2?`<h3>Body weight</h3>${reportChart(wPts,'#12916B')}`:''}
    <h2>Gym summary</h2><div class="cards"><div class="c"><span>Sessions</span><b>${fmt(sess.length)}</b></div><div class="c"><span>Total sets</span><b>${fmt(totalSets)}</b></div><div class="c"><span>Volume lifted</span><b>${fmt(totalVol)}</b> <u>kg</u></div></div>
    ${volPts.length>=2?`<h3>Volume per session — last ${volPts.length}</h3>${reportChart(volPts,'#FF6A3D')}`:''}
    <h2>Exercises</h2><table><tr><th>Exercise</th><th>Group</th><th>Sets</th><th>Top weight</th></tr>${exRows||'<tr><td colspan=4>No gym sets logged yet.</td></tr>'}</table>
    <p class="sub" style="margin-top:24px">Daily averages shown (not totals). Use your browser’s “Save as PDF” in the print dialog.</p>
    </body></html>`;
  const w=window.open('','_blank');
  if(!w){toast('Allow pop-ups for KinnFit to open the report.');return;}
  w.document.write(html); w.document.close(); w.focus(); setTimeout(()=>{try{w.print();}catch(e){}},500);
}
function vGym(){
  const sess=S.sessions.find(s=>s.date===today());
  const list=view.workout?view.workout.ex.map(exOf).filter(Boolean):myGym();
  const todayList=sess&&sess.sets.length?[...new Set(sess.sets.map(x=>x.ex))].map(id=>{const ex=exOf(id);return ex?esc(ex.name)+' '+sess.sets.filter(x=>x.ex===id).length+'\u00d7':'';}).filter(Boolean):[];
  return trackHead()+
  (todayList.length?`<div class="banner" style="background:var(--lime);color:#16161D">Today: ${todayList.join(' \u00b7 ')}</div>`:'')+
  workoutCard()+
  (list.length?'':`<div class="card"><span class="small-note">Your list is empty. Add the exercises you do from ${EXERCISES.length}+ in the library.</span></div>`)+
  list.map(ex=>gymCard(ex,sess)).join('')+
  `<button class="cta ghost" data-act="sheet" data-sheet="addex" style="justify-content:center">+ Add an exercise</button>`+
  `<div class="row" style="gap:8px"><button class="cta ghost small" data-act="openwarmup" style="flex:1;justify-content:center">${gi('yoga')} Warm-up & cool-down</button><button class="cta ghost small" data-act="opentimer" style="flex:1;justify-content:center">${gi('timer')} Timer</button></div>`+
  `<button class="cta ghost" data-act="dlreport" style="justify-content:center">${gi('chart')} Download report (PDF)</button><span class="small-note" style="text-align:center">Your full gym log plus weekly, monthly and yearly calories — opens a printable page you can save as PDF.</span>`;
}
// Anatomical body map: a human silhouette with the target muscle group highlighted.
function muscleMap(group){
  const back=group==='Back', ON=c=>group==='Full body'||c===group, cls=c=>'m'+(ON(c)?' on':'');
  const sil='M22 3 a5.2 5.2 0 0 1 0 10.4 a5.2 5.2 0 0 1 0 -10.4 M16.5 13.5 q5.5 2 11 0 l3 3 l3.5 15 l-3 1 l-3-11 q.4 6 .3 11 l1 13 l-1.5 15 l-3.8 0 l-1.2-14 l-.8-9 h-1.6 l-.8 9 l-1.2 14 l-3.8 0 l-1.5-15 l1-13 q-.1-5 .3-11 l-3 11 l-3-1 l3.5-15 z';
  const front='<path class="'+cls('Shoulders')+'" d="M15.5 16.5 q-3 .3 -4.3 3 q-.6 1.4 2 1.8 q2.2 .3 3.4-1.4 z"/><path class="'+cls('Shoulders')+'" d="M28.5 16.5 q3 .3 4.3 3 q.6 1.4-2 1.8 q-2.2 .3-3.4-1.4 z"/>'+
    '<path class="'+cls('Chest')+'" d="M21.4 17.5 q-4.8-.6-6.2 2.1 q-.7 3.2 .6 5.4 q3.3 1.6 5.6-.4 z"/><path class="'+cls('Chest')+'" d="M22.6 17.5 q4.8-.6 6.2 2.1 q.7 3.2-.6 5.4 q-3.3 1.6-5.6-.4 z"/>'+
    '<path class="'+cls('Arms')+'" d="M12.4 19.5 q-2.3 .6-3 3 l-2 8.5 l2.3 .7 l2.3-9 q.4-2 1.2-3 z"/><path class="'+cls('Arms')+'" d="M31.6 19.5 q2.3 .6 3 3 l2 8.5 l-2.3 .7 l-2.3-9 q-.4-2-1.2-3 z"/>'+
    '<path class="'+cls('Core')+'" d="M18.6 26.5 h6.8 l-.5 12.5 q-2.9 1.4-5.8 0 z"/>'+
    '<path class="'+cls('Legs')+'" d="M16.2 41 q2.9 1.2 5.3 .2 l-.3 16 l-4 .2 z"/><path class="'+cls('Legs')+'" d="M27.8 41 q-2.9 1.2-5.3 .2 l.3 16 l4 .2 z"/>';
  const bk='<path class="m on" d="M15.5 16.5 q6.5 2.5 13 0 l-1 3.5 q-5.5 2-11 0 z"/><path class="m on" d="M16.5 20.5 q5.5 2 11 0 l-2.5 13 q-3 1.4-6 0 z"/>';
  const grid=(group==='Core'||group==='Full body')?'<g class="mgrid"><path d="M21.6 27 v11.5 M19 30.5 h5.6 M19 34 h5.6"/></g>':'';
  return '<svg class="musclemap" viewBox="0 0 44 78" aria-label="'+esc(group)+' muscle group" role="img"><path class="mbase" d="'+sil+'"/>'+(back?bk:front)+grid+'</svg>';
}
const CHEV_D='<svg class="gymchev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
function gymCard(ex,sess){
  const open=view.exOpen===ex.id, unit=ex.unit==='sec'?'sec':'reps';
  const todaySets=sess?sess.sets.filter(x=>x.ex===ex.id):[];
  const h=exHistory(ex.id), lastH=h.length?h[h.length-1]:null, bw=lastH?lastH.bw:(ex.kind==='bw'||ex.unit==='sec');
  const lastLine=lastH?('Last: '+lastH.sets.map(x=>setText(ex,x)).join(', ')):'No sets yet';
  const head=`<button data-act="exopen" data-ex="${esc(ex.id)}" class="gymhead${open?' o':''}" aria-expanded="${open}">`+
      muscleMap(ex.group)+
      `<span class="gyminfo"><span class="gymname">${esc(ex.name)}</span><span class="gymsub">${esc(ex.group)} \u00b7 ${EQUIP[ex.kind]||''}</span>`+
      (todaySets.length?`<span class="gymtoday">Today: ${todaySets.length} set${todaySets.length>1?'s':''}</span>`:`<span class="gymlast">${esc(lastLine)}</span>`)+
      `</span>${CHEV_D}</button>`;
  if(!open) return `<section class="card gymcard">${head}</section>`;
  const n=nextFor(ex);
  const gw=view.gW!=null?view.gW:(n?n.w:(ex.unit==='sec'?0:startW(ex)));
  const gr=view.gR!=null?view.gR:(n?n.r:ex.lo);
  const wtxt=gw?gw+' kg':(ex.kind==='bw'||ex.unit==='sec'?'Bodyweight':'0 kg');
  const best=h.length?Math.max(0,...h.filter(x=>x.bw===bw).map(x=>x.best)):0;
  const rr=repRecords(h);
  const body=`
    <div class="logrow">
      <div class="field"><span class="flab">Weight (kg)</span><div class="stepper lg"><button data-act="w" data-d="-1" aria-label="Less weight">\u2212</button><input id="gw" class="stepnum" size="2" inputmode="decimal" value="${gw||0}" aria-label="Weight in kg"><button data-act="w" data-d="1" aria-label="More weight">+</button></div></div>
      <div class="field"><span class="flab">${unit==='sec'?'Seconds':'Reps'}</span><div class="stepper lg"><button data-act="r" data-d="-1" aria-label="Fewer ${unit}">\u2212</button><input id="gr" class="stepnum" size="2" inputmode="numeric" value="${gr}" aria-label="${unit}"><button data-act="r" data-d="1" aria-label="More ${unit}">+</button></div></div>
    </div>
    <span class="suggest">${n?'Suggested: '+esc(n.text):'Aim for '+ex.lo+'\u2013'+ex.hi+' '+unit}</span>
    <button class="cta" data-act="logset" data-ex="${esc(ex.id)}">Log set</button>
    ${todaySets.length?`<div class="chips todaychips"><span class="small-note" style="align-self:center;font-weight:700">Today</span>${todaySets.map(x=>`<span class="chip setchip">${esc(setText(ex,x))}<button class="setx" data-act="rmset" data-i="${sess.sets.indexOf(x)}" aria-label="Remove set">\u00d7</button></span>`).join('')}</div>`:''}
    <details class="statsdrawer">
      <summary>Progress & history${CHEV_D}</summary>
      <div class="statsbody">
        ${best?`<div class="row between"><span class="small-note">${bw?(unit==='sec'?'Longest hold':'Most reps'):'Best (estimated 1-rep max)'}</span><b class="num" style="font-size:16px">${bw?best+(unit==='sec'?' s':''):Math.round(best)+' kg'}</b></div>`:''}
        ${chart(h.filter(x=>x.bw===bw).slice(-10),bw,unit)}
        ${!bw&&rr?`<span class="small-note">Rep record: ${rr.r} reps \u00d7 ${rr.w} kg</span>`:''}
        ${plateau(ex)?`<div class="tip" style="margin:0">Hasn\u2019t improved in 3 weeks \u2014 try 4 sets of 5\u20136 with a little more weight, and check your sleep and protein.</div>`:''}
        <button class="linkbtn" style="align-self:flex-start" data-act="unpin" data-ex="${esc(ex.id)}">Remove from my list</button>
      </div>
    </details>`;
  return `<section class="card gymcard o" style="gap:12px">${head}${body}</section>`;
}

// Rep records: the most reps you've done at any weight (sets above 12 reps).
function repRecords(h){let best=null;h.forEach(x=>x.sets.forEach(y=>{if(y.r>12&&y.w&&(!best||y.r>best.r||(y.r===best.r&&y.w>best.w)))best={r:y.r,w:y.w};}));return best;}
function chart(h,isBw,unit){
  if(h.length<2) return '<span class="small-note">Log two sessions to see a trend.</span>';
  const W=320,H=120,pad=26,vals=h.map(x=>x.best),lo=Math.floor(Math.min(...vals)-2),hi=Math.ceil(Math.max(...vals)+2);
  const x=i=>pad+6+(h.length<2?0:(i/(h.length-1))*(W-pad-14));
  const y=v=>H-18-(v-lo)/(hi-lo)*(H-30);
  const pts=h.map((d,i)=>[x(i),y(d.best)]);
  const line=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
  const area=line+' L'+pts[pts.length-1][0].toFixed(1)+','+(H-18)+' L'+pts[0][0].toFixed(1)+','+(H-18)+' Z';
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${isBw?(unit==='sec'?'Longest hold':'Most reps'):'Estimated 1-rep max'} per session, from ${Math.round(vals[0])} to ${Math.round(vals[vals.length-1])}">
    <defs><linearGradient id="gymg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--indigo)" stop-opacity=".26"/><stop offset="1" stop-color="var(--indigo)" stop-opacity="0"/></linearGradient></defs>
    <line x1="${pad}" x2="${W}" y1="${y(hi-1)}" y2="${y(hi-1)}" stroke="var(--line)"/><line x1="${pad}" x2="${W}" y1="${y(lo+1)}" y2="${y(lo+1)}" stroke="var(--line)"/>
    <text x="0" y="${y(hi-1)+3}">${hi-1}</text><text x="0" y="${y(lo+1)+3}">${lo+1}</text>
    <path d="${area}" fill="url(#gymg)"/>
    <path d="${line}" fill="none" stroke="var(--indigo)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    ${pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i===pts.length-1?3.8:2.6}" fill="${i===pts.length-1?'var(--indigo)':'var(--card)'}" stroke="var(--indigo)" stroke-width="1.8"/>`).join('')}
    <text x="${pad+3}" y="${H-4}">${short(h[0].date)}</text><text x="${W}" y="${H-4}" text-anchor="end">${short(h[h.length-1].date)}</text></svg>`;
}
function friendRowHTML(x){const st=statusOf(x.p),fav=(S.favFriends||[]).includes(x.id);return `<button class="item fritem" data-act="friend" data-uid="${esc(x.id)}" style="text-align:left;width:100%">${av(x.id,x.p.name,38,st.on)}<div class="grow" style="min-width:0"><div class="name">${esc(x.p.name)}${fav?' <span aria-label="Favourite" style="color:#E0A82E">'+gi('star',1)+'</span>':''}</div><div class="meta" style="color:${st.on?'var(--good)':'var(--muted)'}">${st.text}${liveStreak(x.p)>1?' · 🔥 '+liveStreak(x.p):''}</div></div><span class="frmin"><b class="num">${fmt(liveWeekMin(x.p))}</b><span>min this week</span><span class="bar" style="height:4px;width:64px"><span style="width:${Math.min(100,liveWeekMin(x.p)/150*100)}%;background:var(--indigo)"></span></span></span></button>`;}
// Crew = the social half of Club: your friends, their activity, who's missing, and add-by-username.
function crewInner(){
  const q=(view.frSearch||'').trim().toLowerCase();
  const allfr=friendRows(), act=allfr.filter(x=>statusOf(x.p).on).length;
  const fr=q?allfr.filter(x=>String((x.p&&x.p.name)||'').toLowerCase().includes(q)):allfr;
  const shown=(view.frAll||q)?fr:fr.slice(0,8);
  return `<section class="card addbyuser" aria-label="Add a friend"><div class="row between"><b style="font-size:15px">Add a friend</b>${S.username?`<span class="small-note">You’re <b class="num">@${esc(S.username)}</b></span>`:''}</div>
    <form id="f-adduser" class="adduserrow"><span class="atpre" aria-hidden="true">@</span><label class="sr" for="addname">Friend’s username</label><input class="binput" id="addname" placeholder="their username" autocapitalize="off" autocomplete="off" autocorrect="off" maxlength="20" value="${esc(view.addName||'')}"><button class="cta small accent" type="submit">Add</button></form>
    <span class="small-note">Ask a friend for their username and add them here. Share yours so they can add you back.</span></section>
  ${social.reqIn.length?`<section class="card"><h2 style="font-size:17px">Friend requests</h2><div class="list">${social.reqIn.map(r=>`<div class="item reqitem">${av(r.from,r.fromName,38)}<div class="grow"><div class="name">${esc(r.fromName)}</div><div class="meta">Wants to be friends${(social.pubs[r.from]&&social.pubs[r.from].username)?' · @'+esc(social.pubs[r.from].username):''}</div><div class="meta" style="font-size:11.5px">Not sure it’s them? Check their username first.</div></div><div class="reqbtns"><button class="chip" data-act="decline" data-uid="${esc(r.from)}">Decline</button><button class="chip" aria-pressed="true" data-act="accept" data-uid="${esc(r.from)}">Accept</button></div></div>`).join('')}</div></section>`:''}
  ${missingCard(friendRows())}
  <div class="searchbar2"><span class="si" aria-hidden="true">${SRCH_SVG}</span><input class="binput" id="frsearch" placeholder="Search your crew by name" value="${esc(view.frSearch||'')}" autocomplete="off" autocapitalize="off"></div>
  <section class="card" aria-label="Your crew"><div class="row between"><h2 style="font-size:17px">Your crew <span class="small-note num">${allfr.length||''}</span></h2>${act?`<span class="pill lime">${act} moved today</span>`:''}</div>
    ${fr.length?`<div class="list">${shown.map(friendRowHTML).join('')}</div>${!q&&fr.length>8?`<button class="linkbtn" data-act="frall" style="align-self:flex-start">${view.frAll?'Show fewer':'Show all '+fr.length}</button>`:''}`
      :`<span class="small-note">${q?'No one in your crew matches that search.':'No crew yet. Add someone by their @username above, and share yours so they can add you.'}</span>`}
  </section>
  ${social.reqOut.filter(r=>!social.friends.includes(r.to)).length?`<section class="card" aria-label="Pending invites"><h2 style="font-size:15px">Waiting for them to accept</h2><div class="list">${social.reqOut.filter(r=>!social.friends.includes(r.to)).map(r=>`<div class="item">${av(r.to,r.toName||'?',34)}<div class="grow"><div class="name">${esc(r.toName||'A friend')}</div><div class="meta">Request sent</div></div><button class="chip" data-act="cancelreq" data-uid="${esc(r.to)}">Cancel</button></div>`).join('')}</div></section>`:''}
  ${areaCard()}`;
}
// Kept for any deep link that still lands on the old "friends" tab — normTab routes it into Club → Crew.
function vFriends(){ view.tab='people'; view.clubSeg='crew'; return vClub(); }
function vChats(){
  const list=social.chats.filter(c=>!isHiddenChat(c));
  return `<div class="row between" style="align-items:center;margin-bottom:2px"><span class="small-note" style="margin:0">Message a friend or start a group</span><button class="newchatbtn" data-act="sheet" data-sheet="newchat" aria-label="New message — pick a friend">+</button></div>
  <section class="card">${list.length?`<div class="list">${list.map(c=>{
    const seen=readAt(c.id), unread=c.lastAt&&c.lastBy&&c.lastBy!==U.uid&&c.lastAt>seen;
    const who=c.lastBy===U.uid?'You: ':(c.type==='group'&&c.lastBy?(c.members.includes(c.lastBy)?memberName(c,c.lastBy):'Former member')+': ':'');
    const t=chatTitle(c), avId=c.type==='group'?c.id:otherOf(c);
    return `<button class="item" data-act="openchat" data-id="${esc(c.id)}" style="text-align:left;width:100%">${c.type==='group'?`<span class="av grp" style="width:42px;height:42px;background:${colorFor(c.id)}">${esc(t[0].toUpperCase())}</span>`:av(avId,t,42)}<div class="grow"><div class="name" style="${unread?'font-weight:800':''}">${esc(t)}${c.type==='group'?` <span class="meta">· ${c.members.length}</span>`:''}</div><div class="meta" style="${unread?'color:var(--ink);font-weight:800':''};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${c.lastText?esc(who+c.lastText):'No messages yet'}</div></div><span class="small-note" style="text-align:right;${unread?'color:var(--accent)':''}">${timeLabel(c.lastAt)}${unread?'<br><span class="dot new" aria-label="Unread"></span>':''}</span></button>`;}).join('')}</div>`
    :`<span class="small-note">No chats yet. Open a friend to message them, or start a group.</span>`}</section>
  <p class="small-note">Chats are only between friends and the groups you’re in. Tap any message to report it.</p>`;
}
function bmiCard(){
  const p=S.profile||{}, w=S.weights[today()]||p.weight, h=(p.height||0)/100;
  if(!w||!h) return '';
  const bmi=w/(h*h), b=r1(bmi);
  const cat=bmi<18.5?['Underweight','var(--warn)']:bmi<25?['Healthy','var(--good)']:bmi<30?['Overweight','var(--warn)']:['Obese','var(--coral)'];
  const loW=r1(18.5*h*h), hiW=r1(24.9*h*h);
  const pos=Math.max(2,Math.min(98,(bmi-15)/(35-15)*100));
  return `<section class="card" aria-label="Your BMI"><div class="row between"><h2 style="font-size:17px">BMI</h2><span class="pill" style="background:${cat[1]};color:#fff">${cat[0]}</span></div>
    <div class="row" style="align-items:baseline;gap:8px"><span class="num" style="font-size:40px;font-weight:800;letter-spacing:-.045em;line-height:1">${b}</span><span class="small-note">kg/m² · ${w} kg at ${p.height} cm</span></div>
    <div class="bmibar"><span class="bmimark" style="left:${pos}%"></span></div>
    <div class="row between" style="font-size:11px;color:var(--faint);font-weight:700;margin-top:-4px"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>35</span></div>
    <span class="small-note">A healthy weight for your height is about <b>${loW}–${hiW} kg</b>. BMI is a rough guide and doesn’t account for muscle or build — judge it alongside how you feel and your measurements.</span></section>`;
}
const GEAR_SVG='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/></svg>';
// Profile = your achievements only. Everything else lives behind the gear (Settings).
function vMe(){
  const p=S.profile, wins=(S.wins||[]).slice().reverse();
  return `<div class="top"><h1 class="ptitle">Profile</h1><span class="topr"><button class="bell" data-act="sheet" data-sheet="settings" aria-label="Settings">${GEAR_SVG}</button></span></div>
  <section class="card idcard profhead" aria-label="Your profile">
    <div class="idtop"><button data-act="sheet" data-sheet="avatar" aria-label="Change your photo" class="avbtn">${av(U.uid,myName(),72)}<span class="avedit" aria-hidden="true">✎</span></button>
      <div class="idwho"><h2 class="idname">${esc(p.name||'You')}</h2><span class="idhandle num">@${esc(S.username||'…')}</span>
        <span class="pillrow">${S.private?`<span class="pill lock">${ICON.lock} Private</span>`:`<span class="pill pub">Public</span>`}${wins.length?`<span class="pill">${wins.length} win${wins.length>1?'s':''}</span>`:''}</span></div></div>
    <div class="row" style="gap:8px"><button class="cta small ghost" data-act="sheet" data-sheet="profile" style="flex:1;justify-content:center">Edit profile</button><button class="cta small ghost" data-act="shareuser" style="flex:1;justify-content:center">Share @${esc(S.username||'me')}</button></div>
  </section>
  <div class="row between" style="margin:6px 4px 0"><h2 class="sechead" style="margin:0">Achievements</h2><button class="chip" data-act="sheet" data-sheet="achieve">+ Add</button></div>
  ${wins.length?`<div class="achgrid">${wins.map(achReelCard).join('')}</div><p class="small-note" style="text-align:center">${S.private?'Only your crew can see these while your profile is private.':'Your crew — and anyone, while your profile is public — can see these.'} They stay here until you delete them.</p>`
    :`<section class="card emptyach"><span class="emptyachic" aria-hidden="true">${gi('trophy')}</span><b>Your achievements live here</b><span class="small-note">Share a win with a photo — a bench PR, a first 5k — and it stays on your profile until you delete it.</span><button class="cta accent" data-act="sheet" data-sheet="achieve" style="justify-content:center;max-width:220px">Add your first</button></section>`}`;
}
// A reel-ratio (9:16) achievement card: your photo if there is one, otherwise a tinted card.
function achReelCard(w){
  const sm=winSummary(w), ev=(social.myEv||{})['win-'+w.id], photo=ev&&typeof ev.photo==='string'&&ev.photo.slice(0,11)==='data:image/'?ev.photo:null;
  const stat=sm.stat||'';
  return `<figure class="achcard${photo?' haspic':''}"${photo?` style="background-image:url('${photo}')"`:` style="background:${WIN_BG[w.type]||'#FFC6B4'}"`}>
    ${photo?'<span class="achscrim" aria-hidden="true"></span>':`<span class="achemoji" aria-hidden="true">${winIcon(w.type)}</span>`}
    <figcaption class="achcap"><span class="achtitle">${esc(sm.title)}</span>${stat?`<span class="achstat num">${esc(stat)}</span>`:''}<span class="achdate">🏆 ${esc(short(w.date))}</span></figcaption>
    <span class="achtools"><button class="achtool" data-act="achedit" data-id="${esc(w.id)}" aria-label="Edit achievement">✎</button><button class="achtool" data-act="windel" data-id="${esc(w.id)}" aria-label="Delete achievement">🗑</button></span>
  </figure>`;
}
// ---- blocks moved behind the Settings gear ----
function planHowBlock(){
  const T=targets(), p=S.profile, rb=T.rb, goalName=GOALS.find(g=>g[0]===p.goal)[1], paces=PACES[p.goal]||[];
  return `<section class="card plancard" aria-label="Your daily plan">
    <div class="row between"><h2 style="font-size:17px">Your plan</h2><span class="pill">${esc(goalName)}</span></div>
    <div class="planbig"><span class="label">Daily target</span><span class="num">${fmt(T.kLo)}–${fmt(T.kHi)} <small>kcal</small></span></div>
    <div class="planrows">
      <div><span>Protein</span><b class="num">${T.p} g a day</b></div>
      ${p.goal!=='keep'?`<div><span>Expected pace</span><b class="num">${p.goal==='lose'?'−':'+'}${r1(T.kgWeek)} kg a week</b></div>`:`<div><span>Goal</span><b>Stay around ${r1(p.weight)} kg</b></div>`}
      ${T.eta?`<div><span>Goal date (${r1(p.targetWeight)} kg)</span><b class="num">${T.eta.date.getDate()} ${MON[T.eta.date.getMonth()]} ${T.eta.date.getFullYear()}</b></div>`:(p.goal!=='keep'&&!p.targetWeight?`<div><span>Target weight</span><button class="linkbtn" data-act="sheet" data-sheet="profile">Set one</button></div>`:'')}
    </div>
    ${T.under?`<div class="tip">Your weight is already at the low end of healthy for your height, so ${APP} won’t set a calorie deficit. Your plan is set to stay where you are. If food or weight feels stressful, talking to a doctor or someone you trust really helps.</div>`:''}
    ${T.floorBlocks&&!T.under?`<div class="tip">At your size, the safe minimum (${fmt(T.floor)} kcal) is about what you burn, so eating less isn’t a safe way to change your weight. Focus on activity and protein, or choose “Stay where I am”.</div>`:''}
    ${paces.length&&!T.under?`<div class="chips" role="group" aria-label="Pace">${paces.map(x=>`<button class="chip" data-act="pace" data-v="${x[0]}" aria-pressed="${T.pace&&T.pace[0]===x[0]}">${x[1]}</button>`).join('')}</div>`:''}
  </section>
  <details class="card howcard"><summary><h2 style="font-size:17px;display:inline">How this is calculated</h2></summary>
    <div class="list">
      <div class="item"><div class="grow"><div class="name">What you burn (maintenance)</div><div class="meta">${rb?'From '+rb.days+' days of your food and weight logs':'Estimated until you have 2 weeks of food and weight logs'}</div></div><span class="num" style="font-weight:800">${fmt(r10(T.maint))}</span></div>
      ${p.goal!=='keep'?`<div class="item"><div class="grow"><div class="name">Your ${p.goal==='lose'?'deficit':'surplus'}</div><div class="meta">About ${fmt(Math.abs(r10(T.diff))*7)} kcal a week</div></div><span class="num" style="font-weight:800">${fmt(Math.abs(r10(T.maint-T.kHi)))}–${fmt(Math.abs(r10(T.maint-T.kLo)))}</span></div>`:''}
      <div class="item"><div class="grow"><div class="name">Resting burn (Mifflin–St Jeor)</div><div class="meta">10 × weight + 6.25 × height − 5 × age ${p.sex==='f'?'− 161':'+ 5'}</div></div><span class="num" style="font-weight:800">${fmt(T.bmr)}</span></div>
      <div class="item"><div class="grow"><div class="name">× activity (${esc(ACTIVITY[p.activity][0].toLowerCase())})</div><div class="meta">× ${ACTIVITY[p.activity][1]}</div></div><span class="num" style="font-weight:800">${fmt(T.formula)}</span></div>
      ${rb?`<div class="item"><div class="grow"><div class="name">Real burn from your logs</div><div class="meta">Average intake ${fmt(rb.intake)} kcal, weight ${rb.slope<0?'down':'up'} ${r1(Math.abs(rb.slope*7))} kg a week; 1 kg ≈ 7,700 kcal</div></div><span class="num" style="font-weight:800">${fmt(rb.burn)}</span></div>`:''}
      ${p.goal!=='keep'?`<div class="item"><div class="grow"><div class="name">${T.pace[1]} pace</div><div class="meta">${p.goal==='lose'?'Minus':'Plus'} ${T.pace[2]}–${T.pace[3]} kcal a day. 1 kg of body weight ≈ 7,700 kcal.${p.goal==='lose'?' Never more than 25% below what you burn, and never below '+fmt(T.floor)+' kcal.':''}</div></div></div>`:''}
      <div class="item"><div class="grow"><div class="name">Protein</div><div class="meta">${p.goal==='keep'?'1.4–1.8':'1.6–2.2'} g per kg${T.pw!==p.weight?' of a healthy reference weight ('+r1(T.pw)+' kg)':' of body weight'}</div></div><span class="num" style="font-weight:800">${T.p} g</span></div>
    </div>
    ${T.capped?`<span class="small-note">KinnFit caps your deficit at 25% below what you burn, and never below ${fmt(T.floor)} kcal. Losing faster isn’t recommended without a doctor.</span>`:''}
    <span class="small-note">Weight goes up and down day to day; judge by the weekly average. These are estimates, not medical advice. Talk to a doctor before big changes, especially with a health condition.</span>
  </details>`;
}
// Settings sheet: a list of headers; tapping one opens just that section.
function settingsSheet(s){
  const sec=s.sec||'';
  if(!sec){
    const rows=[['plan','Plan & targets','Your daily calories and protein'],['body','Body & BMI','Height, weight, BMI'],['privacy','Privacy','Who can see your profile'],['sharing','Sharing & nudges','Feed, birthday, nudges'],['notif','Notifications',''],['appearance','Appearance','Light or dark'],['people','Blocked & area',''],['data','Account & data','Export, log out, delete']];
    return `<h2>Settings</h2>
      <div class="setlist">${rows.map(r=>`<button class="setrow" data-act="setopen" data-sec="${r[0]}"><span class="grow" style="text-align:left"><b>${r[1]}</b>${r[2]?`<small>${r[2]}</small>`:''}</span><span class="setchev" aria-hidden="true">${ICON.arrow}</span></button>`).join('')}
      ${isAdminUser()?`<button class="setrow" data-act="tab" data-tab="admin"><span class="grow" style="text-align:left"><b>Owner dashboard</b><small>Members, feedback, safety</small></span><span class="setchev" aria-hidden="true">${ICON.arrow}</span></button>`:''}
      <button class="setrow" data-act="sheet" data-sheet="feedback"><span class="grow" style="text-align:left"><b>Send feedback</b><small>Ideas, bugs, stats you want</small></span><span class="setchev" aria-hidden="true">${ICON.arrow}</span></button></div>
      <span class="small-note" style="text-align:center;display:block">${legalLinks()} · v${VERSION}</span>`;
  }
  const H=t=>`<div class="sethead"><button class="iconbtn" data-act="setback" aria-label="All settings">${ICON.back}</button><h2 style="margin:0">${t}</h2></div>`;
  if(sec==='plan') return H('Plan & targets')+planHowBlock();
  if(sec==='body') return H('Body & BMI')+(bmiCard()||'<span class="small-note">Log your height and weight in Edit profile to see your BMI.</span>')+`<button class="cta ghost" data-act="sheet" data-sheet="profile" style="justify-content:center">Edit height &amp; weight</button>`;
  if(sec==='privacy') return H('Privacy')+`<section class="card" aria-label="Privacy">
      <div class="row between"><span class="setlab">Private account<small>When on, only your crew can see your achievements and posts. When off, anyone on KinnFit can.</small></span><button class="switch" role="switch" aria-checked="${S.private===true}" data-act="privacy" aria-label="Private account"><span></span></button></div>
      <span class="small-note">Your food, weight and daily logs are always private — only you (and a partner you link) ever see those numbers. This only controls your <b>achievements and posts</b>.</span></section>`;
  if(sec==='sharing') return H('Sharing & nudges')+`<section class="card setcard" aria-label="Sharing">
      <div class="row between"><span class="setlab">Share workouts with your crew</span><button class="switch" role="switch" aria-checked="${S.shareFeed!==false}" data-act="sharefeed" aria-label="Share workouts"><span></span></button></div>
      <div class="row between"><span class="setlab">Show my birthday<small>Day and month only, never the year</small></span><button class="switch" role="switch" aria-checked="${S.shareBday===true}" data-act="sharebday" aria-label="Show my birthday"><span></span></button></div>
      <div class="row between"><span class="setlab">Let my crew nudge me<small>A “let’s move” nudge when you’ve been quiet</small></span><button class="switch" role="switch" aria-checked="${S.noNudge!==true}" data-act="nonudge" aria-label="Let friends nudge me"><span></span></button></div></section>`;
  if(sec==='notif') return H('Notifications')+`<section class="card setcard">${pushRow()}</section>`;
  if(sec==='appearance') return H('Appearance')+`<section class="card setcard"><div class="row between"><span class="setlab">Theme</span><div class="seg" style="grid-template-columns:repeat(3,auto)" role="tablist" aria-label="Appearance">${['auto','light','dark'].map(t=>`<button role="tab" aria-selected="${S.theme===t}" data-act="theme" data-theme-v="${t}">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</div></div>${isStandalone()?'':`<div class="row between"><span class="setlab">Add to home screen</span><button class="chip" data-act="sheet" data-sheet="install">Show me</button></div>`}</section>`;
  if(sec==='people') return H('Blocked & area')+`<section class="card setcard">
      <div class="row between"><span class="setlab">Blocked people</span><button class="chip" data-act="sheet" data-sheet="blocked">${(S.blocked||[]).length?'See '+S.blocked.length:'None'}</button></div>
      <div class="row between"><span class="setlab">Your area<small>${S.homeArea?esc(S.homeArea):'Not set'}</small></span><button class="chip" data-act="sheet" data-sheet="homearea">${S.homeArea?'Change':'Pick'}</button></div></section>`;
  if(sec==='data') return H('Account & data')+`<section class="card" aria-label="Account and data">
      <span class="small-note">Your logs sync to your account, so they’re safe if you change phones. You’re signed in as ${U.email?esc(U.email):'your account'}.</span>
      <div class="row" style="flex-wrap:wrap;gap:8px"><button class="chip" data-act="export">Download my data</button><button class="chip" data-act="signout">Log out</button><button class="chip danger" data-act="sheet" data-sheet="delete">Delete account</button></div></section>`;
  return H('Settings');
}
// ---------------- progress charts ----------------
function setVol(x){return (x.w||0)*(x.r||0);}
function seriesFor(kind,n){
  const out=[];
  for(let i=n-1;i>=0;i--){const k=addDays(today(),-i),s=S.sessions.find(x=>x.date===k&&x.sets.length);let v;
    if(kind==='activity') v=(s?s.sets.length*3:0)+S.acts.filter(a=>a.date===k).reduce((a,x)=>a+(x.min||0),0);
    else if(kind==='gym') v=s?Math.round(s.sets.reduce((a,x)=>a+setVol(x),0)):0;
    else if(kind==='sets') v=s?s.sets.length:0;
    else v=(S.food[k]&&S.food[k].length)?Math.round(dayTotals(k).kcal):null;
    out.push({k:k,v:v});}
  return out;
}
function niceMax(v){if(v<=10)return 10;const m=Math.pow(10,Math.floor(Math.log10(v)));return Math.ceil(v/m*2)/2*m;}
function shortN(v){return v>=10000?r1(v/1000)+'k':fmt(Math.round(v));}
function lineChart(pts,o){
  const W=320,H=156,L=34,R=10,T=22,B=22,vals=pts.map(p=>p.v).filter(v=>v!=null);
  if(!vals.some(v=>v>0)) return `<div class="pempty">${o.empty}</div>`;
  const hi=niceMax(Math.max.apply(null,vals.concat(o.band?[o.band[1]]:[]))), base=H-B;
  const x=i=>L+(W-L-R)*(pts.length<2?.5:i/(pts.length-1)), y=v=>T+(base-T)*(1-v/hi), cy=v=>Math.max(T,Math.min(base,v)).toFixed(1);
  const segs=[];let cur=[];pts.forEach((p,i)=>{if(p.v==null){if(cur.length)segs.push(cur);cur=[];}else cur.push([x(i),y(p.v),p]);});if(cur.length)segs.push(cur);
  const curve=s=>{let d=`M${s[0][0].toFixed(1)},${s[0][1].toFixed(1)}`;for(let i=0;i<s.length-1;i++){const p0=s[i-1]||s[i],p1=s[i],p2=s[i+1],p3=s[i+2]||p2,t=.17;d+=` C${(p1[0]+(p2[0]-p0[0])*t).toFixed(1)},${cy(p1[1]+(p2[1]-p0[1])*t)} ${(p2[0]-(p3[0]-p1[0])*t).toFixed(1)},${cy(p2[1]-(p3[1]-p1[1])*t)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;}return d;};
  const gid='pg'+o.id, col=o.color, flat=segs.flat(), last=flat.filter(p=>p[2].v>0).pop()||flat[flat.length-1];
  const lbl=shortN(last[2].v)+(o.unit?' '+o.unit:'')+(last[2].k===today()?' today':' · '+short(last[2].k)), lw=lbl.length*5.9+16, lx=Math.min(W-R-lw,Math.max(L,last[0]-lw/2)), ly=Math.max(2,last[1]-26);
  const grid=[0,hi/2,hi].map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" style="stroke:var(--line)" ${v?'stroke-dasharray="3 4"':''}/><text x="${L-6}" y="${y(v)+3}" text-anchor="end">${shortN(v)}</text>`).join('');
  const band=o.band?`<rect x="${L}" width="${W-L-R}" y="${y(o.band[1])}" height="${Math.max(2,y(o.band[0])-y(o.band[1]))}" rx="4" style="fill:var(--lime);opacity:.45"/><text x="${W-R-4}" y="${y(o.band[1])-4}" text-anchor="end">target</text>`:'';
  const mid=Math.floor((pts.length-1)/2);
  return `<svg class="pchart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(o.aria)}">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${col};stop-opacity:.38"/><stop offset="1" style="stop-color:${col};stop-opacity:0"/></linearGradient></defs>
    ${grid}${band}
    ${segs.map(s=>s.length>1?`<path d="${curve(s)} L${s[s.length-1][0].toFixed(1)},${base} L${s[0][0].toFixed(1)},${base} Z" fill="url(#${gid})"/><path d="${curve(s)}" fill="none" style="stroke:${col}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`:'').join('')}
    ${flat.filter(p=>p[2].v>0&&p!==last).map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" style="fill:var(--card);stroke:${col}" stroke-width="1.8"/>`).join('')}
    <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="6" style="fill:${col};opacity:.25"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.6" style="fill:${col}"/>
    <rect x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" width="${lw.toFixed(1)}" height="18" rx="9" style="fill:${col}"/><text class="plbl" x="${(lx+lw/2).toFixed(1)}" y="${(ly+12.5).toFixed(1)}" text-anchor="middle">${esc(lbl)}</text>
    <text x="${x(0)}" y="${H-5}">${short(pts[0].k)}</text><text x="${x(mid)}" y="${H-5}" text-anchor="middle">${short(pts[mid].k)}</text><text x="${x(pts.length-1)}" y="${H-5}" text-anchor="end">Today</text>
  </svg>`;
}
function progressCard(){
  const kind=view.progSeg||'activity', n=view.progRange||14, T=targets();
  let pts=seriesFor(kind,n), stats, opt;
  if(kind==='activity'){
    const act=pts.filter(p=>p.v>0), tot=act.reduce((a,p)=>a+p.v,0), best=act.reduce((a,p)=>Math.max(a,p.v),0);
    stats=[[act.length+'/'+n,'days moved'],[shortN(tot),'minutes'],[best?shortN(best):'–','best day (min)']];
    opt={id:'a',color:'var(--accent)',unit:'min',empty:'Log a workout or a walk to start your activity line.',aria:'Minutes active per day, last '+n+' days, total '+tot+' minutes'};
  } else if(kind==='gym'){
    const sessions=S.sessions.filter(s=>s.sets.length&&s.date>addDays(today(),-n)), sets=sessions.reduce((a,s)=>a+s.sets.length,0);
    let vol=pts.reduce((a,p)=>a+p.v,0), unit='kg';
    if(!vol&&sets){pts=seriesFor('sets',n);unit='sets';}
    stats=[[String(sessions.length),'sessions'],[String(sets),'sets'],[vol?shortN(vol):'–','kg lifted']];
    opt={id:'g',color:'var(--orange)',unit:unit,empty:'Log a gym session to see how much you lift.',aria:(unit==='kg'?'Kilograms lifted':'Sets')+' per day, last '+n+' days'};
  } else {
    const lg=pts.filter(p=>p.v!=null), avgK=lg.length?lg.reduce((a,p)=>a+p.v,0)/lg.length:0, inB=lg.filter(p=>p.v>=T.kLo&&p.v<=T.kHi).length;
    let pr=0;lg.forEach(p=>pr+=dayTotals(p.k).p);
    stats=[[avgK?fmt(r10(avgK)):'–','avg kcal'],[inB+'/'+lg.length,'days on target'],[lg.length?Math.round(pr/lg.length)+' g':'–','avg protein']];
    opt={id:'f',color:'var(--good)',unit:'kcal',band:[T.kLo,T.kHi],empty:'Log your meals to see your calories against your target range.',aria:'Calories per logged day against a target of '+T.kLo+' to '+T.kHi};
  }
  let days='',dn=0;for(let i=n-1;i>=0;i--){const k=addDays(today(),-i),mv=movedOn(k),lg=activeOn(k);if(lg)dn++;days+=`<span class="${mv?'mv':lg?'lg':''} ${i===0?'today':''}" title="${short(k)}${mv?': moved':lg?': logged':''}"></span>`;}
  return `<section class="card progcard" aria-label="Your progress charts">
    <div class="row between"><h2 style="font-size:17px">Your progress</h2><div class="seg" style="grid-template-columns:repeat(2,auto)" role="tablist" aria-label="Range">${[14,30].map(d=>`<button role="tab" aria-selected="${n===d}" data-act="progrange" data-v="${d}">${d} days</button>`).join('')}</div></div>
    <div class="seg" role="tablist" aria-label="Chart" style="grid-template-columns:repeat(3,1fr)">${[['activity','Activity'],['gym','Gym'],['food','Food']].map(s=>`<button role="tab" aria-selected="${kind===s[0]}" data-act="progseg" data-v="${s[0]}">${s[1]}</button>`).join('')}</div>
    <div class="pstats">${stats.map(s=>`<div><b class="num">${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>
    ${lineChart(pts,opt)}
    <div class="row between"><span style="font-weight:800;font-size:14px">Days you showed up</span><span class="small-note num">${dn} of ${n}</span></div>
    <div class="pdays" style="grid-template-columns:repeat(${n},minmax(0,1fr))" aria-label="${dn} active days in the last ${n}">${days}</div>
    <div class="row" style="gap:14px;flex-wrap:wrap"><span class="small-note"><span class="pkey mv"></span> Moved</span><span class="small-note"><span class="pkey lg"></span> Logged food or weight</span><span class="small-note"><span class="pkey"></span> Rest</span></div>
  </section>`;
}
function vProgress(){
  const ws=weightSeries(28), p=S.profile;
  return trackHead()+bgoalCard()+progressCard()+`
  <section class="card" aria-label="Weight">
    <div class="row between"><h2 style="font-size:17px">Weight</h2><span class="label">Last 28 days</span></div>
    ${weightChart(ws)}
    <form class="row" id="wform"><label for="wt" class="label" style="white-space:nowrap">Today (kg)</label><input id="wt" class="input" inputmode="decimal" placeholder="${S.weights[today()]||p.weight}" style="flex:1"><button class="cta small" type="submit">Save</button></form>
  </section>`+winsCard()+calendarCard()+recapCard(true);
}
function weightChart(ws){
  const pts=ws.filter(x=>x.w); if(pts.length<2) return '<span class="small-note">Log your weight on a few days to see a trend.</span>';
  const W=320,H=140,L=30,vals=pts.map(x=>x.w),lo=Math.floor(Math.min(...vals)-0.3),hi=Math.ceil(Math.max(...vals)+0.3);
  const x=i=>L+i*(W-L-6)/(ws.length-1), y=v=>H-20-(v-lo)/(hi-lo)*(H-34);
  const avgPts=ws.map((d,i)=>{const a=avg7(d.k);return a?[x(i),y(a)]:null;}).filter(Boolean);
  const last=pts[pts.length-1], lastAvg=avg7(today());
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Weight over 28 days">
    <line x1="${L}" x2="${W}" y1="${y(hi)}" y2="${y(hi)}" stroke="var(--line)"/><line x1="${L}" x2="${W}" y1="${y(lo)}" y2="${y(lo)}" stroke="var(--line)"/>
    <text x="0" y="${y(hi)+3}">${hi}</text><text x="0" y="${y(lo)+3}">${lo}</text>
    ${ws.map((d,i)=>d.w?`<circle cx="${x(i)}" cy="${y(d.w)}" r="2.6" fill="var(--faint)"/>`:'').join('')}
    <polyline points="${avgPts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--indigo)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${lastAvg?`<circle cx="${x(ws.length-1)}" cy="${y(lastAvg)}" r="4.5" fill="var(--indigo)"/>`:''}
    <text x="${L}" y="${H-4}">${short(ws[0].k)}</text><text x="${W}" y="${H-4}" text-anchor="end">Today</text></svg>
    <span class="small-note"><span style="color:var(--accent);font-weight:800">Line</span> is the 7-day average, which smooths out water and salt swings. Dots are daily weigh-ins. Latest: ${last.w} kg.</span>`;
}

// ---------------- sheets ----------------
function friendChecklist(exclude){
  const fr=social.friends.filter(id=>!exclude.includes(id)&&!S.blocked.includes(id));
  if(!fr.length) return '<span class="small-note">No friends to add yet. Add friends from the Friends tab first.</span>';
  return `<div class="list">${fr.map(id=>{const n=(social.pubs[id]||{}).name||'Friend';return `<label class="item check" style="gap:12px">${av(id,n,34)}<span class="grow name">${esc(n)}</span><input type="checkbox" name="gm" value="${esc(id)}"></label>`;}).join('')}</div>`;
}
function sheetHTML(){
  const s=view.sheet; if(!s) return '';
  let inner='', closable=s.type!=='onboard';
  if(s.type==='pick'){
    const f=foodOf(s.food), q=s.qty;
    const fav=(S.favFoods||[]).includes(f.id);
    inner=`<div class="row between"><h2>${esc(f.name)}</h2><button class="chip" data-act="favtoggle" data-food="${esc(f.id)}" aria-pressed="${fav}">${fav?gi('star',1)+' Favourite':gi('star')+' Favourite'}</button></div><span class="sub">${esc(f.serving)} · ${fmt(f.kcal)} kcal each</span>
      <div class="chips" role="group" aria-label="Meal">${SLOTS.map(x=>`<button class="chip" data-act="pslot" data-slot="${x}" aria-pressed="${s.slot===x}">${x}</button>`).join('')}</div>
      <div class="row"><span class="label" style="width:80px">Portions</span><div class="stepper"><button data-act="qty" data-d="-0.5" aria-label="Less">−</button><span class="num">${q}</span><button data-act="qty" data-d="0.5" aria-label="More">+</button></div></div>
      <div class="card" style="padding:14px"><div class="row between"><span class="label">Adds</span><span class="num" style="font-weight:800">${fmt(f.kcal*q)} kcal · ${r1(f.p*q)} g protein</span></div></div>
      <button class="cta" data-act="addfood">Add to ${s.slot.toLowerCase()} ${ICON.arrow}</button>`;
  } else if(s.type==='savetpl'){
    const tpls=S.templates||[];
    if(!s.step){
      if(view.workout){ s.name=view.workout.name||''; s.sel=(view.workout.ex||[]).slice(); s.editId=null; s.step=(s.sel.length?'ex':'name'); }
      else s.step=tpls.length?'list':'name';
    }
    if(!s.sel) s.sel=[];
    if(!s.groups) s.groups=[];
    const row=(e,on)=>`<button type="button" class="item tplitem" data-act="tpltoggle" data-ex="${esc(e.id)}"><span class="grow name" style="text-align:left">${esc(e.name)}</span><span class="meta">${esc(e.group)}</span><span class="tpltick${on?' on':''}">${on?'✓':'+'}</span></button>`;
    if(s.step==='list'){
      inner=`<h2>Workouts</h2>
      <div class="list">${tpls.length?tpls.map(t=>`<div class="item"><div class="grow" style="min-width:0"><div class="name">${esc(t.name)}</div><div class="meta">${t.ex.map(id=>(exOf(id)||{}).name).filter(Boolean).join(', ')||'No exercises yet'}</div></div><button class="chip" data-act="tpledit" data-id="${esc(t.id)}">Edit</button><button class="x" data-act="deltpl" data-id="${esc(t.id)}" aria-label="Remove ${esc(t.name)}">×</button></div>`).join(''):'<span class="small-note">No workouts yet.</span>'}</div>
      <button class="cta" data-act="tpladd">➕ Add a workout</button>`;
    } else if(s.step==='name'){
      inner=`<h2>Name your workout</h2><span class="sub">Step 1 of 3</span>
      <input class="input" id="tplname" maxlength="30" placeholder="Push day" value="${esc(s.name||'')}" autocomplete="off">
      <div class="row" style="gap:8px">${tpls.length?'<button class="cta ghost" data-act="tplstep" data-to="list" style="flex:0 0 auto;justify-content:center">Back</button>':''}<button class="cta" data-act="tplstep" data-to="groups" style="flex:1;justify-content:center">Next ${ICON.arrow}</button></div>`;
    } else if(s.step==='groups'){
      inner=`<h2>Muscle groups</h2><span class="sub">Step 2 of 3 · what does ${s.name?esc(s.name):'this workout'} train?</span>
      <div class="chips" role="group" aria-label="Muscle groups">${EX_GROUPS.map(g=>`<button class="chip" data-act="tplgroup" data-g="${esc(g)}" aria-pressed="${s.groups.includes(g)}">${g}</button>`).join('')}</div>
      <div class="row" style="gap:8px"><button class="cta ghost" data-act="tplstep" data-to="name" style="flex:1;justify-content:center">Back</button><button class="cta" data-act="tplstep" data-to="ex" style="flex:1;justify-content:center">Next ${ICON.arrow}</button></div>`;
    } else {
      const q=(s.q||'').trim().toLowerCase(), lib=EXERCISES.concat(S.customEx||[]);
      const inGroups=e=>!s.groups.length||s.groups.includes(e.group);
      const selEx=s.sel.map(exOf).filter(Boolean);
      const pool=lib.filter(e=>!s.sel.includes(e.id)&&inGroups(e)&&(!q||e.name.toLowerCase().includes(q))).slice(0,40);
      inner=`<h2>Exercises</h2><span class="sub">Step 3 of 3 · tap to add or remove${s.groups.length?' · '+s.groups.join(', '):''}</span>
      <input id="tplsearch" class="input" placeholder="Search exercises…" value="${esc(s.q||'')}" autocomplete="off">
      ${selEx.length?`<span class="label">In this workout (${selEx.length})</span><div class="list">${selEx.map(e=>row(e,true)).join('')}</div>`:''}
      <span class="label">${s.groups.length?'Add from '+s.groups.join(', '):'All exercises'}</span>
      <div class="list">${pool.length?pool.map(e=>row(e,false)).join(''):`<div class="small-note">No match.</div>`}</div>
      <button class="cta ghost small" data-act="tplnew" style="justify-content:center">➕ Create a new exercise</button>
      ${s.creating?`<div class="card" style="gap:10px"><span class="label">New exercise</span><input class="input" id="cxname" placeholder="Exercise name" maxlength="40" value="${esc((s.q||'').trim())}"><label class="label" for="cxgroup">Muscle group</label><select class="input" id="cxgroup">${EX_GROUPS.map(g=>`<option ${s.groups[0]===g?'selected':''}>${g}</option>`).join('')}</select><div class="row" style="gap:8px"><button class="cta small" data-act="tplcreate" style="flex:1;justify-content:center">Add it</button><button class="cta small ghost" data-act="tplnewcancel" style="flex:1;justify-content:center">Cancel</button></div></div>`:''}
      <p class="formmsg" id="tplerr" role="alert"></p>
      <div class="row" style="gap:8px"><button class="cta ghost" data-act="tplstep" data-to="groups" style="flex:1;justify-content:center">Back</button><button class="cta" data-act="tplsave" style="flex:1;justify-content:center">Save ${ICON.arrow}</button></div>`;
    }
  } else if(s.type==='avatar'){
    const cur=s.cur||S.avatar||{e:AV_EMOJI[0],c:AV_COLORS[0]};s.cur=cur;
    const prev=S.photo?`<span class="av" style="width:64px;height:64px;overflow:hidden;background:var(--s2)"><img class="avimg" src="${esc(S.photo)}" alt=""></span>`:`<span class="av" style="width:64px;height:64px;background:${cur.c};font-size:34px">${cur.e}</span>`;
    inner=`<div class="row">${prev}<div><h2>Your photo</h2></div></div>
      <button class="cta" data-act="avphoto">${S.photo?'Change photo':'Upload a photo'} ${ICON.arrow}</button>${S.photo?'<button class="linkbtn" data-act="avphotodel">Remove photo</button>':''}
      <div class="orline"><span>or pick an emoji</span></div>
      <div class="avgrid">${AV_EMOJI.map(e=>`<button class="avopt ${!S.photo&&cur.e===e?'on':''}" data-act="avpick" data-e="${e}" aria-label="${e}" aria-pressed="${!S.photo&&cur.e===e}">${e}</button>`).join('')}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap">${AV_COLORS.map(c=>`<button class="avcol ${!S.photo&&cur.c===c?'on':''}" data-act="avpick" data-c="${c}" style="background:${c}" aria-label="Colour" aria-pressed="${!S.photo&&cur.c===c}"></button>`).join('')}</div>
      <button class="cta ghost" data-act="avsave">Save emoji avatar</button>${S.avatar?'<button class="linkbtn" data-act="avclear">Use my initial instead</button>':''}`;
  } else if(s.type==='avcrop'){
    inner=`<h2>Position your photo</h2>
      <div class="cropwrap"><canvas id="cropcv" width="256" height="256"></canvas><div class="cropring" aria-hidden="true"></div></div>
      <label class="sr" for="cropzoom">Zoom</label><input type="range" id="cropzoom" class="cropzoom" aria-label="Zoom">
      <button class="cta" data-act="avcropsave">Use photo ${ICON.arrow}</button>
      <button class="linkbtn" data-act="avphoto">Choose a different photo</button>`;
  } else if(s.type==='pushask'){
    inner=`<div class="pushask"><span class="pushbell" aria-hidden="true">🔔</span><h2>You’re all set! Want a nudge?</h2>
      <ul class="pushlist"><li><b>Friends</b> — messages, comments, friend requests and Clubs</li><li><b>Gentle reminders</b> — breakfast, water and a walk, only when you haven’t logged them</li><li><b>Never spammy</b> — max 2 reminders a day, nothing after 10 pm. Change it any time in Settings.</li></ul>
      <button class="cta" data-act="pushyes">Turn on notifications ${ICON.arrow}</button></div>`;
  } else if(s.type==='install'){
    inner=installSheet();
  } else if(s.type==='winshare'){
    const w=(S.wins||[]).find(x=>x.id===s.id)||{}, sm=winSummary(w);
    inner=`<div class="wincard" style="background:${WIN_BG[w.type]}"><span style="font-size:15px;font-weight:800">kinnfit</span><span style="font-size:54px;line-height:1">${winIcon(w.type)}</span><span style="font-size:24px;font-weight:800;letter-spacing:-.02em">${esc(sm.title)}</span>${sm.stat?`<span class="num" style="font-size:40px;font-weight:800;letter-spacing:-.03em;line-height:1">${esc(sm.stat)}</span>`:''}${sm.sub?`<span style="font-weight:700">${esc(sm.sub)}</span>`:''}${w.note?`<span style="opacity:.75;font-weight:600">“${esc(w.note)}”</span>`:''}</div>
      <h2>Saved 🎉</h2><span class="sub">${s.posted===false?'':'Your friends will see it in their feed. '}Share the picture on Instagram, WhatsApp or anywhere.</span>
      <button class="cta" data-act="winshare" data-id="${esc(w.id)}">Share picture ${ICON.arrow}</button>`;
  } else if(s.type==='shout'){
    inner=shoutSheet(s);
  } else if(s.type==='reactors'){
    inner=reactorsSheet(s);
  } else if(s.type==='achieve'){
    inner=achieveSheet(s);
  } else if(s.type==='quick'){
    {const qc=(act,dq,bg,ic,title,sub)=>`<button class="qcard2" data-act="${act}"${dq?` data-q="${dq}"`:''} style="background:${bg}"><span class="qic2">${gi(ic)}</span><b>${title}</b><small>${sub}</small></button>`;
    inner=`<h2>What do you want to log?</h2>
      <button class="qrun" data-act="runfromquick"><span class="qrun-ic">${gi('run')}</span><span class="qrun-tx"><b>Track me</b><small>Walk, run or cycle — distance, time &amp; route</small></span><span class="qrun-arw">${ICON.arrow}</span></button>
      <div class="qgrid">
        ${qc('quickgo','food','#FFC6B4','food','Log food','What did you eat?')}
        ${qc('quickgo','gym','#DCD6FF','dumbbell','Log a gym set','Pick an exercise')}
        ${qc('quickgo','weight','#CDF56A','scale','Log weight','Today’s weigh-in')}
        ${qc('quickgo','win','#FFD98A','trophy','Share a win','Friends will see it')}
        ${qc('opentimer','','#BFE3FF','timer','Timer','For any exercise')}
        ${qc('openchallenges','','#BDEBCF','flag','Challenges','Levels 1–100')}
      </div>`;}
  } else if(s.type==='timer'){
    inner=timerSheet();
  } else if(s.type==='warmup'){
    inner=warmupSheet();
  } else if(s.type==='challenges'){
    inner=challengesSheet();
  } else if(s.type==='birthdays'){
    const fr=friendRows().filter(x=>x.p.bday);
    const todayFr=fr.filter(x=>isBday(x.p.bday));
    const soon=fr.map(x=>Object.assign({d:daysUntil(nextMd(x.p.bday))},x)).filter(x=>x.d>0&&x.d<=14).sort((a,b)=>a.d-b.d);
    const row=(x,right)=>{const nm=esc(String(x.p.name).split(' ')[0]);return `<div class="item">${av(x.id,x.p.name,40)}<div class="grow" style="min-width:0"><div class="name">${nm}</div><div class="meta">${esc(fmtMd(x.p.bday))}</div></div>${right}</div>`;};
    inner=`<h2>${gi('cake')} Birthdays</h2>`+
      (todayFr.length?`<span class="label">Today</span><div class="list">${todayFr.map(x=>{const nm=esc(String(x.p.name).split(' ')[0]);const sent=ls.get('kinn-wish-'+x.id+'-'+today());return row(x,sent?`<span class="small-note">Wished 💌</span>`:`<button class="cta small" data-act="bdaywish" data-uid="${esc(x.id)}">Wish ${nm}</button>`);}).join('')}</div>`:'')+
      (soon.length?`<span class="label" style="margin-top:4px">Coming up</span><div class="list">${soon.map(x=>row(x,`<span class="bdaypill">${x.d===1?'Tomorrow':'In '+x.d+' days'}</span>`)).join('')}</div>`:'')+
      (!todayFr.length&&!soon.length?`<span class="sub">No birthdays in the next two weeks.</span>`:'')+
      `<span class="small-note" style="margin-top:6px">Only friends who share their birthday appear here — day and month, never the year.</span>`;
  } else if(s.type==='addex'){
    const q=(s.q||'').trim().toLowerCase(), mine=S.gym||DEFAULT_GYM;
    const all=EXERCISES.concat(S.customEx||[]).filter(e=>(!s.group||e.group===s.group)&&(!q||e.name.toLowerCase().includes(q)));
    inner=`<h2>Add an exercise</h2>
      <label class="sr" for="exsearch">Search exercises</label><input class="input" id="exsearch" placeholder="Search, like curl or squat" value="${esc(s.q||'')}" autocomplete="off">
      <div class="chips" role="group" aria-label="Muscle group"><button class="chip" data-act="exgroup" data-v="" aria-pressed="${!s.group}">All</button>${EX_GROUPS.map(g=>`<button class="chip" data-act="exgroup" data-v="${g}" aria-pressed="${s.group===g}">${g}</button>`).join('')}</div>
      <div class="list" id="exresults">${all.length?all.map(e=>`<div class="item" style="gap:11px">${muscleMap(e.group)}<div class="grow"><div class="name">${esc(e.name)}</div><div class="meta">${esc(e.group)} · ${EQUIP[e.kind]||''}</div></div>${mine.includes(e.id)?'<span class="small-note">Added ✓</span>':`<button class="chip" data-act="pin" data-ex="${esc(e.id)}">Add</button>`}</div>`).join(''):`<span class="small-note">No exercise called “${esc(s.q)}”.</span>`}</div>
      <button class="cta ghost" data-act="sheet" data-sheet="customex">Can’t find it? Create your own</button>`;
  } else if(s.type==='customex'){
    inner=`<h2>Create an exercise</h2>
      <form id="exform" class="stack">
      <label class="label" for="exn">Name</label><input class="input" id="exn" maxlength="40" required value="${esc(view.exDraftName||'')}">
      <div class="grid2"><div><label class="label" for="exg">Muscle group</label><select class="input" id="exg">${EX_GROUPS.map(g=>`<option>${g}</option>`).join('')}</select></div>
      <div><label class="label" for="exk">Equipment</label><select class="input" id="exk">${Object.keys(EQUIP).map(k=>`<option value="${k}">${EQUIP[k]}</option>`).join('')}</select></div></div>
      <button class="cta" type="submit">Create and add ${ICON.arrow}</button></form>`;
  } else if(s.type==='newplan'){
    const d=new Date(Date.now()+864e5); d.setHours(6,30,0,0);
    inner=`<h2>Make a plan</h2>
      <div class="chips" role="group" aria-label="Type">${PLAN_KINDS.map(k=>`<button class="chip" data-act="plankind" data-v="${k}" aria-pressed="${s.kind===k}">${k}</button>`).join('')}</div>
      <form id="planform" class="stack"><label class="label" for="pltitle">What</label><input class="input" id="pltitle" maxlength="40" required value="${esc(s.title||'')}" placeholder="5k easy run">
      <label class="label" for="plwhen">When</label><input class="input" id="plwhen" type="datetime-local" required value="${esc(s.when||toLocalInput(d))}">
      <label class="label" for="plplace">Where</label><input class="input" id="plplace" maxlength="60" placeholder="Agara Lake main gate" value="${esc(s.place||'')}">
      <p class="formmsg" id="plerr" role="alert"></p><button class="cta" type="submit">Post plan ${ICON.arrow}</button></form>`;
  } else if(s.type==='nearby'){
    const pr=S.nearbyPrefs||{}; s.interests=s.interests||pr.interests||[]; s.dur=s.dur||'2h'; if(s.pick===undefined) s.pick=pr.pick||'';
    inner=`<h2>Show me to people nearby</h2>
      <ul class="bullets"><li>People nearby see your first name, the area name you type, your interests and roughly how far away you are.</li><li>Your exact location is never stored or shown. KinnFit saves only a rough area about 1 km across.</li><li>They can send you a friend request. Nothing else is shared unless you accept.</li><li>You can stop any time, and it switches off by itself when the time runs out.</li></ul>
      <label class="label" for="narea">Area name (optional)</label><input class="input" id="narea" maxlength="40" placeholder="Koramangala 5th Block" value="${esc(s.area!=null?s.area:(pr.area||''))}">
      <span class="label">What are you into?</span><div class="chips" role="group" aria-label="Interests">${INTERESTS.map(x=>`<button class="chip" data-act="nint" data-v="${x}" aria-pressed="${s.interests.includes(x)}">${x}</button>`).join('')}</div>
      <span class="label">Where should we look?</span>
      <div class="chips" role="group" aria-label="Location">${[['','📍 Use my location']].concat(AREAS.map(x=>[x[0],x[0]])).map(x=>`<button class="chip" data-act="npick" data-v="${esc(x[0])}" aria-pressed="${(s.pick||'')===x[0]}">${esc(x[1])}</button>`).join('')}</div>
      <span class="small-note">${s.pick?'KinnFit uses the centre of '+esc(s.pick)+'. Your phone’s location isn’t used.':'Your phone asks for permission. If it’s blocked, pick your area instead.'}</span>
      <span class="label">Show me for</span><div class="chips" role="group" aria-label="How long">${[['2h','2 hours'],['today','Today'],['off','Until I turn it off']].map(x=>`<button class="chip" data-act="ndur" data-v="${x[0]}" aria-pressed="${s.dur===x[0]}">${x[1]}</button>`).join('')}</div>
      <p class="formmsg" id="nerr" role="alert"></p>
      <button class="cta" data-act="nearbygo">Share my rough area ${ICON.arrow}</button><span class="small-note">Only a rough square about 1 km across is saved, never your exact location.</span>`;
  } else if(s.type==='nearbyopts'){
    inner=`<h2>${esc(s.name)}</h2><button class="cta ghost" data-act="nearbyreport">Report ${esc(s.name)}</button><button class="cta ghost" data-act="nearbyblock" style="color:var(--coral)">Block ${esc(s.name)}</button><span class="small-note">Blocking hides them from you everywhere in KinnFit. They aren’t told.</span>`;
  } else if(s.type==='activity'){
    inner=`<h2>Add an activity</h2>
      <div class="chips" role="group" aria-label="Activity">${['Walk','Run','Cycle','Swim','Hike','Yoga','Sport','Dance'].map(x=>`<button class="chip" data-act="akind" data-kind="${x}" aria-pressed="${s.kind===x}">${x}</button>`).join('')}</div>
      <div class="row"><span class="label" style="width:80px">Minutes</span><div class="stepper"><button data-act="amin" data-d="-5" aria-label="Fewer minutes">−</button><span class="num">${s.min}</span><button data-act="amin" data-d="5" aria-label="More minutes">+</button></div></div>
      <button class="cta" data-act="addact">Add ${s.min} minutes ${ICON.arrow}</button>`;
  } else if(s.type==='custom'){
    inner=`<h2>${s.edit?'Edit your dish':'Add your own dish'}</h2><span class="sub">${s.edit?'Meals you already logged keep the old values.':'For something not in the list. Use the values from the packet or a recipe.'}</span>
      <form id="cform" class="stack">
      <label class="label" for="cn">Dish name</label><input class="input" id="cn" required maxlength="60" value="${esc(s.pre?s.pre.name:view.search)}">
      <label class="label" for="cs">One portion is</label><input class="input" id="cs" placeholder="1 bowl" maxlength="30" required value="${esc(s.pre?s.pre.serving:'')}">
      <div class="grid2"><div><label class="label" for="ck">Calories (kcal)</label><input class="input" id="ck" inputmode="decimal" required value="${s.pre?s.pre.kcal:''}"></div><div><label class="label" for="cp">Protein (g)</label><input class="input" id="cp" inputmode="decimal" value="${s.pre?s.pre.p:0}"></div></div>
      <div class="grid2"><div><label class="label" for="cc">Carbs (g, optional)</label><input class="input" id="cc" inputmode="decimal" value="${s.pre?s.pre.c||0:0}"></div><div><label class="label" for="cf">Fat (g, optional)</label><input class="input" id="cf" inputmode="decimal" value="${s.pre?s.pre.f||0:0}"></div></div>
      <button class="cta" type="submit">${s.edit?'Save changes':'Save and add'} ${ICON.arrow}</button></form>`;
  } else if(s.type==='profile'||s.type==='onboard'){
    const p=s.draft;
    inner=`<h2>${s.type==='onboard'?'Let’s set your targets':'Edit profile'}</h2><span class="sub">Only your first name is shared with friends.</span>
      <form id="pform" class="stack">
      <label class="label" for="pn">First name</label><input class="input" id="pn" value="${esc(p.name)}" maxlength="40" required>
      <div class="grid2"><div><label class="label" for="pdob">Date of birth</label><input class="input" id="pdob" type="date" value="${p.dob||S.pendingDob||ls.get('kinn-dob')||''}" min="1925-01-01" required></div>
      <div><label class="label" for="ps">Sex (for the formula)</label><select class="input" id="ps"><option value="m" ${p.sex==='m'?'selected':''}>Male</option><option value="f" ${p.sex==='f'?'selected':''}>Female</option></select></div></div>
      <div class="grid2"><div><label class="label" for="ph">Height (cm)</label><input class="input" id="ph" inputmode="numeric" value="${p.height}" required></div><div><label class="label" for="pw">Weight (kg)</label><input class="input" id="pw" inputmode="decimal" value="${p.weight}" required></div></div>
      <label class="label" for="pact">How active are you?</label><select class="input" id="pact">${ACTIVITY.map((a,i)=>`<option value="${i}" ${p.activity==i?'selected':''}>${a[0]}</option>`).join('')}</select>
      <label class="label" for="pg">Goal</label><select class="input" id="pg">${GOALS.map(g=>`<option value="${g[0]}" ${p.goal===g[0]?'selected':''}>${g[1]}</option>`).join('')}</select>
      <label class="label" for="ptw">Target weight in kg (optional)</label><input class="input" id="ptw" inputmode="decimal" placeholder="For example 78" value="${p.targetWeight||''}">
      <p class="formmsg" id="perr" role="alert"></p>
      <button class="cta" type="submit">Save ${ICON.arrow}</button></form>`;
  } else if(s.type==='bgoal'){
    inner=bgoalSheet(s);
  } else if(s.type==='feedback'){
    inner=`<h2>Send feedback</h2>
      <div class="chips" role="group" aria-label="Type">${FEEDBACK_TYPES.map(x=>`<button class="chip" data-act="fbtype" data-v="${x}" aria-pressed="${s.kind===x}">${x}</button>`).join('')}</div>
      <form id="fbform" class="stack">
      <label class="label" for="fbtext">${s.kind==='Bug'||s.kind==='Lost data'?'What happened, and what were you doing just before?':s.kind==='Slow loading'?'Which screen was slow, and roughly how long did it take?':s.kind==='Stats'?'Which stats do you want to see?':'Tell us more'}</label>
      <textarea class="input" id="fbtext" rows="5" maxlength="2000" required></textarea>
      <label class="check"><input type="checkbox" id="fbcontact" checked> You can email me about this</label>
      <button class="cta" type="submit">Send feedback ${ICON.arrow}</button></form>`;
  } else if(s.type==='hsafe'){
    inner=`<h2>Before you meet</h2><span class="sub">Clubs are meetups with people you may not know yet.</span>
      <ul class="stack" style="gap:8px;padding-left:18px;margin:0">
        <li>Meet only in busy public places, and get there on your own.</li>
        <li>Tell a friend where you’re going and when you’ll be back.</li>
        <li>Never pay anyone before you meet, and never share codes or passwords.</li>
        <li>Leave any time you feel unsafe. You can report or block anyone from the Club page.</li>
        <li>In an emergency in India, call 112.</li></ul>
      <button class="cta" data-act="hsafeok" data-id="${esc(s.id)}">I understand, continue</button>`;
  } else if(s.type==='delete'){
    inner=`<h2>Delete your account?</h2><span class="sub">This permanently deletes your profile, every meal, set and weight, your posts and comments, plans, Clubs you host, feedback, friends list and friend code. Messages you sent in group chats stay visible to the group but show as “Former member”. This can’t be undone. It takes a few seconds; keep the page open.</span>
      <form id="delform" class="stack"><label class="label" for="delpw">Enter your password to confirm</label><input class="input" id="delpw" type="password" autocomplete="current-password" required>
      <p class="formmsg" id="delerr" role="alert"></p>
      <button class="cta" type="submit" style="background:var(--coral);color:#fff">Delete my account</button></form>`;
  } else if(s.type==='friend'){
    const p=social.pubs[s.uid]||{name:'Friend'}, st=statusOf(p), first=esc(String(p.name).split(' ')[0]), fav=(S.favFriends||[]).includes(s.uid), ls_=liveStreak(p);
    const partnerItem=social.partner===s.uid?`<button role="menuitem" class="mitem" data-act="tab" data-tab="couple">💑 Open couple page</button>`:social.partnerOut&&social.partnerOut.members.includes(s.uid)?`<span class="mitem muted" role="menuitem" aria-disabled="true">💑 Partner request sent</span>`:!social.partner?`<button role="menuitem" class="mitem" data-act="partnerreq" data-uid="${esc(s.uid)}">💑 Link as partner</button>`:'';
    inner=`<div class="fhead">${av(s.uid,p.name,56,st.on)}<div class="grow"><h2>${esc(p.name)}${social.partner===s.uid?' <span aria-label="partner">💑</span>':''}${fav?' <span aria-label="favourite" style="color:#E0A82E">'+gi('star',1)+'</span>':''}</h2><span class="sub">${st.text}</span></div>
        <button class="morebtn" data-act="fmenu" aria-label="More options for ${esc(p.name)}" aria-haspopup="menu" aria-expanded="${!!view.fmenu}">⋯</button>
      ${view.fmenu?`<div class="fmenu" role="menu" aria-label="More options">
        <button role="menuitem" class="mitem" data-act="favfriend" data-uid="${esc(s.uid)}">${fav?gi('star')+' Remove from favourites':gi('star',1)+' Add to favourites'}</button>
        ${partnerItem}
        <button role="menuitem" class="mitem" data-act="unfriend" data-uid="${esc(s.uid)}">Remove friend</button>
        <button role="menuitem" class="mitem" data-act="freport" data-uid="${esc(s.uid)}">⚑ Report ${first}</button>
        <button role="menuitem" class="mitem danger" data-act="block" data-uid="${esc(s.uid)}">Block ${first}</button></div>`:''}</div>
      <div class="fstats"><div><b class="num">${ls_>1?ls_:0}</b><span>day streak</span></div><div><b class="num">${fmt(liveWeekMin(p))}</b><span>active min this week</span></div></div>
      <div class="frow2"><button class="cta" data-act="dm" data-uid="${esc(s.uid)}" style="justify-content:center">Message</button><button class="cta ghost" data-act="shout" data-uid="${esc(s.uid)}" style="justify-content:center">👏 Shout-out</button></div>
      ${st.on||p.noNudge?'':`<div class="stack" style="gap:8px"><span class="label">Give ${first} a nudge</span><div class="nudgerow">${NUDGES.map((n,i)=>`<button class="chip" data-act="nudge" data-uid="${esc(s.uid)}" data-i="${i}">${esc(n)}</button>`).join('')}</div></div>`}
      ${view.confirm==='partner'?`<div class="tip stack">Link with ${esc(p.name)} as partners? Once they accept, you’ll both see each other’s food, workouts, water, sleep and weight. Either of you can unlink any time.<div class="row"><button class="cta small" data-act="partnerreqyes" data-uid="${esc(s.uid)}">Send request</button><button class="cta small ghost" data-act="confirmno">Cancel</button></div></div>`:''}
      ${view.confirm==='unfriend'?`<div class="tip stack">Remove ${esc(p.name)} from your friends? You can add them again by their @username.<div class="row"><button class="cta small" data-act="unfriendyes" data-uid="${esc(s.uid)}">Remove</button><button class="cta small ghost" data-act="confirmno">Keep</button></div></div>`:''}
      ${view.confirm==='block'?`<div class="tip stack">Block ${esc(p.name)}? They’ll be removed from your friends, and you won’t see their messages. They aren’t told.<div class="row"><button class="cta small" data-act="blockyes" data-uid="${esc(s.uid)}">Block</button><button class="cta small ghost" data-act="confirmno">Cancel</button></div></div>`:''}`;
  } else if(s.type==='cmts'){
    inner=cmtsSheetHTML(s);
  } else if(s.type==='huddle'){
    inner=huddleSheetHTML(s);
  } else if(s.type==='hudinvite'){
    const h=hud.rows.find(x=>x.id===s.id); if(!h){view.sheet=null;return '';}
    inner=`<h2>Invite friends</h2>
      <form id="hinvform" class="stack">${friendChecklist(h.going||[])}<p class="formmsg" id="hinverr" role="alert"></p>
      <button class="cta" type="submit">Send invites ${ICON.arrow}</button></form>`;
  } else if(s.type==='hudloc'){
    inner=`<h2>Search near</h2><span class="sub">Your location is only used on this phone to work out distances. It’s never saved or shown.</span>
      <button class="cta" data-act="hudlocme" style="justify-content:center">📍 Use my location</button><p class="formmsg" id="hlerr" role="alert"></p>
      <div class="chips" role="group" aria-label="Areas">${AREAS.map(a=>`<button class="chip" data-act="hudlocarea" data-v="${esc(a[0])}" aria-pressed="${!hud.center.gps&&hud.center.label===a[0]}">${esc(a[0])}</button>`).join('')}</div>`;
  } else if(s.type==='newchat'){
    const fr=friendRows();
    inner=`<h2>New message</h2>
      <button class="cta ghost small" data-act="sheet" data-sheet="newgroup" style="justify-content:center"><span class="gi" style="margin-right:6px">${gi('users')}</span>New group chat</button>
      <span class="label">Your friends</span>
      ${fr.length?`<div class="list newchatlist">${fr.map(x=>{const n=(x.p&&x.p.name)||'Friend', on=x.p&&statusOf(x.p).on;return `<button class="item" data-act="dm" data-uid="${esc(x.id)}" style="text-align:left;width:100%"><span class="avwrap">${av(x.id,n,42)}${on?'<span class="ondot"></span>':''}</span><div class="grow"><div class="name">${esc(n)}</div><div class="meta">${on?'Active now':'Tap to message'}</div></div></button>`;}).join('')}</div>`:`<span class="small-note">No friends yet. Add friends from the Club tab, then you can message them here.</span>`}`;
  } else if(s.type==='newgroup'){
    inner=`<h2>Start a group chat</h2><span class="sub">Up to 30 people. You can add more friends later.</span>
      <form id="gform" class="stack"><label class="label" for="gname">Group name</label><input class="input" id="gname" maxlength="40" placeholder="Koramangala 6am run" required>
      <span class="label">Add friends</span>${friendChecklist([])}<p class="formmsg" id="gerr" role="alert"></p>
      <button class="cta" type="submit">Create group ${ICON.arrow}</button></form>`;
  } else if(s.type==='groupinfo'){
    const c=social.chats.find(x=>x.id===s.id); if(!c){view.sheet=null;return '';}
    const admin=(c.admins||[]).includes(U.uid);
    inner=`<h2>${esc(c.name)}</h2><span class="sub">${c.members.length} members</span>
      ${admin?`<form id="renameform" class="row"><label class="sr" for="rname">Group name</label><input class="input" id="rname" maxlength="40" value="${esc(c.name)}" style="flex:1"><button class="cta small" type="submit">Rename</button></form>`:''}
      <form id="nickform" class="row"><label class="sr" for="nick">Your nickname in this group</label><input class="input" id="nick" maxlength="20" placeholder="Your nickname (optional)" value="${esc((c.nicks||{})[U.uid]||'')}" style="flex:1"><button class="cta small ghost" type="submit">Save</button></form>
      <span class="small-note" style="margin-top:-6px">Nicknames always show next to the real name.</span>
      <div class="list">${c.members.map(m=>{const n=memberName(c,m);return `<div class="item">${av(m,n,34)}<span class="grow name">${esc(n)}${(c.admins||[]).includes(m)?' <span class="meta">· admin</span>':''}</span>${admin&&m!==U.uid?`<button class="chip" data-act="gremove" data-uid="${esc(m)}">Remove</button>`:''}</div>`;}).join('')}</div>
      ${admin?`<form id="goalform" class="stack"><label class="label" for="ggoal">Group goal: active minutes together in 7 days</label><div class="row"><input class="input" id="ggoal" inputmode="numeric" value="${c.goal||c.members.length*150}" style="flex:1"><button class="cta small" type="submit">${c.goal?'Update':'Set goal'}</button></div></form>`:(c.goal?`<span class="small-note">Group goal: ${fmt(c.goal)} active minutes in 7 days.</span>`:'')}
      ${admin&&c.members.length<30?`<form id="gaddform" class="stack"><span class="label">Add friends (${30-c.members.length} places left)</span>${friendChecklist(c.members)}<p class="formmsg" id="gaerr" role="alert"></p><button class="cta ghost" type="submit">Add to group</button></form>`:admin?'<span class="small-note">This group is full (30 people).</span>':''}
      <button class="chip danger" data-act="leave" style="align-self:flex-start">Leave group</button>`;
  } else if(s.type==='homearea'){
    inner=`<h2>Your area</h2><span class="sub">Your workouts are added to your area’s weekly total. Only the totals are shown, never names.</span>
      <div class="chips" role="group" aria-label="Area">${AREAS.map(a=>`<button class="chip" data-act="homearea" data-v="${esc(a[0])}" aria-pressed="${S.homeArea===a[0]}">${esc(a[0])}</button>`).join('')}</div>
      ${S.homeArea?'<button class="linkbtn" data-act="homearea" data-v="">Don’t count my workouts</button>':''}`;
  } else if(s.type==='blocked'){
    const list=S.blocked||[];
    inner=`<h2>Blocked people</h2><span class="sub">They can’t message you, and you won’t see their posts or Clubs. Unblocking doesn’t make you friends again.</span>
      ${list.length?`<div class="list">${list.map(id=>{const n=(social.pubs[id]||{}).name||(view.blockNames||{})[id]||'Someone';return `<div class="item">${av(id,n,34)}<span class="grow name">${esc(n)}</span><button class="chip" data-act="unblock" data-uid="${esc(id)}">Unblock</button></div>`;}).join('')}</div>`:'<span class="small-note">You haven’t blocked anyone.</span>'}`;
  } else if(s.type==='report'){
    inner=`<h2>${esc(s.title||'Report message')}</h2><div class="quote">${esc(s.text)}</div><span class="sub">Reports are private. We review them and remove people who break the <a href="guidelines.html" target="_blank" rel="noopener">community guidelines</a>. Tip: take a screenshot first if you also plan to block.</span>
      <div class="chips" role="group" aria-label="Reason">${REPORT_REASONS.map(x=>`<button class="chip" data-act="rreason" data-v="${x}" aria-pressed="${s.reason===x}">${x}</button>`).join('')}</div>
      <form id="repform" class="stack"><label class="label" for="repnote">Anything else? (optional)</label><textarea class="input" id="repnote" rows="3" maxlength="1000"></textarea>
      <button class="cta" type="submit">Send report ${ICON.arrow}</button></form>`;
  } else if(s.type==='settings'){
    inner=settingsSheet(s);
  }
  return `<div class="sheet-back" ${closable?'data-act="closesheet"':''}><div class="sheet" role="dialog" aria-modal="true"><span class="grab" aria-hidden="true"></span>${inner}${closable?`<button class="sheetclose" data-act="closesheet">${s.type==='winshare'||s.type==='reactors'?'Done':s.type==='pushask'?'Not now':'Cancel'}</button>`:''}</div></div>`;
}
function renderLayer(){$('#layer').innerHTML=sheetHTML();bindLayerForms();}

// ---------------- chat screen ----------------
function openChat(id){
  view.chat=id; view.msgAction=null; social.msgs=[];
  $('#chatlayer').innerHTML=`<div class="chatwrap" role="dialog" aria-modal="true" aria-label="Chat">
    <header class="chathead" id="chathead"></header>
    <div class="plans" id="plans" hidden></div>
    <div class="msgs" id="msgs" aria-live="polite"></div>
    <form class="composer" id="sendform"><label class="sr" for="msgin">Message</label>${(social.chats.find(x=>x.id===id)||{}).type==='dm'?'<button class="photobtn" type="button" data-act="chatphoto" aria-label="Send a photo">📷</button>':''}<textarea id="msgin" rows="1" maxlength="1000" placeholder="Message"></textarea><button class="sendbtn" type="submit" aria-label="Send">${ICON.send}</button></form></div>`;
  document.body.classList.add('noscroll');
  renderChatHead(); renderMsgs(); watchPlans(id);
  {const c0=social.chats.find(x=>x.id===id); if(c0) ensurePubs(c0.members).then(()=>{renderPlans();renderChatHead();renderMsgs();});}
  msgLimit=80; watchMsgs(id);
  const ta=$('#msgin');
  ta.addEventListener('input',()=>{ta.style.height='auto';ta.style.height=Math.min(120,ta.scrollHeight)+'px';});
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&window.matchMedia('(pointer:fine)').matches){e.preventDefault();$('#sendform').requestSubmit();}});
  $('#sendform').addEventListener('submit',e=>{e.preventDefault();sendMsg(ta.value);ta.value='';ta.style.height='auto';ta.focus();});
  markRead();
  fitChatToKeyboard();
}
// v3.1: keep the chat box above the phone keyboard (iPhone doesn't shrink the page when the keyboard opens).
let vvFit=null;
function fitChatToKeyboard(){
  const vv=window.visualViewport; if(!vv) return;
  const wrap=document.querySelector('.chatwrap'); if(!wrap) return;
  const fit=()=>{const w=document.querySelector('.chatwrap'); if(!w) return;
    w.style.height=vv.height+'px'; w.style.top=vv.offsetTop+'px'; w.style.bottom='auto';
    const m=$('#msgs'); if(m&&document.activeElement&&document.activeElement.id==='msgin') m.scrollTop=m.scrollHeight;};
  if(vvFit){vv.removeEventListener('resize',vvFit);vv.removeEventListener('scroll',vvFit);}
  vvFit=fit; vv.addEventListener('resize',fit); vv.addEventListener('scroll',fit); fit();
  const ta=$('#msgin'); if(ta) ta.addEventListener('focus',()=>setTimeout(fit,60));
}
function unfitChat(){const vv=window.visualViewport; if(vv&&vvFit){vv.removeEventListener('resize',vvFit);vv.removeEventListener('scroll',vvFit);} vvFit=null;}
let msgLimit=80;
function watchMsgs(id){
  if(msgUnsub) msgUnsub();
  msgUnsub=fb.watch(`chats/${id}/messages`,{orderBy:['at','desc'],limit:msgLimit},rows=>{social.msgsMore=rows.length>=msgLimit;social.msgs=rows.reverse();renderMsgs();markRead();},e=>{toast('Couldn’t load messages. Check your connection.');});
}
function closeChat(){unfitChat();view.chat=null;if(msgUnsub){msgUnsub();msgUnsub=null;}if(planUnsub){planUnsub();planUnsub=null;}$('#chatlayer').innerHTML='';document.body.classList.remove('noscroll');render();}
let readsT=null;
function markRead(){if(!view.chat||!U)return;const t=Date.now();ls.set('kinn-read-'+view.chat,String(t));S.reads=S.reads||{};S.reads[view.chat]=t;clearTimeout(readsT);const cid=view.chat;readsT=setTimeout(()=>saveUser({reads:{[cid]:t}}),3000);}
function readAt(id){return Math.max(+(ls.get('kinn-read-'+id)||0),(S.reads||{})[id]||0);}
function renderChatHead(){
  const c=social.chats.find(x=>x.id===view.chat), el=$('#chathead'); if(!el) return;
  const t=c?chatTitle(c):'Chat';
  const sub=!c?'':c.type==='group'?c.members.length+' members':statusOf(social.pubs[otherOf(c)]).text;
  const on=c&&c.type!=='group'&&statusOf(social.pubs[otherOf(c)]).on;
  el.innerHTML=`<button class="iconbtn" data-act="closechat" aria-label="Back">${ICON.back}</button>
    ${c?(c.type==='group'?`<span class="av sm chav" style="background:${colorFor(c.id)}">${esc((t[0]||'G').toUpperCase())}</span>`:`<span class="chav">${av(otherOf(c),t,38,on)}</span>`):''}
    <button class="grow chattitlebtn" style="min-width:0" ${c?(c.type==='group'?'data-act="groupinfo" aria-label="Group details"':`data-act="friend" data-uid="${esc(otherOf(c))}" aria-label="Chat details"`):'disabled'}><div class="name" style="font-size:16px">${esc(t)}${c?' <span class="titlechev" aria-hidden="true">›</span>':''}</div><div class="meta${on?' onmeta':''}">${esc(sub)}</div></button>
    ${c?`<button class="iconbtn" data-act="newplan" aria-label="Make a plan" title="Make a plan">${ICON.cal}</button>`:''}
    ${c&&c.type==='group'?`<button class="iconbtn" data-act="groupinfo" aria-label="Group info">${ICON.dots}</button>`:c?`<button class="iconbtn" data-act="friend" data-uid="${esc(otherOf(c))}" aria-label="Friend options">${ICON.dots}</button>`:''}`;
}
function renderMsgs(){
  const el=$('#msgs'); if(!el) return;
  const c=social.chats.find(x=>x.id===view.chat)||{names:{},type:'dm'};
  const near=el.scrollHeight-el.scrollTop-el.clientHeight<120;
  let lastDay='', html='';
  if(!social.msgs.length) html=`<div class="small-note center" style="margin:auto 0">Say hi 👋 Be kind: everyone here is working on something.</div>`;
  else if(social.msgsMore) html=`<button class="cta ghost small" data-act="msgmore" style="align-self:center">Load earlier messages</button>`;
  social.msgs.forEach((m,i)=>{
    const d=m.at?dayKey(m.at):today();
    if(d!==lastDay){html+=`<div class="daysep">${d===today()?'Today':d===addDays(today(),-1)?'Yesterday':short(d)}</div>`;lastDay=d;}
    const mine=m.from===U.uid, prev=social.msgs[i-1];
    if(!mine&&S.blocked.includes(m.from)){html+=`<div class="bub hidden">Hidden: you blocked this person</div>`;return;}
    const showName=c.type==='group'&&!mine&&(!prev||prev.from!==m.from);
    const nm=c.members.includes(m.from)?memberName(c,m.from):'Former member';
    html+=`<div class="msgrow ${mine?'mine':''}">${showName?`<span class="from">${esc(nm)}</span>`:''}
      <button class="bub ${mine?'mine':''}${m.photo?' hasphoto':''}" data-act="msg" data-id="${esc(m.id)}">${m.photo?`<img class="msgimg" src="${esc(m.photo)}" alt="Photo" draggable="false">`:''}${m.text?esc(mine?m.text:maskBad(m.text)):''}<span class="t">${m.at?new Date(m.at).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'}):'Sending…'}</span></button>
      ${view.msgAction===m.id?`<div class="msgacts">${mine?`<button class="chip" data-act="delmsg" data-id="${esc(m.id)}">Delete</button>`:`<button class="chip" data-act="report" data-id="${esc(m.id)}">Report</button><button class="chip danger" data-act="block" data-uid="${esc(m.from)}">Block ${esc(nm)}</button>`}<button class="chip" data-act="msg" data-id="${esc(m.id)}">Close</button></div>`:''}</div>`;
  });
  el.innerHTML=html;
  if(near||!el.dataset.init){el.scrollTop=el.scrollHeight;el.dataset.init='1';}
}
let lastSent={t:'',at:0,chat:''};
async function sendMsg(text){
  text=text.trim().slice(0,1000); if(!text||!view.chat||deleting) return;
  if(hasBadWords(text)){toast(BAD_MSG);return;}
  if(lastSent.t===text&&lastSent.chat===view.chat&&Date.now()-lastSent.at<1500) return;
  lastSent={t:text,at:Date.now(),chat:view.chat};
  const id=view.chat, mid=rid();
  try{
    await fb.batch([{op:'set',path:`chats/${id}/messages/${mid}`,data:{from:U.uid,text:text,at:fb.now()}},{op:'update',path:`chats/${id}`,data:{lastText:text.slice(0,90),lastAt:fb.now(),lastBy:U.uid}}]);
    pushSend({t:'msg',chat:id,msg:mid});
    bumpStat('msgs'); bumpC('msg'); if(!S.flags.social){S.flags.social=true;saveUser({flags:{social:true}});}
  }catch(e){console.warn(e);toast('Message didn’t send. You may no longer be in this chat.');}
}
async function sendPhotoMsg(id,data){
  if(!id||deleting||!data||typeof data!=='string'||data.slice(0,11)!=='data:image/') return;
  const mid=rid();
  try{
    await fb.batch([{op:'set',path:`chats/${id}/messages/${mid}`,data:{from:U.uid,at:fb.now(),photo:data}},{op:'update',path:`chats/${id}`,data:{lastText:'📷 Photo',lastAt:fb.now(),lastBy:U.uid}}]);
    pushSend({t:'msg',chat:id,msg:mid});
    bumpStat('msgs'); bumpC('msg'); if(!S.flags.social){S.flags.social=true;saveUser({flags:{social:true}});}
  }catch(e){console.warn(e);toast('Photo didn’t send. You may no longer be in this chat.');}
}
// ---- Club chat: isolated from the DM/group chat engine. Text-only. huddles/{hid}/messages ----
let hudMsgUnsub=null, hudMsgs=[], hudMsgsMore=false, hudMsgLimit=60, lastHudSent={t:'',at:0,hid:''};
function hudName(h,uid){ return (h&&h.names&&h.names[uid])||((social.pubs[uid]||{}).name)||'Member'; }
function openHudChat(hid){
  const h=hud.rows.find(x=>x.id===hid); if(!h){toast('This Club isn’t available.');return;}
  view.hudchat=hid; view.msgAction=null; hudMsgs=[]; hudMsgsMore=false; hudMsgLimit=60;
  $('#chatlayer').innerHTML=`<div class="chatwrap" role="dialog" aria-modal="true" aria-label="Club chat">
    <header class="chathead" id="hudchathead"></header>
    <div class="msgs" id="hudmsgs" aria-live="polite"></div>
    <form class="composer" id="hudsendform"><label class="sr" for="hudmsgin">Message</label><textarea id="hudmsgin" rows="1" maxlength="1000" placeholder="Message everyone going"></textarea><button class="sendbtn" type="submit" aria-label="Send">${ICON.send}</button></form></div>`;
  document.body.classList.add('noscroll');
  renderHudChatHead(); renderHudMsgs(); watchHudMsgs(hid);
  const ta=$('#hudmsgin');
  ta.addEventListener('input',()=>{ta.style.height='auto';ta.style.height=Math.min(120,ta.scrollHeight)+'px';});
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&window.matchMedia('(pointer:fine)').matches){e.preventDefault();$('#hudsendform').requestSubmit();}});
  $('#hudsendform').addEventListener('submit',e=>{e.preventDefault();sendHudMsg(ta.value);ta.value='';ta.style.height='auto';ta.focus();});
  fitChatToKeyboard();
}
function watchHudMsgs(hid){
  if(hudMsgUnsub) hudMsgUnsub();
  hudMsgUnsub=fb.watch(`huddles/${hid}/messages`,{orderBy:['at','desc'],limit:hudMsgLimit},rows=>{hudMsgsMore=rows.length>=hudMsgLimit;hudMsgs=rows.reverse();renderHudMsgs();},e=>{toast('Couldn’t load the Club chat. Check your connection.');});
}
function closeHudChat(){unfitChat();const hid=view.hudchat;view.hudchat=null;view.msgAction=null;if(hudMsgUnsub){hudMsgUnsub();hudMsgUnsub=null;}$('#chatlayer').innerHTML='';document.body.classList.remove('noscroll');render();if(hid)openHuddleSheet(hid);}
function renderHudChatHead(){
  const h=hud.rows.find(x=>x.id===view.hudchat), el=$('#hudchathead'); if(!el)return;
  const n=h?(h.going||[]).length:0;
  el.innerHTML=`<button class="iconbtn" data-act="closehudchat" aria-label="Back">${ICON.back}</button>
    <button class="grow chattitlebtn" style="min-width:0" data-act="closehudchat" aria-label="Club details"><div class="name" style="font-size:16px">${esc(h?h.title:'Club')} <span class="titlechev" aria-hidden="true">›</span></div><div class="meta">${n} going · chat</div></button>`;
}
function renderHudMsgs(){
  const el=$('#hudmsgs'); if(!el)return;
  const h=hud.rows.find(x=>x.id===view.hudchat)||{names:{},going:[]};
  const near=el.scrollHeight-el.scrollTop-el.clientHeight<120;
  let lastDay='', html='';
  if(!hudMsgs.length) html=`<div class="small-note center" style="margin:auto 0">Say hi 👋 This chat is just for people going to this Club.</div>`;
  else if(hudMsgsMore) html=`<button class="cta ghost small" data-act="hudmsgmore" style="align-self:center">Load earlier messages</button>`;
  hudMsgs.forEach((m,i)=>{
    const d=m.at?dayKey(m.at):today();
    if(d!==lastDay){html+=`<div class="daysep">${d===today()?'Today':d===addDays(today(),-1)?'Yesterday':short(d)}</div>`;lastDay=d;}
    const mine=m.from===U.uid, prev=hudMsgs[i-1];
    if(!mine&&S.blocked.includes(m.from)){html+=`<div class="bub hidden">Hidden: you blocked this person</div>`;return;}
    const showName=!mine&&(!prev||prev.from!==m.from);
    const nm=hudName(h,m.from);
    html+=`<div class="msgrow ${mine?'mine':''}">${showName?`<span class="from">${esc(nm)}</span>`:''}
      <button class="bub ${mine?'mine':''}" data-act="hudmsg" data-id="${esc(m.id)}">${m.text?esc(mine?m.text:maskBad(m.text)):''}<span class="t">${m.at?new Date(m.at).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'}):'Sending…'}</span></button>
      ${view.msgAction===m.id?`<div class="msgacts">${mine?`<button class="chip" data-act="hdelmsg" data-id="${esc(m.id)}">Delete</button>`:`<button class="chip" data-act="hudreport" data-id="${esc(m.id)}">Report</button><button class="chip danger" data-act="block" data-uid="${esc(m.from)}">Block ${esc(nm)}</button>`}<button class="chip" data-act="hudmsg" data-id="${esc(m.id)}">Close</button></div>`:''}</div>`;
  });
  el.innerHTML=html;
  if(near||!el.dataset.init){el.scrollTop=el.scrollHeight;el.dataset.init='1';}
}
async function sendHudMsg(text){
  text=text.trim().slice(0,1000); if(!text||!view.hudchat||deleting) return;
  if(hasBadWords(text)){toast(BAD_MSG);return;}
  const hid=view.hudchat;
  if(lastHudSent.t===text&&lastHudSent.hid===hid&&Date.now()-lastHudSent.at<1500) return;
  lastHudSent={t:text,at:Date.now(),hid:hid};
  const mid=rid();
  try{
    await fb.set(`huddles/${hid}/messages/${mid}`,{from:U.uid,text:text,at:fb.now()});
    bumpStat('msgs'); bumpC('msg'); if(!S.flags.social){S.flags.social=true;saveUser({flags:{social:true}});}
  }catch(e){console.warn(e);toast('Message didn’t send. You may no longer be going to this Club.');}
}
async function openDM(uid){
  if(!U||!uid) return null;
  const id=pairId(U.uid,uid);
  if(!social.chats.find(c=>c.id===id)){
    const nm=(social.pubs[uid]||{}).name||'Friend', names={}; names[U.uid]=myName(); names[uid]=nm;
    view.chatPendingCreate=true;
    try{await fb.set('chats/'+id,{type:'dm',name:'',members:[U.uid,uid].sort(),names:names,admins:[],createdBy:U.uid,lastText:'',lastAt:fb.now(),lastBy:'',at:fb.now()});}
    catch(e){view.chatPendingCreate=false;toast('Couldn’t start the chat. You need to be friends first.');return null;}
    view.chatPendingCreate=false;
  }
  view.sheet=null; renderLayer(); openChat(id); return id;
}

// ---------------- social actions ----------------
// Add a friend by exact @username (the way friends are added now — codes stay only for old invite links).
async function addByUsername(raw){
  const name=slugName(raw);
  if(name.length<3){toast('Enter a username, like @pranil.');return;}
  if(name===S.username){toast('That’s your own username.');return;}
  try{
    const rec=await fb.get('usernames/'+name);
    if(!rec||!rec.uid){toast('No one has @'+name+'. Check the spelling.');return;}
    await requestFriend(rec.uid,false,'@'+name);
    const inp=$('#addname'); if(inp) inp.value=''; view.frSearch='';
  }catch(e){console.warn(e);toast('Couldn’t reach that account. Try again.');}
}
// Shared core: send (or auto-accept) a friend request to a known uid.
async function requestFriend(other,fromInvite,label){
  if(!other||other===U.uid) return;
  if(social.friends.includes(other)){toast('You’re already friends.');return;}
  if(social.reqIn.find(r=>r.from===other)){await acceptReq(other);return;}
  if(social.reqOut&&social.reqOut.find(r=>r.to===other)){toast('Request already sent to '+(label||'them')+'.');return;}
  try{
    const p=await fb.get('public/'+other); const nm=(p&&p.name)||(label||'your friend');
    const req={from:U.uid,to:other,fromName:myName(),toName:String(nm).slice(0,40),fromCode:social.myCode,at:fb.now()};
    await fb.set(`requests/${U.uid}_${other}`,req);
    if(p) social.pubs[other]=p;
    pushSend({t:'req',to:other});
    try{const back=await fb.get(`requests/${other}_${U.uid}`);if(back){await acceptReq(other,true);return;}}catch(e){}
    toast('Request sent to '+nm+'. You’ll be friends when they accept.');
  }catch(e){console.warn(e);toast('Request already sent, or you’re offline. Try again later.');}
}
// Kept for old invite links (?add=CODE) and the auto-connect on verify. The in-app UI uses @usernames now.
async function addFriend(raw,fromInvite){
  const code=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(code.length<6){if(!fromInvite)toast('That invite link looks incomplete.');return;}
  if(code===social.myCode){if(!fromInvite)toast('That’s your own code.');return;}
  try{
    const c=await fb.get('codes/'+code);
    if(!c){if(!fromInvite)toast('That invite link is no longer valid.');return;}
    await requestFriend(c.uid,fromInvite,'your friend');
  }catch(e){console.warn(e);toast('Couldn’t connect. Try again later.');}
}
async function acceptReq(from,quiet){
  const r=social.reqIn.find(x=>x.from===from);
  try{
    await fb.batch([{op:'set',path:'friends/'+pairId(U.uid,from),data:{members:[U.uid,from].sort(),at:fb.now()}},{op:'delete',path:`requests/${from}_${U.uid}`}]);
    fb.del(`requests/${U.uid}_${from}`).catch(()=>{});
    toast('You and '+((r&&r.fromName)||(social.pubs[from]||{}).name||'your friend')+' are now friends.');
    sendNotif(from,'acc_'+U.uid,{kind:'accepted',text:''}); pushSend({t:'acc',to:from});
  }catch(e){console.warn(e);if(!quiet)toast('Couldn’t accept. Check your connection and try again.');}
}
async function removeFriend(uid){
  // Unfriending (or blocking) also ends a couple link, so they can't keep reading your logs.
  const pd=pairId(U.uid,uid);
  try{await fb.del('partners/'+pd);}catch(e){}
  if(social.partner===uid){social.partner=null;social.partnerData=null;social.partnerDoc=null;}
  try{await fb.del('friends/'+pd);}catch(e){}
  fb.del(`requests/${U.uid}_${uid}`).catch(()=>{}); fb.del(`requests/${uid}_${U.uid}`).catch(()=>{});
  social.friends=social.friends.filter(x=>x!==uid); render();
}

// ---------------- account ----------------
async function signOut(){
  stopVerifyWatch(); cancelTimers(); stopListeners(); closeChat(); view.sheet=null; renderLayer(); showBlocker('Logging out…');
  // This phone stops getting the account's notifications.
  await disablePush(true); deleting=true;
  // Nothing personal stays behind on this browser for the next person.
  try{ls.del(workoutKey());ls.del('kinn-dob');ls.del('kinn-cell');}catch(e){}
  try{await fb.logOut();}catch(e){}
  try{await fb.clearCache();}catch(e){}
  if(fb.isMock){deleting=false;hideBlocker();return;}
  location.reload();
}
async function deleteAccount(pw){
  const msg=$('#delerr'); const say=t=>{if(msg)msg.textContent=t;};
  try{ say('Checking your password…'); await fb.reauth(pw); }catch(e){ say(authError(e)); return; }
  // From here on nothing else can be saved, and the whole app is covered so it can't be used while deleting.
  deleting=true; cancelTimers(); showBlocker('Deleting your account and data… Keep this page open.');
  try{
    const uid=U.uid; stopListeners();
    await disablePush(true,true);
    await clearShare(uid);
    const days=await fb.list(`users/${uid}/days`,{});
    for(let i=0;i<days.length;i+=400) await fb.batch(days.slice(i,i+400).map(d=>({op:'delete',path:`users/${uid}/days/${d.id}`})));
    const chats=await fb.list('chats',{where:[['members','array-contains',uid]]});
    for(const c of chats){
      // Take yourself off every plan, and cancel the plans you made.
      try{const ps=await fb.list(`chats/${c.id}/plans`,{where:[['going','array-contains',uid]]});
        for(const p of ps){ if(p.by===uid) await fb.del(`chats/${c.id}/plans/${p.id}`).catch(()=>{}); else await fb.update(`chats/${c.id}/plans/${p.id}`,{going:fb.arrDel(uid)}).catch(()=>{}); }}catch(e){}
      try{const mine=await fb.list(`chats/${c.id}/plans`,{where:[['by','==',uid]]});for(const p of mine) await fb.del(`chats/${c.id}/plans/${p.id}`).catch(()=>{});}catch(e){}
      // Delete your own messages while you can still read this chat (PR-02).
      try{const ms=await fb.list(`chats/${c.id}/messages`,{where:[['from','==',uid]]});for(let i=0;i<ms.length;i+=400)await fb.batch(ms.slice(i,i+400).map(m=>({op:'delete',path:`chats/${c.id}/messages/${m.id}`})));}catch(e){}
      try{
        if(c.type==='group'&&(c.admins||[]).length===1&&c.admins[0]===uid){const next=c.members.find(m=>m!==uid);if(next) await fb.update('chats/'+c.id,{admins:fb.arrAdd(next)});}
        if(c.lastBy===uid) await fb.update('chats/'+c.id,{lastText:'',lastAt:fb.now(),lastBy:uid}).catch(()=>{});
        await fb.update('chats/'+c.id,{members:fb.arrDel(uid),admins:fb.arrDel(uid)});
      }catch(e){}
    }
    const fr=await fb.list('friends',{where:[['members','array-contains',uid]]});
    const rin=await fb.list('requests',{where:[['to','==',uid]]}), rout=await fb.list('requests',{where:[['from','==',uid]]});
    const ops=fr.map(f=>({op:'delete',path:'friends/'+f.id})).concat(rin.concat(rout).map(r=>({op:'delete',path:'requests/'+r.id})));
    for(let i=0;i<ops.length;i+=400) await fb.batch(ops.slice(i,i+400));
    try{const evs=await fb.list(`public/${uid}/events`,{});for(const e of evs)await delEventWithComments(`public/${uid}/events/${e.id}`).catch(()=>{});}catch(e){}
    for(const cp of (S.myCmts||[])){try{await fb.del(cp);const ep=cp.split('/comments/')[0];if(!ep.startsWith('public/'+uid+'/'))await fb.update(ep,{nc:fb.inc(-1)}).catch(()=>{});}catch(e){}}
    // Clubs: delete the ones you host, leave the ones you joined, and withdraw your requests.
    try{const hs=await fb.list('huddles',{where:[['going','array-contains',uid]],limit:100});
      for(const h of hs){
        // Club chat: the host clears the whole chat; others delete their own messages (PR-02).
        try{const ms=await fb.list(`huddles/${h.id}/messages`,h.by===uid?{}:{where:[['from','==',uid]]});for(const m of ms)await fb.del(`huddles/${h.id}/messages/${m.id}`).catch(()=>{});}catch(e){}
        if(h.by===uid){ try{const as=await fb.list(`huddles/${h.id}/asks`,{limit:50});for(const a of as)await fb.del(`huddles/${h.id}/asks/${a.id}`).catch(()=>{});}catch(e){} await fb.del('huddles/'+h.id).catch(()=>{}); }
        else await fb.update('huddles/'+h.id,{going:fb.arrDel(uid),['names.'+uid]:fb.delField()}).catch(()=>{}); }}catch(e){}
    for(const hid of (S.hAsks||[])){try{await fb.del(`huddles/${hid}/asks/${uid}`);}catch(e){}}
    await stopNearbyDoc();
    try{await fb.del('nearby/'+uid);}catch(e){}
    try{const ns=await fb.list(`notifs/${uid}/items`,{});for(let i=0;i<ns.length;i+=400)await fb.batch(ns.slice(i,i+400).map(n=>({op:'delete',path:`notifs/${uid}/items/${n.id}`})));}catch(e){}
    for(const sp of (S.sentN||[])){try{await fb.del(sp);}catch(e){}}
    try{const ps=await fb.list('partners',{where:[['members','array-contains',uid]]});for(const pp of ps)await fb.del('partners/'+pp.id);}catch(e){}
    try{const fbk=await fb.list('feedback',{where:[['by','==',uid]]});for(const f of fbk)await fb.del('feedback/'+f.id).catch(()=>{});}catch(e){}
    try{const rps=await fb.list('reports',{where:[['by','==',uid]]});for(const r of rps)await fb.del('reports/'+r.id).catch(()=>{});}catch(e){}
    try{await fb.del('stats/'+uid);}catch(e){}
    if(social.myCode) try{await fb.del('codes/'+social.myCode);}catch(e){}
    if(S.username) try{await fb.del('usernames/'+S.username);}catch(e){}
    try{await fb.del('public/'+uid);}catch(e){}
    await fb.del('users/'+uid);
    await fb.deleteAuthUser();
    ['kinn-tracker-v1','kinn-dob','kinn-add','kinn-cell'].forEach(k=>ls.del(k));
    await fb.clearCache();
    hideBlocker(); view.sheet=null; renderLayer(); toast('Your account and data have been deleted.');
  }catch(e){console.error(e);deleting=false;hideBlocker();say('Something went wrong while deleting. Try again, or email us and we’ll delete it for you.');}
}
function cancelTimers(){clearTimeout(pubTimer);clearTimeout(statT);clearTimeout(readsT);clearInterval(restT);}
function showBlocker(t){let el=document.getElementById('blocker');if(!el){el=document.createElement('div');el.id='blocker';el.className='blocker';el.setAttribute('role','alert');document.body.appendChild(el);}el.innerHTML='<div class="blockcard"><span class="spin" aria-hidden="true"></span><b>'+esc(t)+'</b></div>';}
function hideBlocker(){const el=document.getElementById('blocker');if(el)el.remove();}
async function exportData(){
  if(!U||deleting) return; // not while logging out or deleting
  toast('Collecting your data…');
  const myMsgs=[], myPlans=[];
  for(const c of social.chats){
    try{const ms=await fb.list(`chats/${c.id}/messages`,{where:[['from','==',U.uid]]});ms.forEach(m=>myMsgs.push({chat:chatTitle(c),text:m.text,at:m.at}));}catch(e){}
    try{const ps=await fb.list(`chats/${c.id}/plans`,{where:[['by','==',U.uid]]});ps.forEach(p=>myPlans.push({chat:chatTitle(c),title:p.title,when:p.when}));}catch(e){}
  }
  let myHuddles=[];try{myHuddles=(await fb.list('huddles',{where:[['going','array-contains',U.uid]],limit:100})).map(h=>({title:h.title,role:h.by===U.uid?'host':'joined',when:h.when,place:h.place,status:h.status}));}catch(e){}
  const myComments=[];for(const cp of (S.myCmts||[]).slice(-300)){try{const c=await fb.get(cp);if(c)myComments.push({text:c.text,at:c.at});}catch(e){}}

  // Build a human-readable text report.
  const dt=ms=>ms?new Date(ms).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'';
  const dk=k=>{try{return new Date(k+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});}catch(e){return k;}};
  const L=[], H=t=>{L.push('');L.push(t);L.push('─'.repeat(Math.max(4,t.length)));};
  L.push('KinnFit — your data');
  L.push('Downloaded '+new Date().toLocaleString('en-IN',{dateStyle:'full',timeStyle:'short'}));
  L.push('Account: '+U.email);
  if(social.myCode) L.push('Friend code: '+social.myCode);

  const p=S.profile;
  if(p){ H('Profile');
    if(p.name) L.push('Name: '+p.name);
    if(p.dob) L.push('Date of birth: '+p.dob);
    if(p.height) L.push('Height: '+p.height+' cm');
    if(p.weight) L.push('Weight: '+p.weight+' kg');
    const g=(GOALS.find(x=>x[0]===p.goal)||[])[1]; if(g) L.push('Goal: '+g);
    try{const T=targets(); if(T){L.push('Daily calorie target: '+fmt(T.kLo)+'–'+fmt(T.kHi)+' kcal'); if(T.p!=null) L.push('Protein target: '+T.p+' g');}}catch(e){}
  }

  const wk=Object.keys(S.weights||{}).sort();
  if(wk.length){ H('Weight log ('+wk.length+' days)'); wk.forEach(k=>L.push(dk(k)+': '+S.weights[k]+' kg')); }

  const fk=Object.keys(S.food||{}).filter(k=>(S.food[k]||[]).length).sort();
  if(fk.length){ H('Food log ('+fk.length+' days)');
    fk.forEach(k=>{ L.push(''); L.push(dk(k)+':');
      (S.food[k]||[]).forEach(e=>{const fo=foodOf(e.food); const nm=fo?fo.name:(e.food||'item'); const q=e.qty&&e.qty!==1?' ×'+e.qty:''; const kc=fo?'  '+Math.round(fo.kcal*(e.qty||1))+' kcal':''; const pr=fo&&fo.p?', '+Math.round(fo.p*(e.qty||1))+'g protein':''; L.push('  • '+(e.slot?e.slot+' — ':'')+nm+q+kc+pr);});
    });
  }

  const watk=Object.keys(S.water||{}).filter(k=>S.water[k]).sort();
  if(watk.length){ H('Water (glasses)'); watk.forEach(k=>L.push(dk(k)+': '+S.water[k])); }
  const slk=Object.keys(S.sleep||{}).filter(k=>S.sleep[k]!=null).sort();
  if(slk.length){ H('Sleep (hours)'); slk.forEach(k=>L.push(dk(k)+': '+S.sleep[k])); }

  if((S.sessions||[]).length){ H('Gym sessions ('+S.sessions.length+')');
    S.sessions.slice().sort((a,b)=>a.date<b.date?-1:1).forEach(s=>{ L.push(''); L.push(dk(s.date)+':'); (s.sets||[]).forEach(x=>{const ex=exOf(x.ex); L.push('  • '+(ex?ex.name:(x.ex||'exercise'))+'  '+(x.w||0)+' kg × '+(x.r||0));});});
  }
  if((S.acts||[]).length){ H('Activities'); S.acts.slice().sort((a,b)=>a.date<b.date?-1:1).forEach(a=>L.push(dk(a.date)+': '+a.kind+' · '+a.min+' min')); }

  if(myHuddles.length){ H('Clubs ('+myHuddles.length+')'); myHuddles.forEach(h=>L.push('• '+h.title+'  ['+h.role+']  '+dt(h.when)+(h.place?'  @ '+h.place:''))); }

  if((S.wins||[]).length){ H('Achievements'); (S.wins||[]).forEach(w=>{try{const s=winSummary(w); L.push('• '+s.title+(s.stat?'  '+s.stat:''));}catch(e){L.push('• '+(w.title||w.type||'achievement'));}}); }

  const posts=Object.values(social.myEv||{});
  if(posts.length){ H('Your posts'); posts.forEach(e=>L.push('• '+(e.text||'')+'   ('+dt(e.at)+')')); }
  if(myComments.length){ H('Comments you wrote ('+myComments.length+')'); myComments.forEach(c=>L.push('• '+c.text+'   ('+dt(c.at)+')')); }
  if(myMsgs.length){ H('Messages you sent ('+myMsgs.length+')'); myMsgs.forEach(m=>L.push('['+m.chat+'] '+m.text+'   ('+dt(m.at)+')')); }
  if(myPlans.length){ H('Plans you made'); myPlans.forEach(x=>L.push('• '+x.title+'  ('+dt(x.when)+')  in '+x.chat)); }
  if((social.friends||[]).length){ H('Friends ('+social.friends.length+')'); social.friends.forEach(id=>L.push('• '+((social.pubs[id]||{}).name||id))); }

  L.push(''); L.push('— End of your KinnFit data —');
  const text=L.join('\n'), fname='kinnfit-data-'+today()+'.txt';

  // Save it. iPhone blocks the normal download, so use the Share sheet there; fall back to a download, then to opening it.
  try{
    const file=new File([text],fname,{type:'text/plain'});
    if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:'KinnFit data'}); toast('Saved your data.'); return; }
  }catch(e){ if(e&&e.name==='AbortError') return; }
  const blob=new Blob([text],{type:'text/plain'}), url=URL.createObjectURL(blob);
  try{ const a=document.createElement('a'); a.href=url; a.download=fname; document.body.appendChild(a); a.click(); a.remove(); }catch(e){}
  if(isIOS()){ setTimeout(()=>{try{window.open(url,'_blank');}catch(e){}},150); toast('Opened your data — use Share to save it.'); }
  else { toast('Downloaded your data as a text file.'); }
  setTimeout(()=>{try{URL.revokeObjectURL(url);}catch(e){}},12000);
}
function importOld(){
  try{
    const old=JSON.parse(ls.get('kinn-tracker-v1')||'null'); if(!old) return;
    let n=0;
    Object.keys(old.food||{}).forEach(k=>{const ids=new Set((S.food[k]||[]).map(e=>e.id));(old.food[k]||[]).filter(e=>!ids.has(e.id)).forEach(e=>{addFoodEntry(k,e);});n++;});
    Object.keys(old.weights||{}).forEach(k=>{if(S.weights[k]==null){S.weights[k]=old.weights[k];dayWrite(k,{weight:old.weights[k]});n++;}});
    (old.sessions||[]).forEach(s=>{if(!S.sessions.find(x=>x.date===s.date)){(s.sets||[]).forEach(x=>addSet(s.date,x));n++;}});
    (old.acts||[]).forEach(a=>{if(!S.acts.find(x=>x.date===a.date&&x.kind===a.kind&&x.min===a.min)){addAct(a.date,a.kind,a.min);n++;}});
    if(old.custom&&old.custom.length){const add=old.custom.filter(c=>!S.custom.find(x=>x.id===c.id));S.custom=S.custom.concat(add);if(add.length)saveUser({custom:fb.arrAdd(...add)});}
    ls.set('kinn-imported-'+U.uid,'1'); importOffer=false; render();
    toast('Brought over logs from '+n+' days.');
  }catch(e){toast('Couldn’t read the old logs on this phone.');}
}

// ---------------- feed ----------------
const REACTS=['🔥','💪','👏','🙌'];
function postDayActs(){const l=S.acts.filter(a=>a.date===today());if(!l.length)return;const m=l.reduce((x,a)=>x+a.min,0);
  postEvent('act-'+today(),'activity',l.length===1?(ACT_VERB[l[0].kind]||'moved')+' · '+l[0].min+' min':'moved '+m+' min today · '+[...new Set(l.map(a=>a.kind.toLowerCase()))].join(', '));}
const ACT_VERB={Walk:'went for a walk',Run:'went for a run',Cycle:'went cycling',Swim:'went swimming',Hike:'went hiking',Yoga:'did yoga',Sport:'played sport',Dance:'went dancing'};
function postEvent(id,kind,text){
  if(!U||deleting||S.shareFeed===false) return;
  fb.set(`public/${U.uid}/events/${id}`,{kind:kind,text:String(text).slice(0,120),at:fb.now()},true).catch(()=>{});
  feedAt=0;
}
let feedAt=0;
async function loadFeed(force){
  if(!U) return; if(!force&&Date.now()-feedAt<180000) return; feedAt=Date.now();
  // Only ask for posts from friends who were active this week (others can't have new posts), 6 each: far fewer database reads.
  const wk=addDays(today(),-7);
  const ids=[U.uid].concat(social.friends.filter(id=>!S.blocked.includes(id)&&(!social.pubs[id]||lastDayOf(social.pubs[id])>=wk||!social.pubs[id].lastActive)));
  const cutoff=Date.now()-7*864e5, out=[];
  await Promise.all(ids.map(async id=>{try{const rows=await fb.list(`public/${id}/events`,{where:[['at','>=',new Date(cutoff)]],orderBy:['at','desc'],limit:6});rows.forEach(r=>{if((r.at||0)>cutoff)out.push(Object.assign({uid:id},r));});}catch(e){}}));
  social.feed=out.sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,60); social.feedLoaded=true; render();
  loadMyEvents();
}
// "Seen by" only counts a post once it has actually been on your screen.
let seenQ=new Map(), seenT=null, seenObs=null;
function watchSeen(){
  if(!('IntersectionObserver' in window)){return;}
  if(!seenObs) seenObs=new IntersectionObserver(es=>{es.forEach(en=>{if(!en.isIntersecting)return;const el=en.target,uid=el.dataset.evu,id=el.dataset.evid;seenObs.unobserve(el);
    const ev=(social.feed||[]).find(e=>e.uid===uid&&e.id===id); if(!ev||uid===U.uid||(ev.seen&&ev.seen[U.uid]))return;
    ev.seen=Object.assign({},ev.seen||{},{[U.uid]:Date.now()}); seenQ.set(uid+'/'+id,{uid,id});});
    clearTimeout(seenT); seenT=setTimeout(flushSeen,1500);},{threshold:0.6});
  document.querySelectorAll('[data-evid]').forEach(el=>seenObs.observe(el));
}
function flushSeen(){if(!U||deleting||!seenQ.size)return;const ops=[...seenQ.values()].slice(0,25).map(x=>{const d={};d['seen.'+U.uid]=fb.now();return {op:'update',path:`public/${x.uid}/events/${x.id}`,data:d};});seenQ.clear();fb.batch(ops).catch(()=>{});}
function personName(uid){return uid===U.uid?'You':((social.pubs[uid]||{}).name||'A friend');}
function reactSummary(ev){
  const rx=ev.reactions||{}, who=Object.keys(rx).filter(k=>rx[k]&&k!==U.uid), seen=Object.keys(ev.seen||{}).filter(k=>k!==U.uid);
  return {who:who, seen:seen};
}
function feedItem(ev){
  const mine=ev.uid===U.uid, name=personName(ev.uid);
  const rx=ev.reactions||{}, counts={}; Object.values(rx).forEach(e=>{if(e)counts[e]=(counts[e]||0)+1;}); const myR=rx[U.uid]||'';
  const raw=String(ev.text||'').replace(/^joined kinn(?!fit)\b/i,'joined KinnFit'), text=mine?raw.replace(/^is /,'are '):raw, rs=reactSummary(ev);
  const nc=Math.max(0,ev.nc||0), fid='cmt-'+ev.uid+'-'+ev.id;
  const seenLine=mine?`<button class="seenline" data-act="reactors" data-uid="${esc(ev.uid)}" data-id="${esc(ev.id)}">👀 Seen by ${rs.seen.length}</button>`:`<button class="seenline" data-act="postreport" data-uid="${esc(ev.uid)}" data-id="${esc(ev.id)}" data-text="${esc(raw.slice(0,200))}" aria-label="Report ${esc(name)}’s post">⚑ Report</button>`;
  return `<div class="feeditem ${ev.kind==='win'?'winitem':''}" ${mine?'':`data-evu="${esc(ev.uid)}" data-evid="${esc(ev.id)}"`}>${mine?av(ev.uid,myName(),40):`<button data-act="friend" data-uid="${esc(ev.uid)}" aria-label="${esc(name)}" style="border-radius:50%;align-self:flex-start">${av(ev.uid,name,40)}</button>`}<div class="grow" style="min-width:0"><div class="feedtext">${ev.kind==='win'?'<span class="wintag">🏆 Achievement</span>':''}<b>${esc(name)}</b> ${esc(text)}</div><div class="meta">${timeLabel(ev.at)}</div>
    ${nc?`<button class="cmtlink" data-act="cmts" data-uid="${esc(ev.uid)}" data-id="${esc(ev.id)}">💬 ${nc===1?'View 1 comment':'View all '+nc+' comments'}</button>`:''}
    <form class="cmtform" data-uid="${esc(ev.uid)}" data-id="${esc(ev.id)}"><label class="sr" for="${esc(fid)}">Comment on ${mine?'your':esc(name)+'’s'} post</label><input class="cmtin" id="${esc(fid)}" maxlength="280" autocomplete="off" placeholder="${mine?'Reply…':'Comment…'}"><button class="cmtsend" type="submit" aria-label="Send comment">${ICON.send}</button></form>${seenLine}</div></div>`;
}
// ---- comments on feed posts (public/<owner>/events/<post>/comments). Only the owner and their friends can read or write. ----
let cmtCache={};
async function loadComments(uid,id){try{cmtCache[uid+'/'+id]=await fb.list(`public/${uid}/events/${id}/comments`,{orderBy:['at','asc'],limit:100});}catch(e){cmtCache[uid+'/'+id]=null;}if(view.sheet&&view.sheet.type==='cmts')renderLayer();}
async function postComment(uid,id,text,input){
  text=String(text||'').trim().slice(0,280); if(!text||!U||deleting) return;
  if(hasBadWords(text)){toast(BAD_MSG);return;}
  const ev=(social.feed||[]).find(x=>x.uid===uid&&x.id===id), k='cm'+uid+id; if(!busyStart(k)) return;
  const cid='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6), path=`public/${uid}/events/${id}/comments/${cid}`;
  try{
    await fb.batch([{op:'set',path,data:{from:U.uid,name:firstName(myName()),text,at:fb.now()}},{op:'update',path:`public/${uid}/events/${id}`,data:{nc:fb.inc(1)}}]);
    if(input) input.value='';
    if(ev) ev.nc=(ev.nc||0)+1;
    const list=cmtCache[uid+'/'+id]; if(list) list.push({id:cid,from:U.uid,name:firstName(myName()),text,at:Date.now()});
    S.myCmts=(S.myCmts||[]).concat([path]).slice(-300); saveUser({myCmts:fb.arrAdd(path)});
    if(uid!==U.uid){ sendNotif(uid,'cm_'+cid,{kind:'comment',text:text.slice(0,140),ref:id}); pushSend({t:'cmt',owner:uid,ev:id,c:cid}); bumpC('react'); bumpStat('reacts'); }
    else { // tell friends who commented on your post that you replied
      const others=[...new Set((cmtCache[uid+'/'+id]||[]).map(c=>c.from).filter(f=>f!==U.uid&&social.friends.includes(f)))].slice(0,10);
      others.forEach(f=>sendNotif(f,'cr_'+cid+'_'+f,{kind:'comment',text:text.slice(0,140),ref:id}));
      if(others.length) pushSend({t:'cmt',owner:uid,ev:id,c:cid,to:others});
    }
    render(); if(view.sheet&&view.sheet.type==='cmts') renderLayer(); if(storyState){toast('Comment sent.');renderStory();}
  }catch(e){ toast('Couldn’t post your comment. Check your connection and try again.'); }
  busyEnd(k);
}
async function deleteComment(uid,id,cid){
  try{ await fb.batch([{op:'delete',path:`public/${uid}/events/${id}/comments/${cid}`},{op:'update',path:`public/${uid}/events/${id}`,data:{nc:fb.inc(-1)}}]);
    if(uid!==U.uid) fb.del(`notifs/${uid}/items/cm_${cid}`).catch(()=>{}); // take back the notification too
    const key=uid+'/'+id; cmtCache[key]=(cmtCache[key]||[]).filter(c=>c.id!==cid);
    const ev=(social.feed||[]).find(x=>x.uid===uid&&x.id===id); if(ev) ev.nc=Math.max(0,(ev.nc||1)-1);
    const path=`public/${uid}/events/${id}/comments/${cid}`; if((S.myCmts||[]).includes(path)){S.myCmts=S.myCmts.filter(x=>x!==path);saveUser({myCmts:fb.arrDel(path)});}
    toast('Comment deleted.'); render(); renderLayer();
  }catch(e){ toast('Couldn’t delete the comment. Try again.'); }
}
// Deleting one of your posts also deletes its comments.
async function delEventWithComments(path){
  try{const cs=await fb.list(path+'/comments',{limit:100});for(const c of cs)await fb.del(path+'/comments/'+c.id).catch(()=>{});}catch(e){}
  return fb.del(path);
}
function cmtsSheetHTML(s){
  const key=s.uid+'/'+s.id, list=cmtCache[key], ev=(social.feed||[]).find(x=>x.uid===s.uid&&x.id===s.id)||(social.myEv||{})[s.id], owner=s.uid===U.uid;
  const head=ev?`<div class="quote"><b>${esc(personName(s.uid))}</b> ${esc(ev.text||'')}</div>`:'';
  const body=list===undefined?`<div class="hempty" style="margin:0"><span class="spin" aria-hidden="true"></span></div>`
    :list===null?`<span class="small-note">Couldn’t load comments. Check your connection.</span>`
    :!list.length?`<span class="small-note">No comments yet. Say something nice!</span>`
    :`<div class="cmtlist">${list.filter(c=>!S.blocked.includes(c.from)).map(c=>`<div class="cmt">${av(c.from,c.name,32)}<div class="grow" style="min-width:0"><div class="cmtbubble"><b>${c.from===U.uid?'You':esc(c.name||personName(c.from))}</b> ${esc(c.from===U.uid?c.text:maskBad(c.text))}</div><span class="meta">${timeLabel(c.at)}</span></div>${c.from===U.uid||owner?`<button class="hx" data-act="cmtdel" data-uid="${esc(s.uid)}" data-id="${esc(s.id)}" data-cid="${esc(c.id)}" aria-label="Delete comment">×</button>`:''}${c.from!==U.uid?`<button class="hx" data-act="cmtreport" data-uid="${esc(s.uid)}" data-id="${esc(s.id)}" data-cid="${esc(c.id)}" aria-label="Report comment" title="Report">⚑</button>`:''}</div>`).join('')}</div>`;
  return `<h2>Comments</h2>${head}${body}
    <form class="cmtform big" data-uid="${esc(s.uid)}" data-id="${esc(s.id)}"><label class="sr" for="cmtsheetin">Write a comment</label><input class="cmtin" id="cmtsheetin" maxlength="280" autocomplete="off" placeholder="${owner?'Reply…':'Add a comment…'}"><button class="cmtsend" type="submit" aria-label="Send comment">${ICON.send}</button></form>`;
}
function vFeed(){
  if(!social.feedLoaded){loadFeed(true);return skelList(3);}
  const items=social.feed||[];
  return `<button class="cta" data-act="sheet" data-sheet="achieve">${gi('trophy')} Share an achievement ${ICON.arrow}</button>${S.shareFeed===false?`<div class="banner">Sharing is off, so friends don’t see your workouts here.<button data-act="sharefeed">Turn on</button></div>`:''}
  <section class="card">${items.length?`<div class="list">${items.map(feedItem).join('')}</div>`:`<span class="small-note">${social.friends.length?'Nothing yet this week. Log a workout or a walk and it shows up here for your friends.':'When you and your friends move, it shows up here. Add friends from the Friends tab.'}</span>`}</section>
  <p class="small-note">Shows workouts, walks, new bests and streaks from the last 7 days. Never food or weight. <button class="linkbtn" style="font-size:12.5px" data-act="feedrefresh">Refresh</button></p>`;
}

// ---------------- usage stats (anonymous: days active and counts, for the owner dashboard) ----------------
let statT;
function bumpStat(k){ if(!U) return; S.stats=S.stats||{}; S.stats[k]=(S.stats[k]||0)+1; scheduleStats(); }
function scheduleStats(){clearTimeout(statT);statT=setTimeout(saveStats,2500);}
function saveStats(){
  if(!U||deleting) return; const st=S.stats||{}; const act=new Set(st.active||[]); act.add(today());
  st.active=[...act].sort().slice(-90); st.joined=st.joined||today(); S.stats=st;
  fb.set('stats/'+U.uid,{joined:st.joined,active:st.active,msgs:st.msgs||0,reacts:st.reacts||0,plans:st.plans||0,updatedAt:fb.now()},true).catch(()=>{});
}

// ---------------- plans and group goals ----------------
const PLAN_KINDS=['Run','Walk','Gym','Yoga','Cycle','Sport','Hike'];
function planTime(ms){const d=new Date(ms),k=dayKey(d);const day=k===today()?'Today':k===addDays(today(),1)?'Tomorrow':d.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});return day+', '+d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});}
function toLocalInput(d){const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes());}
let planUnsub=null, plansAt=0;
function watchPlans(id){ if(planUnsub)planUnsub(); social.chatPlans=[]; planUnsub=fb.watch(`chats/${id}/plans`,{where:[['when','>=',new Date(Date.now()-3*3600e3)]],orderBy:['when','asc']},rows=>{social.chatPlans=rows;renderPlans();},()=>{}); }
async function ensurePubs(ids){const need=ids.filter(id=>id!==U.uid&&!social.pubs[id]);await Promise.all(need.map(async id=>{try{const p=await fb.get('public/'+id);if(p)social.pubs[id]=p;}catch(e){}}));}
function memberName(c,m){if(m===U.uid)return 'You';const real=(social.pubs[m]&&social.pubs[m].name)||(c&&c.type==='dm'&&(c.names||{})[m])||'Member';const nick=c&&c.nicks&&c.nicks[m];return nick?nick+' ('+real+')':real;}
function renderPlans(){
  const el=$('#plans'); if(!el) return; const c=social.chats.find(x=>x.id===view.chat); if(!c){el.innerHTML='';el.hidden=true;return;}
  let html='';
  if(c.type==='group'&&c.goal){const tot=c.members.reduce((s,m)=>s+(m===U.uid?weekMinutes():liveWeekMin(social.pubs[m])),0);
    html+=`<div class="goalbar"><div class="row between"><span class="label">Group goal · last 7 days</span><span class="label num">${fmt(tot)} / ${fmt(c.goal)} min</span></div><div class="bar"><span style="width:${Math.min(100,tot/c.goal*100)}%;background:var(--indigo)"></span></div>${tot>=c.goal?'<span class="small-note" style="color:var(--good)">Goal reached. Nice work, everyone 🎉</span>':''}</div>`;}
  const admin=(c.admins||[]).includes(U.uid);
  (social.chatPlans||[]).forEach(p=>{const going=(p.going||[]).includes(U.uid);const names=(p.going||[]).map(m=>memberName(c,m));
    html+=`<div class="plan"><div class="grow" style="min-width:0"><div class="name">📅 ${esc(p.title)}</div><div class="meta">${planTime(p.when)}${p.place?' · '+esc(p.place):''}</div><div class="meta">${names.length} going${names.length?': '+esc(names.slice(0,4).join(', '))+(names.length>4?'…':''):''}</div></div>
    <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end"><button class="chip" aria-pressed="${going}" data-act="planin" data-id="${esc(p.id)}">${going?'Going ✓':'I’m in'}</button>${p.by===U.uid||admin?`<button class="linkbtn" style="font-size:12px" data-act="plancancel" data-id="${esc(p.id)}">Cancel plan</button>`:''}</div></div>`;});
  el.innerHTML=html; el.hidden=!html;
}
async function refreshAllPlans(force){
  if(!U||(!force&&Date.now()-plansAt<120000)) return; plansAt=Date.now();
  const out=[], since=new Date(Date.now()-3600e3);
  await Promise.all(social.chats.filter(c=>!isHiddenChat(c)).map(async c=>{try{const rows=await fb.list(`chats/${c.id}/plans`,{where:[['when','>=',since]],orderBy:['when','asc'],limit:5});rows.forEach(r=>out.push(Object.assign({chatId:c.id,chatName:chatTitle(c)},r)));}catch(e){}}));
  social.allPlans=out.sort((a,b)=>a.when-b.when); render();
}
function nextPlanCard(){
  const all=(social.allPlans||[]).filter(p=>p.when>Date.now()-3600e3); if(!all.length) return '';
  const p=all.find(x=>(x.going||[]).includes(U.uid))||all[0], going=(p.going||[]).includes(U.uid);
  return `<section class="block peach" aria-label="Next plan"><span style="font-size:13px;font-weight:700;opacity:.75">${going?'Your next plan':'Plan in '+esc(p.chatName)}</span>
    <span style="font-size:20px;font-weight:800;letter-spacing:-.02em">📅 ${esc(p.title)}</span><span style="font-size:14px;font-weight:600">${planTime(p.when)}${p.place?' · '+esc(p.place):''} · ${(p.going||[]).length} going</span>
    <div class="row" style="margin-top:6px">${going?'':`<button class="cta small" data-act="planin" data-id="${esc(p.id)}" style="flex:1;justify-content:center">I’m in</button>`}<button class="cta small" data-act="openchat" data-id="${esc(p.chatId)}" style="flex:1;justify-content:center;background:#fff;color:#16161D">Open chat</button></div></section>`;
}

// ---------------- starter week ----------------
const STARTER_GROUPS=[['track','Track'],['social','Friends'],['explore','Explore']];
const STARTER=[
  ['meal','track','Log a meal','food','Log food'],
  ['gym','track','Log a gym session','gym','Log workout'],
  ['move','track','Walk, run or do a class (20+ min)','activity','Log activity'],
  ['weight','track','Log your weight','progress','Log weight'],
  ['daily','track','Log water or sleep','today','Add water'],
  ['win','track','Save an achievement','achieve','Save a win'],
  ['friend','social','Add a friend','people','Add friend'],
  ['react','social','Comment on a friend’s post','home','Open feed'],
  ['msg','social','Send a message','chats','Open chats'],
  ['shout','social','Send a shout-out','people','Pick a friend'],
  ['story','social','Watch a friend’s story','home','Open stories'],
  ['fav','social','Star a favourite friend','people','Pick friends'],
  ['plan','explore','Join or make a plan in a group','chats','Open chats'],
  ['nearby','explore','Check Clubs near you (on 3 days)','nearby','Find a Club'],
  ['alerts','explore','Check notifications (on 3 days)','alerts','Open'],
  ['feedback','explore','Send feedback, an idea or a bug','feedback','Send feedback'],
  ['streak','explore','Log something 3 days in a row','today','Log today']
];
const STARTER_N=3, STARTER_DAYS=21;
function cnt(k){return ((S.flags||{}).c||{})[k]||0;}
// Highest count reached, so deleting an achievement or unfriending doesn't take ticks away.
function keepBest(k,n){const b=cnt('best_'+k);if(n>b&&b<STARTER_N){const v=Math.min(n,STARTER_N);S.flags=S.flags||{};S.flags.c=S.flags.c||{};S.flags.c['best_'+k]=v;saveUser({flags:{c:{['best_'+k]:v}}});}return Math.max(n,b);}
function bumpC(k,perDay){if(!U||!S||deleting)return;S.flags=S.flags||{};const c=S.flags.c=S.flags.c||{};if((c[k]||0)>=STARTER_N)return;const patch={};if(perDay){if(c[k+'_d']===today())return;c[k+'_d']=today();patch[k+'_d']=c[k+'_d'];}c[k]=(c[k]||0)+1;patch[k]=c[k];saveUser({flags:{c:patch}});}
function starterCount(k){switch(k){
  case 'meal':{let n=0;Object.keys(S.food).forEach(d=>{n+=new Set((S.food[d]||[]).map(e=>e.slot)).size;});return n;}
  case 'gym':return S.sessions.filter(s=>s.sets.length).length;
  case 'move':return S.acts.filter(a=>a.min>=20).length;
  case 'weight':return Object.keys(S.weights).filter(k=>S.weights[k]!=null).length;
  case 'daily':return new Set(Object.keys(S.water||{}).filter(k=>S.water[k]).concat(Object.keys(S.sleep||{}).filter(k=>S.sleep[k]!=null))).size;
  case 'win':return keepBest('win',(S.wins||[]).length);
  case 'friend':return keepBest('friend',social.friends.length);
  case 'fav':return keepBest('fav',(S.favFriends||[]).filter(id=>social.friends.includes(id)).length);
  case 'streak':return keepBest('streak',activity().streak);
  default:return cnt(k);}}
function starterLive(){
  const ch=S.challenge; if(!ch||ch.hidden) return null;
  const dayN=Math.round((new Date(today())-new Date(ch.start))/864e5)+1;
  const rows=STARTER.map(t=>({t:t,n:Math.min(STARTER_N,starterCount(t[0]))}));
  const steps=rows.reduce((a,r)=>a+r.n,0), tasks=rows.filter(r=>r.n>=STARTER_N).length;
  return {ch:ch,dayN:dayN,rows:rows,steps:steps,tasks:tasks,all:tasks===STARTER.length,total:STARTER.length*STARTER_N};
}
const pips=(n)=>`<span class="pips" aria-label="${n} of ${STARTER_N}">${[0,1,2].map(i=>`<i class="${i<n?'on':''}"></i>`).join('')}</span>`;
function starterEndCard(L){
  if(L.ch.endSeen) return '';
  return `<section class="card" aria-label="Starter challenge finished"><h2 style="font-size:17px">Your starter challenge has ended</h2><span style="font-weight:700">You finished ${L.tasks} of ${STARTER.length} tasks in ${STARTER_DAYS} days${L.tasks>=12?' 🎉':''}.</span>
    <span class="small-note">${L.tasks>=STARTER.length-2?'Brilliant start.':'The ones you did are the habits that stick. Keep going with your crew.'}</span><button class="chip" data-act="starterend" style="align-self:flex-start">OK</button></section>`;
}
function starterCard(){
  const L=starterLive(); if(!L) return '';
  if(L.all&&!L.ch.done){L.ch.done=today();saveUser({challenge:L.ch});postEvent('starter','starter','finished the starter challenge 🎉');setTimeout(()=>{toast('🎉 Starter challenge complete! You’ve used everything KinnFit does.');confetti();},300);}
  if(L.all&&L.ch.done!==today()) return '';
  if(!L.all&&L.dayN>STARTER_DAYS) return starterEndCard(L);
  const seg=view.stSeg||(STARTER_GROUPS.find(g=>L.rows.some(r=>r.t[1]===g[0]&&r.n<STARTER_N))||STARTER_GROUPS[0])[0];
  const next=L.rows.find(r=>r.t[1]===seg&&r.n<STARTER_N);
  return `<section class="card" aria-label="Starter challenge"><div class="row between"><h2 style="font-size:17px">${L.all?'Starter challenge complete 🎉':'Your starter challenge'}</h2><span class="label num">${L.tasks} of ${STARTER.length} done</span></div>
    <div class="bar"><span style="width:${L.steps/L.total*100}%;background:var(--indigo)"></span></div>
    <div class="seg" style="grid-template-columns:repeat(3,1fr)" role="tablist" aria-label="Challenge group">${STARTER_GROUPS.map(g=>{const gr=L.rows.filter(r=>r.t[1]===g[0]),d=gr.filter(r=>r.n>=STARTER_N).length;return `<button role="tab" aria-selected="${seg===g[0]}" data-act="stseg" data-seg="${g[0]}">${g[1]} <span class="num" style="opacity:.6">${d}/${gr.length}</span></button>`;}).join('')}</div>
    <div class="list">${L.rows.filter(r=>r.t[1]===seg).map(r=>{const ok=r.n>=STARTER_N;return `<button class="item" data-act="starter" data-go="${r.t[3]}" style="text-align:left;width:100%;padding:9px 0"><span class="tick ${ok?'ok':''}" aria-hidden="true">${ok?'✓':''}</span><span class="grow" style="font-weight:700;font-size:14px;${ok?'text-decoration:line-through;color:var(--muted)':''}">${esc(r.t[2])}</span>${pips(r.n)}${!ok&&next&&next.t[0]===r.t[0]?`<span class="chip" style="padding:5px 10px;white-space:nowrap">${esc(r.t[4])}</span>`:''}</button>`;}).join('')}</div>
    ${L.all?'':`<span class="small-note">Day ${Math.max(1,L.dayN)} of ${STARTER_DAYS}. Do each one on 3 different days so it sticks. Something broken or slow? Tell us in Send feedback.</span>`}</section>`;
}

// ---------------- weekly recap ----------------
function weekStats(end){let mins=0,days=0,sets=0,kcal=0,kd=0;for(let i=0;i<7;i++){const k=addDays(end,-i);if(activeOn(k))days++;const s=S.sessions.find(x=>x.date===k);if(s){sets+=s.sets.length;mins+=s.sets.length*3;}S.acts.filter(a=>a.date===k).forEach(a=>mins+=a.min);const t=dayTotals(k).kcal;if(t>300){kcal+=t;kd++;}}return {mins,days,sets,kcal:kd?kcal/kd:0};}
function recapCard(always){
  const dow=new Date().getDay(); if(!always&&dow!==0&&dow!==1) return '';
  const end=(!always&&dow===1)?addDays(today(),-1):today(), w=weekStats(end), p=weekStats(addDays(end,-7));
  if(!always&&!w.days) return '';
  const cmp=(a,b,u)=>b?`<span class="meta" style="color:${a>=b?'var(--good)':'var(--muted)'}">${a>=b?'+':'−'}${fmt(Math.abs(a-b))}${u} vs the week before</span>`:'';
  const wa=avg7(end), wp=avg7(addDays(end,-7));
  const rows=[['Active minutes',fmt(w.mins),cmp(w.mins,p.mins,' min')],['Days you logged',w.days+' of 7',cmp(w.days,p.days,'')],['Gym sets',fmt(w.sets),cmp(w.sets,p.sets,'')]];
  if(w.kcal) rows.push(['Average calories',fmt(w.kcal)+' kcal','']);
  {let sl=0,sn=0,wt=0,wn=0;for(let i=0;i<7;i++){const k=addDays(end,-i);if((S.sleep||{})[k]!=null){sl+=S.sleep[k];sn++;}if((S.water||{})[k]){wt+=S.water[k];wn++;}}
   if(sn) rows.push(['Average sleep',r1(sl/sn)+' h','']); if(wn) rows.push(['Average water',r1(wt/wn)+' glasses','']);}
  if(wa&&wp) rows.push(['Weight, 7-day average',r1(wa)+' kg',`<span class="meta">${kgDiff(wa,wp,'the week before')}</span>`]);
  return `<section class="card" aria-label="Your week"><div class="row between"><h2 style="font-size:17px">${always?'Your last 7 days':'Your week in KinnFit'}</h2><button class="chip" data-act="sharerecap">Share</button></div>
    <div class="list">${rows.map(r=>`<div class="item"><div class="grow"><div class="name">${r[0]}</div>${r[2]}</div><span class="num" style="font-weight:800">${r[1]}</span></div>`).join('')}</div></section>`;
}
async function shareRecap(){
  const w=weekStats(today()), url=location.origin+location.pathname+'?add='+social.myCode;
  const text=`My week on KinnFit: ${fmt(w.mins)} active minutes, ${w.days} of 7 days logged${w.sets?', '+w.sets+' gym sets':''}. Join me with my code ${social.myCode}:`;
  if(navigator.share){try{await navigator.share({title:'My week on KinnFit',text:text,url:url});}catch(e){}}
  else{try{await navigator.clipboard.writeText(text+' '+url);toast('Copied. Paste it anywhere.');}catch(e){toast(text);}}
}

// ---------------- people nearby ----------------
const INTERESTS=['Running','Gym','Walking','Yoga','Cycling','Sport','Dance','Hiking'];
// Neighbourhood centres for people who'd rather not share GPS (or whose browser blocks it).
const AREAS=[['Koramangala',12.9352,77.6245],['HSR Layout',12.9116,77.6389],['Indiranagar',12.9784,77.6408],['BTM Layout',12.9166,77.6101],['Bellandur',12.9304,77.6784],['Marathahalli',12.9569,77.7011],['Whitefield',12.9698,77.7500],['Electronic City',12.8452,77.6602],['Jayanagar',12.9250,77.5938],['JP Nagar',12.9063,77.5857],['Banashankari',12.9255,77.5468],['MG Road',12.9756,77.6050],['Malleshwaram',13.0035,77.5640],['Hebbal',13.0358,77.5970]];
const cellOf=(lat,lng)=>Math.floor(lat*100)+'_'+Math.floor(lng*100);
function neighbourCells(c){const [a,b]=c.split('_').map(Number),out=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)out.push((a+i)+'_'+(b+j));return out;}
function getPos(){if(fb.isDemo)return Promise.resolve({latitude:12.9352,longitude:77.6245});return new Promise((res,rej)=>{if(!navigator.geolocation)return rej({code:9});navigator.geolocation.getCurrentPosition(p=>res(p.coords),e=>rej(e),{enableHighAccuracy:false,timeout:12000,maximumAge:600000});});}
function untilLabel(ms){if(ms-Date.now()>7*864e5)return 'you turn it off';const d=new Date(ms);return (dayKey(d)===today()?'':(d.getDate()+' '+MON[d.getMonth()]+', '))+d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});}
// Nearby profiles live in ~1 km squares (near/<square>/people/<you>), so nobody can list the whole city in one go.
const nearPath=(cell,uid)=>`near/${cell}/people/${uid||U.uid}`;
async function goNearby(o){
  toast('People nearby has been retired. Try Clubs instead.'); return;
  const ar=o.pick&&AREAS.find(x=>x[0]===o.pick), c=ar?{latitude:ar[1],longitude:ar[2]}:await getPos(), cell=cellOf(c.latitude,c.longitude), until=new Date(Date.now()+o.hours*3600e3);
  const doc={name:myName(),avatar:avString(),area:(o.area||'').slice(0,40),cell:cell,interests:(o.interests||[]).slice(0,6),until:until,active:activity().lastActive||'',hide:S.blocked.slice(-50)};
  const old=social.myNearby&&social.myNearby.cell; if(old&&old!==cell) fb.del(nearPath(old)).catch(()=>{});
  await fb.set(nearPath(cell),doc);
  social.myNearby=Object.assign({},doc,{until:until.getTime()}); S.nearbyPrefs={area:doc.area,interests:doc.interests,pick:o.pick||null};
  if(o.pick) S.homeArea=o.pick;
  saveUser({nearbyPrefs:S.nearbyPrefs,nearbyCell:cell,homeArea:S.homeArea||null}); ls.set('kinn-cell',cell);
  bumpC('nearby',true);
  await loadNearby(cell);
}
async function loadMyNearby(u){
  if(!ls.get('kinn-nb2-'+U.uid)){fb.del('nearby/'+U.uid).then(()=>ls.set('kinn-nb2-'+U.uid,'1')).catch(()=>{});}
  const cell=(u&&u.nearbyCell)||ls.get('kinn-cell'); if(!cell) return;
  // People nearby was replaced by Club in v3.2: remove any old entry so nobody stays visible.
  try{const nb=await fb.get(nearPath(cell)); if(nb) fb.del(nearPath(cell)).catch(()=>{}); social.myNearby=null;}catch(e){}
}
async function stopNearbyDoc(){const m=social.myNearby;const cell=(m&&m.cell)||ls.get('kinn-cell');if(cell){try{await fb.del(nearPath(cell));}catch(e){}}}
async function loadNearby(cell){
  social.nearby=[]; return;
  cell=cell||(social.myNearby&&social.myNearby.cell)||ls.get('kinn-cell'); if(!cell) return;
  try{
    const now=Date.now(), out=[];
    await Promise.all(neighbourCells(cell).map(async c=>{try{const rows=await fb.list(`near/${c}/people`,{limit:30});rows.forEach(r=>out.push(r));}catch(e){}}));
    social.nearby=out.filter(r=>r.id!==U.uid&&(r.until||0)>now&&!S.blocked.includes(r.id)&&!(r.hide||[]).includes(U.uid)&&!social.friends.includes(r.id)).slice(0,40).map(r=>Object.assign(r,{dist:r.cell===cell?'Under 1 km':'About 1–2 km'}));
  }catch(e){social.nearby=[];}
  render();
}
async function refreshMyNearby(){
  return;
  const m=social.myNearby; if(!m||m.until<Date.now()) return;
  if(S.nearbyPrefs&&S.nearbyPrefs.pick){loadNearby(m.cell);return;}
  try{const c=await getPos(),cell=cellOf(c.latitude,c.longitude);if(cell!==m.cell){const doc=Object.assign({},m,{cell:cell,active:activity().lastActive||'',until:new Date(m.until)});delete doc.id;delete doc.dist;await fb.set(nearPath(cell),doc);fb.del(nearPath(m.cell)).catch(()=>{});m.cell=cell;ls.set('kinn-cell',cell);saveUser({nearbyCell:cell});}}catch(e){}
  loadNearby();
}
async function stopNearby(){await stopNearbyDoc(); social.myNearby=null; social.nearby=[]; render(); toast('You’re no longer shown to people nearby.');}
// ---------------- area activity (anonymous counts per area per week) ----------------
function weekKey(k){const d=new Date((k||today())+'T00:00');const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);return dayKey(d);}
function areaId(a){return String(a).replace(/[^A-Za-z]/g,'')+'_'+weekKey();}
function countArea(min){
  if(!U||deleting||!S.homeArea) return;
  const id=areaId(S.homeArea), m=Math.max(1,Math.min(300,Math.round(min||1)));
  fb.update('areas/'+id,{w:fb.inc(1),m:fb.inc(m)}).catch(()=>fb.set('areas/'+id,{area:String(S.homeArea).replace(/[^A-Za-z]/g,''),week:weekKey(),w:1,m:m}).catch(()=>{}));
}
let areasAt=0;
async function loadAreas(force){
  if(!U||(!force&&Date.now()-areasAt<600000)) return; areasAt=Date.now();
  const wk=weekKey(), out=[];
  await Promise.all(AREAS.map(async a=>{try{const d=await fb.get('areas/'+a[0].replace(/[^A-Za-z]/g,'')+'_'+wk);if(d)out.push({name:a[0],w:d.w||0,m:d.m||0});}catch(e){}}));
  social.areas=out.sort((a,b)=>b.w-a.w); render();
}
function areaCard(){
  const list=(social.areas||[]).filter(a=>a.w>=5), mine=S.homeArea;
  const me=list.find(a=>a.name===mine);
  return `<section class="card" aria-label="Your area this week"><div class="row between"><h2 style="font-size:17px">🏙️ This week near you</h2><button class="linkbtn" style="font-size:12.5px" data-act="sheet" data-sheet="homearea">${mine?'Change area':'Pick your area'}</button></div>
    ${mine?`<span style="font-weight:700">${me?`${fmt(me.w)} workouts and ${fmt(me.m)} active minutes in ${esc(mine)} this week`:`Not enough activity in ${esc(mine)} yet this week. Yours counts!`}</span>`:'<span class="small-note">Pick your area to add your workouts to its weekly total. Only totals are shown, never names.</span>'}
    ${list.length>1?`<div class="list">${list.slice(0,5).map((a,i)=>`<div class="item"><span class="num" style="width:22px;font-weight:800">${i+1}</span><span class="grow name">${esc(a.name)}${a.name===mine?' <span class="meta">· you</span>':''}</span><span class="small-note num">${fmt(a.w)} workouts</span></div>`).join('')}</div>`:''}
    <span class="small-note">Areas with fewer than 5 workouts this week are hidden.</span></section>`;
}
async function requestNearby(uid,name){
  if(social.reqIn.find(r=>r.from===uid)){await acceptReq(uid);return;}
  const k='kinn-nreq-'+today(), n=+(ls.get(k)||0);
  if(n>=10){toast('You’ve sent 10 requests today. Try again tomorrow.');return;}
  try{await fb.set(`requests/${U.uid}_${uid}`,{from:U.uid,to:uid,fromName:myName(),toName:String(name).slice(0,40),at:fb.now()});ls.set(k,String(n+1));toast('Request sent to '+name+'.');pushSend({t:'req',to:uid});}
  catch(e){toast('Request already sent.');}
}
function nearbyCard(){
  const mine=social.myNearby&&social.myNearby.until>Date.now()?social.myNearby:null;
  if(!mine) return `<section class="card" aria-label="People nearby"><h2 style="font-size:17px">People nearby</h2><span class="small-note">Find people around you who also move. Only your first name and rough area are shown, and only for as long as you choose.</span><button class="cta ghost" data-act="sheet" data-sheet="nearby">Show me people nearby</button></section>`;
  const list=social.nearby||[];
  return `<section class="card" aria-label="People nearby"><div class="row between"><h2 style="font-size:17px">People nearby</h2><button class="linkbtn" style="font-size:12.5px" data-act="nearbyrefresh">Refresh</button></div>
    <span class="small-note">You’re visible${mine.area?' near '+esc(mine.area):''} until ${esc(untilLabel(mine.until))}. <button class="linkbtn" style="font-size:12.5px" data-act="nearbystop">Stop showing me</button></span>
    ${list.length?`<div class="list">${list.map(p=>{const st=statusOf({lastActive:p.active});const reqd=social.reqOut.some(r=>r.to===p.id);return `<div class="item">${av(p.id,p.name,40,st.on)}<div class="grow" style="min-width:0"><div class="name">${esc(p.name)}</div><div class="meta">${esc(p.dist)}${p.area?' · '+esc(p.area):''}</div>${(p.interests||[]).length?`<div class="meta">${esc(p.interests.join(', '))}</div>`:''}</div>${reqd?'<span class="small-note">Requested</span>':`<button class="chip" data-act="nearbyadd" data-uid="${esc(p.id)}" data-name="${esc(p.name)}">Add</button>`}<button class="iconbtn" style="width:34px;height:34px" data-act="nearbyopts" data-uid="${esc(p.id)}" data-name="${esc(p.name)}" aria-label="Report or block ${esc(p.name)}">${ICON.dots}</button></div>`;}).join('')}</div>`
      :`<span class="small-note">No one nearby right now. Share your code with friends, or check again later.</span>`}
    <span class="small-note">Meeting someone new? Pick a busy public place for the first time and tell a friend where you’re going.</span></section>`;
}

// ---------------- Club: host or join a meet-up near you ----------------
// A Club is a public meet-up (run, walk, gym, yoga…) at a public place. Anyone signed in can find Clubs
// in their part of the city; the host picks free or an entry fee (paid to the host directly, never through KinnFit),
// and whether people join instantly or ask first. Your own location is used on your phone only, to work out
// distances; it is never saved. Clubs are grouped in ~27 km squares (huddles.cell) so a search reads only nearby ones.
const HKINDS=[['run','🏃','Run'],['walk','🚶','Walk'],['gym','🏋️','Gym'],['yoga','🧘','Yoga'],['cycle','🚴','Cycle'],['sport','⚽','Sport'],['hike','🥾','Hike'],['dance','💃','Dance'],['other','✨','Other']];
const hKind=k=>HKINDS.find(x=>x[0]===k)||HKINDS[HKINDS.length-1];
const HMAXKM=25, HMAXHOST=3;
const hCell=(lat,lng)=>String(Math.floor(lat*4))+'_'+String(Math.floor(lng*4));
function hCells(lat,lng){const a=Math.floor(lat*4),b=Math.floor(lng*4),out=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)out.push((a+i)+'_'+(b+j));return out;}
function kmBetween(a,b,c,d){const R=6371,t=x=>x*Math.PI/180,dl=t(c-a),dn=t(d-b),h=Math.sin(dl/2)**2+Math.cos(t(a))*Math.cos(t(c))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
const kmLabel=k=>k<1?'Under 1 km':(k<10?(Math.round(k*10)/10):Math.round(k))+' km';
const firstName=n=>String(n||'').trim().split(/\s+/)[0].slice(0,20)||'Member';
const mySex=()=>(S.profile&&S.profile.sex)||'';
let hud={open:false,page:'list',center:null,min:+((ls.get('kinn-hrange')||'0,10').split(',')[0])||0,max:+((ls.get('kinn-hrange')||'0,10').split(',')[1])||10,when:'week',rows:[],mine:[],loading:false,err:'',asks:{},map:null,pinMap:null,pin:null,loadedAt:0,edit:null,};
function hudDefaultCenter(){
  const saved=ls.get('kinn-hcenter'); if(saved){try{const c=JSON.parse(saved);if(c&&c.lat)return c;}catch(e){}}
  const ar=AREAS.find(a=>a[0]===S.homeArea)||AREAS[0]; return {lat:ar[1],lng:ar[2],label:ar[0],gps:false};
}
function hudSetCenter(c){hud.center=c;ls.set('kinn-hcenter',JSON.stringify({lat:c.lat,lng:c.lng,label:c.label,gps:!!c.gps}));}
function hEnd(h){return (h.when||0)+(h.dur||60)*60000;}
function hState(h){
  const me=U.uid, going=(h.going||[]).includes(me), host=h.by===me, full=(h.going||[]).length>=(h.cap||2);
  if(h.status==='off') return 'off'; if(hEnd(h)<Date.now()) return 'ended';
  if(host) return 'host'; if(going) return 'in'; if((h.nope||[]).includes(me)) return 'nope';
  if((h.when||0)<=Date.now()) return 'live'; // already started: joining is closed
  if((S.hAsks||[]).includes(h.id)) return 'asked'; if(full) return 'full'; return h.mode==='ask'?'ask':'open';
}
function hudVisible(h){
  if(!h||!U) return false; if(S.blocked.includes(h.by)) return false;
  if(h.women&&mySex()!=='f'&&h.by!==U.uid) return false;
  return true;
}
async function loadHuddles(force){
  if(!U) return; if(!hud.center) hud.center=hudDefaultCenter();
  // Each search reads up to ~100 Clubs, so the home card refreshes at most every 10 minutes; the Club screen every minute.
  if(!force&&Date.now()-hud.loadedAt<(hud.open?60000:600000)&&hud.loadedAt) {if(hud.open)renderHud();return;}
  hud.loading=true; hud.err=''; renderHud();
  try{
    const c=hud.center;
    const [rows,mine]=await Promise.all([
      fb.list('huddles',{where:[['cell','in',hCells(c.lat,c.lng)]],limit:100}),
      fb.list('huddles',{where:[['going','array-contains',U.uid]],limit:30}).catch(()=>[])]);
    const seen=new Set(), now=Date.now();
    hud.rows=rows.concat(mine).filter(h=>{if(seen.has(h.id))return false;seen.add(h.id);return true;})
      .filter(h=>hudVisible(h)&&hEnd(h)>now-3600e3)
      .map(h=>Object.assign(h,{km:kmBetween(c.lat,c.lng,h.lat,h.lng)}));
    hud.mine=hud.rows.filter(h=>(h.going||[]).includes(U.uid)&&h.status!=='off'&&hEnd(h)>now).sort((a,b)=>a.when-b.when);
    hud.loadedAt=Date.now();
    (S.hAsks||[]).forEach(id=>{const h=hud.rows.find(x=>x.id===id);if(h&&((h.going||[]).includes(U.uid)||(h.nope||[]).includes(U.uid)||h.status==='off')){S.hAsks=S.hAsks.filter(x=>x!==id);saveUser({hAsks:fb.arrDel(id)});}});
    loadHostAsks();
    cleanOldHuddles(mine);
  }catch(e){hud.err='Couldn’t load Clubs. Check your connection and try again.';}
  hud.loading=false; render(); renderHud(); checkHuddleReminders();
}
// Hosts see who asked to join their upcoming Clubs.
async function loadHostAsks(){
  const mineHosted=hud.rows.filter(h=>h.by===U.uid&&h.status!=='off'&&hEnd(h)>Date.now()&&h.mode==='ask');
  await Promise.all(mineHosted.map(async h=>{try{hud.asks[h.id]=await fb.list(`huddles/${h.id}/asks`,{limit:50});}catch(e){hud.asks[h.id]=[];}}));
  render(); renderHud(); if(view.sheet&&view.sheet.type==='huddle') renderLayer();
}
// Your own Clubs that ended more than a day ago are deleted, so old meet-ups don't pile up.
function cleanOldHuddles(list){
  (list||[]).filter(h=>h.by===U.uid&&hEnd(h)<Date.now()-864e5).forEach(async h=>{
    try{const asks=await fb.list(`huddles/${h.id}/asks`,{limit:50});for(const a of asks)await fb.del(`huddles/${h.id}/asks/${a.id}`).catch(()=>{});await fb.del('huddles/'+h.id);}catch(e){}});
}
function hudFiltered(){
  const now=Date.now(), endOfDay=new Date(today()+'T23:59:59').getTime(), week=now+7*864e5;
  return hud.rows.filter(h=>h.status!=='off'&&hEnd(h)>now&&h.km>=hud.min&&h.km<=hud.max+0.0001)
    .filter(h=>hud.when==='today'?h.when<=endOfDay:hud.when==='week'?h.when<=week:true)
    .sort((a,b)=>a.when-b.when||a.km-b.km);
}
function hDay(ms){const k=dayKey(new Date(ms));return k===today()?'Today':k===addDays(today(),1)?'Tomorrow':new Date(ms).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});}
function hTime(ms){return new Date(ms).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});}
function feeLabel(h){return h.fee>0?'₹'+fmt(h.fee):'Free';}
function hudCardHTML(h){
  const k=hKind(h.kind), st=hState(h), n=(h.going||[]).length, left=Math.max(0,(h.cap||0)-n);
  const tag=st==='host'?'<span class="htag host">You’re hosting</span>':st==='in'?'<span class="htag in">You’re in ✓</span>':st==='asked'?'<span class="htag">Requested</span>':st==='full'?'<span class="htag">Full</span>':st==='live'?'<span class="htag">Happening now</span>':'';
  return `<button class="hcard" data-act="hopen" data-id="${esc(h.id)}"><span class="hk" aria-hidden="true">${k[1]}</span>
    <span class="grow" style="min-width:0;text-align:left"><b class="htitle">${esc(h.title)}</b>
    <span class="meta" style="display:block">${esc(planTime(h.when))} · ${esc(kmLabel(h.km))}</span>
    <span class="meta" style="display:block">${esc(h.place)}</span>
    <span class="hchips"><span class="hfee ${h.fee>0?'paid':''}">${feeLabel(h)}</span><span class="hspots">${n}/${h.cap} going${left&&left<=3&&st!=='host'&&st!=='in'?' · '+left+' left':''}</span>${h.mode==='ask'?'<span class="hspots">Host approves</span>':''}${h.women?'<span class="hspots">Women only</span>':''}${tag}</span></span></button>`;
}
// The card on Kin home and People.
function huddleEntryCard(){
  const now=Date.now(), mine=(hud.mine||[]).filter(h=>hEnd(h)>now), pend=Object.values(hud.asks||{}).reduce((s,a)=>s+(a||[]).length,0);
  const near=hud.loadedAt?hudFiltered().filter(h=>!(h.going||[]).includes(U.uid)).length:null, next=mine[0];
  return `<section class="card huddlecard" aria-label="Club"><div class="row between"><h2 style="font-size:17px">${gi('users')} Club</h2>${pend?`<span class="htag in">${pend} waiting for you</span>`:''}</div>
    ${next?`<button class="hnext" data-act="hopen" data-id="${esc(next.id)}"><span class="hk" aria-hidden="true">${hKind(next.kind)[1]}</span><span class="grow" style="text-align:left;min-width:0"><b style="display:block">${esc(next.title)}</b><span class="meta">${next.by===U.uid?'You’re hosting':'You’re in'} · ${esc(planTime(next.when))}</span></span></button>`
      :`<span class="small-note">Meet people who move near you. Join a run, walk or gym session, or host your own.</span>`}
    <div class="hrow2"><button class="cta" data-act="hudopen" style="justify-content:center">${near?near+' near you':'Find a club'}</button><button class="cta ghost" data-act="hudhost">Create a club</button></div></section>`;
}
// ---- Club tab (clubs discovery; distance chosen on a styled map, real GPS distances in the list) ----
function clubIco(k){const m={run:'run',walk:'walk',gym:'dumbbell',cycle:'bike',yoga:'yoga',hike:'hike',sport:'sport'};return gi(m[k]||'sparkle');}
function clubTint(k){return k==='run'?'linear-gradient(145deg,#CDF56A,#9fe04a)':k==='walk'?'linear-gradient(145deg,#FFC6B4,#ff9f86)':'linear-gradient(145deg,#DCD6FF,#b9b0ff)';}
function clubPin(k){return k==='run'?'#CDF56A':k==='walk'?'#FFC6B4':'#DCD6FF';}
function clubMapSVG(list){
  const dist=hud.max, rr=Math.max(26,Math.min(88,20+dist/20*68));
  const pins=(list||[]).slice(0,6).map((h,i)=>{const ang=(i*67+25)*Math.PI/180,rad=Math.min(86,(h.km/Math.max(dist,1))*70),cx=180+Math.cos(ang)*rad,cy=118+Math.sin(ang)*rad;
    return `<g transform="translate(${(cx-12).toFixed(0)},${(cy-30).toFixed(0)})"><path d="M12 0C5.4 0 0 5.2 0 11.7 0 20 12 33 12 33s12-13 12-21.3C24 5.2 18.6 0 12 0z" fill="${clubPin(h.kind)}" stroke="#16161D" stroke-width="1.5"/><circle cx="12" cy="12" r="4.5" fill="#16161D"/></g>`;}).join('');
  return `<svg class="clubmap" viewBox="0 0 360 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="360" height="230" fill="#EDEBE4"/><path d="M-10 60 Q120 40 200 90 T380 70 V-10 H-10Z" fill="#E2ECC6" opacity=".8"/><path d="M250 150 q60 -20 130 10 V250 H250Z" fill="#D6DBF6" opacity=".7"/>
    <g stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"><path d="M-10 150 L120 120 L250 165 L380 140"/><path d="M60 -10 L90 110 L70 240"/><path d="M200 -10 L180 100 L230 240"/></g>
    <circle cx="180" cy="118" r="${rr}" fill="#5759F5" opacity=".10"/><circle cx="180" cy="118" r="${rr}" fill="none" stroke="#5759F5" stroke-width="1.6" stroke-dasharray="5 6" opacity=".55"/>
    <circle cx="180" cy="118" r="8" fill="#5759F5" opacity=".2"/><circle cx="180" cy="118" r="5" fill="#5759F5" stroke="#fff" stroke-width="2"/>${pins}</svg>`;
}
function clubCardHTML(h){
  const st=hState(h), going=h.going||[], n=going.length, joined=st==='in'||st==='host', names=h.names||{};
  const avs=going.slice(0,3).map(u=>`<span class="cav" style="background:${colorFor(u)}">${esc(((names[u]||'?')[0]||'?').toUpperCase())}</span>`).join('');
  return `<button class="club2" data-act="hopen" data-id="${esc(h.id)}">
    <span class="cic2" style="background:${clubTint(h.kind)}">${clubIco(h.kind)}</span>
    <span class="grow" style="min-width:0;text-align:left">
      <span class="row between" style="gap:8px"><b class="c2t">${esc(h.title)}</b><span class="distchip">📍 ${esc(kmLabel(h.km))}</span></span>
      <span class="cmeta">${esc(planTime(h.when))} · ${esc(hKind(h.kind)[2]||'')}${h.fee>0?' · '+feeLabel(h):''}</span>
      <span class="row between" style="align-items:flex-end;margin-top:8px"><span class="avstack2">${avs}<small>${n} going${st==='host'?' · hosting':st==='in'?" · you're in":''}</small></span><span class="joinpill${joined?' ghost':''}">${joined?'Open':'Join'}</span></span>
    </span></button>`;
}
function clubSegBar(seg){
  return `<div class="top"><h1 class="ptitle">Club</h1><span class="topr">${seg==='clubs'?`<button class="newchatbtn" data-act="hudhost" aria-label="Create a club">+</button>`:''}</span></div>
  <div class="seg clubseg" role="tablist" aria-label="Club">
    <button role="tab" aria-selected="${seg==='crew'}" data-act="clubseg" data-v="crew">${gi('users')} Crew</button>
    <button role="tab" aria-selected="${seg==='clubs'}" data-act="clubseg" data-v="clubs">${gi('pin')} Clubs</button>
  </div>`;
}
function vClub(){
  if(!hud.center) hud.center=hudDefaultCenter();
  const seg=view.clubSeg==='crew'?'crew':'clubs';
  if(seg==='crew') return clubSegBar('crew')+crewInner();
  const base=hudFiltered(), tf=view.clubType||'all';
  const list=tf==='all'?base:base.filter(h=>h.kind===tf);
  const loading=hud.loading&&!hud.rows.length, opts=[2,5,10,20];
  return clubSegBar('clubs')+`
  <div class="mapwrap">
    <div class="clubmap" id="clubmap"><div class="hmapmsg" id="clubmapmsg"><span class="spin" aria-hidden="true"></span></div></div>
    <div class="mapbar">
      <button class="mpill on" data-act="hudloc"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-5.2-7-11a7 7 0 0114 0c0 5.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>${esc(hud.center.gps?'Near me':hud.center.label||'Pick area')}</button>
      <button class="mpill dist" data-act="clubdist" aria-expanded="${!!view.clubDistOpen}">Within ${hud.max} km <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>
    </div>
    ${view.clubDistOpen?`<div class="distmenu">${opts.map(o=>`<button class="dm${o===hud.max?' on':''}" data-act="clubsetdist" data-v="${o}">${o} km${o===hud.max?' <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>':''}</button>`).join('')}</div>`:''}
  </div>
  <div class="chips clubtypes">${[['all','All'],['run','Running'],['walk','Walk'],['gym','Gym']].map(t=>`<button class="chip${tf===t[0]?' on':''}" data-act="clubtype" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>
  ${loading?`<div class="hempty"><span class="spin" aria-hidden="true"></span><span class="small-note">Finding clubs near ${esc(hud.center.label||'you')}…</span></div>`
    :list.length?`<div class="sechead">${list.length} club${list.length>1?'s':''} within ${hud.max} km</div><div class="clublist">${list.map(clubCardHTML).join('')}</div>`
    :`<div class="hempty clubempty"><div class="clubemptypic"><img src="club-empty.jpg" alt="" loading="lazy"><span class="clubemptytag">Be the first</span></div><b>No clubs within ${hud.max} km yet</b><span class="small-note">Widen the distance above, or start one — a run, a gym meet, a walk. Your crew and neighbours can join.</span><button class="cta accent" data-act="hudhost" style="justify-content:center;max-width:240px">Create a club</button></div>`}
  <p class="small-note" style="text-align:center;margin:4px 8px 8px">Meet in public places and tell a friend where you’re going. Fees are paid to the host directly; KinnFit doesn’t handle money.</p>`;
}
// Real MapLibre map on the Club → Clubs tab (reuses the Huddle map helpers). The map node is kept
// across renders and re-attached into the fresh DOM, so distance/type changes don't reload tiles.
function initClubMap(box){
  destroyMaps();
  const inner=document.createElement('div'); inner.className='clubmapinner'; box.appendChild(inner); hud.clubEl=inner;
  makeMap(inner,hud.center,hud.max>12?10.3:11.3).then(m=>{
    if(view.tab!=='people'||view.clubSeg==='crew'||hud.clubEl!==inner){m.remove();return;}
    hud.map=m; m.touchZoomRotate.disableRotation();
    m.on('load',()=>{const mm=$('#clubmapmsg');if(mm)mm.remove();drawRadius();drawPins();});
    m.on('error',e=>{if(e&&e.error&&/style|Failed to fetch/i.test(String(e.error.message||'')))mapFailed('#clubmapmsg');});
  }).catch(()=>mapFailed('#clubmapmsg'));
}
function syncClubMap(){
  const onClubs=view.screen==='app'&&view.tab==='people'&&view.clubSeg!=='crew'&&!hud.open;
  const box=$('#clubmap');
  if(!onClubs){ if(hud.map&&!hud.open){try{hud.map.remove();}catch(e){}hud.map=null;hud.clubEl=null;} return; }
  if(!box) return;
  if(hud.map&&hud.clubEl&&hud.map.getContainer&&hud.map.getContainer()===hud.clubEl){
    if(hud.clubEl.parentElement!==box) box.appendChild(hud.clubEl);
    const mm=$('#clubmapmsg'); if(mm)mm.remove();
    try{hud.map.resize();}catch(e){} try{hud.map.setCenter([hud.center.lng,hud.center.lat]);}catch(e){} drawRadius(); drawPins(); return;
  }
  initClubMap(box);
}
function openHuddles(page){
  hud.open=true; hud.page=page||'list'; if(!hud.center) hud.center=hudDefaultCenter();
  document.body.classList.add('noscroll'); renderHud(true); bumpC('nearby',true);
  // Opening the Club screen always shows fresh results (unless you just loaded them).
  if(hud.page==='list') loadHuddles(Date.now()-hud.loadedAt>10000);
}
function closeHuddles(){
  hud.open=false; destroyMaps(); $('#hudlayer').innerHTML=''; document.body.classList.remove('noscroll'); render();
}
function destroyMaps(){try{if(hud.map)hud.map.remove();}catch(e){}try{if(hud.pinMap)hud.pinMap.remove();}catch(e){}hud.map=null;hud.pinMap=null;hud.markers=[];}
function rangeHTML(){
  const a=hud.min/HMAXKM*100,b=hud.max/HMAXKM*100;
  return `<div class="kmrange" style="--a:${a}%;--b:${b}%"><div class="ktrack" aria-hidden="true"><span></span></div>
    <input type="range" id="kmin" min="0" max="${HMAXKM}" step="1" value="${hud.min}" aria-label="Closest distance in km" aria-valuetext="${hud.min} km">
    <input type="range" id="kmax" min="0" max="${HMAXKM}" step="1" value="${hud.max}" aria-label="Farthest distance in km" aria-valuetext="${hud.max} km"></div>`;
}
function hudListHTML(){
  const list=hudFiltered();
  if(hud.loading&&!hud.rows.length) return `<div class="hempty"><span class="spin" aria-hidden="true"></span><span class="small-note">Looking for Clubs near ${esc(hud.center.label||'you')}…</span></div>`;
  if(hud.err) return `<div class="hempty"><span class="small-note">${esc(hud.err)}</span><button class="chip" data-act="hudreload">Try again</button></div>`;
  if(!list.length) return `<div class="hempty"><span style="font-size:34px" aria-hidden="true">🌱</span><b>No Clubs ${hud.min?`between ${hud.min} and ${hud.max} km`:`within ${hud.max} km`}${hud.when==='today'?' today':hud.when==='week'?' this week':''}</b><span class="small-note">Widen the distance, or be the first. Clubs near you show up here.</span><button class="cta" data-act="hudhost" style="justify-content:center">Create a club</button></div>`;
  return `<div class="hlist">${list.map(hudCardHTML).join('')}</div>`;
}
function renderHud(first){
  const el=$('#hudlayer'); if(!el) return; if(!hud.open){el.innerHTML='';return;}
  if(hud.page==='host'){ if(first||!$('#hostform')) renderHostPage(); return; }
  if(first||!$('#hudlist')){
    el.innerHTML=`<div class="hudwrap" role="dialog" aria-modal="true" aria-label="Club">
      <header class="chathead"><button class="iconbtn" data-act="hudclose" aria-label="Back">${ICON.back}</button><div class="grow"><b style="font-size:17px">Club</b><span class="meta" style="display:block" id="hudwhere">Near ${esc(hud.center.label||'you')}</span></div><button class="iconbtn" data-act="hudreload" aria-label="Refresh Clubs" style="font-size:20px;font-weight:800">↻</button><button class="cta small" data-act="hudhost">+ Create</button></header>
      <div class="hudscroll">
        <div class="hmap" id="hmap"><div class="hmapmsg" id="hmapmsg"><span class="spin" aria-hidden="true"></span></div><button class="hsearch" id="hsearch" data-act="hudhere" hidden>Search this area</button></div>
        <div class="hctrl">
          <div class="row between"><button class="chip" data-act="hudloc" aria-haspopup="dialog">📍 ${esc(hud.center.gps?'Near me':hud.center.label||'Pick area')}</button><span class="label num" id="kval">${hud.min?hud.min+'–':'Within '}${hud.max} km</span></div>
          ${rangeHTML()}
          <div class="seg" role="tablist" aria-label="When">${[['today','Today'],['week','This week'],['all','All']].map(x=>`<button role="tab" data-act="hudwhen" data-v="${x[0]}" aria-selected="${hud.when===x[0]}">${x[1]}</button>`).join('')}</div>
        </div>
        <div id="hudlist">${hudListHTML()}</div>
        <p class="small-note" style="text-align:center;margin:6px 16px 20px">Meet in public places and tell a friend where you’re going. Entry fees are paid to the host directly; KinnFit doesn’t handle money.</p>
      </div></div>`;
    bindRange(); initListMap();
  } else {
    $('#hudlist').innerHTML=hudListHTML(); const w=$('#hudwhere'); if(w) w.textContent='Near '+(hud.center.label||'you');
    el.querySelectorAll('[data-act="hudwhen"]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.v===hud.when)));
    const lb=el.querySelector('[data-act="hudloc"]'); if(lb) lb.textContent='📍 '+(hud.center.gps?'Near me':hud.center.label||'Pick area');
    drawPins();
  }
}
function bindRange(){
  const a=$('#kmin'), b=$('#kmax'); if(!a||!b) return;
  const upd=(which)=>{let lo=+a.value,hi=+b.value; if(lo>hi-1){ if(which==='a'){lo=Math.max(0,hi-1);a.value=lo;} else {hi=Math.min(HMAXKM,lo+1);b.value=hi;} }
    hud.min=lo;hud.max=hi; const r=a.parentElement; r.style.setProperty('--a',lo/HMAXKM*100+'%'); r.style.setProperty('--b',hi/HMAXKM*100+'%');
    a.setAttribute('aria-valuetext',lo+' km'); b.setAttribute('aria-valuetext',hi+' km'); const kv=$('#kval'); if(kv) kv.textContent=(lo?lo+'–':'Within ')+hi+' km';
    $('#hudlist').innerHTML=hudListHTML(); drawPins(); drawRadius(); ls.set('kinn-hrange',lo+','+hi);};
  a.addEventListener('input',()=>upd('a')); b.addEventListener('input',()=>upd('b'));
}
// ----- maps (MapLibre, loaded only when a Club screen opens; free OpenFreeMap tiles restyled in KinnFit colours) -----
let mlP=null;
function loadMapLib(){
  if(window.maplibregl) return Promise.resolve(window.maplibregl); if(mlP) return mlP;
  mlP=new Promise((res,rej)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='maplibre-gl.css';document.head.appendChild(l);
    const s=document.createElement('script');s.src='maplibre-gl-csp.js';s.onload=()=>{try{window.maplibregl.setWorkerUrl('maplibre-gl-csp-worker.js');}catch(e){}res(window.maplibregl);};s.onerror=()=>{mlP=null;rej(new Error('map script'));};document.head.appendChild(s);});
  return mlP;
}
function isDark(){const t=document.documentElement.getAttribute('data-theme');return t==='dark'||(t!=='light'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);}
let styleCache={};
async function mapStyle(){
  const dark=isDark(); if(styleCache[dark]) return styleCache[dark];
  const url=CFG.mapStyle||'https://tiles.openfreemap.org/styles/positron';
  if(url==='blank') return styleCache[dark]={version:8,sources:{},layers:[{id:'background',type:'background',paint:{'background-color':dark?'#0F0F14':'#F6F4EF'}}]};
  const st=await (await fetch(url)).json();
  const P=dark?{bg:'#0F0F14',water:'#1B2040',park:'#15241B',build:'#191921',road:'#2A2A38',minor:'#20202B',casing:'#0F0F14',text:'#A3A3B8',halo:'#0F0F14',rail:'#2C2C3A',border:'#3B3B4E'}
              :{bg:'#F6F4EF',water:'#D6DBF6',park:'#E2ECC6',build:'#ECE5D8',road:'#FFFFFF',minor:'#FCFAF5',casing:'#E3DBCC',text:'#6E6A7C',halo:'#F6F4EF',rail:'#DCD4C4',border:'#C8C0DA'};
  (st.layers||[]).forEach(l=>{const id=l.id||'',p=l.paint=l.paint||{};
    if(l.type==='background') p['background-color']=P.bg;
    else if(l.type==='fill'){ if(/water/.test(id)) p['fill-color']=P.water; else if(/park|grass|wood|forest|green|landcover|pitch|cemetery|golf/.test(id)) p['fill-color']=P.park; else if(/building/.test(id)){p['fill-color']=P.build;delete p['fill-outline-color'];} else p['fill-color']=P.bg; }
    else if(l.type==='line'){ if(/water|river|stream|canal/.test(id)) p['line-color']=P.water; else if(/casing/.test(id)) p['line-color']=P.casing; else if(/rail|transit/.test(id)) p['line-color']=P.rail; else if(/boundary|admin/.test(id)) p['line-color']=P.border; else if(/motorway|trunk|primary|secondary|major/.test(id)) p['line-color']=P.road; else p['line-color']=P.minor; }
    else if(l.type==='symbol'){ l.layout=l.layout||{}; if(/poi/.test(id)) l.layout.visibility='none'; if(l.layout['text-field']){p['text-color']=P.text;p['text-halo-color']=P.halo;p['text-halo-width']=1.2;} }
    else if(l.type==='fill-extrusion'){ l.layout=Object.assign(l.layout||{},{visibility:'none'}); }
  });
  return styleCache[dark]=st;
}
async function makeMap(container,center,zoom){
  const ml=await loadMapLib(); const style=await mapStyle();
  return new ml.Map({container,style,center:[center.lng,center.lat],zoom:zoom||11.5,attributionControl:{compact:true},dragRotate:false,pitchWithRotate:false,touchPitch:false,cooperativeGestures:false});
}
function mapFailed(id){const m=$(id);if(m)m.innerHTML='<span class="small-note" style="padding:0 16px;text-align:center">The map couldn’t load. The list below still works.</span>';}
async function initListMap(){
  const box=$('#hmap'); if(!box) return;
  try{
    destroyMaps();
    const m=await makeMap(box,hud.center,hud.max>12?10.3:11.3); if(!hud.open||!$('#hmap')){m.remove();return;}
    hud.map=m; m.touchZoomRotate.disableRotation();
    m.on('load',()=>{const mm=$('#hmapmsg');if(mm)mm.remove();drawRadius();drawPins();});
    m.on('error',e=>{if(e&&e.error&&/style|Failed to fetch/i.test(String(e.error.message||'')))mapFailed('#hmapmsg');});
    m.on('moveend',()=>{const c=m.getCenter(),s=$('#hsearch');if(s)s.hidden=kmBetween(c.lat,c.lng,hud.center.lat,hud.center.lng)<2;});
  }catch(e){mapFailed('#hmapmsg');}
}
function circleGeo(lat,lng,km){const pts=[];for(let i=0;i<=64;i++){const t=i/64*2*Math.PI;pts.push([lng+km/(111.32*Math.cos(lat*Math.PI/180))*Math.cos(t),lat+km/110.57*Math.sin(t)]);}return pts;}
function drawRadius(){
  const m=hud.map; if(!m||!m.isStyleLoaded||!m.isStyleLoaded()) return; const c=hud.center, dark=isDark();
  const data={type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Polygon',coordinates:[circleGeo(c.lat,c.lng,hud.max)].concat(hud.min?[circleGeo(c.lat,c.lng,hud.min).reverse()]:[])}}]};
  if(m.getSource('hring')) m.getSource('hring').setData(data);
  else { m.addSource('hring',{type:'geojson',data}); m.addLayer({id:'hring-fill',type:'fill',source:'hring',paint:{'fill-color':dark?'#9A9CFF':'#5759F5','fill-opacity':0.07}}); m.addLayer({id:'hring-line',type:'line',source:'hring',paint:{'line-color':dark?'#9A9CFF':'#5759F5','line-width':1.5,'line-opacity':0.5,'line-dasharray':[2,2]}}); }
}
function drawPins(){
  const m=hud.map; if(!m||!window.maplibregl) return;
  (hud.markers||[]).forEach(x=>x.remove()); hud.markers=[];
  const me=document.createElement('div'); me.className='hmedot'; me.setAttribute('aria-hidden','true');
  hud.markers.push(new maplibregl.Marker({element:me}).setLngLat([hud.center.lng,hud.center.lat]).addTo(m));
  const endOfDay=new Date(today()+'T23:59:59').getTime();
  hudFiltered().forEach(h=>{const el=document.createElement('button');const st=hState(h);
    el.className='hpin'+(h.when<=endOfDay?' today':'')+(st==='in'||st==='host'?' mine':''); el.type='button';
    el.innerHTML='<span>'+hKind(h.kind)[1]+'</span>'; el.setAttribute('aria-label',h.title+', '+planTime(h.when)+', '+kmLabel(h.km));
    el.addEventListener('click',ev=>{ev.stopPropagation();openHuddleSheet(h.id);});
    hud.markers.push(new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat([h.lng,h.lat]).addTo(m));});
}
function openHuddleSheet(id){view.sheet={type:'huddle',id};view.hmenu=false;view.confirm=null;renderLayer();
  const h=hud.rows.find(x=>x.id===id); if(h&&h.by===U.uid&&h.mode==='ask'&&!hud.asks[id]) loadHostAsks();}
// Open a huddle from an invite notification — fetch it if it isn't in the loaded set.
async function openHuddleInvite(hid){
  let h=hud.rows.find(x=>x.id===hid);
  if(!h){try{const d=await fb.get('huddles/'+hid); if(d){d.id=hid; if(typeof hud.center==='object'&&hud.center&&d.lat!=null){d.km=kmBetween(hud.center.lat,hud.center.lng,d.lat,d.lng);} hud.rows=(hud.rows||[]).concat([d]); h=d;}}catch(e){}}
  if(!h){toast('That club isn’t available anymore.');return;}
  if(h.status==='off'){toast('That club was cancelled.');return;}
  openHuddleSheet(hid);
}
// Client-side nudge ~2 hours before a huddle you've joined (once per huddle, per device).
function checkHuddleReminders(){
  if(!U||!hud.mine||!hud.mine.length) return;
  const now=Date.now();
  hud.mine.forEach(h=>{
    if(h.status==='off') return;
    const dt=h.when-now;
    if(dt>0 && dt<=150*60000){
      const key='kinn-hrem-'+h.id;
      if(!ls.get(key)){
        ls.set(key,'1');
        const mins=Math.round(dt/60000);
        const hrs=Math.round(mins/60);
        const when=mins>=60?('about '+hrs+' hour'+(hrs>1?'s':'')):(mins+' min');
        toastAction('⏰ “'+(h.title||'Your Club')+'” starts in '+when,'View',()=>openHuddleSheet(h.id));
      }
    }
  });
}
// ----- host form -----
function hudAreaOptions(sel){return AREAS.map(a=>`<option value="${esc(a[0])}" ${a[0]===sel?'selected':''}>${esc(a[0])}</option>`).join('');}
function renderHostPage(){
  const el=$('#hudlayer'), h=hud.edit?hud.rows.find(x=>x.id===hud.edit):null, d=h?new Date(h.when):new Date(Date.now()+864e5);
  if(!h){d.setHours(7,0,0,0);}
  const p=n=>String(n).padStart(2,'0'), dateV=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()), timeV=p(d.getHours())+':'+p(d.getMinutes());
  const pin=h?{lat:h.lat,lng:h.lng}:{lat:hud.center.lat,lng:hud.center.lng}; hud.pin=pin;
  const step=hud.hostStep||1;
  el.innerHTML=`<div class="hudwrap${h?'':' createwrap'}" role="dialog" aria-modal="true" aria-label="${h?'Edit club':'Create a club'}">
    <header class="chathead"><button class="iconbtn" data-act="${h?'hudback':'hudclosehost'}" aria-label="Back">${ICON.back}</button><div class="grow"><b style="font-size:17px">${h?'Edit club':'Create a club'}</b><span class="meta" id="hoststeplbl" style="display:block">Step ${step} of 3 · ${step===1?'Activity':step===2?'Where & when':'Details'}</span></div></header>
    <div class="hsteps">${[1,2,3].map(n=>`<i class="${n<=step?'on':''}" data-s="${n}"></i>`).join('')}</div>
    <div class="hudscroll"><form id="hostform" class="stack hform" novalidate>
      <section class="hstep-sec${step===1?' on':''}" data-s="1">
        <label class="label" for="ht">Name your club</label><input class="input" id="ht" maxlength="60" required placeholder="Sunday 5k at Cubbon" value="${h?esc(h.title):''}">
        <span class="label">What are you doing?</span>
        <input type="hidden" id="hk" value="${h?h.kind:'run'}">
        <div class="acttiles">${HKINDS.map(k=>`<button type="button" class="acttile2${(h?h.kind:'run')===k[0]?' on':''}" data-act="hkpick" data-k="${k[0]}"><span class="at-ic">${clubIco(k[0])}</span><b>${k[2]}</b></button>`).join('')}</div>
        <label class="label" for="hdur">How long</label><select class="input" id="hdur">${[30,45,60,90,120,180,240].map(m=>`<option value="${m}" ${(h?h.dur:60)===m?'selected':''}>${m<60?m+' min':(m/60)+(m===60?' hour':' hours')}</option>`).join('')}</select>
        <button type="button" class="cta accent" data-act="hoststep" data-to="2" style="justify-content:center;margin-top:4px">Continue</button>
      </section>
      <section class="hstep-sec${step===2?' on':''}" data-s="2">
        <span class="label">Drop a pin where you’ll meet</span>
        <div class="hpinmap" id="hpinmap"><div class="hmapmsg" id="hpinmsg"><span class="spin" aria-hidden="true"></span></div></div>
        <div class="hrow2"><button type="button" class="hbtn" data-act="hpinme">📍 Use my location</button><select class="hbtn" id="hpinarea" aria-label="Or jump to an area"><option value="">Jump to area…</option>${hudAreaOptions('')}</select></div>
        <label class="label" for="hplace">Where exactly</label><input class="input" id="hplace" maxlength="80" required placeholder="Cubbon Park, main gate" value="${h?esc(h.place):''}">
        <div class="g2"><div class="stack" style="gap:6px"><label class="label" for="hdate">Date</label><input class="input" type="date" id="hdate" min="${today()}" max="${addDays(today(),60)}" value="${dateV}" required></div>
          <div class="stack" style="gap:6px"><label class="label" for="htime">Time</label><input class="input" type="time" id="htime" value="${timeV}" required></div></div>
        <span class="small-note">Pick a public place — a park gate, gym or café. Never your home.</span>
        <div class="hstepnav"><button type="button" class="cta ghost" data-act="hoststep" data-to="1" style="justify-content:center">Back</button><button type="button" class="cta accent" data-act="hoststep" data-to="3" style="justify-content:center">Continue</button></div>
      </section>
      <section class="hstep-sec${step===3?' on':''}" data-s="3">
        <fieldset class="hfs"><legend class="label">Who can join</legend>
          <div class="seg2"><label><input type="radio" name="hmode" value="open" ${!h||h.mode==='open'?'checked':''}> Anyone, instantly</label><label><input type="radio" name="hmode" value="ask" ${h&&h.mode==='ask'?'checked':''}> I approve each person</label></div></fieldset>
        <div class="stack" style="gap:6px"><label class="label" for="hcap">Max people, including you</label>
          <div class="hstep"><button type="button" class="hbtn" data-act="hcapstep" data-d="-1" aria-label="One fewer">−</button><input class="input" id="hcap" inputmode="numeric" maxlength="2" value="${h?h.cap:8}"><button type="button" class="hbtn" data-act="hcapstep" data-d="1" aria-label="One more">+</button></div></div>
        
        <label class="label" for="hnote">Note for people joining <span class="meta">(optional)</span></label><textarea class="input" id="hnote" rows="3" maxlength="200" placeholder="Easy pace, all levels. Look for the red cap.">${h&&h.note?esc(h.note):''}</textarea>
        <p class="formmsg" id="herr" role="alert"></p>
        <div class="hstepnav"><button type="button" class="cta ghost" data-act="hoststep" data-to="2" style="justify-content:center">Back</button><button class="cta" type="submit" style="justify-content:center">${h?'Save changes':'Create club 🎉'}</button></div>
      </section>
    </form></div></div>`;
  const form=$('#hostform');
  form.querySelectorAll('input[name="hfee"]').forEach(r=>r.addEventListener('change',()=>{$('#hpaid').hidden=form.querySelector('input[name="hfee"]:checked').value!=='paid';}));
  $('#hpinarea').addEventListener('change',e=>{const a=AREAS.find(x=>x[0]===e.target.value);if(a&&hud.pinMap)hud.pinMap.jumpTo({center:[a[2],a[1]],zoom:14});else if(a){hud.pin={lat:a[1],lng:a[2]};}});
  form.addEventListener('submit',e=>{e.preventDefault();submitHuddle(form);});
  initPinMap(pin);
  if(step===2&&hud.pinMap){setTimeout(()=>{try{hud.pinMap.resize();}catch(e){}},80);}
}
function showHostStep(n){
  if(n>=2){const t=$('#ht');if(t&&!t.value.trim()){toast('Give your club a name first.');if(t)t.focus();return;}}
  hud.hostStep=n;
  document.querySelectorAll('.hstep-sec').forEach(s=>s.classList.toggle('on',+s.dataset.s===n));
  document.querySelectorAll('.hsteps i').forEach(i=>i.classList.toggle('on',+i.dataset.s<=n));
  const lbl=$('#hoststeplbl'); if(lbl) lbl.textContent='Step '+n+' of 3 · '+(n===1?'Activity':n===2?'Where & when':'Details');
  const sc=document.querySelector('.hudscroll'); if(sc) sc.scrollTop=0;
  if(n===2&&hud.pinMap){setTimeout(()=>{try{hud.pinMap.resize();}catch(e){}},60);}
}
async function initPinMap(pin){
  const box=$('#hpinmap'); if(!box) return;
  try{ try{if(hud.pinMap)hud.pinMap.remove();}catch(e){}
    const m=await makeMap(box,pin,14.2); if(!$('#hpinmap')){m.remove();return;}
    hud.pinMap=m; m.touchZoomRotate.disableRotation();
    const ctr=document.createElement('div'); ctr.className='hcenterpin'; ctr.innerHTML='<span>📍</span>'; ctr.setAttribute('aria-hidden','true'); box.appendChild(ctr);
    m.on('load',()=>{const mm=$('#hpinmsg');if(mm)mm.remove();});
    m.on('move',()=>{const c=m.getCenter();hud.pin={lat:c.lat,lng:c.lng};});
  }catch(e){mapFailed('#hpinmsg');}
}
async function submitHuddle(form){
  const err=$('#herr'), say=t=>{err.textContent=t;err.classList.remove('ok');}, btn=form.querySelector('button[type="submit"]');
  const h=hud.edit?hud.rows.find(x=>x.id===hud.edit):null;
  const title=$('#ht').value.trim(), place=$('#hplace').value.trim(), kind=$('#hk').value, dur=+$('#hdur').value;
  const when=new Date($('#hdate').value+'T'+$('#htime').value);
  const paid=false, fee=h?(h.fee||0):0, pay=h?String(h.pay||''):'';
  const mode=form.querySelector('input[name="hmode"]:checked').value, cap=Math.round(num($('#hcap').value)||0), women=!!(h&&h.women), note=$('#hnote').value.trim();
  if(!title) return say('Give your Club a name.');
  if(isNaN(when.getTime())) return say('Pick a date and time.');
  if(when.getTime()<Date.now()+10*60000) return say('Pick a time at least 10 minutes from now.');
  if(when.getTime()>Date.now()+60*864e5) return say('Clubs can be up to 60 days ahead.');
  if(!place) return say('Say where exactly to meet, like “Cubbon Park, main gate”.');
  if(paid&&!(fee>=1&&fee<=5000)) return say('Enter an entry fee between ₹1 and ₹5,000, or choose Free.');
  if(paid&&!pay) return say('Tell people how to pay you, like your UPI ID or “cash at the spot”.');
  if(h&&paid&&fee>(h.fee||0)&&(h.going||[]).length>1) return say('You can’t raise the fee after people have joined. Lower it or keep it the same.');
  if(!(cap>=2&&cap<=50)) return say('Max people must be between 2 and 50.');
  if(h&&cap<(h.going||[]).length) return say((h.going||[]).length+' people are already in, so max people can’t be lower than that.');
  if(!hud.pin||!isFinite(hud.pin.lat)) return say('Move the map so the pin is on the meeting point.');
  if(!h&&hud.rows.filter(x=>x.by===U.uid&&x.status!=='off'&&hEnd(x)>Date.now()).length>=HMAXHOST) return say('You can host up to '+HMAXHOST+' upcoming Clubs at a time.');
  if(badName(title)) return say('That name isn’t allowed. Please pick another.');
  const lat=Math.round(hud.pin.lat*1e5)/1e5, lng=Math.round(hud.pin.lng*1e5)/1e5;
  if(h&&(h.going||[]).length>1&&(place!==h.place||lat!==h.lat||lng!==h.lng)) return say('People have already joined, so the meeting point can’t move. Cancel this Club and create a new one instead.');
  const data={title:title.slice(0,60),kind,when,dur,place:place.slice(0,80),lat,lng,cell:hCell(lat,lng),fee,mode,cap,women,note:note.slice(0,200)};
  data.pay=pay.slice(0,80);
  if(!busyStart('hhost')) return; btn.disabled=true; err.textContent='Saving…'; err.classList.add('ok');
  try{
    if(h){ data.edited=true; await fb.update('huddles/'+h.id,data); Object.assign(h,data,{when:when.getTime()}); toast('Club updated.'); }
    else {
      const id='h'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
      const full=Object.assign({by:U.uid,byName:myName(),going:[U.uid],names:{[U.uid]:firstName(myName())},nope:[],status:'on',at:fb.now(),edited:false},data);
      await fb.set('huddles/'+id,full);
      hud.rows.push(Object.assign({},full,{id,when:when.getTime(),at:Date.now(),km:kmBetween(hud.center.lat,hud.center.lng,lat,lng)}));
      hud.mine=hud.rows.filter(x=>(x.going||[]).includes(U.uid)&&x.status!=='off'&&hEnd(x)>Date.now()).sort((a,b)=>a.when-b.when);
      toast('🤝 Your Club is live. People nearby can find it now.'); bumpC('plan');
    }
    hud.edit=null; hud.page='list'; hud.hostStep=1; closeHuddles(); loadHuddles(true);
  }catch(e){ say(e&&e.code==='permission-denied'?'That couldn’t be saved. Check the details and try again.':'Couldn’t save. Check your connection and try again.'); }
  finally{ busyEnd('hhost'); if(btn) btn.disabled=false; }
}
// ----- joining, leaving, approving -----
function busyStart(k){if(busy.has(k))return false;busy.add(k);return true;}
function busyEnd(k){busy.delete(k);}
async function hJoin(id){
  if(!ls.get('kinn-hsafe')){view.sheet={type:'hsafe',id:id};renderLayer();return;}
  const h=hud.rows.find(x=>x.id===id); if(!h||!busyStart('hj'+id)) return;
  try{
    if(h.mode==='ask'){ await fb.set(`huddles/${id}/asks/${U.uid}`,{name:firstName(myName()),at:fb.now()}); S.hAsks=(S.hAsks||[]).concat([id]).slice(-50); saveUser({hAsks:fb.arrAdd(id)}); pushSend({t:'hask',h:id}); toast('Request sent. You’ll see it here when '+firstName(h.byName)+' says yes.'); }
    else { await fb.update('huddles/'+id,{going:fb.arrAdd(U.uid),['names.'+U.uid]:firstName(myName())}); h.going=(h.going||[]).concat([U.uid]); h.names=Object.assign({},h.names,{[U.uid]:firstName(myName())}); hud.mine=hud.rows.filter(x=>(x.going||[]).includes(U.uid)&&x.status!=='off'&&hEnd(x)>Date.now()).sort((a,b)=>a.when-b.when); toast('🤝 You’re in! See you at '+h.place+'.'); bumpC('plan'); pushSend({t:'hjoin',h:id}); }
  }catch(e){
    const fresh=await fb.get('huddles/'+id).catch(()=>null);
    if(fresh){Object.assign(h,fresh);}
    toast(!fresh||fresh.status==='off'?'This Club was cancelled.':(fresh.when||0)<=Date.now()?'This Club has already started, so joining is closed.':(fresh.going||[]).length>=fresh.cap?'Sorry, it just filled up.':'Couldn’t join. Check your connection and try again.');
  }
  busyEnd('hj'+id); renderLayer(); render(); renderHud();
}
async function hLeave(id){
  const h=hud.rows.find(x=>x.id===id); if(!h||!busyStart('hl'+id)) return;
  try{ await fb.update('huddles/'+id,{going:fb.arrDel(U.uid),['names.'+U.uid]:fb.delField()}); h.going=(h.going||[]).filter(x=>x!==U.uid); hud.mine=hud.mine.filter(x=>x.id!==id); toast('You left '+h.title+'.'); }
  catch(e){ toast('Couldn’t leave. Check your connection and try again.'); }
  busyEnd('hl'+id); view.confirm=null; renderLayer(); render(); renderHud();
}
async function hUnask(id){
  try{ await fb.del(`huddles/${id}/asks/${U.uid}`); S.hAsks=(S.hAsks||[]).filter(x=>x!==id); saveUser({hAsks:fb.arrDel(id)}); toast('Request cancelled.'); }catch(e){ toast('Couldn’t cancel. Try again.'); }
  renderLayer(); renderHud();
}
async function hApprove(id,uid,yes){
  const h=hud.rows.find(x=>x.id===id), a=(hud.asks[id]||[]).find(x=>x.id===uid); if(!h||!a||!busyStart('ha'+uid)) return;
  try{
    if(yes){ if((h.going||[]).length>=h.cap){toast('It’s full. Raise max people to let more in.');busyEnd('ha'+uid);return;}
      await fb.update('huddles/'+id,{going:fb.arrAdd(uid),['names.'+uid]:firstName(a.name)}); h.going=(h.going||[]).concat([uid]); h.names=Object.assign({},h.names,{[uid]:firstName(a.name)}); pushSend({t:'hok',h:id,to:uid}); }
    else { await fb.update('huddles/'+id,{nope:fb.arrAdd(uid)}); h.nope=(h.nope||[]).concat([uid]); }
    await fb.del(`huddles/${id}/asks/${uid}`).catch(()=>{});
    hud.asks[id]=(hud.asks[id]||[]).filter(x=>x.id!==uid); toast(yes?firstName(a.name)+' is in.':'Request declined.');
  }catch(e){ toast('Couldn’t update. Check your connection and try again.'); }
  busyEnd('ha'+uid); renderLayer(); render(); renderHud();
}
async function hRemove(id,uid){
  const h=hud.rows.find(x=>x.id===id); if(!h) return;
  try{ await fb.update('huddles/'+id,{going:fb.arrDel(uid),['names.'+uid]:fb.delField(),nope:fb.arrAdd(uid)}); h.going=(h.going||[]).filter(x=>x!==uid); h.nope=(h.nope||[]).concat([uid]); toast('Removed.'); }
  catch(e){ toast('Couldn’t remove. Try again.'); }
  view.confirm=null; renderLayer(); renderHud();
}
async function hCancel(id){
  const h=hud.rows.find(x=>x.id===id); if(!h) return;
  try{ await fb.update('huddles/'+id,{status:'off'}); h.status='off'; hud.mine=hud.mine.filter(x=>x.id!==id); toast('Club cancelled. People who joined will see it’s off.'); }
  catch(e){ toast('Couldn’t cancel. Try again.'); }
  view.confirm=null; view.sheet=null; renderLayer(); render(); renderHud();
}
function huddleSheetHTML(s){
  const h=hud.rows.find(x=>x.id===s.id); if(!h){view.sheet=null;return '';}
  const k=hKind(h.kind), st=hState(h), n=(h.going||[]).length, left=Math.max(0,h.cap-n), host=st==='host';
  const names=(h.going||[]).map(u=>({u,n:(h.names||{})[u]||'Member'}));
  const mapsUrl='https://www.google.com/maps/search/?api=1&query='+h.lat+','+h.lng;
  const asks=hud.asks[h.id]||[];
  const action=st==='open'?`<button class="cta" data-act="hjoin" data-id="${esc(h.id)}" style="justify-content:center">I’m in 🤝</button>`
    :st==='ask'?`<button class="cta" data-act="hjoin" data-id="${esc(h.id)}" style="justify-content:center">Ask to join</button><span class="small-note" style="text-align:center">${esc(firstName(h.byName))} approves each person.</span>`
    :st==='asked'?`<div class="tip">Request sent. ${esc(firstName(h.byName))} will let you in.</div><button class="cta ghost" data-act="hunask" data-id="${esc(h.id)}">Cancel request</button>`
    :st==='in'?`<div class="tip" style="background:var(--lime);color:#16161D">You’re in ✓ See you there!</div><button class="cta ghost" data-act="hleave" data-id="${esc(h.id)}">Leave this Club</button>`
    :st==='full'?`<div class="tip">It’s full right now. Check back in case someone leaves.</div>`
    :st==='nope'?`<div class="tip">You can’t join this Club.</div>`
    :st==='live'?`<div class="tip">This Club started at ${esc(hTime(h.when))}, so joining is closed. Look out for the next one!</div>`
    :st==='off'?`<div class="tip">This Club was cancelled by the host.</div>`
    :st==='ended'?`<div class="tip">This Club has ended.</div>`:'';
  return `<div class="fhead"><span class="hk big" aria-hidden="true">${k[1]}</span><div class="grow"><h2>${esc(h.title)}</h2><span class="sub">Hosted by ${host?'you':esc(firstName(h.byName))}${social.friends.includes(h.by)?' · your friend':''}${h.edited?' · edited':''}</span></div>
      <button class="morebtn" data-act="hmenu" aria-label="More options" aria-haspopup="menu" aria-expanded="${!!view.hmenu}">⋯</button>
      ${view.hmenu?`<div class="fmenu" role="menu" aria-label="More options">${host?`<button role="menuitem" class="mitem" data-act="hedit" data-id="${esc(h.id)}">Edit details</button>${st!=='off'&&st!=='ended'?`<button role="menuitem" class="mitem danger" data-act="hcancelask" data-id="${esc(h.id)}">Cancel Club</button>`:''}`
        :`<a role="menuitem" class="mitem" href="${mapsUrl}" target="_blank" rel="noopener">Open in Maps</a><button role="menuitem" class="mitem danger" data-act="hreport" data-id="${esc(h.id)}">Report this Club</button><button role="menuitem" class="mitem danger" data-act="hblockhost" data-id="${esc(h.id)}">Block ${esc(firstName(h.byName))}</button>`}</div>`:''}</div>
    <div class="hfacts">
      <div><span class="label">When</span><b>${esc(hDay(h.when))}</b><span class="meta">${esc(hTime(h.when))} · ${h.dur<60?h.dur+' min':(h.dur/60)+' h'}</span></div>
      <div><span class="label">Entry</span><b>${feeLabel(h)}</b><span class="meta">${h.fee>0?'Pay the host':'No cost'}</span></div>
      <div><span class="label">Going</span><b>${n} of ${h.cap}</b><span class="meta">${st==='full'?'Full':left+' left'}</span></div>
    </div>
    <a class="hplace" href="${mapsUrl}" target="_blank" rel="noopener"><span aria-hidden="true">📍</span><span class="grow"><b>${esc(h.place)}</b><span class="meta" style="display:block">${typeof h.km==='number'?esc(kmLabel(h.km))+' away · ':''}Open in Maps ↗</span></span></a>
    ${h.fee>0?`<div class="tip stack" style="gap:4px"><b>Entry ₹${fmt(h.fee)}</b><span>Pay ${esc(firstName(h.byName))} directly: ${esc(h.pay||'ask the host')}. Never pay before you meet. KinnFit doesn’t collect or refund money.</span></div>`:''}
    ${h.note?`<div class="quote">${esc(h.note)}</div>`:''}
    ${h.women?'<span class="htag">Women only (self-declared, not verified)</span>':''}
    <div class="stack" style="gap:8px"><span class="label">Who’s going</span><div class="hpeople">${names.map(x=>`<span class="hperson">${av(x.u,x.n,30)}<span>${esc(x.n)}${x.u===h.by?' <span class="meta">host</span>':''}</span>${host&&x.u!==h.by&&st!=='ended'?`<button class="hx" data-act="hremoveask" data-id="${esc(h.id)}" data-uid="${esc(x.u)}" aria-label="Remove ${esc(x.n)}">×</button>`:''}</span>`).join('')}</div></div>
    ${host&&h.mode==='ask'&&st!=='off'&&st!=='ended'?`<div class="stack" style="gap:8px"><span class="label">Asking to join ${asks.length?'('+asks.length+')':''}</span>${asks.length?asks.map(a=>`<div class="item">${av(a.id,a.name,34)}<div class="grow name">${esc(a.name)}</div><div class="hask2"><button class="hbtn" data-act="hno" data-id="${esc(h.id)}" data-uid="${esc(a.id)}">Decline</button><button class="hbtn on" data-act="hyes" data-id="${esc(h.id)}" data-uid="${esc(a.id)}">Let in</button></div></div>`).join(''):'<span class="small-note">No requests yet.</span>'}</div>`:''}
    ${view.confirm&&view.confirm.k==='hremove'?`<div class="tip stack">Remove ${esc((h.names||{})[view.confirm.uid]||'them')}? They won’t be able to join again.<div class="row"><button class="cta small" data-act="hremoveyes" data-id="${esc(h.id)}" data-uid="${esc(view.confirm.uid)}">Remove</button><button class="cta small ghost" data-act="confirmno">Keep</button></div></div>`:''}
    ${view.confirm==='hcancel'?`<div class="tip stack">Cancel this Club? Everyone who joined will see it’s off.<div class="row"><button class="cta small" data-act="hcancelyes" data-id="${esc(h.id)}">Cancel Club</button><button class="cta small ghost" data-act="confirmno">Keep it</button></div></div>`:''}
    ${view.confirm==='hleave'?`<div class="tip stack">Leave this Club?${h.mode==='ask'?' You’d need to ask again to rejoin.':''}<div class="row"><button class="cta small" data-act="hleaveyes" data-id="${esc(h.id)}">Leave</button><button class="cta small ghost" data-act="confirmno">Stay</button></div></div>`:''}
    ${action}
    ${(host||st==='in')&&st!=='off'?`<button class="cta ghost" data-act="hudchat" data-id="${esc(h.id)}" style="justify-content:center">💬 Club chat</button>`:''}
    ${(host||st==='in')&&st!=='off'&&st!=='ended'&&st!=='live'?`<button class="cta ghost" data-act="hinvite" data-id="${esc(h.id)}" style="justify-content:center">Invite friends</button>`:''}
    <span class="small-note" style="text-align:center">Meet in public and tell a friend where you’re going.</span>`;
}

// ---------------- owner dashboard ----------------
function isAdminUser(){return !!U&&(CFG.admins||[]).map(x=>String(x).toLowerCase()).includes(String(U.email||'').toLowerCase());}
// Where the reported thing lives (TS-17). Report fields come from the reporter, so only known shapes are accepted,
// and the owner sees the real stored text (not the reporter's copy) before removing anything.
function reportPath(r){const c=String(r.chat||''),m=String(r.msg||''),id=/^[A-Za-z0-9_-]{1,128}$/;
  if(c==='post'&&/^public\/[A-Za-z0-9_-]+\/events\/[A-Za-z0-9_-]+$/.test(m))return m;
  if(c==='comment'&&/^public\/[A-Za-z0-9_-]+\/events\/[A-Za-z0-9_-]+\/comments\/[A-Za-z0-9_-]+$/.test(m))return m;
  if(c==='huddle'&&id.test(m))return 'huddles/'+m;
  if(c.startsWith('hud:')&&id.test(c.slice(4))&&id.test(m))return 'huddles/'+c.slice(4)+'/messages/'+m;
  if(!['profile','nearby','post','comment','huddle'].includes(c)&&id.test(c)&&id.test(m))return 'chats/'+c+'/messages/'+m;
  return null;}
function adminReportTools(r){const A=social.admin||{},k=(A.chk||{})[r.id],path=reportPath(r);
  const done=`<button class="chip" data-act="admdone" data-id="${esc(r.id)}">Close report</button>`;
  if(!path)return `<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">${done}<span class="meta">To suspend this person: Firebase console › Authentication › find user ${esc(r.about)} › Disable account.</span></div>`;
  if(!k)return `<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button class="chip" data-act="admcheck" data-id="${esc(r.id)}">Check content</button>${done}</div>`;
  if(k.removed)return `<div class="row" style="gap:8px;margin-top:8px"><span class="meta">Removed.</span>${done}</div>`;
  if(k.text==null)return `<div class="row" style="gap:8px;margin-top:8px"><span class="meta">Already gone.</span>${done}</div>`;
  return `<div class="stack" style="margin-top:8px"><div class="meta">Stored now:</div><div class="quote">${esc(k.text)}</div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="chip" data-act="admremove" data-id="${esc(r.id)}">Remove it</button>${done}</div></div>`;}
async function loadAdmin(){
  const safe=p=>p.catch(e=>({err:(e&&e.code)||'error'}));
  const [st,fbk,rep]=await Promise.all([safe(fb.list('stats',{})),safe(fb.list('feedback',{orderBy:['at','desc'],limit:50})),safe(fb.list('reports',{orderBy:['at','desc'],limit:30}))]);
  social.admin={st,fbk,rep,at:Date.now()}; render();
}
function vAdmin(){
  const A=social.admin; if(!A){loadAdmin();return header('Owner dashboard','Only you can see this page.')+skelList(3);}
  if(A.st.err) return header('Owner dashboard','')+`<div class="tip">Couldn’t read the numbers (${esc(A.st.err)}). Make sure you published the latest firestore.rules.</div>`;
  const st=A.st, t=today(), inLast=(s,n)=>(s.active||[]).some(d=>d>addDays(t,-n));
  const d1e=st.filter(s=>s.joined&&s.joined<=addDays(t,-1)), d1=d1e.filter(s=>(s.active||[]).includes(addDays(s.joined,1)));
  const d7e=st.filter(s=>s.joined&&s.joined<=addDays(t,-7)), d7=d7e.filter(s=>(s.active||[]).some(d=>d>=addDays(s.joined,6)&&d<=addDays(s.joined,8)));
  const pct=(a,b)=>b?Math.round(a.length/b.length*100)+'%':'–', sum=k=>st.reduce((x,s)=>x+(s[k]||0),0);
  const tiles=[['Members',st.length],['Active today',st.filter(s=>(s.active||[]).includes(t)).length],['Active this week',st.filter(s=>inLast(s,7)).length],['New this week',st.filter(s=>s.joined>addDays(t,-7)).length],
    ['Came back next day',pct(d1,d1e)+` <span class="meta">(${d1.length}/${d1e.length})</span>`],['Came back in week 2',pct(d7,d7e)+` <span class="meta">(${d7.length}/${d7e.length})</span>`],['Messages sent',fmt(sum('msgs'))],['Reactions',fmt(sum('reacts'))],['Plans made',fmt(sum('plans'))]];
  const days=[];for(let i=13;i>=0;i--){const k=addDays(t,-i);days.push({k,n:st.filter(s=>(s.active||[]).includes(k)).length});}
  const mx=Math.max(1,...days.map(d=>d.n)), W=320, H=110, bw=W/14;
  const chartSvg=`<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Members who opened KinnFit each day, last 14 days">${days.map((d,i)=>`<rect x="${i*bw+3}" y="${H-18-(d.n/mx)*(H-30)}" width="${bw-6}" height="${(d.n/mx)*(H-30)}" rx="4" fill="${i===13?'var(--indigo)':'var(--lav)'}"><title>${short(d.k)}: ${d.n}</title></rect><text x="${i*bw+bw/2}" y="${H-18-(d.n/mx)*(H-30)-4}" text-anchor="middle">${d.n||''}</text>`).join('')}<text x="3" y="${H-4}">${short(days[0].k)}</text><text x="${W}" y="${H-4}" text-anchor="end">Today</text></svg>`;
  const fbList=A.fbk.err?`<span class="small-note">Couldn’t load feedback (${esc(A.fbk.err)}).</span>`:A.fbk.length?`<div class="list">${A.fbk.map(f=>`<div class="item" style="align-items:flex-start"><div class="grow"><div class="row" style="gap:8px;flex-wrap:wrap"><span class="chip" style="padding:3px 9px;font-size:12px">${esc(f.type)}</span><span class="meta">${timeLabel(f.at)} · v${esc(f.version||'')} · ${esc(f.screen||'')}</span></div><div style="margin-top:6px;white-space:pre-wrap;font-size:14px">${esc(f.text)}</div>${f.email?`<a class="meta" href="mailto:${esc(f.email)}">${esc(f.email)}</a>`:''}</div></div>`).join('')}</div>`:'<span class="small-note">No feedback yet.</span>';
  const repList=A.rep.err?`<span class="small-note">Couldn’t load reports (${esc(A.rep.err)}).</span>`:A.rep.length?`<div class="list">${A.rep.map(r=>`<div class="item" style="align-items:flex-start"><div class="grow"><div class="name">${esc(r.reason)}</div><div class="quote" style="margin:6px 0">${esc(r.text)}</div>${r.note?`<div class="meta">Note: ${esc(r.note)}</div>`:''}<div class="meta">${timeLabel(r.at)} · chat ${esc(r.chat)} · message ${esc(r.msg)} · about user ${esc(r.about)}</div>${adminReportTools(r)}</div></div>`).join('')}</div>`:'<span class="small-note">No reports. 🎉</span>';
  return header('Owner dashboard','Only you can see this page.')+`
  <div class="grid3 tiles">${tiles.map(x=>`<div class="card tile"><span class="label">${x[0]}</span><span class="num tilev">${x[1]}</span></div>`).join('')}</div>
  <section class="card"><h2 style="font-size:17px">Members who opened KinnFit each day</h2>${chartSvg}</section>
  <section class="card"><div class="row between"><h2 style="font-size:17px">Feedback</h2><button class="linkbtn" style="font-size:12.5px" data-act="adminrefresh">Refresh</button></div>${fbList}</section>
  <section class="card"><h2 style="font-size:17px">Safety reports</h2>${repList}<button class="chip" data-act="admpurge" style="margin-top:8px">Delete reports older than 12 months</button><span class="small-note">To act on a report, open Firestore → chats → that chat → messages, or disable the account in Authentication → Users.</span></section>
  <p class="small-note">Numbers count members on version 2.2 or later. “Came back next day” means they opened KinnFit the day after joining. Week 2 means they opened it 6–8 days after joining.</p>`;
}

// ---------------- faster food ----------------
function slotForNow(){const h=new Date().getHours();return h<11?'Breakfast':h<16?'Lunch':h<19?'Snack':'Dinner';}
function recentFoods(){
  const cnt={},lastQ={};
  for(let i=0;i<14;i++){const k=addDays(today(),-i);(S.food[k]||[]).forEach(e=>{cnt[e.food]=(cnt[e.food]||0)+1;if(!(e.food in lastQ))lastQ[e.food]=e.qty;});}
  return Object.keys(cnt).filter(id=>foodOf(id)&&!(S.favFoods||[]).includes(id)).sort((a,b)=>cnt[b]-cnt[a]).slice(0,8).map(id=>({f:foodOf(id),qty:lastQ[id]}));
}
function lastQtyOf(id){for(let i=0;i<30;i++){const e=(S.food[addDays(today(),-i)]||[]).filter(x=>x.food===id).pop();if(e)return e.qty;}return 1;}
function fdate(){return view.foodDate||today();}
function foodDateLabel(k){return k===today()?'Today':k===addDays(today(),-1)?'Yesterday':k===addDays(today(),1)?'Tomorrow':new Date(k+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});}
function addFoods(items,slot,msg){
  const k=fdate(), es=items.map((it,i)=>({id:k+'-'+Date.now()+'-'+i,slot:slot,food:it.food,qty:it.qty}));
  es.forEach(e=>{S.food[k]=(S.food[k]||[]).concat([e]);}); dayWrite(k,{food:fb.arrAdd(...es)}); render();
  toastAction(msg,'Undo',()=>{S.food[k]=(S.food[k]||[]).filter(e=>!es.includes(e));dayWrite(k,{food:fb.arrDel(...es)});render();toast('Removed.');});
}
function quickFoodCard(){
  const favs=(S.favFoods||[]).map(id=>foodOf(id)).filter(Boolean), rec=recentFoods();
  if(!favs.length&&!rec.length) return '';
  const chip=(f,q,star)=>`<button class="chip qchip" data-act="qfood" data-food="${esc(f.id)}" data-qty="${q}">${star?gi('star',1)+' ':''}${esc(f.name)}${q!==1?' ×'+q:''}</button>`;
  return `<section class="card" aria-label="Quick add"><div class="row between"><h2 style="font-size:17px">Quick add to ${view.foodSlot.toLowerCase()}</h2><span class="label">One tap</span></div>
    ${favs.length?`<div class="chips">${favs.map(f=>chip(f,lastQtyOf(f.id),true)).join('')}</div>`:''}
    ${rec.length?`<span class="label">Recent</span><div class="chips">${rec.map(x=>chip(x.f,x.qty,false)).join('')}</div>`:''}
    ${favs.length?'':'<span class="small-note">Tip: tap ☆ when adding a dish to keep it here as a favourite.</span>'}</section>`;
}
function sameAsYesterday(slot,k){
  const prev=(S.food[addDays(k||today(),-1)]||[]).filter(e=>e.slot===slot&&foodOf(e.food)); if(!prev.length) return '';
  const kc=prev.reduce((s,e)=>s+foodOf(e.food).kcal*e.qty,0);
  return `<button class="cta ghost" data-act="sameyday" data-slot="${slot}" style="justify-content:space-between"><span>Same as yesterday</span><span class="small-note">${prev.length} item${prev.length>1?'s':''} · ${fmt(kc)} kcal</span></button>`;
}
let undoFn=null;
function toastAction(msg,label,fn){undoFn=fn;const el=$('#toast');el.innerHTML=`<div class="toast" role="status">${esc(msg)} <button class="toastbtn" data-act="undo">${esc(label)}</button></div>`;clearTimeout(toastT);toastT=setTimeout(()=>{undoFn=null;toast('');},5000);}

// ---------------- workouts and rest timer ----------------
function lastSessionBefore(k){return S.sessions.filter(s=>s.date<k&&s.sets.length).pop();}
function workoutCard(){
  const w=view.workout, tpls=S.templates||[], last=lastSessionBefore(today());
  const rs=S.restSec==null?90:S.restSec;
  if(w){
    const sess=S.sessions.find(s=>s.date===today()), done=w.ex.filter(id=>sess&&sess.sets.some(x=>x.ex===id)).length;
    return `<section class="block lav" aria-label="Workout in progress"><span style="font-size:13px;font-weight:700;opacity:.75">Workout in progress</span><span style="font-size:22px;font-weight:800;letter-spacing:-.02em">▶ ${esc(w.name)}</span>
      <span style="font-size:13.5px;font-weight:600">${done} of ${w.ex.length} exercises done · weights pre-filled from last time</span>
      <div class="row" style="margin-top:6px"><button class="cta small" data-act="endworkout" style="flex:1;justify-content:center">Finish workout</button>${tpls.some(t=>t.name===w.name)?'':`<button class="cta small" data-act="sheet" data-sheet="savetpl" style="flex:1;justify-content:center;background:#fff;color:#16161D">Save as workout</button>`}</div></section>`;
  }
  return `<section class="card" aria-label="Workouts"><div class="row between"><h2 style="font-size:17px">Workouts</h2><button class="linkbtn" style="font-size:12.5px" data-act="sheet" data-sheet="savetpl">${tpls.length?'Edit':'Create one'}</button></div>
    <div class="chips">${last?`<button class="chip" aria-pressed="true" data-act="repeatlast">↻ Repeat last (${short(last.date)} · ${new Set(last.sets.map(x=>x.ex)).size})</button>`:''}${tpls.map(t=>`<button class="chip" data-act="starttpl" data-id="${esc(t.id)}">▶ ${esc(t.name)}</button>`).join('')}</div>
    ${!last&&!tpls.length?'<span class="small-note">Save your routine, like “Push day”, and start it in one tap next time.</span>':''}
    <div class="row between"><span class="label">Rest timer after each set</span><button class="switch" role="switch" aria-checked="${rs>0}" data-act="resttoggle" aria-label="Rest timer"><span></span></button></div>
    ${rs>0?`<div class="row" style="gap:8px;align-items:center"><span class="small-note" style="flex:none">Length</span><input class="input" id="restin" inputmode="text" maxlength="5" value="${restStr(rs)}" placeholder="1:30" style="width:82px;text-align:center;flex:none"><span class="small-note" style="flex:none">min:sec</span><button class="cta small" data-act="restsave" style="margin-left:auto">Done</button></div>`:''}</section>`;
}
function startWorkout(name,ex){
  ex=ex.filter(id=>exOf(id)); if(!ex.length){toast('That workout has no exercises yet.');return;}
  view.workout={name:name,ex:ex}; ls.set(workoutKey(),JSON.stringify(view.workout));
  view.exOpen=ex[0]; view.gW=null; view.gR=null; render(); window.scrollTo(0,0); toast('Started '+name+'. Let’s go!');
}
function restStr(sec){const m=Math.floor(sec/60),s=sec%60;return m+':'+String(s).padStart(2,'0');}
function parseRest(raw){raw=(raw||'').trim();let sec;if(raw.includes(':')){const pr=raw.split(':');sec=(parseInt(pr[0],10)||0)*60+(parseInt(pr[1],10)||0);}else{const n=parseInt(raw,10)||0;sec=n>=10?n:n*60;}return Math.max(5,Math.min(900,sec||90));}
let restT=null, restEnd=0;
function startRest(){
  const sec=S.restSec==null?90:S.restSec; if(!sec) return;
  restEnd=Date.now()+sec*1000; clearInterval(restT); tickRest(); restT=setInterval(tickRest,500);
}
function tickRest(){
  const el=$('#rest'); if(!el) return; const left=Math.max(0,Math.round((restEnd-Date.now())/1000));
  if(left<=0){clearInterval(restT);restT=null;try{navigator.vibrate&&navigator.vibrate([200,100,200]);}catch(e){}
    el.innerHTML=`<div class="restpill done" role="status">Rest done. Next set 💪 <button data-act="restskip">OK</button></div>`;setTimeout(()=>{if(!restT)el.innerHTML='';},4000);return;}
  const m=Math.floor(left/60), s=String(left%60).padStart(2,'0');
  el.innerHTML=`<div class="restpill" role="timer" aria-label="Rest timer"><span>Rest</span><b class="num">${m}:${s}</b><button data-act="restadd" data-v="-15" aria-label="15 seconds less">−15</button><button data-act="restadd" data-v="15" aria-label="15 seconds more">+15</button><button data-act="restskip">Skip</button></div>`;
}

// ---------------- activity calendar ----------------
function movedOn(k){return S.sessions.some(s=>s.date===k&&s.sets.length)||S.acts.some(a=>a.date===k);}
function calendarCard(){
  const off=view.calOff||0, base=new Date(); base.setDate(1); base.setMonth(base.getMonth()+off);
  const y=base.getFullYear(), m=base.getMonth(), days=new Date(y,m+1,0).getDate(), first=(new Date(y,m,1).getDay()+6)%7, t=today();
  let cells='', active=0, moved=0, run=0, best=0;
  for(let i=0;i<first;i++) cells+='<span></span>';
  for(let d=1;d<=days;d++){
    const k=dayKey(new Date(y,m,d)), mv=movedOn(k), lg=activeOn(k), fut=k>t;
    if(lg) active++; if(mv) moved++; if(lg&&!fut){run++;best=Math.max(best,run);}else run=0;
    cells+=`<span class="cal ${mv?'mv':lg?'lg':''} ${k===t?'today':''} ${fut?'fut':''}" title="${short(k)}${mv?': moved':lg?': logged':''}">${d}</span>`;
  }
  return `<section class="card" aria-label="Activity calendar"><div class="row between"><button class="iconbtn" data-act="calprev" aria-label="Previous month">‹</button><h2 style="font-size:17px">${['January','February','March','April','May','June','July','August','September','October','November','December'][m]} ${y}</h2><button class="iconbtn" data-act="calnext" aria-label="Next month" ${off>=0?'disabled style="opacity:.3"':''}>›</button></div>
    <div class="calgrid">${['M','T','W','T','F','S','S'].map(d=>`<span class="calh">${d}</span>`).join('')}${cells}</div>
    <div class="row" style="gap:14px;flex-wrap:wrap"><span class="small-note"><span class="cal mv legend"></span> Moved</span><span class="small-note"><span class="cal lg legend"></span> Logged food or weight</span></div>
    <span class="small-note">${moved} days moved and ${active} days logged this month. Longest chain: ${best} day${best===1?'':'s'}.</span></section>`;
}

// ---------------- water and sleep ----------------
function dailyCard(){
  const k=today(), w=(S.water||{})[k]||0, sl=(S.sleep||{})[k];
  return `<section class="card" aria-label="Water and sleep"><div class="grid2">
    <div class="stack" style="gap:6px"><span class="label">Water</span><span class="num" style="font-size:22px;font-weight:800">${w} <span class="label">of 8 glasses</span></span>
      <div class="bar" style="height:6px"><span style="width:${Math.min(100,w/8*100)}%;background:#4FA8F0"></span></div>
      <div class="row" style="gap:6px"><button class="stepbtn" data-act="water" data-d="-1" aria-label="One glass less">−</button><button class="stepbtn wide" data-act="water" data-d="1" aria-label="Add a glass">+ Glass</button></div></div>
    <div class="stack" style="gap:6px"><span class="label">Sleep last night</span><span class="num" style="font-size:22px;font-weight:800">${sl!=null?sl+' <span class="label">hours</span>':'<span class="label" style="font-size:15px">Not logged</span>'}</span>
      <div class="bar" style="height:6px"><span style="width:${sl?Math.min(100,sl/8*100):0}%;background:#8E7CF0"></span></div>
      <div class="row" style="gap:6px"><button class="stepbtn" data-act="sleep" data-d="-0.5" aria-label="Half an hour less">−</button><button class="stepbtn wide" data-act="sleep" data-d="0.5" aria-label="Half an hour more">${sl!=null?'+ ½ hour':'Log 7 h'}</button></div></div>
  </div></section>`;
}

// ---------------- avatars ----------------
const AV_EMOJI=['🦊','🐯','🐼','🐨','🦁','🐸','🐵','🦄','🐙','🐧','🦉','🐝','🐢','🐳','🌵','🌻','🔥','⚡','🌊','🌙','⭐','🍀','🏃','🚴'];
const AV_COLORS=['#CDF56A','#FFC6B4','#DCD6FF','#FFD66B','#9EE6D0','#FFB3D9','#B8E1FF','#E9E5DC'];
function parseAv(s){if(!s)return null;const [e,c]=String(s).split('|');return AV_EMOJI.includes(e)&&AV_COLORS.includes(c)?{e:e,c:c}:null;}
function avatarOf(uid){
  if(U&&uid===U.uid) return S.avatar&&AV_EMOJI.includes(S.avatar.e)?S.avatar:null;
  const p=social.pubs[uid]; if(p&&p.avatar) return parseAv(p.avatar);
  const n=(social.nearby||[]).find(x=>x.id===uid); if(n&&n.avatar) return parseAv(n.avatar);
  return null;
}
function avString(){return S.avatar?S.avatar.e+'|'+S.avatar.c:'';}

// ---------------- install guide ----------------
let installEvt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(view.screen==='app')render();});
const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function installBanner(){
  if(isStandalone()||ls.get('kinn-install-dismiss')||(+(ls.get('kinn-opens')||0))<3) return '';
  return `<div class="banner installb"><span>📲 Add KinnFit to your home screen so it opens like an app.</span><button data-act="sheet" data-sheet="install">Show me</button><button class="x" data-act="installdismiss" aria-label="Not now" style="background:transparent">×</button></div>`;
}
function installSheet(){
  if(installEvt) return `<h2>Add KinnFit to your home screen</h2><button class="cta" data-act="installnow">Install KinnFit ${ICON.arrow}</button>`;
  if(isIOS()) return `<h2>Add KinnFit to your home screen</h2><span class="sub">This works in <b>Safari</b>. If you opened KinnFit from WhatsApp or Instagram, open it in Safari first.</span>
    <ol class="steps"><li>Tap the <b>Share</b> button <span aria-hidden="true">(square with an arrow ↑)</span> at the bottom of Safari.</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>. Then open KinnFit from the new icon.</li></ol>`;
  return `<h2>Add KinnFit to your home screen</h2><span class="sub">This works in <b>Chrome</b>. If you opened KinnFit from WhatsApp or Instagram, open it in Chrome first.</span>
    <ol class="steps"><li>Tap <b>⋮</b> at the top right of Chrome.</li><li>Tap <b>Add to Home screen</b> or <b>Install app</b>.</li><li>Tap <b>Install</b>. Then open KinnFit from the new icon.</li></ol>`;
}

// ---------------- celebrations ----------------
function confetti(){
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c=document.createElement('canvas'); c.className='confetti'; c.width=innerWidth*devicePixelRatio; c.height=innerHeight*devicePixelRatio; document.body.appendChild(c);
  const x=c.getContext('2d'), cols=['#CDF56A','#FFC6B4','#DCD6FF','#5759F5','#FF6A3D','#FFD66B'], dpr=devicePixelRatio;
  const P=Array.from({length:90},()=>({x:innerWidth/2+(Math.random()-.5)*80,y:innerHeight*0.35,vx:(Math.random()-.5)*11,vy:-Math.random()*11-4,s:Math.random()*7+5,r:Math.random()*6,vr:(Math.random()-.5)*.3,c:cols[Math.floor(Math.random()*cols.length)]}));
  const t0=performance.now();
  (function f(t){const el=t-t0;x.clearRect(0,0,c.width,c.height);P.forEach(p=>{p.vy+=.32;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.translate(p.x*dpr,p.y*dpr);x.rotate(p.r);x.globalAlpha=Math.max(0,1-el/1800);x.fillStyle=p.c;x.fillRect(-p.s*dpr/2,-p.s*dpr/4,p.s*dpr,p.s*dpr/2);x.restore();});
    if(el<1800)requestAnimationFrame(f);else c.remove();})(t0);
}

// ---------------- welcome and skeletons ----------------
const WELCOME=[
  ['lime','Track it in seconds','Indian dishes, gym sets and weight. KinnFit works out your daily targets and tells you exactly what to lift next time.',`<div class="wl-ill"><span class="chip">Idli × 3</span><span class="chip">Dal tadka</span><span class="chip" aria-pressed="true">62.5 kg × 9</span><span class="chip">+ Glass</span></div>`],
  ['lav','Move with your people','See when friends are active, cheer them on, and make plans to run, lift or walk together.',`<div class="wl-ill"><span class="wl-av" style="background:#FFC6B4">🦊</span><span class="wl-av" style="background:#CDF56A">🐼</span><span class="wl-av" style="background:#FFD66B">⚡</span><span class="chip">🔥 3</span><span class="chip">📅 Run · Sat 6am</span></div>`],
  ['peach','Private by default','Your food and weight are only yours. Friends see that you moved, never the numbers. Free, with no ads.',`<div class="wl-ill"><span class="wl-big">🔒</span></div>`]
];
function vWelcome(){
  const i=view.welcome||0, w=WELCOME[i];
  return `<div class="authwrap welcome" id="welcome"><span class="wordmark" style="font-size:32px">kinnfit</span>
    <section class="block ${w[0]} wl-card">${w[3]}<h1 style="margin-top:8px">${w[1]}</h1><p style="margin:0;font-size:16px;font-weight:600;line-height:1.45">${w[2]}</p></section>
    <div class="dots" aria-label="Step ${i+1} of 3">${WELCOME.map((_,j)=>`<span class="${j===i?'on':''}"></span>`).join('')}</div>
    ${i<2?`<button class="cta" data-act="wnext">Next ${ICON.arrow}</button>`:`<button class="cta" data-act="wdone" data-mode="signup">Create my account ${ICON.arrow}</button>`}
    <button class="linkbtn" data-act="wdone" data-mode="signin">I already have an account</button></div>`;
}
function skelHome(){return `<div class="top home"><span class="skel" style="width:40px;height:40px;border-radius:50%"></span><span class="wordmark">kinnfit</span><span class="skel" style="width:40px;height:40px;border-radius:12px"></span></div>
  <span class="skel" style="height:34px;width:80%"></span><span class="skel" style="height:34px;width:55%;margin-top:-8px"></span>
  <span class="skel" style="height:190px;border-radius:26px"></span><span class="skel" style="height:110px;border-radius:22px"></span><span class="skel" style="height:150px;border-radius:22px"></span>`;}
function skelList(n){return `<section class="card">${Array.from({length:n},()=>`<div class="row" style="padding:8px 0"><span class="skel" style="width:40px;height:40px;border-radius:50%;flex-shrink:0"></span><div class="grow stack" style="gap:6px"><span class="skel" style="height:14px;width:70%"></span><span class="skel" style="height:12px;width:40%"></span></div></div>`).join('')}</section>`;}

// ---------------- achievements ----------------
const WIN_TYPES=[['run','Run','🏃'],['gym','Gym PR','🏋️'],['swim','Swim','🏊'],['cycle','Cycle','🚴'],['walk','Walk or hike','🥾'],['other','Something else','🏆']];
const WIN_ICON={run:gi('run'),gym:gi('dumbbell'),swim:gi('swim'),cycle:gi('bike'),walk:gi('hike'),other:gi('trophy')};
const winIcon=t=>WIN_ICON[t]||WIN_ICON.other;
const WIN_BG={run:'#CDF56A',gym:'#DCD6FF',swim:'#B8E1FF',cycle:'#FFD66B',walk:'#9EE6D0',other:'#FFC6B4'};
const winEmoji=t=>(WIN_TYPES.find(x=>x[0]===t)||WIN_TYPES[5])[2];
function parseTime(s){s=String(s||'').trim();if(!s)return 0;const p=s.split(':').map(Number);if(p.some(n=>isNaN(n)))return 0;return p.length===3?p[0]*3600+p[1]*60+p[2]:p.length===2?p[0]*60+p[1]:p[0]*60;}
function fmtTime(sec){sec=Math.round(sec);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return h?h+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'):m+':'+String(s).padStart(2,'0');}
function winSummary(w){
  const t=w.type;
  if(t==='gym'){const ex=exOf(w.ex)||{name:w.exName||'Lift'};const load=w.kg?w.kg+' kg':'Bodyweight';return {title:ex.name+' PR',stat:load+' × '+w.reps,sub:w.kg&&w.reps<=12?'≈ '+Math.round(e1rm(w.kg,w.reps))+' kg one-rep max':'',text:'hit a new '+ex.name.toLowerCase()+' PR: '+load.toLowerCase()+' × '+w.reps};}
  if(t==='other') return {title:w.title,stat:'',sub:'',text:'did it: '+w.title};
  const unit=t==='swim'?'m':'km', d=w.dist, sec=w.sec, dstr=(t==='swim'?fmt(d):r1(d))+' '+unit;
  let pace=''; if(sec&&d){pace=t==='swim'?fmtTime(sec/(d/100))+' per 100 m':t==='cycle'?r1(d/(sec/3600))+' km/h':fmtTime(sec/d)+' per km';}
  const noun={run:'run',swim:'swim',cycle:'ride',walk:'walk'}[t], verb={run:'ran',swim:'swam',cycle:'cycled',walk:'walked'}[t];
  return {title:dstr+' '+noun,stat:sec?fmtTime(sec):dstr,sub:pace,text:verb+' '+dstr+(sec?' in '+fmtTime(sec):'')+(pace?' · '+pace:'')};
}
function achieveSheet(s){
  const t=s.wtype||'', cardio=['run','swim','cycle','walk'].includes(t), hasPhoto=typeof s.photo==='string'&&s.photo.slice(0,11)==='data:image/', showAch=s.showAch||!!t;
  const exs=myGym().concat(EXERCISES.filter(e=>!myGym().includes(e))).concat((S.customEx||[]).filter(e=>!myGym().includes(e)));
  const photoBlock=hasPhoto
    ? `<div class="winphoto"><img class="winphotoimg" src="${esc(s.photo)}" alt="Your story photo"><div class="row" style="gap:8px;margin-top:8px"><button type="button" class="chip" data-act="winphotocam">📷 Retake</button><button type="button" class="chip" data-act="winphoto">🖼 Change</button><button type="button" class="chip" data-act="winphotodel">Remove</button></div></div>`
    : `<div class="winphoto nophoto"><span style="font-size:36px" aria-hidden="true">📷</span><span class="label" style="text-align:center">Add a photo</span><div class="row" style="gap:8px;width:100%"><button type="button" class="cta ghost" data-act="winphotocam" style="flex:1">📷 Camera</button><button type="button" class="cta ghost" data-act="winphoto" style="flex:1">🖼 Gallery</button></div></div>`;
  return `<h2>${s.editId?'Edit achievement':'Add to your story'}</h2>
    <form id="winform" class="stack">
    ${photoBlock}
    <label class="label" for="wnote">Say something (optional)</label><input class="input" id="wnote" maxlength="80" placeholder="Sunday long run with the crew" value="${esc(s.note||'')}">
    ${showAch?`<div class="card" style="gap:10px;margin:2px 0"><div class="row between"><span class="label" style="margin:0">🏆 Achievement</span><button type="button" class="linkbtn" data-act="winachoff" style="font-size:12.5px">Remove</button></div>
      <div class="chips" role="group" aria-label="Type">${WIN_TYPES.map(x=>`<button type="button" class="chip" data-act="wintype" data-v="${x[0]}" aria-pressed="${t===x[0]}">${winIcon(x[0])} ${x[1]}</button>`).join('')}</div>
      ${cardio?`<div class="grid2"><div><label class="label" for="wdist">Distance (${t==='swim'?'m':'km'})</label><input class="input" id="wdist" inputmode="decimal" placeholder="${t==='swim'?'1000':'5'}" value="${esc(s.dist||'')}"></div><div><label class="label" for="wtime">Time (optional)</label><input class="input" id="wtime" inputmode="numeric" placeholder="27:30" value="${esc(s.time||'')}"></div></div>`:''}
      ${t==='gym'?`<label class="label" for="wex">Exercise</label><select class="input" id="wex">${exs.map(e=>`<option value="${esc(e.id)}" ${s.ex===e.id?'selected':''}>${esc(e.name)}</option>`).join('')}</select><div class="grid2"><div><label class="label" for="wkg">Weight (kg)</label><input class="input" id="wkg" inputmode="decimal" value="${s.kg!=null?esc(s.kg):''}"></div><div><label class="label" for="wreps">Reps</label><input class="input" id="wreps" inputmode="numeric" value="${s.reps!=null?esc(s.reps):''}"></div></div>`:''}
      ${t==='other'?`<label class="label" for="wtitle">What did you do?</label><input class="input" id="wtitle" maxlength="80" placeholder="First 10 pull-ups, finished a trek…" value="${esc(s.title||'')}">`:''}
      ${!t?`<span class="small-note">Pick a type above to add your stats.</span>`:''}</div>`
     :`<button type="button" class="cta ghost small" data-act="winachon" style="justify-content:center">${gi('trophy')} Add an achievement (optional)</button>`}
    ${s.editId?'':`<label class="check"><input type="checkbox" id="wpost" ${s.post===false?'':'checked'}> Post to my crew’s feed</label>`}
    <p class="formmsg" id="winerr" role="alert"></p>
    <button class="cta" type="submit">${s.editId?'Save changes':'Share'} ${ICON.arrow}</button></form>`;
}
// Story-first: open the camera/gallery straight away, then show the compose sheet with the photo.
function openStoryCompose(){ view.sheet={type:'achieve'}; view.confirm=null; renderLayer();
  try{ pickImage(f=>{ shrinkImage(f,{max:1080,maxBytes:150000,quality:0.72}).then(d=>{ if(view.sheet&&view.sheet.type==='achieve'){view.sheet.photo=d;renderLayer();} }).catch(()=>toast('Could not add that photo.')); }); }catch(e){}
}
function readWinForm(){
  const s=view.sheet, g=id=>{const el=$('#'+id);return el?el.value:undefined;};
  ['dist','time','kg','reps','title','note'].forEach(k=>{const v=g('w'+k);if(v!==undefined)s[k]=v;});
  const ex=g('wex'); if(ex!==undefined) s.ex=ex; const p=$('#wpost'); if(p) s.post=p.checked;
}
async function winImage(w){
  const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),sm=winSummary(w),ink='#16161D';
  try{await document.fonts.load('800 80px Manrope');await document.fonts.load('600 40px Manrope');}catch(e){}
  const F=(wt,px)=>`${wt} ${px}px Manrope, system-ui, sans-serif`;
  x.fillStyle=WIN_BG[w.type]||'#CDF56A';x.fillRect(0,0,W,H);
  x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.arc(W-120,260,320,0,Math.PI*2);x.fill();
  x.fillStyle=ink;x.font=F(800,72);x.textBaseline='alphabetic';x.fillText('kinnfit',80,140);
  const d=new Date(w.date+'T00:00:00');x.font=F(600,36);x.textAlign='right';x.fillText(d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear(),W-80,135);x.textAlign='left';
  x.font='200px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';x.fillText(winEmoji(w.type),70,480);
  const wrap=(text,font,maxW,y,lh,max)=>{x.font=font;
    const words=[];String(text).split(' ').forEach(wd=>{while(x.measureText(wd).width>maxW&&wd.length>1){let i=wd.length;while(i>1&&x.measureText(wd.slice(0,i)).width>maxW)i--;words.push(wd.slice(0,i));wd=wd.slice(i);}words.push(wd);});
    const lines=[];let line='';for(const wd of words){const t=line?line+' '+wd:wd;if(x.measureText(t).width>maxW&&line){lines.push(line);line=wd;}else line=t;}if(line)lines.push(line);
    const out=lines.slice(0,max); if(lines.length>max){let l=out[max-1];while(l.length>1&&x.measureText(l+'…').width>maxW)l=l.slice(0,-1);out[max-1]=l.replace(/\s+$/,'')+'…';}
    out.forEach(l=>{x.fillText(l,80,y);y+=lh;});return y;};
  const tf=sm.title.length>40?68:sm.title.length>24?80:92;
  let y=wrap(sm.title,F(800,tf),W-160,640,tf+8,3);
  if(sm.stat){x.font=F(800,sm.stat.length>12?120:170);x.fillText(sm.stat,80,y+90);y+=150;}
  if(sm.sub){x.font=F(600,52);x.fillText(sm.sub,80,y+30);y+=80;}
  if(w.note){x.fillStyle='rgba(22,22,29,.75)';wrap('“'+w.note+'”',F(600,44),W-160,y+40,58,2);x.fillStyle=ink;}
  const A=S.avatar; x.fillStyle=A?A.c:'#fff';x.beginPath();x.arc(130,H-150,50,0,Math.PI*2);x.fill();x.fillStyle=ink;
  x.textAlign='center';x.font=A?'54px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif':F(800,46);x.fillText(A?A.e:myName()[0].toUpperCase(),130,H-132);x.textAlign='left';
  x.font=F(800,46);x.fillText(myName(),205,H-160);x.font=F(600,32);x.fillStyle='rgba(22,22,29,.7)';x.fillText('Move with me on KinnFit · code '+social.myCode,205,H-115);
  return new Promise(res=>c.toBlob(b=>res(b),'image/png'));
}
async function shareWin(w){
  const blob=await winImage(w), file=new File([blob],'kinn-'+w.type+'-'+w.date+'.png',{type:'image/png'}), sm=winSummary(w);
  const text=sm.title+(sm.stat?' · '+sm.stat:'')+' on KinnFit. Join me with code '+social.myCode+': '+location.origin+location.pathname+'?add='+social.myCode;
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],text:text});return;}catch(e){if(e&&e.name==='AbortError')return;}}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('Saved the picture. Post it anywhere you like.');
}
function winsCard(){
  const ws=(S.wins||[]).slice().reverse();
  return `<section class="card" aria-label="Your achievements"><div class="row between"><h2 style="font-size:17px">Your achievements</h2><button class="chip" data-act="sheet" data-sheet="achieve">+ Add</button></div>
    ${ws.length?`<div class="list">${ws.slice(0,6).map(w=>{const sm=winSummary(w);return `<div class="item"><span class="winicon" style="background:${WIN_BG[w.type]}">${winIcon(w.type)}</span><div class="grow" style="min-width:0"><div class="name">${esc(sm.title)}</div><div class="meta">${esc([sm.stat,sm.sub].filter(Boolean).join(' · '))}${sm.stat||sm.sub?' · ':''}${short(w.date)}</div></div><button class="chip" data-act="winshare" data-id="${esc(w.id)}">Share</button><button class="x" data-act="windel" data-id="${esc(w.id)}" aria-label="Delete">×</button></div>${(()=>{const ev=(social.myEv||{})['win-'+w.id];if(!ev)return '';const rs=reactSummary(ev),rx=ev.reactions||{},ems=[...new Set(rs.who.map(u=>rx[u]))].join('');return `<button class="seenline" style="margin:-4px 0 6px 54px" data-act="reactors" data-uid="${esc(U.uid)}" data-id="win-${esc(w.id)}">${rs.who.length?ems+' '+rs.who.length+' reaction'+(rs.who.length>1?'s':''):'No reactions yet'} · 👀 Seen by ${rs.seen.length}</button>`;})()}`;}).join('')}</div>`
      :`<span class="small-note">Ran your first 5k? New bench PR? Save it here and share a picture of it.</span>`}</section>`;
}

// ================= GPS tracker ("Track me") + photo watermark (v3.6.1) =================
const RUN_KINDS=[['run','🏃','Run'],['walk','🚶','Walk'],['cycle','🚴','Cycle'],['skip','🪢','Skip']];
const RUN_ICO={run:gi('run'),walk:gi('walk'),cycle:gi('bike'),skip:gi('skip')};
const runIco=k=>RUN_ICO[k]||RUN_ICO.run;
const RUN_SPEEDCAP={run:9,walk:6,cycle:22}; // m/s plausibility cap (GPS-jump filter)
const RUN_MET={walk:3.8,run:9.8,cycle:7.5,skip:12.3}; // approx METs for calorie estimate
function isGps(k){return k!=='skip';}
function bodyKg(){ try{const w=S.weights[today()]||(S.profile&&S.profile.weight); return (w>0&&w<400)?w:70;}catch(e){return 70;} }
function kcalFor(kind,sec,distM){ if(!sec||sec<3) return 0; let met=RUN_MET[kind]||6; if(distM&&sec){const kmh=(distM/1000)/(sec/3600); if(kind==='run')met=kmh<8?8.3:kmh<11?10:kmh<13?11.8:14; else if(kind==='walk')met=kmh<4?3:kmh<5.5?3.8:5; else if(kind==='cycle')met=kmh<16?6:kmh<20?8:10;} return Math.round(met*bodyKg()*(sec/3600)); }
function kcalStr(k){return (k||0)+' kcal';}
let run=null; // {kind,status,pts,dist,startedAt,endedAt,pausedAt,pausedAcc,watchId,timer,map,gpsReady,bestAcc,detail}
function kmStr(m){m=m||0; if(m<950) return Math.round(m)+' m'; return (m/1000).toFixed(2)+' km';}
function durStr(sec){sec=Math.max(0,Math.round(sec||0));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;const p=n=>String(n).padStart(2,'0');return h?h+':'+p(m)+':'+p(s):m+':'+p(s);}
function speedStr(sec,m){ if(!m||!sec||sec<2) return '0.0'; const kmh=(m/1000)/(sec/3600); return (kmh<10?kmh.toFixed(1):Math.round(kmh)+''); }
function clockStr(ms){ if(!ms) return '—'; try{return new Date(ms).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});}catch(e){return '—';} }
function runKind(k){return RUN_KINDS.find(x=>x[0]===k)||RUN_KINDS[0];}
function runList(){return (S.acts||[]).filter(a=>a&&a._raw&&a._raw.dist!=null).map(a=>a._raw).sort((x,y)=>(y.at||0)-(x.at||0));}
function lastRun(){return runList()[0]||null;}
function haversine(a,b){const R=6371000,toR=Math.PI/180;const dLat=(b.lat-a.lat)*toR,dLng=(b.lng-a.lng)*toR;const la1=a.lat*toR,la2=b.lat*toR;const x=Math.sin(dLat/2)**2+Math.cos(la1)*Math.cos(la2)*Math.sin(dLng/2)**2;return 2*R*Math.asin(Math.min(1,Math.sqrt(x)));}
function runElapsed(){ if(!run) return 0; const now=run.status==='paused'?run.pausedAt:Date.now(); return (now-run.startedAt-run.pausedAcc)/1000; }

function runLauncher(){
  const r=lastRun();
  return `<button class="card runstart" data-act="startrun" aria-label="Track me">
    <span class="runstart-ic" aria-hidden="true">${gi('run')}</span>
    <span class="grow" style="min-width:0"><span class="runstart-t">Track me</span><span class="runstart-s">${r?'Last: '+esc(runKind(r.kind)[2])+' · '+(r.kind==='skip'?durStr(r.dur)+' · '+kcalStr(r.kcal||kcalFor('skip',r.dur)):kmStr(r.dist)+' · '+speedStr(r.dur,r.dist)+' km/h'):'Walk, run, cycle or skip — tracked with GPS or a timer'}</span></span>
    <span class="runstart-go" aria-hidden="true">${ICON.arrow}</span></button>`;
}

function openRun(){
  if(run&&(run.status==='live'||run.status==='paused')){ mountRun(); return; }
  run={kind:(lastRun()||{}).kind||'run',chosen:false,status:'pre',pts:[],dist:0,startedAt:0,endedAt:0,pausedAt:0,pausedAcc:0,watchId:null,timer:null,map:null,gpsReady:false,bestAcc:999,detail:null};
  mountRun(); armBack();
}
function mountRun(){
  const L=$('#runlayer'); if(!L) return;
  document.body.classList.add('noscroll');
  if(run.status==='pre') L.innerHTML=runPreHTML();
  else if(run.status==='history') L.innerHTML=runHistoryHTML();
  else if(run.status==='detail') L.innerHTML=runDetailHTML(run.detail);
  else if(run.status==='done') L.innerHTML=runDoneHTML();
  else L.innerHTML=runLiveHTML();
  if(((run.status==='pre'&&run.chosen)||run.status==='live'||run.status==='paused')&&isGps(run.kind)) setTimeout(initRunMap,30);
  if(run.status==='detail') setTimeout(initDetailMap,30);
  if(run.status==='live'||run.status==='paused') tickRun();
}
function runPreHTML(){
  const hist=runList();
  if(!run.chosen){
    return `<div class="runwrap" role="dialog" aria-modal="true" aria-label="Track me">
      <header class="runhead"><button class="iconbtn" data-act="runclose" aria-label="Close">${ICON.back}</button><b style="font-size:17px">Track me</b><span style="width:40px"></span></header>
      <div class="runchoose">
        <h2 style="font-size:23px;text-align:center;margin:10px 0 0">What are you tracking?</h2>
        <div class="choosegrid">${RUN_KINDS.map(k=>`<button class="choosecard" data-act="runkind" data-k="${k[0]}"><span class="cc-emoji" aria-hidden="true">${runIco(k[0])}</span><span class="cc-name">${k[2]}</span></button>`).join('')}</div>
        <div class="row" style="gap:10px"><button class="cta ghost small" data-act="openchallenges" style="flex:1;justify-content:center">${gi('trophy')} Challenges</button>${hist.length?`<button class="cta ghost small" data-act="runhistory" style="flex:1;justify-content:center">${gi('clock')} History</button>`:''}</div>
      </div></div>`;
  }
  const skip=run.kind==='skip';
  return `<div class="runwrap" role="dialog" aria-modal="true" aria-label="Track me">
    <header class="runhead"><button class="iconbtn" data-act="runrechoose" aria-label="Back">${ICON.back}</button><b style="font-size:17px">${runIco(run.kind)} ${esc(runKind(run.kind)[2])}</b><span class="row" style="gap:2px"><button class="iconbtn" data-act="openchallenges" aria-label="Challenges" style="font-size:19px">${gi('trophy')}</button>${hist.length?`<button class="iconbtn" data-act="runhistory" aria-label="Past activities" style="font-size:19px">${gi('clock')}</button>`:''}</span></header>
    ${skip?`<div class="runmap skipph"><div class="skipph-in"><span style="font-size:54px">${gi('skip')}</span><b style="font-size:18px">Skipping</b><span class="small-note" style="text-align:center;max-width:24ch">We’ll time your session and estimate the calories you burn.</span></div></div>`:`<div class="runmap" id="runmap"><div class="runmapmsg" id="runmapmsg"><span class="small-note">Finding you…</span></div></div>`}
    <div class="runbottom">
      <button class="runbig go" data-act="runstart2" aria-label="Start">${skip?'Start skipping':'Start '+esc(runKind(run.kind)[2])}</button>
      <button class="linkbtn" data-act="runrechoose" style="align-self:center">Choose a different activity</button>
    </div></div>`;
}
function runLiveHTML(){
  const paused=run.status==='paused';
  if(run.kind==='skip'){
    return `<div class="runwrap" role="dialog" aria-modal="true" aria-label="Skipping in progress">
      <div class="skiplive"><span style="font-size:72px">${gi('skip')}</span><span class="runnum" id="rtime" style="font-size:64px">${durStr(runElapsed())}</span><span class="runlab">time skipping</span>
        <div class="skipcal"><span class="runnum" id="rcal" style="font-size:30px">${kcalFor('skip',runElapsed())}</span><span class="runlab">kcal (approx)</span></div></div>
      <div class="runstats">
        <div class="runctrls">
          <button class="runbig ${paused?'go':'pause'}" data-act="${paused?'runresume':'runpause'}">${paused?'Resume':'Pause'}</button>
          <button class="runbig stop" data-act="runfinish">Finish</button>
        </div>
      </div></div>`;
  }
  return `<div class="runwrap" role="dialog" aria-modal="true" aria-label="Tracking in progress">
    <div class="runmap" id="runmap"><div class="runmapmsg" id="runmapmsg"></div><div class="runacc" id="runacc"></div></div>
    <div class="runstats">
      <div class="runstat big"><span class="runnum" id="rdist">${kmStr(run.dist)}</span><span class="runlab">distance</span></div>
      <div class="runstatrow">
        <div class="runstat"><span class="runnum" id="rtime">${durStr(runElapsed())}</span><span class="runlab">time</span></div>
        <div class="runstat"><span class="runnum" id="rspeed">${speedStr(runElapsed(),run.dist)}</span><span class="runlab">km/h</span></div>
      </div>
      <div class="runctrls">
        <button class="runbig ${paused?'go':'pause'}" data-act="${paused?'runresume':'runpause'}">${paused?'Resume':'Pause'}</button>
        <button class="runbig stop" data-act="runfinish">Finish</button>
      </div>
    </div></div>`;
}
async function initRunMap(){
  const box=$('#runmap'); if(!box||!run) return;
  try{
    let center=run.lastFix||{lat:12.9352,lng:77.6245};
    if(run.status==='pre'&&!run.lastFix){ try{const c=await getPos();center={lat:c.latitude,lng:c.longitude};run.lastFix=center;}catch(e){} }
    if(!$('#runmap')||!run) return;
    const m=await makeMap(box,center,16); if(!$('#runmap')||!run){try{m.remove();}catch(e){}return;}
    run.map=m; try{m.touchZoomRotate.disableRotation();}catch(e){}
    m.on('load',()=>{const mm=$('#runmapmsg');if(mm)mm.innerHTML='';
      m.addSource('runpath',{type:'geojson',data:runGeo()});
      m.addLayer({id:'runpath-l',type:'line',source:'runpath',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':isDark()?'#9A9CFF':'#5759F5','line-width':5,'line-opacity':.95}});
      const me=document.createElement('div');me.className='runmedot';run._me=new maplibregl.Marker({element:me}).setLngLat([center.lng,center.lat]).addTo(m);
      drawRunPath();
    });
    m.on('error',()=>{const mm=$('#runmapmsg');if(mm)mm.innerHTML='<span class="small-note" style="padding:0 16px;text-align:center">Map couldn’t load — tracking still works.</span>';});
  }catch(e){const mm=$('#runmapmsg');if(mm)mm.innerHTML='<span class="small-note" style="padding:0 16px;text-align:center">Map couldn’t load — tracking still works.</span>';}
}
function runGeo(){return {type:'Feature',geometry:{type:'LineString',coordinates:(run&&run.pts||[]).map(p=>[p.lng,p.lat])}};}
function drawRunPath(){
  const m=run&&run.map; if(!m||!m.getSource) return; const src=m.getSource('runpath'); if(src) src.setData(runGeo());
  const last=run.pts[run.pts.length-1]; if(last){ if(run._me) run._me.setLngLat([last.lng,last.lat]); try{m.easeTo({center:[last.lng,last.lat],duration:600});}catch(e){} }
}
function startRun(){
  run.status='live'; run.startedAt=Date.now(); run.pausedAcc=0; run.pts=[]; run.dist=0; run.gpsReady=false; run.bestAcc=999;
  mountRun();
  if(isGps(run.kind)){
    if(!navigator.geolocation){toast('This phone can’t share location, so GPS tracking isn’t available.');run.status='pre';mountRun();return;}
    run.watchId=navigator.geolocation.watchPosition(onRunPos,onRunErr,{enableHighAccuracy:true,maximumAge:0,timeout:25000});
  }
  run.timer=setInterval(tickRun,1000);
}
function onRunErr(e){
  if(e&&e.code===1){ toast('Location permission is off. Turn it on for KinnFit to track your route.'); }
  else { const a=$('#runacc'); if(a) a.textContent='Searching for GPS…'; }
}
function onRunPos(pos){
  if(!run||run.status!=='live') return;
  const c=pos.coords, acc=c.accuracy||99; const p={lat:c.latitude,lng:c.longitude,t:pos.timestamp||Date.now(),acc:acc};
  if(acc<run.bestAcc) run.bestAcc=acc;
  const a=$('#runacc');
  if(!run.gpsReady){
    if(a) a.textContent='Getting a strong GPS fix… ±'+Math.round(acc)+' m';
    if(run._me) run._me.setLngLat([p.lng,p.lat]);
    if(acc<=25){ run.gpsReady=true; run.pts=[p]; drawRunPath(); if(a) a.textContent='GPS locked · ±'+Math.round(acc)+' m'; }
    return;
  }
  if(a) a.textContent='GPS ±'+Math.round(acc)+' m';
  if(acc>40){ if(run._me) run._me.setLngLat([p.lng,p.lat]); return; } // too noisy to trust
  const last=run.pts[run.pts.length-1];
  if(last){
    const d=haversine(last,p), dt=Math.max(0.5,(p.t-last.t)/1000), spd=d/dt;
    if(d<Math.max(5,acc*0.5)){ if(run._me) run._me.setLngLat([p.lng,p.lat]); return; } // jitter
    if(spd>(RUN_SPEEDCAP[run.kind]||9)){ return; } // implausible jump — drop
    run.dist+=d;
  }
  run.pts.push(p); drawRunPath(); renderRunStats();
}
function renderRunStats(){ const d=$('#rdist'); if(d) d.textContent=kmStr(run.dist); const sp=$('#rspeed'); if(sp) sp.textContent=speedStr(runElapsed(),run.dist); }
function tickRun(){ const t=$('#rtime'); if(t) t.textContent=durStr(runElapsed()); const sp=$('#rspeed'); if(sp&&run&&run.status==='live') sp.textContent=speedStr(runElapsed(),run.dist); const cal=$('#rcal'); if(cal&&run&&run.kind==='skip') cal.textContent=kcalFor('skip',runElapsed()); }
function pauseRun(){ if(!run||run.status!=='live') return; run.status='paused'; run.pausedAt=Date.now(); if(run.timer){clearInterval(run.timer);run.timer=null;} mountRun(); }
function resumeRun(){ if(!run||run.status!=='paused') return; run.pausedAcc+=Date.now()-run.pausedAt; run.status='live'; run.timer=setInterval(tickRun,1000); mountRun(); }
function stopRunHW(){ if(run&&run.watchId!=null){try{navigator.geolocation.clearWatch(run.watchId);}catch(e){}run.watchId=null;} if(run&&run.timer){clearInterval(run.timer);run.timer=null;} }
function finishRun(){
  if(!run) return; const dur=runElapsed(); stopRunHW();
  if(run.kind==='skip'){ if(dur<15){ toast('Too short to save.'); run.status='pre'; mountRun(); return; } }
  else if(run.dist<60){ toast('Too short to save — you covered '+kmStr(run.dist)+'.'); run.status='pre'; run.pts=[]; run.dist=0; run.gpsReady=false; mountRun(); return; }
  run.dur=dur; run.endedAt=Date.now(); run.saved=saveRun(run); run.status='done'; mountRun();
}
function saveRun(r){
  const k=today();
  const oldLvl=(function(){try{return chLevel(r.kind);}catch(e){return 0;}})(); // challenge level before this activity
  const path=isGps(r.kind)?(r.pts||[]).map(p=>[Math.round(p.lat*1e5)/1e5,Math.round(p.lng*1e5)/1e5]):[];
  const dist=isGps(r.kind)?Math.round(r.dist):0;
  const raw={id:'r'+Date.now(),kind:r.kind,min:Math.max(1,Math.round(r.dur/60)),dist:dist,dur:Math.round(r.dur),kcal:kcalFor(r.kind,r.dur,dist),path:path,at:r.endedAt||Date.now(),start:r.startedAt||0};
  S.acts.push({date:k,kind:raw.kind,min:raw.min,id:raw.id,_raw:raw});
  try{ dayWrite(k,{acts:fb.arrAdd(raw)}); }catch(e){}
  try{ countArea(raw.min); }catch(e){}
  try{ lastPub=''; schedulePublish(); }catch(e){}
  try{ const newLvl=chLevel(r.kind); if(newLvl>oldLvl) postChallengeWin(r.kind,newLvl,oldLvl); }catch(e){}
  return raw;
}
// When a tracked activity clears one or more challenge levels, celebrate and post it to the wall.
function postChallengeWin(kind,level,fromLevel){
  const tr=CH_TRACKS.find(x=>x[0]===kind); if(!tr) return;
  const title='Level '+level+' · '+tr[2];
  const jumped=level-(fromLevel||0);
  try{ toast('🏆 '+tr[2]+' Level '+level+' cleared!'+(jumped>1?' (+'+jumped+' levels)':'')); }catch(e){}
  try{ confetti(); }catch(e){}
  if(U && S.shareFeed!==false && !deleting){
    const id='chl-'+kind+'-'+level; // deterministic → re-reaching the same level never double-posts
    const evd={kind:'win',text:(tr[1]+' Challenge — reached '+title+' 🏆').slice(0,116),at:fb.now(),win:{type:'other',title:title+' challenge'}};
    fb.set(`public/${U.uid}/events/${id}`,evd,true).then(()=>{feedAt=0;try{loadFeed(true);loadMyEvents(true);}catch(e){}}).catch(()=>{});
  }
}
function runStatCard(r){
  const K=runKind(r.kind), kc=r.kcal!=null?r.kcal:kcalFor(r.kind,r.dur,r.dist), skip=r.kind==='skip';
  const row=skip
    ? `<div><span class="runcard-n">${kc}</span><span class="runcard-l">kcal</span></div><div><span class="runcard-n">${Math.max(1,Math.round(r.dur/60))}</span><span class="runcard-l">min</span></div>`
    : `<div><span class="runcard-n">${durStr(r.dur)}</span><span class="runcard-l">time</span></div><div><span class="runcard-n">${speedStr(r.dur,r.dist)}</span><span class="runcard-l">km/h</span></div><div><span class="runcard-n">${kc}</span><span class="runcard-l">kcal</span></div>`;
  return `<div class="runcard" id="runcard">
    <div class="runcard-top"><span class="runcard-k">${runIco(r.kind)} ${esc(K[2])}</span><span class="runcard-brand">kinnfit</span></div>
    <div class="runcard-dist">${skip?durStr(r.dur):kmStr(r.dist)}</div>
    <div class="runcard-row">${row}</div>
    ${r.start?`<div class="runcard-time">${clockStr(r.start)} → ${clockStr(r.at)}</div>`:''}
  </div>`;
}
function runDoneHTML(){
  const r=run.saved||{kind:run.kind,dist:run.dist,dur:run.dur,start:run.startedAt,at:run.endedAt}; const K=runKind(r.kind);
  return `<div class="runwrap done" role="dialog" aria-modal="true" aria-label="Saved">
    <header class="runhead"><button class="iconbtn" data-act="runclose" aria-label="Done">${ICON.back}</button><b style="font-size:17px">${esc(K[2])} saved ✓</b><span style="width:40px"></span></header>
    <div class="rundone">
      ${runStatCard(r)}
      <button class="cta" data-act="runwm" data-id="${esc(r.id||'')}">${gi('camera')} Add to a photo ${ICON.arrow}</button>
      <button class="cta ghost" data-act="runclose">Done</button>
      <button class="linkbtn danger" data-act="rundelete" data-id="${esc(r.id||'')}">Delete this activity</button>
    </div></div>`;
}
function openRunHistory(){ if(!run) openRun(); run.status='history'; mountRun(); armBack(); }
function runHistoryHTML(){
  const list=runList();
  return `<div class="runwrap" role="dialog" aria-modal="true" aria-label="Past activities">
    <header class="runhead"><button class="iconbtn" data-act="runhistback" aria-label="Back">${ICON.back}</button><b style="font-size:17px">Past activities</b><span style="width:40px"></span></header>
    <div class="runhistlist">
      ${list.length?list.map(r=>{const K=runKind(r.kind),d=new Date(r.at),skip=r.kind==='skip',kc=r.kcal!=null?r.kcal:kcalFor(r.kind,r.dur,r.dist);const when=(dayKey(d)===today()?'Today':dayKey(d)===addDays(today(),-1)?'Yesterday':d.getDate()+' '+MON[d.getMonth()]);const t=skip?durStr(r.dur)+' · '+esc(K[2]):kmStr(r.dist)+' · '+esc(K[2]);const sub=skip?when+' · '+kc+' kcal':when+' · '+durStr(r.dur)+' · '+speedStr(r.dur,r.dist)+' km/h';return `<button class="runhistrow" data-act="rundetailopen" data-id="${esc(r.id)}"><span class="runhist-ic" aria-hidden="true">${runIco(r.kind)}</span><span class="grow" style="min-width:0;text-align:left"><span class="runhist-t">${t}</span><span class="runhist-s">${sub}</span></span><span aria-hidden="true" style="opacity:.5">›</span></button>`;}).join(''):`<div class="small-note" style="text-align:center;padding:30px 16px">No activities yet. Tap back and start one.</div>`}
    </div></div>`;
}
function openRunDetail(id){ const r=runList().find(x=>x.id===id); if(!r){toast('That activity is gone.');return;} if(!run) openRun(); run.detail=r; run.status='detail'; mountRun(); armBack(); }
function runDetailHTML(r){
  const K=runKind(r.kind), hasPath=r.path&&r.path.length>1;
  return `<div class="runwrap" role="dialog" aria-modal="true" aria-label="Activity details">
    <header class="runhead"><button class="iconbtn" data-act="rundetailback" aria-label="Back">${ICON.back}</button><b style="font-size:17px">${esc(K[2])} details</b><span style="width:40px"></span></header>
    <div class="runmap detail" id="rdmap">${hasPath?'<div class="runmapmsg" id="runmapmsg">'+routeSVG(r.path)+'</div>':'<div class="runmapmsg"><span class="small-note">No route saved for this one.</span></div>'}</div>
    <div class="rundetailbody">
      ${runStatCard(r)}
      <button class="cta" data-act="runwm" data-id="${esc(r.id)}">${gi('camera')} Add to a photo ${ICON.arrow}</button>
      <button class="linkbtn danger" data-act="rundelete" data-id="${esc(r.id)}">Delete this activity</button>
    </div></div>`;
}
function routeSVG(path){
  if(!path||path.length<2) return '';
  let loLa=90,hiLa=-90,loLn=180,hiLn=-180;
  path.forEach(p=>{loLa=Math.min(loLa,p[0]);hiLa=Math.max(hiLa,p[0]);loLn=Math.min(loLn,p[1]);hiLn=Math.max(hiLn,p[1]);});
  const W=320,H=200,pad=24; const spanLa=Math.max(1e-6,hiLa-loLa),spanLn=Math.max(1e-6,hiLn-loLn); const sc=Math.min((W-2*pad)/spanLn,(H-2*pad)/spanLa);
  const ox=(W-spanLn*sc)/2, oy=(H-spanLa*sc)/2;
  const pts=path.map(p=>[(ox+(p[1]-loLn)*sc).toFixed(1),(oy+(hiLa-p[0])*sc).toFixed(1)]);
  const d='M'+pts.map(q=>q[0]+' '+q[1]).join(' L');
  const a=pts[0],b=pts[pts.length-1];
  return `<svg class="routesvg" viewBox="0 0 ${W} ${H}" aria-label="Your route"><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${a[0]}" cy="${a[1]}" r="5" fill="var(--good)"/><circle cx="${b[0]}" cy="${b[1]}" r="5" fill="var(--accent)" stroke="#fff" stroke-width="2"/></svg>`;
}
async function initDetailMap(){
  const r=run&&run.detail; const box=$('#rdmap'); if(!r||!box||!(r.path&&r.path.length>1)) return;
  try{
    const pts=r.path.map(p=>[p[1],p[0]]); // [lng,lat]
    const mid=pts[Math.floor(pts.length/2)];
    const m=await makeMap(box,{lat:mid[1],lng:mid[0]},15); if(!$('#rdmap')||!run){try{m.remove();}catch(e){}return;}
    run.map=m; try{m.touchZoomRotate.disableRotation();}catch(e){}
    m.on('load',()=>{const mm=$('#runmapmsg');if(mm)mm.innerHTML='';
      m.addSource('dpath',{type:'geojson',data:{type:'Feature',geometry:{type:'LineString',coordinates:pts}}});
      m.addLayer({id:'dpath-l',type:'line',source:'dpath',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':isDark()?'#9A9CFF':'#5759F5','line-width':5,'line-opacity':.95}});
      const mk=(ll,cls)=>{const el=document.createElement('div');el.className=cls;new maplibregl.Marker({element:el}).setLngLat(ll).addTo(m);};
      mk(pts[0],'runstart-dot'); mk(pts[pts.length-1],'runmedot');
      let lo=[180,90],hi=[-180,-90]; pts.forEach(q=>{lo[0]=Math.min(lo[0],q[0]);lo[1]=Math.min(lo[1],q[1]);hi[0]=Math.max(hi[0],q[0]);hi[1]=Math.max(hi[1],q[1]);});
      try{m.fitBounds([lo,hi],{padding:46,duration:0,maxZoom:17});}catch(e){}
    });
    m.on('error',()=>{const mm=$('#runmapmsg');if(mm)mm.innerHTML='<span class="small-note" style="padding:0 16px;text-align:center">Map couldn’t load.</span>';});
  }catch(e){}
}
function deleteRun(id){
  const a=(S.acts||[]).find(x=>x._raw&&x._raw.id===id); if(a){ try{rmAct(a);}catch(e){} }
  toast('Activity deleted.');
  if(run&&runList().length){ run.detail=null; run.status='history'; mountRun(); } else closeRun();
}
function closeRun(){
  stopRunHW(); if(run&&run.map){try{run.map.remove();}catch(e){}} run=null;
  const L=$('#runlayer'); if(L) L.innerHTML=''; document.body.classList.remove('noscroll'); render();
}

// ---------- photo watermark (pinch to resize, drag anywhere) ----------
let wm=null, wmPts=new Map(), wmMode=null, wmStart=null;
function openWatermark(id){
  const r=(runList().find(x=>x.id===id))||(run&&run.saved)||lastRun(); if(!r){toast('No activity to add.');return;}
  const inp=document.createElement('input'); inp.type='file'; inp.accept='image/*';
  inp.addEventListener('change',()=>{ const f=inp.files&&inp.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=()=>mountWatermark(r,rd.result); rd.readAsDataURL(f); });
  inp.click();
}
function mountWatermark(r,dataUrl){
  const img=new Image(); img.onload=()=>{
    wm={run:r,img:img,scale:1,badge:null}; wmPts=new Map(); wmMode=null;
    const L=$('#runlayer'); document.body.classList.add('noscroll');
    L.innerHTML=`<div class="runwrap" role="dialog" aria-modal="true" aria-label="Add activity to photo">
      <header class="runhead"><button class="iconbtn" data-act="wmclose" aria-label="Back">${ICON.back}</button><b style="font-size:17px">Position the badge</b><span style="width:40px"></span></header>
      <div class="wmscroll"><div class="wmstage" id="wmstage" style="aspect-ratio:${img.naturalWidth}/${img.naturalHeight}"><img src="${dataUrl}" alt="" draggable="false"><div class="wmbadge" id="wmbadge"></div></div></div>
      <div class="runbottom">
        <div class="wmbtns"><button class="runbig go" data-act="wmsave">Save photo</button><button class="runbig story" data-act="wmstory">Post to story</button></div>
        <span class="small-note" style="text-align:center">Drag the badge anywhere. Pinch with two fingers to resize.</span>
      </div></div>`;
    wm.fx=0.06; wm.fy=0.72; paintBadge(); placeBadge(); wireWmGestures(); armBack();
  };
  img.src=dataUrl;
}
function badgeCanvas(r){
  const K=runKind(r.kind), s=2, W=300*s, pad=18*s, H=118*s;
  const c=document.createElement('canvas'); const ctx=c.getContext('2d'); c.width=W; c.height=H;
  const rad=18*s; ctx.fillStyle='rgba(15,15,20,0.58)'; roundRect(ctx,0,0,W,H,rad); ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.14)'; ctx.lineWidth=1.5*s; roundRect(ctx,0.75*s,0.75*s,W-1.5*s,H-1.5*s,rad-1); ctx.stroke();
  ctx.textBaseline='alphabetic'; ctx.fillStyle='#fff';
  ctx.font='800 '+(13*s)+'px Manrope, system-ui, sans-serif'; ctx.globalAlpha=.9; ctx.fillText(K[1]+'  '+K[2].toUpperCase(),pad,pad+13*s); ctx.globalAlpha=1;
  const skip=r.kind==='skip', kc=r.kcal!=null?r.kcal:kcalFor(r.kind,r.dur,r.dist);
  ctx.font='800 '+(44*s)+'px Manrope, system-ui, sans-serif'; ctx.fillText(skip?durStr(r.dur):kmStr(r.dist),pad,pad+58*s);
  ctx.font='700 '+(15*s)+'px Manrope, system-ui, sans-serif'; ctx.fillStyle='rgba(255,255,255,0.82)';
  ctx.fillText(skip?(kc+' kcal'):(durStr(r.dur)+'   ·   '+speedStr(r.dur,r.dist)+' km/h'),pad,pad+88*s);
  ctx.textAlign='right'; ctx.fillStyle='rgba(255,255,255,0.6)'; ctx.font='800 '+(13*s)+'px Manrope, system-ui, sans-serif'; ctx.fillText('kinnfit',W-pad,pad+13*s); ctx.textAlign='left';
  return {canvas:c,w:300,h:118};
}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function paintBadge(){ const b=$('#wmbadge'); if(!b||!wm) return; const bc=badgeCanvas(wm.run); wm.badge=bc; b.innerHTML=''; bc.canvas.style.width='100%'; bc.canvas.style.height='100%'; b.appendChild(bc.canvas); }
function placeBadge(){ const st=$('#wmstage'),b=$('#wmbadge'); if(!st||!b||!wm) return; const r=st.getBoundingClientRect(); const bw=r.width*0.42*wm.scale; b.style.width=bw+'px'; b.style.height=(bw*wm.badge.h/wm.badge.w)+'px'; b.style.left=(wm.fx*r.width)+'px'; b.style.top=(wm.fy*r.height)+'px'; clampBadge(); }
function applyBadgeScale(){ const st=$('#wmstage'),b=$('#wmbadge'); if(!st||!b||!wm)return; const r=st.getBoundingClientRect(); const cx=(parseFloat(b.style.left)||0)+b.offsetWidth/2, cy=(parseFloat(b.style.top)||0)+b.offsetHeight/2; const bw=r.width*0.42*wm.scale, bh=bw*wm.badge.h/wm.badge.w; b.style.width=bw+'px'; b.style.height=bh+'px'; b.style.left=(cx-bw/2)+'px'; b.style.top=(cy-bh/2)+'px'; clampBadge(); }
function clampBadge(){ const st=$('#wmstage'),b=$('#wmbadge'); if(!st||!b||!wm) return; const r=st.getBoundingClientRect(); let x=parseFloat(b.style.left)||0,y=parseFloat(b.style.top)||0; const bw=b.offsetWidth,bh=b.offsetHeight; x=Math.max(0,Math.min(x,r.width-bw)); y=Math.max(0,Math.min(y,r.height-bh)); b.style.left=x+'px'; b.style.top=y+'px'; wm.fx=x/r.width; wm.fy=y/r.height; }
function wmDist(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function wireWmGestures(){
  const st=$('#wmstage'),b=$('#wmbadge'); if(!st||!b) return;
  st.addEventListener('pointerdown',e=>{ try{st.setPointerCapture(e.pointerId);}catch(_){} wmPts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(wmPts.size===1){ const br=b.getBoundingClientRect(); const on=e.clientX>=br.left-14&&e.clientX<=br.right+14&&e.clientY>=br.top-14&&e.clientY<=br.bottom+14; wmMode=on?'drag':null; wmStart={bx:parseFloat(b.style.left)||0,by:parseFloat(b.style.top)||0,px:e.clientX,py:e.clientY}; }
    else if(wmPts.size===2){ const pv=[...wmPts.values()]; wmMode='pinch'; wmStart={d:wmDist(pv[0],pv[1]),scale:wm.scale}; }
    e.preventDefault();
  });
  st.addEventListener('pointermove',e=>{ if(!wmPts.has(e.pointerId))return; wmPts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(wmMode==='drag'&&wmPts.size===1){ b.style.left=(wmStart.bx+(e.clientX-wmStart.px))+'px'; b.style.top=(wmStart.by+(e.clientY-wmStart.py))+'px'; clampBadge(); }
    else if(wmMode==='pinch'&&wmPts.size>=2){ const pv=[...wmPts.values()]; let sc=wmStart.scale*(wmDist(pv[0],pv[1])/(wmStart.d||1)); wm.scale=Math.max(0.4,Math.min(3,sc)); applyBadgeScale(); }
    e.preventDefault();
  });
  const up=e=>{ wmPts.delete(e.pointerId); if(wmPts.size===0) wmMode=null; else if(wmPts.size===1) wmMode='drag'; };
  st.addEventListener('pointerup',up); st.addEventListener('pointercancel',up);
  window.addEventListener('resize',placeBadge);
}
function composeWM(maxSide){
  const img=wm.img; let W=img.naturalWidth,H=img.naturalHeight; const sc=Math.min(1,maxSide/Math.max(W,H)); W=Math.round(W*sc); H=Math.round(H*sc);
  const c=document.createElement('canvas'); c.width=W; c.height=H; const ctx=c.getContext('2d'); ctx.drawImage(img,0,0,W,H);
  const bw=W*0.42*wm.scale, bh=bw*wm.badge.h/wm.badge.w; ctx.drawImage(wm.badge.canvas,wm.fx*W,wm.fy*H,bw,bh);
  return c;
}
function wmSave(){
  if(!wm) return; const c=composeWM(1600);
  c.toBlob(blob=>{ if(!blob){toast('Couldn’t make the image.');return;} const file=new File([blob],'kinnfit-run.jpg',{type:'image/jpeg'});
    if(navigator.canShare&&navigator.canShare({files:[file]})){ navigator.share({files:[file],title:'My activity'}).then(()=>{}).catch(()=>dlBlob(blob)); }
    else dlBlob(blob);
    toast('Saved ✓'); }, 'image/jpeg', 0.92);
}
function wmStory(){
  if(!wm||!U) return; const c=composeWM(1080); let q=0.82, data=c.toDataURL('image/jpeg',q), g=0;
  while(data.length>210000&&q>0.4&&g++<6){ q-=0.1; data=c.toDataURL('image/jpeg',q); }
  if(data.length>220000){ toast('That photo is too detailed to post — try the Save photo option instead.'); return; }
  const r=wm.run, K=runKind(r.kind), skip=r.kind==='skip', kc=r.kcal!=null?r.kcal:kcalFor(r.kind,r.dur,r.dist);
  const text=skip?(K[1]+' Skipping · '+durStr(r.dur)+' · '+kc+' kcal'):(K[1]+' '+kmStr(r.dist)+' '+K[2]+' · '+speedStr(r.dur,r.dist)+' km/h');
  const win=skip?{type:'other',title:'Skipping '+durStr(r.dur)}:{type:r.kind==='cycle'?'cycle':r.kind==='walk'?'walk':'run',dist:(r.dist/1000),sec:r.dur};
  const evd={kind:'win',text:text.slice(0,116),at:fb.now(),win:win,photo:data};
  fb.set(`public/${U.uid}/events/win-run${r.id}`,evd,true).then(()=>{ feedAt=0; try{loadFeed(true);loadMyEvents(true);}catch(e){} toast('Posted to your 24-hour story 🎉'); closeWatermark(); }).catch(()=>toast('Couldn’t post. Check your connection.'));
}
function dlBlob(blob){ const u=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=u; a.download='kinnfit-run.jpg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),4000); }
function closeWatermark(){ wm=null; wmPts=new Map(); wmMode=null; if(run&&(run.status==='done'||run.status==='detail')){ mountRun(); } else { const L=$('#runlayer'); if(L)L.innerHTML=''; document.body.classList.remove('noscroll'); render(); } }

// ================= Exercise timer (stopwatch + countdown) =================
let tmr=null, tmrIv=null;
function tmrElapsed(){ if(!tmr) return 0; return tmr.running? tmr.acc+(Date.now()-tmr.startedAt)/1000 : tmr.acc; }
function tmrRemain(){ return Math.max(0,(tmr.target||0)-tmrElapsed()); }
function tmrDisp(){ return tmr.mode==='down'?tmrRemain():tmrElapsed(); }
function tmrFmt(sec){ sec=Math.max(0,Math.round(sec)); const m=Math.floor(sec/60),x=sec%60; return m+':'+String(x).padStart(2,'0'); }
function openTimer(){ stopTmr(); tmr={mode:'up',running:false,acc:0,startedAt:0,target:60}; view.sheet={type:'timer'}; renderLayer(); }
function startTmrIv(){ stopTmrIv(); tmrIv=setInterval(()=>{ const el=document.getElementById('tmrtime'); if(el) el.textContent=tmrFmt(tmrDisp()); if(tmr&&tmr.mode==='down'&&tmr.running&&tmrRemain()<=0){ tmr.running=false; tmr.acc=tmr.target; stopTmrIv(); tmrBeep(); if(view.sheet&&view.sheet.type==='timer') renderLayer(); } },200); }
function stopTmrIv(){ if(tmrIv){clearInterval(tmrIv);tmrIv=null;} }
function stopTmr(){ stopTmrIv(); if(tmr){tmr.running=false;} }
function tmrBeep(){ try{navigator.vibrate&&navigator.vibrate([200,100,200]);}catch(e){} try{const a=new (window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.type='sine';o.frequency.value=880;g.gain.setValueAtTime(0.001,a.currentTime);g.gain.exponentialRampToValueAtTime(0.4,a.currentTime+0.02);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+0.6);o.start();o.stop(a.currentTime+0.62);}catch(e){} toast('Time’s up ⏱'); }
function timerSheet(){
  const fresh=tmrElapsed()===0&&!tmr.running;
  return `<h2>${gi('timer')} Exercise timer</h2>
    <div class="seg" role="tablist" aria-label="Timer mode" style="grid-template-columns:1fr 1fr">${[['up','Stopwatch'],['down','Countdown']].map(m=>`<button role="tab" aria-selected="${tmr.mode===m[0]}" data-act="tmrmode" data-m="${m[0]}">${m[1]}</button>`).join('')}</div>
    <div class="tmrbig${tmr.mode==='down'&&!tmr.running&&tmrRemain()<=0&&!fresh?' done':''}" id="tmrtime">${tmrFmt(tmrDisp())}</div>
    ${tmr.mode==='down'&&fresh?`<div class="chips" style="justify-content:center">${[20,30,45,60,90,120,180,300].map(x=>`<button class="chip${tmr.target===x?' on':''}" data-act="tmrset" data-s="${x}">${tmrFmt(x)}</button>`).join('')}</div>`:''}
    <div class="row" style="gap:10px"><button class="cta" data-act="tmrtoggle" style="flex:1;justify-content:center">${tmr.running?'Pause':(tmrElapsed()>0&&!(tmr.mode==='down'&&tmrRemain()<=0)?'Resume':'Start')}</button><button class="cta ghost" data-act="tmrreset" style="flex:1;justify-content:center">Reset</button></div>
    <span class="small-note" style="text-align:center">Keep the screen on — the timer runs while this stays open.</span>`;
}

// ================= Warm-up & cool-down guides =================
// [name, emoji, phase(warm|cool), groups[], seconds, steps[]]
const WARM_MOVES=[
 ['Arm circles','🙆','warm',['Shoulders','Chest','Arms'],30,['Stand tall, arms straight out to the sides at shoulder height.','Make small circles forward for 15 seconds, then backward for 15.','Keep your shoulders down and relaxed.']],
 ['Shoulder rolls','🤸','warm',['Shoulders','Back'],30,['Roll both shoulders up, back and down in a smooth circle.','10 rolls backward, then 10 forward.','Let your arms hang loose.']],
 ['Band / towel pull-apart','🧵','warm',['Shoulders','Back','Chest'],40,['Hold a band or towel in front of you, arms straight.','Pull your hands apart, squeezing your shoulder blades.','Slowly return. 15 reps.']],
 ['Cat–cow','🐈','warm',['Back','Core'],40,['On all fours, hands under shoulders, knees under hips.','Arch your back and look up (cow), then round it and tuck your chin (cat).','Flow slowly with your breath, 10 rounds.']],
 ['Torso twists','🔄','warm',['Core','Back'],30,['Stand with feet shoulder-width, arms bent in front.','Rotate your upper body left and right, letting arms swing gently.','Keep hips facing forward. 20 twists.']],
 ['Leg swings','🦵','warm',['Legs'],40,['Hold a wall for balance.','Swing one leg forward and back 12 times, then side to side 12 times.','Switch legs. Keep the swing controlled.']],
 ['Hip circles','⭕','warm',['Legs','Core'],30,['Hands on hips, feet shoulder-width.','Circle your hips 10 times one way, then 10 the other.','Keep your upper body steady.']],
 ['Bodyweight squats','🧎','warm',['Legs','Full body'],40,['Feet shoulder-width, toes slightly out.','Sit back and down until thighs are near parallel, then stand.','Go slow and controlled. 12–15 reps.']],
 ['Jumping jacks','⭐','warm',['Full body'],40,['Start with feet together, arms at sides.','Jump feet out while raising arms overhead, then back.','Light and springy, 30–40 seconds.']],
 ['High knees','🏃','warm',['Full body','Legs'],30,['Jog on the spot, driving each knee up to hip height.','Pump your arms, stay light on your feet.','20–30 seconds.']],
 ['Wrist & ankle rolls','🖐️','warm',['Arms','Legs'],30,['Roll each wrist in circles 10 times both ways.','Lift each foot and roll the ankle 10 times both ways.','Great before lifting or a run.']],
 ['Inchworm walkout','🐛','warm',['Full body','Back','Core'],40,['From standing, fold forward and walk your hands out to a plank.','Hold 1 second, then walk your hands back and stand.','6–8 slow reps.']],
 ['Chest doorway stretch','🚪','cool',['Chest','Shoulders'],40,['Place a forearm on a door frame, elbow at shoulder height.','Step forward gently until you feel a stretch across your chest.','Hold 20 seconds each side.']],
 ['Cross-body shoulder stretch','🤗','cool',['Shoulders','Arms'],40,['Bring one arm straight across your chest.','Use the other hand to gently pull it closer.','Hold 20 seconds each side.']],
 ['Overhead triceps stretch','💪','cool',['Arms'],40,['Raise one arm, bend the elbow so your hand drops behind your head.','Use the other hand to ease the elbow back.','Hold 20 seconds each side.']],
 ['Child’s pose','🧘','cool',['Back','Core'],40,['Kneel and sit back on your heels, then fold forward.','Reach your arms out and rest your forehead down.','Breathe slowly for 30–40 seconds.']],
 ['Cobra / upward stretch','🐍','cool',['Core','Back'],30,['Lie face down, hands under your shoulders.','Press up gently to lift your chest, keeping hips down.','Hold 20 seconds, breathe.']],
 ['Standing quad stretch','🧍','cool',['Legs'],40,['Stand on one leg (hold a wall if needed).','Pull the other heel toward your glute, knees together.','Hold 20 seconds each side.']],
 ['Hamstring stretch','🦵','cool',['Legs'],40,['Put one heel forward, toes up, leg straight.','Hinge at the hips and lean over that leg.','Hold 20 seconds each side.']],
 ['Figure-4 glute stretch','🪑','cool',['Legs','Core'],40,['Lie on your back, cross one ankle over the other knee.','Pull the supporting thigh toward you.','Hold 20–30 seconds each side.']],
 ['Calf stretch','🦶','cool',['Legs'],40,['Hands on a wall, one foot back with the heel down.','Lean in until you feel the back calf stretch.','Hold 20 seconds each side.']],
 ['Neck release','🧠','cool',['Shoulders','Back'],30,['Gently tilt your head toward one shoulder.','Hold, then switch. Keep shoulders relaxed.','15 seconds each side.']]
];
function warmGroupsSel(){ if(!view.warmGroups) view.warmGroups=EX_GROUPS.slice(); return view.warmGroups; }
function warmupSheet(){
  const sel=warmGroupsSel();
  const match=m=>m[3].includes('Full body')||m[3].some(g=>sel.includes(g));
  const warm=WARM_MOVES.filter(m=>m[2]==='warm'&&match(m)), cool=WARM_MOVES.filter(m=>m[2]==='cool'&&match(m));
  const moveHtml=m=>`<details class="warmmove"><summary><span class="wm-emoji" aria-hidden="true">${m[1]}</span><span class="grow"><span class="wm-name">${esc(m[0])}</span><span class="wm-sub">${m[4]}s · ${m[3].join(', ')}</span></span><span class="wm-chev" aria-hidden="true">+</span></summary><ol class="wm-steps">${m[5].map(x=>`<li>${esc(x)}</li>`).join('')}</ol></details>`;
  return `<h2>${gi('yoga')} Warm-up & cool-down</h2>
    <div class="chips" role="group" aria-label="Muscle groups">${EX_GROUPS.filter(g=>g!=='Full body').map(g=>`<button class="chip${sel.includes(g)?' on':''}" data-act="warmgroup" data-g="${g}" aria-pressed="${sel.includes(g)}">${g}</button>`).join('')}</div>
    <h3 class="warmhead">${gi('flame')} Warm-up <span>${warm.length} moves · ~${Math.round(warm.reduce((a,m)=>a+m[4],0)/60)} min</span></h3>
    <div class="warmlist">${warm.map(moveHtml).join('')||'<span class="small-note">Pick a muscle group above.</span>'}</div>
    <h3 class="warmhead">${gi('drop')} Cool-down <span>${cool.length} moves · hold, don’t bounce</span></h3>
    <div class="warmlist">${cool.map(moveHtml).join('')}</div>
    <span class="small-note" style="text-align:center">Simple guides — move gently and stop if anything hurts.</span>`;
}

// ================= Challenge ladder (levels 1-100): distance + time per activity =================
const CH_TRACKS=[['run','🏃','Running','km'],['walk','🚶','Walking','km'],['cycle','🚴','Cycling','km'],['skip','🨢','Skipping','min']];
const chIco=k=>RUN_ICO[k]||RUN_ICO.run;
// per-kind: a=start km, b=end km, ps=start pace (sec/km, easy), pe=end pace (sec/km, hard)
const CH_PARAM={run:{a:0.5,b:21,ps:780,pe:300},walk:{a:0.5,b:12,ps:1080,pe:600},cycle:{a:1,b:60,ps:300,pe:120}};
function chP(L){ return Math.pow(Math.max(0,(L-1))/99,1.7); } // easing: first ~15 levels stay very easy, then it climbs
function chTarget(tr,L){
  const p=chP(L);
  if(tr==='skip') return {min:Math.round(1+(60-1)*p)};
  const q=CH_PARAM[tr]||CH_PARAM.run, km=Math.round((q.a+(q.b-q.a)*p)*10)/10, pace=q.ps-(q.ps-q.pe)*p;
  return {km:km, sec:Math.round(km*pace)};
}
function chTargetLabel(tr,L){ const t=chTarget(tr,L); return tr==='skip'?('Skip '+t.min+' min'):(t.km+' km in '+durStr(t.sec)); }
function chRuns(tr){ return (S.acts||[]).filter(a=>a&&a._raw&&a._raw.kind===tr).map(a=>a._raw); }
function chLevelOfRun(tr,r){
  const distKm=(r.dist||0)/1000, durSec=r.dur||0; let L=0;
  for(let l=1;l<=100;l++){ const t=chTarget(tr,l); const ok=tr==='skip'?(durSec/60)>=t.min-1e-6:(distKm>=t.km-1e-6&&durSec<=t.sec+1e-6); if(ok)L=l; }
  return L;
}
function chLevel(tr){ let best=0; chRuns(tr).forEach(r=>{const l=chLevelOfRun(tr,r); if(l>best)best=l;}); return best; }
function chBest(tr){ let best=null,bl=-1; chRuns(tr).forEach(r=>{const l=chLevelOfRun(tr,r); if(l>=bl){bl=l;best=r;}}); return best; }
function challengesSheet(){
  const card=tr=>{
    const k=tr[0],lvl=chLevel(k),maxed=lvl>=100,nextL=Math.min(100,lvl+1),best=chBest(k);
    const bestLabel=best?(k==='skip'?durStr(best.dur)+' skipping':kmStr(best.dist)+' in '+durStr(best.dur)):('No '+tr[2].toLowerCase()+' tracked yet');
    return `<details class="chcard"><summary><div class="ch-top"><span class="ch-emoji" aria-hidden="true">${chIco(tr[0])}</span><div class="grow" style="min-width:0"><div class="ch-name">${tr[2]}</div><div class="ch-sub">${maxed?'All 100 levels done 🏆':'Best: '+esc(bestLabel)}</div></div><div class="ch-lvl">${lvl}<small>/100</small></div></div>
      <div class="ch-next">${maxed?'You’ve maxed this out 🎉':'<b>Next · Level '+nextL+':</b> '+esc(chTargetLabel(k,nextL))}</div>
      <span class="ch-chev" aria-hidden="true">Your levels so far</span></summary>
      <div class="ch-ladder">${Array.from({length:nextL},(_,i)=>i+1).map(L=>{const done=lvl>=L,cuL=L===lvl+1;return `<div class="ch-row${done?' done':''}${cuL?' cur':''}"><span class="ch-rl">Lv ${L}</span><span class="ch-rt">${esc(chTargetLabel(k,L))}</span><span class="ch-rk">${done?'✓':(cuL?'▶':'')}</span></div>`;}).join('')}${lvl+1<100?`<div class="ch-locked">🔒 Level ${Math.min(100,lvl+2)} and up unlock as you climb</div>`:''}</div></details>`;
  };
  const total=CH_TRACKS.reduce((a,tr)=>a+chLevel(tr[0]),0);
  const strongest=CH_TRACKS.map(tr=>({n:tr[2],l:chLevel(tr[0])})).sort((a,b)=>b.l-a.l)[0];
  const growth=`<section class="chgrowth"><div class="chg-num"><b>${total}</b><span>levels cleared</span></div><div class="chg-r">${total?'Strongest: <b>'+esc(strongest.n)+' Lv '+strongest.l+'</b><br><span class="small-note">Clear your next level to post it to your wall.</span>':'<span class="small-note">Track a run, walk, cycle or skip to clear your first level.</span>'}</div></section>`;
  return `<h2>${gi('trophy')} Challenges</h2>
    ${growth}
    ${crewLeaderboard()}
    <h3 class="lbhead">Your ladders</h3>
    ${CH_TRACKS.map(card).join('')}
    <span class="small-note" style="text-align:center">Clearing a level celebrates and posts to your wall so your crew can cheer. The first 10–15 levels are beginner-friendly.</span>`;
}

function crewLeaderboard(){
  const me={id:U.uid,name:myName(),min:weekMinutes(),me:true};
  const fr=friendRows().map(x=>({id:x.id,name:String((x.p&&x.p.name)||'…'),min:liveWeekMin(x.p)}));
  const all=[me].concat(fr).sort((a,b)=>(b.min-a.min)||(a.me?-1:1));
  const myRank=all.findIndex(x=>x.me)+1;
  const medal=i=>i===0?'🥇':i===1?'🥈':i===2?'🥉':(i+1);
  return `<section class="lbcard">
    <div class="row between"><h3 style="font-size:15px;margin:0">${gi('medal')} Crew leaderboard</h3><span class="small-note">This week · active min</span></div>
    <div class="lblist">${all.map((x,i)=>`<div class="lbrow${x.me?' me':''}"><span class="lb-rank">${medal(i)}</span>${av(x.id,x.name,34)}<span class="grow name">${esc(x.me?'You':firstName(x.name))}</span><span class="lb-min num">${fmt(x.min)}<small> min</small></span></div>`).join('')}</div>
    <span class="small-note">You're <b>#${myRank}</b> of ${all.length} this week. Only your friends appear here.${fr.length?'':' Add friends to compare.'}</span>
  </section>`;
}

// ================= inactivity: last-workout helpers + in-app comeback =================
function lastWorkoutDay(){
  let d='';
  (S.sessions||[]).forEach(x=>{if(x.sets&&x.sets.length&&x.date>d)d=x.date;});
  (S.acts||[]).forEach(a=>{if(a.date>d)d=a.date;});
  return d||null;
}
function daysSinceWorkout(){ const d=lastWorkoutDay(); if(!d) return 99; return Math.round((new Date(today())-new Date(d))/864e5); }
function comebackCard(){
  if(!S.profile) return '';
  const n=daysSinceWorkout(); if(n<3||n>60) return '';
  if(ls.get('kinn-cbk-'+today())) return '';
  return `<section class="card cbkcard"><button class="x" data-act="cbkdismiss" aria-label="Dismiss" style="position:absolute;top:10px;right:10px">×</button>
    <div class="row" style="gap:12px"><span style="font-size:32px">👋</span><div class="grow"><b style="font-size:16px">It’s been ${n} days since your last workout</b><div class="small-note" style="font-weight:600">A short walk or a quick set counts. Let’s get moving.</div></div></div>
    <button class="cta small" data-act="startrun" style="margin-top:4px;justify-content:center">${gi('run')} Track me</button></section>`;
}

// ---------------- birthdays ----------------
function eighteenAgo(){const t=today();let k=(+t.slice(0,4)-18)+t.slice(4);return validDay(k)?k:(+t.slice(0,4)-18)+'-02-28';}
function validDay(k){const d=new Date(k+'T00:00');return !isNaN(d)&&dayKey(d)===k;}
function ageOn(dob,ref){const d=new Date(dob+'T00:00'),r=new Date((ref||today())+'T00:00');let a=r.getFullYear()-d.getFullYear();let bm=d.getMonth(),bd=d.getDate();if(bm===1&&bd===29&&!validDay(r.getFullYear()+'-02-29'))bd=28;const m=r.getMonth()-bm;if(m<0||(m===0&&r.getDate()<bd))a--;return a;}
function nextMd(md,from){const f=from||today(),y=+f.slice(0,4);for(const yy of [y,y+1]){let k=yy+'-'+md;if(!validDay(k))k=yy+'-02-28';if(k>=f)return k;}return (y+1)+'-'+md;}
function daysUntil(k){return Math.round((new Date(k+'T00:00')-new Date(today()+'T00:00'))/864e5);}
function upcomingBday(md){const nb=nextMd(md);return nb===today()?nextMd(md,addDays(today(),1)):nb;}
function isBday(md){return !!md&&nextMd(md)===today();}
function fmtMd(md){return +md.slice(3)+' '+MON[+md.slice(0,2)-1];}
const BG_TYPES=[['weight','⚖️ Weight'],['lift','🏋️ Lift'],['run','🏃 Run'],['look','✨ Look']];
function bgCurrent(g){
  if(g.type==='weight'){const w=avg7(today());if(w)return r1(w);const ks=Object.keys(S.weights).filter(k=>S.weights[k]!=null).sort();return ks.length?S.weights[ks[ks.length-1]]:(S.profile&&S.profile.weight);}
  if(g.type==='lift'){const h=exHistory(g.ex).filter(x=>!x.bw);return h.length?Math.round(Math.max(...h.map(x=>x.best))):0;}
  if(g.type==='run'){const r=(S.wins||[]).filter(w=>w.type==='run'&&w.dist);return r.length?Math.max(...r.map(w=>w.dist)):0;}
  return null;
}
function bgProgress(g){
  if(g.type==='look') return g.done?1:null;
  const cur=bgCurrent(g), span=g.target-g.start; if(cur==null) return 0;
  if(!span) return cur===g.target?1:0;
  return Math.max(0,Math.min(1,(cur-g.start)/span));
}
function bgLine(g){
  if(g.type==='weight') return 'Reach '+r1(g.target)+' kg';
  if(g.type==='lift'){const ex=exOf(g.ex);return (ex?ex.name:'Lift')+': '+g.target+' kg estimated max';}
  if(g.type==='run') return 'Run '+r1(g.target)+' km';
  return g.text;
}
function bgNow(g){
  const c=bgCurrent(g);
  if(g.type==='weight') return 'Now '+r1(c)+' kg · started at '+r1(g.start)+' kg';
  if(g.type==='lift') return 'Best so far '+c+' kg · started at '+g.start+' kg';
  if(g.type==='run') return c?'Longest run saved: '+r1(c)+' km':'Save a run achievement to track this';
  return g.done?'You marked this as reached 🎉':'Your own goal. Mark it when you get there.';
}
function bgoalCard(){
  const p=S.profile;
  if(!p||!p.dob) return `<section class="card bgcard"><h2 style="font-size:17px">${gi('cake')} Birthday goal</h2><span class="small-note">Add your date of birth to set a goal for your next birthday.</span><button class="cta small" data-act="sheet" data-sheet="profile" style="align-self:flex-start">Add birthday</button></section>`;
  const nb=upcomingBday(p.dob.slice(5)), turning=ageOn(p.dob,nb), left=daysUntil(nb), g=S.bgoal;
  if(!g||g.due<today()){
    const last=g?`<span class="small-note">Last goal: ${esc(bgLine(g))} · ${bgProgress(g)>=1?'reached ✅':'you got '+Math.round((bgProgress(g)||0)*100)+'% of the way'}</span>`:'';
    return `<section class="card bgcard"><div class="row between"><h2 style="font-size:17px">${gi('cake')} Birthday goal</h2><span class="label num">${left} days to go</span></div>
      <span style="font-weight:700">What do you want to reach by your ${turning}${ordSuffix(turning)} birthday on ${fmtMd(p.dob.slice(5))}?</span>${last}
      <button class="cta" data-act="sheet" data-sheet="bgoal">Set birthday goal ${ICON.arrow}</button></section>`;
  }
  const pr=bgProgress(g), dl=daysUntil(g.due), total=Math.max(1,daysUntil(g.due)+Math.round((new Date(today())-new Date(g.setOn))/864e5)), tp=1-dl/total;
  const onTrack=pr==null?null:pr>=tp-0.05;
  return `<section class="card bgcard"><div class="row between"><h2 style="font-size:17px">${gi('cake')} Before you turn ${ageOn(p.dob,g.due)}</h2><button class="linkbtn" data-act="sheet" data-sheet="bgoal">Change</button></div>
    <div class="bgtop"><span class="bgdays num">${dl}</span><span class="small-note">days to<br>${fmtMd(p.dob.slice(5))}</span><span class="grow"></span></div>
    <span style="font-weight:800;font-size:16px">${esc(bgLine(g))}</span>
    ${pr!=null?`<div class="bar" style="height:8px"><span style="width:${Math.round(pr*100)}%;background:var(--indigo)"></span></div>`:''}
    <span class="small-note">${esc(bgNow(g))}${pr!=null&&g.type!=='look'?' · '+Math.round(pr*100)+'% there'+(onTrack===null?'':onTrack?' · on track':' · a little behind'):''}</span>
    ${g.type==='look'&&!g.done?`<button class="chip" data-act="bgdone" style="align-self:flex-start">✓ I’ve reached it</button>`:''}</section>`;
}
function ordSuffix(n){const t=n%100;if(t>=11&&t<=13)return 'th';return ['th','st','nd','rd'][n%10]||'th';}
function bgoalSheet(s){
  const p=S.profile, t=s.gtype||'weight', lifts=EXERCISES.concat(S.customEx||[]).filter(e=>e&&e.kind!=='bw'&&e.unit!=='sec').sort((a,b)=>(myGym().includes(b)-myGym().includes(a)));
  const nb=upcomingBday(p.dob.slice(5));
  return `<h2>Birthday goal</h2><span class="sub">Pick one thing to reach by ${fmtMd(p.dob.slice(5))}, when you turn ${ageOn(p.dob,nb)}. ${daysUntil(nb)} days from now.</span>
    <div class="chips" role="group" aria-label="Goal type">${BG_TYPES.map(x=>`<button class="chip" data-act="bgtype" data-v="${x[0]}" aria-pressed="${t===x[0]}">${x[1]}</button>`).join('')}</div>
    <form id="bgform" class="stack">
    ${t==='weight'?`<label class="label" for="bgt">Target weight (kg)</label><input class="input" id="bgt" inputmode="decimal" placeholder="For example ${r1((p.weight||70)-4)}" value="${p.targetWeight||''}" required><span class="small-note">A safe pace is about 0.25–0.75 kg a week.</span>`:''}
    ${t==='lift'?(lifts.length?`<label class="label" for="bgex">Exercise</label><select class="input" id="bgex">${lifts.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select><label class="label" for="bgt">Target estimated 1-rep max (kg)</label><input class="input" id="bgt" inputmode="decimal" placeholder="For example 80" required>`:`<span class="small-note">Add a weighted exercise in Track › Gym first.</span>`):''}
    ${t==='run'?`<label class="label" for="bgt">Distance to run (km)</label><input class="input" id="bgt" inputmode="decimal" placeholder="For example 10" required><span class="small-note">When you do it, save it as a run achievement and it counts.</span>`:''}
    ${t==='look'?`<label class="label" for="bgtext">How do you want to look or feel?</label><input class="input" id="bgtext" maxlength="80" placeholder="Visible abs, fit into my old jeans, stand taller…" required><span class="small-note">Only you see this. Mark it when you get there.</span>`:''}
    ${t==='lift'&&!lifts.length?'':`<button class="cta" type="submit">Set goal ${ICON.arrow}</button>`}</form>`;
}
function saveBgoal(){
  const t=view.sheet.gtype||'weight', p=S.profile, due=upcomingBday(p.dob.slice(5));
  const g={type:t,setOn:today(),due:due};
  if(t==='look'){g.text=($('#bgtext').value||'').trim().slice(0,80);if(!g.text){toast('Write your goal in a few words.');return;}}
  else{const v=num($('#bgt').value);
    if(t==='weight'&&!(v>=30&&v<=300)){toast('Enter a target weight in kg, for example 68.');return;}
    if(t==='weight'&&p.height&&v<minHealthyKg(p.height)){toast('That target would be underweight for your height. The lowest healthy target is '+minHealthyKg(p.height)+' kg.');return;}
    if(t==='lift'&&!(v>0&&v<=500)){toast('Enter a target in kg, for example 80.');return;}
    if(t==='run'&&!(v>0&&v<=200)){toast('Enter a distance in km, for example 10.');return;}
    g.target=v; if(t==='lift') g.ex=$('#bgex').value; g.start=bgCurrent(g)||0;
    if(t==='weight'&&Math.abs(g.target-g.start)/Math.max(1,daysUntil(due)/7)>0.9){toast('That’s more than 0.9 kg a week. Pick a gentler target.');return;}}
  S.bgoal=g; saveUser({bgoal:g}); view.sheet=null; renderLayer(); render(); toast('🎂 Birthday goal set. '+daysUntil(due)+' days to go!');
}
// Birthdays now surface in Notifications on the day only (no dedicated home section).
function bdaysToday(){ const p=S.profile; const self=!!(p&&p.dob&&isBday(p.dob.slice(5))); const friends=friendRows().filter(x=>x.p&&x.p.bday&&isBday(x.p.bday)); return {self,friends}; }
function bdayUnread(){ const b=bdaysToday(); let n=b.friends.filter(x=>!ls.get('kinn-wish-'+x.id+'-'+today())).length; if(b.self&&!ls.get('kinn-bdayseen-'+today())) n++; return n; }
function bdayAlertCard(){ const b=bdaysToday(); if(!b.self&&!b.friends.length) return '';
  const rows=(b.self?`<div class="item"><span class="av" style="width:42px;height:42px;background:var(--nav-on);color:var(--accent);font-size:20px">${gi('cake')}</span><div class="grow" style="min-width:0"><div class="name">Happy birthday, ${esc(myName().split(' ')[0])}!</div><div class="meta">You’re ${ageOn(S.profile.dob)} today 🎉</div></div></div>`:'')+
    b.friends.map(x=>{const nm=esc(String(x.p.name).split(' ')[0]),wished=ls.get('kinn-wish-'+x.id+'-'+today());return `<div class="item">${av(x.id,x.p.name,42)}<div class="grow" style="min-width:0"><div class="name">${nm}’s birthday today</div><div class="meta">Send ${nm} a wish</div></div>${wished?'<span class="small-note">Wished 💌</span>':`<button class="chip" data-act="bdaywish" data-uid="${esc(x.id)}">Wish</button>`}</div>`;}).join('');
  return `<section class="card"><h2 style="font-size:15px;color:var(--muted)">Birthdays today</h2><div class="list">${rows}</div></section>`;
}
function bdayCards(){
  const p=S.profile; if(!p) return '';
  let out='';
  if(!p.dob) out+=`<button class="slimrow" data-act="sheet" data-sheet="profile"><span aria-hidden="true">🎂</span><span class="grow">Add your birthday so friends can wish you</span><span style="color:var(--accent)">Add</span></button>`;
  else if(isBday(p.dob.slice(5))){
    const k='kinn-bday-'+today(); if(!ls.get(k)){ls.set(k,'1');setTimeout(()=>{confetti();},500);}
    const w=(social.notifs||[]).filter(n=>n.kind==='shoutout'&&dayKey(n.at||0)===today()&&!S.blocked.includes(n.from)).length, g=S.bgoal;
    out+=`<section class="block bday" aria-label="Happy birthday"><span class="bdayemoji" aria-hidden="true">🎂</span><h2 style="font-size:24px">Happy birthday, ${esc(myName().split(' ')[0])}!</h2>
      <span style="font-weight:600">You’re ${ageOn(p.dob)} today. ${w?w+' friend'+(w>1?'s':'')+' sent you wishes 💌':'Have a great one.'}</span>
      ${g&&g.due===today()?`<span style="font-weight:700">Birthday goal: ${esc(bgLine(g))} · ${bgProgress(g)>=1?'reached ✅':Math.round((bgProgress(g)||0)*100)+'% of the way'}</span>`:''}
      <div class="row">${w?`<button class="cta small" data-act="tab" data-tab="alerts" style="flex:1;justify-content:center">See wishes</button>`:''}<button class="cta small" data-act="tab" data-tab="progress" style="flex:1;justify-content:center;background:#fff;color:#16161D">Set next year’s goal</button></div></section>`;
  }
  // Friends' birthdays are now behind a single slim button (opens the Birthdays sheet), to keep the home page clean.
  const fr=friendRows().filter(x=>x.p.bday);
  const todayFr=fr.filter(x=>isBday(x.p.bday));
  const soon=fr.map(x=>Object.assign({d:daysUntil(nextMd(x.p.bday))},x)).filter(x=>x.d>0&&x.d<=14).sort((a,b)=>a.d-b.d);
  if(todayFr.length||soon.length){
    const lab=todayFr.length?(todayFr.length+' birthday'+(todayFr.length>1?'s':'')+' today'):'Upcoming birthdays';
    const pill=todayFr.length?'Wish now':(soon.length===1?'1 soon':soon.length+' soon');
    out+=`<button class="slimrow bdaybtn${todayFr.length?' hot':''}" data-act="sheet" data-sheet="birthdays"><span aria-hidden="true" style="font-size:18px;line-height:0">${gi('cake')}</span><span class="grow">${lab}</span><span class="bdaypill">${pill}</span></button>`;
  }
  return out;
}

// ---------------- social-first home ----------------
function friendRows(){return social.friends.filter(id=>!S.blocked.includes(id)).map(id=>({id,p:social.pubs[id]||{name:'…'}})).sort((a,b)=>(statusOf(b.p).on-statusOf(a.p).on)||(((b.p.lastActive||'')>(a.p.lastActive||''))?1:-1));}
function shortStatus(p){if(!p||!p.lastActive)return '–';const l=lastDayOf(p);if(l>=today())return 'today';const d=Math.round((new Date(today())-new Date(l))/864e5);return d===1?'1 day':d+' days';}
function storyFace(uid,name,st){const sp=st&&st.slice().reverse().find(e=>typeof e.photo==='string'&&e.photo.slice(0,11)==='data:image/');return sp?`<span class="av" style="width:58px;height:58px;overflow:hidden;background:var(--s2)"><img class="avimg" src="${esc(sp.photo)}" alt="" draggable="false"></span>`:av(uid,name,58);}
function storiesRow(fr){
  const g=storyGroups(), mineS=g[U.uid]||[];
  // Only people who actually posted a story in the last 24h appear here — not the whole friends list.
  const withS=fr.filter(x=>g[x.id]).sort((a,b)=>hasUnseen(g[b.id])-hasUnseen(g[a.id]));
  const bubble=x=>{const st=g[x.id],un=hasUnseen(st);return `<button class="story" role="listitem" data-act="story" data-uid="${esc(x.id)}" aria-label="${esc(x.p.name)}’s story"><span class="sring ${un?'story':'storyseen'}">${storyFace(x.id,x.p.name,st)}</span><span class="sname">${esc(String(x.p.name).split(' ')[0])}</span><span class="sstat ${un?'hot':''}">🏆 ${ago(st[st.length-1].at)}</span></button>`;};
  return `<div class="stories" role="list" aria-label="Stories">
    <div class="story" role="listitem"><button data-act="${mineS.length?'story':'sheet'}" data-uid="${esc(U.uid)}" data-sheet="achieve" aria-label="${mineS.length?'Your story':'Share an achievement'}" style="border-radius:50%"><span class="sring ${mineS.length?'storyseen mine':'me'}">${storyFace(U.uid,myName(),mineS)}</span></button><button class="splus" data-act="sheet" data-sheet="achieve" aria-label="Share an achievement">+</button><span class="sname">You</span><span class="sstat">${mineS.length?'your story':'share a win'}</span></div>
    ${withS.map(bubble).join('')}
    ${withS.length?'':'<div class="storyhint"><span>No stories yet.</span><span class="small-note">Share a win — it shows here for 24h.</span></div>'}
  </div>`;
}
function yourDayStrip(){
  const T=targets(), d=dayTotals(today()), mins=weekMinutes(), w=(S.water||{})[today()]||0;
  return `<div class="daystrip" aria-label="Your day">
    <button data-act="tab" data-tab="today"><span class="label">Eaten</span><b class="num">${fmt(d.kcal)}</b><span class="meta">of ${fmt(T.kLo)}–${fmt(T.kHi)}</span></button>
    <button data-act="tab" data-tab="today"><span class="label">Active</span><b class="num">${fmt(mins)} min</b><span class="meta">of 150 this week</span></button>
    <div class="watertile"><button class="wmain" data-act="water" data-d="1" aria-label="Add a glass of water"><span class="label">Water</span><b class="num">${w}/8</b><span class="meta" style="color:var(--accent)">+ glass</span></button>${w>0?`<button class="wminus" data-act="water" data-d="-1" aria-label="Remove a glass of water">−</button>`:''}</div>
  </div>`;
}
function compactStarter(){
  const L=starterLive(); if(!L||L.ch.done||L.all) return '';
  if(L.dayN>STARTER_DAYS) return starterEndCard(L);
  const next=L.rows.find(r=>r.n<STARTER_N);
  return `<button class="card startermini" data-act="starter" data-go="${next.t[3]}"><span class="row between" style="width:100%"><span class="label">Starter challenge · ${L.tasks} of ${STARTER.length}</span><span class="label golabel" style="color:var(--accent)">${esc(next.t[4])} →</span></span><span class="row between" style="width:100%"><span style="font-weight:800;font-size:15px">Next: ${esc(next.t[2])}</span>${pips(next.n)}</span><span class="bar" style="height:5px;width:100%"><span style="width:${L.steps/L.total*100}%;background:var(--indigo)"></span></span></button>`;
}
function nearbyPreview(){
  const mine=social.myNearby&&social.myNearby.until>Date.now();
  if(!mine) return `<button class="card nearbymini" data-act="sheet" data-sheet="nearby"><span style="font-size:28px" aria-hidden="true">📍</span><span class="grow" style="text-align:left"><span style="display:block;font-weight:800">See who moves near you</span><span class="small-note">Rough area only, for as long as you choose.</span></span><span class="label golabel" style="color:var(--accent)">Turn on</span></button>`;
  const list=social.nearby||[];
  return `<button class="card nearbymini" data-act="tab" data-tab="people"><span class="grow" style="text-align:left"><span style="display:block;font-weight:800">${list.length?list.length+' '+(list.length===1?'person':'people')+' nearby':'No one nearby right now'}</span><span class="small-note">${list.length?esc(list.slice(0,3).map(x=>x.name).join(', '))+(list.length>3?'…':''):'You’re visible. Check again later.'}</span></span><span class="row" style="gap:0">${list.slice(0,4).map((x,i)=>`<span style="margin-left:${i?-10:0}px">${av(x.id,x.name,34)}</span>`).join('')}</span></button>`;
}
function feedSection(){
  const all=(social.feed||[]).filter(e=>e.kind==='win'), fr=social.friends.length, items=all;
  const body=!social.feedLoaded?skelList(3):items.length?`<section class="card feedcard"><div class="list">${items.map(feedItem).join('')}</div></section>`
    :`<section class="card emptyfeed"><span style="font-size:34px;color:var(--muted)" aria-hidden="true">${fr?gi('sparkle'):gi('users')}</span><span style="font-weight:800;font-size:16px">${fr?'No achievements this week yet':'Your feed starts with friends'}</span><span class="small-note">${fr?'When you or a friend shares a win, it shows up here. Friends’ workouts and other updates are in Notifications.':'Add your crew by their @username in the Club tab, or find people nearby. Their achievements show up here.'}</span>${fr?`<button class="cta small" data-act="sheet" data-sheet="achieve">${gi('trophy')} Share a win</button>`:`<button class="cta small" data-act="tab" data-tab="friends">Find your crew ${ICON.arrow}</button>`}</section>`;
  return `<h2 class="sechead">Friends’ activity</h2>
    ${S.shareFeed===false?`<div class="banner">Sharing is off, so friends don’t see your workouts.<button data-act="sharefeed">Turn on</button></div>`:''}
    ${body}${items.length?'<p class="small-note">Achievements from the last 7 days. Friends’ workouts are in 🔔 Notifications.</p>':''}`;
}
function vHome(){
  if(!social.feedLoaded) loadFeed(true);
  const fr=friendRows();
  // Kin = social only: stories first, then the feed, Clubs and friends. Everything personal
  // (stats, Track me, week recap, birthdays, couple) lives on its own tab now.
  return header()+
    (importOffer?`<div class="banner">Logs from the earlier version are saved on this phone.<button data-act="import">Bring them over</button></div>`:'')+
    storiesRow(fr)+feedSection()+pushCard()+installBanner();
}
// "Missing from the crew": friends who haven't moved for 5+ days get a gentle one-tap nudge (unless they turned nudges off).
function missingCard(fr){
  const gone=fr.filter(x=>{if(!x.p||!x.p.lastActive||x.p.noNudge)return false;const st=statusOf(x.p);return st.days>=5&&st.days<=60;}).filter(x=>!ls.get('kinn-nudge-'+x.id+'-'+today())).slice(0,2);
  if(!gone.length) return '';
  return `<section class="card missing" aria-label="Missing from the crew"><h2 style="font-size:17px">👀 Missing from the crew</h2>${gone.map(x=>{const nm=esc(String(x.p.name).split(' ')[0]),d=statusOf(x.p).days;return `<div class="item">${av(x.id,x.p.name,38)}<div class="grow"><div class="name">${nm} hasn’t moved in ${d} days</div><div class="meta">A quick nudge can get them back.</div></div><button class="chip" data-act="nudge" data-uid="${esc(x.id)}" data-i="0">👋 Nudge</button></div>`;}).join('')}</section>`;
}
function trackHead(){
  const seg=[['today','Today'],['food','Food'],['gym','Gym'],['progress','Progress']];
  return header('Track')+`<div class="seg" style="grid-template-columns:repeat(4,1fr)" role="tablist" aria-label="Track">${seg.map(s=>`<button role="tab" aria-selected="${(view.trackSeg||'today')===s[0]}" data-act="trackseg" data-seg="${s[0]}">${s[1]}</button>`).join('')}</div>`;
}
function normTab(){
  const t=view.tab;
  if(t==='food'||t==='gym'||t==='today'||t==='progress'){view.trackSeg=t;view.tab='track';}
  else if(t==='friends'){view.tab='people';view.clubSeg='crew';}
  else if(t==='kin'){view.tab=view.kinSeg==='chats'?'chats':view.kinSeg==='feed'?'home':'people';}
}
function onTabEnter(){
  if(view.tab==='home'){loadFeed(false);refreshAllPlans(false);refreshPubs(false);loadHuddles(false);}
  else if(view.tab==='people'){if(!hud.center)hud.center=hudDefaultCenter();hud.when='all';loadHuddles(true);}
  else if(view.tab==='friends'){refreshPubs(false);loadAreas(false);}
  else if(view.tab==='admin') loadAdmin();
  else if(view.tab==='alerts'){loadFeed().then(()=>{if(view.tab==='alerts')render();});view.prevSeen=S.notifSeenAt||0;S.notifSeenAt=Date.now();saveUser({notifSeenAt:S.notifSeenAt});bumpC('alerts',true);}
  else if(view.tab==='couple') loadPartner(true);
  else if(view.tab==='me'||(view.tab==='track'&&view.trackSeg==='progress')) loadMyEvents(true);
}

// ---------------- my posts: reactions and views ----------------
let myEvAt=0;
async function loadMyEvents(force){
  if(!U||(!force&&Date.now()-myEvAt<30000)) return; myEvAt=Date.now();
  try{const rows=await fb.list(`public/${U.uid}/events`,{orderBy:['at','desc'],limit:60});social.myEv={};rows.forEach(r=>social.myEv[r.id]=r);
    // Achievement photos now stay forever on your profile (until you delete the achievement).
    // The Kin stories row still only shows them for 24h; that's handled by storyGroups, not by dropping the photo.
    render();}catch(e){}
}
function rxKeys(){const out=[];Object.values(social.myEv||{}).forEach(ev=>{const rx=ev.reactions||{};Object.keys(rx).forEach(u=>{if(u!==U.uid&&rx[u])out.push(ev.id+'|'+u+'|'+rx[u]);});});return out;}
function newReactionsBanner(){
  if(!social.myEv) return '';
  const seenSet=new Set(JSON.parse(ls.get('kinn-rx-'+U.uid)||'[]')), fresh=rxKeys().filter(k=>!seenSet.has(k));
  if(!fresh.length) return '';
  const [eid,uid,em]=fresh[0].split('|'), ev=social.myEv[eid]||{}, more=fresh.length-1;
  const what=ev.kind==='win'?'your achievement':'your post';
  return `<button class="card rxbanner" data-act="reactors" data-uid="${esc(U.uid)}" data-id="${esc(eid)}" data-clearrx="1"><span style="font-size:26px">${esc(em)}</span><span class="grow" style="text-align:left"><b>${esc(personName(uid))}</b> reacted to ${what}${more?` <span class="meta">and ${more} more new reaction${more>1?'s':''}</span>`:''}</span><span class="label golabel" style="color:var(--accent)">See</span></button>`;
}
function tsMs(v){return v&&typeof v.toMillis==='function'?v.toMillis():v&&typeof v.seconds==='number'?v.seconds*1000:(+v||0);}
function reactorsSheet(s){
  const ev=(s.uid===U.uid&&social.myEv&&social.myEv[s.id])||(social.feed||[]).find(e=>e.uid===s.uid&&e.id===s.id)||{};
  const rx=ev.reactions||{}, who=Object.keys(rx).filter(k=>rx[k]), seen=Object.keys(ev.seen||{}).filter(k=>k!==U.uid&&!rx[k]);
  const mine=s.uid===U.uid, txt=mine?String(ev.text||'').replace(/^is /,'are '):ev.text;
  return `<h2>${mine?'Your post':esc(personName(s.uid))+'’s post'}</h2><div class="quote">${ev.kind==='win'?'🏆 ':''}${esc(personName(s.uid))} ${esc(txt||'')}</div>
    <span class="label">Reactions · ${who.length}</span>
    ${who.length?`<div class="list">${who.map(u=>`<div class="item">${av(u,personName(u),36)}<span class="grow name">${esc(personName(u))}</span><span style="font-size:22px">${esc(rx[u])}</span></div>`).join('')}</div>`:'<span class="small-note">No reactions yet.</span>'}
    ${mine?`<span class="label">Seen by · ${seen.length+who.filter(u=>u!==U.uid).length}</span>${seen.length?`<div class="list">${seen.map(u=>`<div class="item">${av(u,personName(u),36)}<span class="grow name">${esc(personName(u))}</span><span class="meta">${timeLabel(tsMs(ev.seen[u]))}</span></div>`).join('')}</div>`:''}<span class="small-note">Friends who opened their feed after you posted. People who reacted have seen it too.</span>`:''}
    ${mine&&ev.kind==='win'?`<button class="cta ghost" data-act="winsharebyevent" data-id="${esc(s.id)}">Share the picture again</button>`:''}`;
}
// ---------------- 24-hour stories (achievements) ----------------
const STORY_MS=6000;
function storyGroups(){const cut=Date.now()-864e5,g={};(social.feed||[]).forEach(e=>{if(e.kind==='win'&&(e.at||0)>cut&&!S.blocked.includes(e.uid))(g[e.uid]=g[e.uid]||[]).push(e);});Object.values(g).forEach(l=>l.sort((a,b)=>(a.at||0)-(b.at||0)));return g;}
function storySeenSet(){try{return new Set(JSON.parse(ls.get('kinn-story-'+U.uid)||'[]'));}catch(e){return new Set();}}
function hasUnseen(list){const s=storySeenSet();return list.some(e=>!s.has(e.uid+'/'+e.id));}
function ago(ms){const m=Math.round((Date.now()-ms)/60000);return m<1?'now':m<60?m+'m':Math.floor(m/60)+'h';}
function storyWhen(ms){const d=new Date(ms),k=dayKey(d);return (k===today()?'Today':k===addDays(today(),-1)?'Yesterday':'')+', '+d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'})+' · '+d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear();}
let storyState=null, storyT=null;
function openStories(uid){
  const g=storyGroups(); if(!g[uid]||!g[uid].length) return; if(uid!==U.uid) bumpC('story');
  let order;
  if(uid===U.uid) order=[U.uid];
  else {const rest=Object.keys(g).filter(u=>u!==U.uid&&u!==uid).sort((a,b)=>hasUnseen(g[b])-hasUnseen(g[a]));order=[uid].concat(rest);}
  const seen=storySeenSet(), first=g[uid].findIndex(e=>!seen.has(e.uid+'/'+e.id));
  storyState={g:g,order:order,ui:0,si:first<0?0:first}; document.body.classList.add('noscroll'); renderStory();
}
function closeStories(){clearTimeout(storyT);storyState=null;$('#storylayer').innerHTML='';document.body.classList.remove('noscroll');render();}
function storyStep(d){
  const st=storyState; if(!st) return; const list=st.g[st.order[st.ui]];
  st.si+=d;
  if(st.si>=list.length){st.ui++;if(st.ui>=st.order.length){closeStories();return;}st.si=0;}
  else if(st.si<0){if(st.ui>0){st.ui--;st.si=st.g[st.order[st.ui]].length-1;}else st.si=0;}
  renderStory();
}
function renderStory(){
  const st=storyState; if(!st) return; clearTimeout(storyT);
  const uid=st.order[st.ui], list=st.g[uid], ev=list[st.si], mine=uid===U.uid, name=personName(uid);
  const w=ev.win, sm=w?winSummary(w):null, type=(w&&w.type)||'other', bg=WIN_BG[type]||'#FFC6B4';
  const rx=ev.reactions||{}, myR=rx[U.uid]||'', rs=reactSummary(ev);
  const s=storySeenSet(); s.add(uid+'/'+ev.id); ls.set('kinn-story-'+U.uid,JSON.stringify([...s].slice(-300)));
  if(!mine&&!(ev.seen&&ev.seen[U.uid])){const d={};d['seen.'+U.uid]=fb.now();ev.seen=Object.assign({},ev.seen||{},{[U.uid]:Date.now()});fb.update(`public/${uid}/events/${ev.id}`,d).catch(()=>{});}
  const bars=list.map((_,i)=>`<span class="${i<st.si?'done':i===st.si?'cur':''}"><i style="animation-duration:${STORY_MS}ms"></i></span>`).join('');
  const headInner=`${av(uid,mine?myName():name,38)}<div class="grow" style="min-width:0"><div class="name">${esc(mine?'Your story':name)}</div><div class="meta">${esc(storyWhen(ev.at))}</div></div><button class="iconbtn" data-act="storyclose" aria-label="Close stories" style="font-size:22px">×</button>`;
  // Photo story overlay: distance + time only (no emoji, title, note or label).
  let ovl='';
  if(w){ if(['run','swim','cycle','walk'].includes(w.type)){const unit=w.type==='swim'?'m':'km',dstr=(w.type==='swim'?fmt(w.dist):r1(w.dist))+' '+unit;ovl=`<span class="sbig num">${esc(dstr)}</span>${w.sec?`<span class="smid num">${esc(fmtTime(w.sec))}</span>`:''}`;}
    else if(w.type==='gym'){ovl=`<span class="sbig num">${esc((w.kg?w.kg+' kg':'Bodyweight')+' × '+w.reps)}</span>`;}
    else {ovl=`<span class="sbig">${esc(w.title||'')}</span>`;} }
  const foot=mine?(st.confirmDel?`<div class="hrow2"><button class="cta" data-act="storydelno" style="justify-content:center">Keep</button><button class="cta" data-act="storydelyes" style="justify-content:center;background:var(--coral);color:#fff">Delete story</button></div>`:`<div class="hrow2"><button class="cta" data-act="reactors" data-uid="${esc(uid)}" data-id="${esc(ev.id)}" style="justify-content:center">👀 Seen by ${rs.seen.length}</button><button class="cta" data-act="cmts" data-uid="${esc(uid)}" data-id="${esc(ev.id)}" style="justify-content:center">💬 ${(ev.nc|0)>0?(ev.nc|0)+' comment'+((ev.nc|0)===1?'':'s'):'Comments'}</button></div><button class="cta small ghost" data-act="storydel" style="justify-content:center;color:#fff;border-color:rgba(255,255,255,.4)">🗑 Delete story</button>`)
    :`<form class="cmtform onstory" data-uid="${esc(uid)}" data-id="${esc(ev.id)}"><label class="sr" for="cmt-story">Comment on ${esc(String(name).split(' ')[0])}’s story</label><input class="cmtin" id="cmt-story" maxlength="280" autocomplete="off" placeholder="Comment…"><button class="cmtsend" type="submit" aria-label="Send comment">${ICON.send}</button></form><div class="hrow2">${(ev.nc|0)>0?`<button class="cta small ghost" data-act="cmts" data-uid="${esc(uid)}" data-id="${esc(ev.id)}" style="justify-content:center;color:#fff;border-color:rgba(255,255,255,.4)">💬 ${ev.nc|0}</button>`:''}<button class="cta small ghost" data-act="storydm" data-uid="${esc(uid)}" style="justify-content:center;color:#fff;border-color:rgba(255,255,255,.4);${ev.nc?'':'grid-column:1/-1'}">Message ${esc(String(name).split(' ')[0])}</button></div><button class="cta small ghost" data-act="postreport" data-uid="${esc(uid)}" data-id="${esc(ev.id)}" data-text="${esc(String(ev.text||'').slice(0,120))}" style="justify-content:center;color:#fff;border-color:rgba(255,255,255,.4)">⚑ Report this story</button>`;
  if(ev.photo){
    $('#storylayer').innerHTML=`<div class="storywrap photostory" role="dialog" aria-modal="true" aria-label="${esc(name)}’s story"><img class="sphoto-full" src="${esc(ev.photo)}" alt="" draggable="false"><div class="sscrim"></div>
      <div class="sbars">${bars}</div>
      <div class="shead">${headInner}</div>
      <div class="sbody">
        <button class="szone left" data-act="storyprev" aria-label="Previous"></button><button class="szone right" data-act="storynext" aria-label="Next"></button>
        ${ovl?`<div class="soverlay">${ovl}</div>`:''}
      </div>
      <div class="sfoot">${foot}</div></div>`;
  } else {
    $('#storylayer').innerHTML=`<div class="storywrap" role="dialog" aria-modal="true" aria-label="${esc(name)}’s story" style="--sbg:${bg}">
      <div class="sbars">${bars}</div>
      <div class="shead">${headInner}</div>
      <div class="sbody">
        <button class="szone left" data-act="storyprev" aria-label="Previous"></button><button class="szone right" data-act="storynext" aria-label="Next"></button>
        <div class="scard"><span class="sem">${winIcon(type)}</span>
          ${sm?`<span class="stitle">${esc(sm.title)}</span>${sm.stat?`<span class="sstat2 num">${esc(sm.stat)}</span>`:''}${sm.sub?`<span class="ssub">${esc(sm.sub)}</span>`:''}${w.note?`<span class="snote">“${esc(w.note)}”</span>`:''}`
            :`<span class="stitle">${esc(name)} ${esc(String(ev.text||''))}</span>`}
          <span class="sago">🏆 Achievement · ${ago(ev.at)==='now'?'just now':ago(ev.at)+' ago'}</span></div>
      </div>
      <div class="sfoot">${foot}</div></div>`;
  }
  storyT=setTimeout(function tick(){if(!storyState)return;const ae=document.activeElement;if(view.sheet||storyState.confirmDel||(ae&&ae.classList&&ae.classList.contains('cmtin'))){storyT=setTimeout(tick,500);return;}storyStep(1);},STORY_MS);
}

// ---------------- notifications ----------------
const SHOUTS=['👏 Proud of you!','🔥 You’re on fire this week','💪 Beast mode','🙌 Keep going, you’ve got this','🏃 Let’s train together soon'];
function sendNotif(to,id,data){
  if(!U||deleting||!to||to===U.uid) return Promise.resolve();
  const path=`notifs/${to}/items/${id}`; if(!(S.sentN||[]).includes(path)){S.sentN=(S.sentN||[]).concat([path]); if(S.sentN.length>400){S.sentN=S.sentN.slice(-300);saveUser({sentN:S.sentN});} else saveUser({sentN:fb.arrAdd(path)});}
  return fb.set(path,Object.assign({from:U.uid,fromName:myName(),at:fb.now()},data)).catch(()=>{});
}
function unreadNotifs(){const seen=S.notifSeenAt||0;return (social.notifs||[]).filter(n=>(n.at||0)>seen&&!S.blocked.includes(n.from)).length+social.reqIn.length+bdayUnread();}
function notifText(n){
  if(n.kind==='reaction') return `reacted ${n.emoji||''} to your ${n.ref&&n.ref.startsWith('win-')?'achievement':'post'}`;
  if(n.kind==='comment') return `commented: “${String(n.text||'').slice(0,80)}”`;
  if(n.kind==='shoutout') return 'gave you a shout-out';
  if(n.kind==='accepted') return 'accepted your friend request';
  if(n.kind==='plan') return 'is in for your plan';
  if(n.kind==='partner') return 'wants to link as your partner';
  if(n.kind==='partnered') return 'is now your partner on KinnFit 💑';
  if(n.kind==='hudinvite') return 'invited you to a Club 🤝';
  return n.text||'';
}
function vAlerts(){
  const seen=view.prevSeen!=null?view.prevSeen:(S.notifSeenAt||0), list=(social.notifs||[]).filter(n=>!S.blocked.includes(n.from));
  if(bdaysToday().self&&!ls.get('kinn-bday-'+today())){ls.set('kinn-bday-'+today(),'1');setTimeout(()=>{try{confetti();}catch(e){}},400);}
  ls.set('kinn-bdayseen-'+today(),'1');
  const groups=[['Today',n=>dayKey(n.at||Date.now())===today()],['Earlier',n=>dayKey(n.at||Date.now())!==today()]];
  const row=n=>{const name=(social.pubs[n.from]&&social.pubs[n.from].name)||n.fromName||personName(n.from);return `<button class="item notif ${(n.at||0)>seen?'unread':''}" data-act="notifopen" data-id="${esc(n.id)}" style="text-align:left;width:100%">${av(n.from,name,42)}<div class="grow" style="min-width:0"><div class="feedtext"><b>${esc(name)}</b> ${esc(notifText(n))}</div>${n.text&&n.kind!=='shoutout'?`<div class="meta" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">“${esc(n.text)}”</div>`:''}${n.kind==='shoutout'?`<div class="shoutbubble">${esc(n.text)}</div>`:''}<div class="meta">${timeLabel(n.at)}</div></div>${n.kind==='reaction'?`<span style="font-size:22px">${esc(n.emoji||'')}</span>`:''}</button>`;};
  // Friends' workouts and other updates (not achievements, which stay on Kin home; never streaks).
  const acts=(social.feed||[]).filter(e=>e.uid!==U.uid&&e.kind!=='win'&&e.kind!=='streak').slice(0,view.actAll?40:8);
  const actRow=e=>{const name=personName(e.uid);return `<button class="item notif ${(e.at||0)>seen?'unread':''}" data-act="friend" data-uid="${esc(e.uid)}" style="text-align:left;width:100%">${av(e.uid,name,42)}<div class="grow" style="min-width:0"><div class="feedtext"><b>${esc(name)}</b> ${esc(e.text)}</div><div class="meta">${timeLabel(e.at)}</div></div></button>`;};
  const actsHTML=acts.length?`<section class="card"><h2 style="font-size:15px;color:var(--muted)">Friends’ activity</h2><div class="list">${acts.map(actRow).join('')}</div>${!view.actAll&&(social.feed||[]).filter(e=>e.uid!==U.uid&&e.kind!=='win'&&e.kind!=='streak').length>8?'<button class="cta ghost small" data-act="actall" style="width:100%">Show more</button>':''}</section>`:'';
  return header('Notifications')+
    bdayAlertCard()+
    (social.reqIn.length?`<section class="card"><h2 style="font-size:17px">Friend requests</h2><div class="list">${social.reqIn.map(r=>`<div class="item reqitem">${av(r.from,r.fromName,40)}<div class="grow"><div class="name">${esc(r.fromName)}</div><div class="meta">Wants to be friends${(social.pubs[r.from]&&social.pubs[r.from].username)?' · @'+esc(social.pubs[r.from].username):''}</div><div class="meta" style="font-size:11.5px">Not sure it’s them? Check their username first.</div></div><div class="reqbtns"><button class="chip" data-act="decline" data-uid="${esc(r.from)}">Decline</button><button class="chip" aria-pressed="true" data-act="accept" data-uid="${esc(r.from)}">Accept</button></div></div>`).join('')}</div></section>`:'')+
    (social.partnerReq?`<section class="card couplecard"><div class="row">${av(social.partnerReq.from,personName(social.partnerReq.from),44)}<div class="grow"><b>${esc(personName(social.partnerReq.from))}</b> wants to link as your partner 💑<div class="meta">You’d both see each other’s food, workouts, water, sleep and weight. Either of you can end it any time.</div></div></div><div class="row"><button class="cta small" data-act="partneraccept" style="flex:1;justify-content:center">Accept</button><button class="cta small ghost" data-act="partnerend" style="flex:1">Decline</button></div></section>`:'')+
    (list.length?groups.map(g=>{const l=list.filter(g[1]);return l.length?`<section class="card"><h2 style="font-size:15px;color:var(--muted)">${g[0]}</h2><div class="list">${l.map(row).join('')}</div></section>`:'';}).join('')+(list.length>=notifLimit?`<button class="cta ghost small" data-act="notifmore">Show older notifications</button>`:'')
      :(acts.length||bdaysToday().self||bdaysToday().friends.length)?'':`<section class="emptybig"><span class="emptyic" aria-hidden="true">${ICON.alerts}</span><span style="font-weight:800;font-size:18px">No notifications yet</span><span class="sub">When friends comment on your posts, send a shout-out or join your plan, you’ll see it here.</span><button class="cta small" data-act="tab" data-tab="people" style="margin-top:6px">Find friends ${ICON.arrow}</button></section>`)+actsHTML;
}
function shoutSheet(s){
  const p=social.pubs[s.uid]||{name:'Friend'};
  return `<div class="row">${av(s.uid,p.name,48)}<div><h2>Shout-out to ${esc(String(p.name).split(' ')[0])}</h2></div></div>
    <div class="chips">${SHOUTS.map((t,i)=>`<button class="chip" data-act="shoutpick" data-i="${i}" aria-pressed="${s.text===t}">${esc(t)}</button>`).join('')}</div>
    <form id="shoutform" class="stack"><label class="label" for="shouttext">Or write your own</label><input class="input" id="shouttext" maxlength="100" value="${esc(s.text||'')}" placeholder="Great run today!">
    <button class="cta" type="submit">Send shout-out ${ICON.arrow}</button></form>`;
}

// ---------------- favourite friends ----------------
function favRow(){
  const favs=(S.favFriends||[]).filter(id=>social.friends.includes(id)&&!S.blocked.includes(id));
  if(!social.friends.length) return '';
  if(!favs.length) return `<button class="slimrow" data-act="tab" data-tab="people"><span aria-hidden="true" style="font-size:18px;line-height:0">${gi('star',1)}</span><span class="grow">Star friends to follow their progress here</span><span style="color:var(--accent)">Pick friends</span></button>`;
  return `<div class="row between" style="margin-bottom:-6px"><h2 style="font-size:17px">${gi('star',1)} Favourites</h2><button class="linkbtn" style="font-size:12.5px" data-act="tab" data-tab="people">Edit</button></div>
    <div class="favrow">${favs.map(id=>{const p=social.pubs[id]||{name:'…'},st=statusOf(p),pct=Math.min(100,liveWeekMin(p)/150*100);
      return `<button class="favcard" data-act="friend" data-uid="${esc(id)}"><span class="row" style="gap:8px">${av(id,p.name,36,st.on)}<span class="grow" style="min-width:0;text-align:left"><b class="fname">${esc(String(p.name).split(' ')[0])}</b><span class="meta" style="display:block;color:${st.on?'var(--good)':'var(--muted)'}">${st.on?'Moved today':st.checked?'Checked in today':esc(shortStatus(p))}</span></span></span>
        <span class="fstat"><b class="num">${fmt(liveWeekMin(p))}</b><span class="meta">/150 min</span></span><span class="bar" style="height:5px;width:100%"><span style="width:${pct}%;background:var(--indigo)"></span></span><span class="meta">${liveStreak(p)>1?'🔥 '+liveStreak(p)+'-day streak':'No streak right now'}</span></button>`;}).join('')}</div>`;
}
const SRCH_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="width:1.3em;height:1.3em"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></svg>';
function miniRow(){
  const hn=hud.loadedAt?hudFiltered().filter(h=>!(h.going||[]).includes(U.uid)).length:0;
  const all=(social.allPlans||[]).filter(p=>p.when>Date.now()-3600e3), pl=all.find(x=>(x.going||[]).includes(U.uid))||all[0];
  return `<div class="optrow">
    <button class="optbtn" data-act="tab" data-tab="friends"><span class="oi">${SRCH_SVG}</span><b>Find friends</b></button>
    <button class="optbtn" data-act="tab" data-tab="people"><span class="oi">${gi('users')}</span><b>Club</b>${hn?`<span class="opill">${hn}</span>`:''}</button>
    <button class="optbtn" ${pl?`data-act="openchat" data-id="${esc(pl.chatId)}"`:'data-act="tab" data-tab="chats"'}><span class="oi">${ICON.cal}</span><b>${pl?esc(pl.title):'Plans'}</b></button>
  </div>`;
}

// ---------------- couples ----------------
let partnerUnsubs=[];
function watchPartner(){
  partnerUnsubs.forEach(f=>{try{f();}catch(e){}});partnerUnsubs=[];
  partnerUnsubs.push(fb.watch('partners',{where:[['members','array-contains',U.uid]]},rows=>{
    const act=rows.find(r=>r.status==='active'), inc=rows.find(r=>r.status==='pending'&&r.from!==U.uid), out=rows.find(r=>r.status==='pending'&&r.from===U.uid);
    social.partner=act?act.members.find(m=>m!==U.uid):null; social.partnerDoc=act||null; social.partnerReq=inc||null; social.partnerOut=out||null;
    if(social.partner){loadPartner();syncShareOnce();} render();
  },()=>{}));
}
// LC-06: partners read only this shared view (share/<uid>), never the private profile or raw day logs.
// Shared: food, water, sleep, gym sets, activities, plus weight only if switched on. Never routes, birthday or body details.
function shareDay(k){
  const ss=(S.sessions||[]).find(s=>s.date===k), d={food:((S.food||{})[k]||[]).slice(0,80),water:Number((S.water||{})[k])||0,sets:ss&&ss.sets?ss.sets.slice(0,200):[],acts:(S.acts||[]).filter(a=>a.date===k).slice(0,30).map(a=>({kind:a.kind,min:a.min}))};
  const sl=(S.sleep||{})[k]; if(sl!=null) d.sleep=Number(sl)||0;
  if(S.shareWeight===true&&(S.weights||{})[k]!=null) d.weight=S.weights[k];
  return d;
}
function shareMeta(days){
  let T=null; try{if(S.profile){const t=targets();T={kLo:Math.round(t.kLo),kHi:Math.round(t.kHi),p:Math.round(t.p)};}}catch(e){}
  const used=new Set(); days.forEach(k=>((S.food||{})[k]||[]).forEach(e=>used.add(e.food)));
  return {T:T,cats:{weight:S.shareWeight===true},custom:(S.custom||[]).filter(c=>used.has(c.id)).slice(0,40),at:fb.now()};
}
let shareT=null, shareQ=new Set(), shareFullDone=false;
function shareSoon(k){if(!U||!social.partner||deleting)return;shareQ.add(k);clearTimeout(shareT);shareT=setTimeout(flushShare,4000);}
async function flushShare(full){
  if(!U||!social.partner||deleting)return;
  const days=full?Array.from({length:8},(_,i)=>addDays(today(),-i)):[...shareQ]; shareQ.clear();
  try{await fb.batch([{op:'set',path:`share/${U.uid}`,data:shareMeta(days)}].concat(days.map(k=>({op:'set',path:`share/${U.uid}/days/${k}`,data:shareDay(k)}))));}catch(e){}
}
function syncShareOnce(){if(shareFullDone||!social.partner)return;shareFullDone=true;flushShare(true);}
async function clearShare(uid){try{const ds=await fb.list(`share/${uid}/days`,{});for(let i=0;i<ds.length;i+=400)await fb.batch(ds.slice(i,i+400).map(d=>({op:'delete',path:`share/${uid}/days/${d.id}`})));await fb.del('share/'+uid);}catch(e){}shareFullDone=false;}
let partnerAt=0;
async function loadPartner(force){
  const pid=social.partner; if(!pid||(!force&&Date.now()-partnerAt<30000)) return; partnerAt=Date.now();
  try{
    const u=await fb.get('share/'+pid), rows=await fb.list(`share/${pid}/days`,{idFrom:addDays(today(),-28)});
    const P={profile:null, T:(u&&u.T)||null, food:{}, weights:{}, sessions:[], acts:[], water:{}, sleep:{}, custom:(u&&u.custom)||[]};
    rows.forEach(r=>{const k=r.id;if(r.food&&r.food.length)P.food[k]=r.food;if(r.weight!=null)P.weights[k]=r.weight;if(r.sets&&r.sets.length)P.sessions.push({date:k,sets:r.sets});(r.acts||[]).forEach(a=>P.acts.push({date:k,kind:a.kind,min:a.min}));if(r.water)P.water[k]=Number(r.water)||0;if(r.sleep!=null)P.sleep[k]=Number(r.sleep)||0;});
    P.sessions.sort((a,b)=>a.date<b.date?-1:1); social.partnerData=P; social.partnerErr=null;
  }catch(e){social.partnerErr=(e&&e.code)||'error';}
  render();
}
function withData(D,fn){const keep=S;S=Object.assign({},keep,D,{blocked:keep.blocked});try{return fn();}finally{S=keep;}}
function daySummary(){
  const T=S.profile?targets():null, d=dayTotals(today()), sess=S.sessions.find(s=>s.date===today());
  return {T:T, kcal:d.kcal, p:d.p, sets:sess?sess.sets.length:0, mins:weekMinutes(), water:(S.water||{})[today()]||0, sleep:(S.sleep||{})[today()], w7:avg7(today()), streak:activity().streak, active:activeOn(today())};
}
function coupleCard(){
  if(social.partner){const p=social.pubs[social.partner]||{name:'Partner'},st=statusOf(p);
    return `<button class="card couplecard" data-act="tab" data-tab="couple"><span class="row" style="gap:-8px"><span>${av(U.uid,myName(),36)}</span><span style="margin-left:-10px">${av(social.partner,p.name,36)}</span></span><span class="grow" style="text-align:left"><b>You & ${esc(String(p.name).split(' ')[0])} 💑</b><span class="meta" style="display:block">${st.on?esc(String(p.name).split(' ')[0])+' moved today':esc(String(p.name).split(' ')[0])+' hasn’t moved yet today'}</span></span><span class="label golabel" style="color:var(--accent)">Open</span></button>`;}
  return '';
}
function vCouple(){
  const pid=social.partner; if(!pid) return header('Couple','')+`<div class="card"><span class="small-note">You’re not linked with a partner. Open a friend and tap “Link as partner”.</span><button class="cta" data-act="tab" data-tab="people">Choose a friend</button></div>`;
  const p=social.pubs[pid]||{name:'Partner'}, nm=String(p.name).split(' ')[0];
  if(!social.partnerData){loadPartner(true);return header('You & '+esc(nm))+skelList(2);}
  const me=daySummary(), them=withData(social.partnerData,daySummary); if(!them.T&&social.partnerData.T) them.T=social.partnerData.T;
  const col=(x,name,uid)=>`<div class="ccol"><div class="row" style="gap:8px">${av(uid,name,34,x.active)}<b>${esc(name)}</b></div>
      <div class="cstat"><span class="label">Eaten</span><b class="num">${fmt(x.kcal)}</b><span class="meta">${x.T?'of '+fmt(x.T.kLo)+'–'+fmt(x.T.kHi):''}</span>${x.T?`<span class="bar" style="height:5px"><span style="width:${Math.min(100,x.kcal/x.T.kHi*100)}%;background:var(--ink)"></span></span>`:''}</div>
      <div class="cstat"><span class="label">Protein</span><b class="num">${fmt(x.p)} g</b><span class="meta">${x.T?'aim '+x.T.p+' g':''}</span></div>
      <div class="cstat"><span class="label">Gym today</span><b class="num">${x.sets?x.sets+(x.sets===1?' set':' sets'):'–'}</b></div>
      <div class="cstat"><span class="label">Active this week</span><b class="num">${fmt(x.mins)} min</b><span class="bar" style="height:5px"><span style="width:${Math.min(100,x.mins/150*100)}%;background:var(--indigo)"></span></span></div>
      <div class="cstat"><span class="label">Water</span><b class="num">${esc(x.water)}/8</b></div>
      <div class="cstat"><span class="label">Sleep</span><b class="num">${x.sleep!=null?esc(x.sleep)+' h':'–'}</b></div>
      <div class="cstat"><span class="label">Weight, 7-day avg</span><b class="num">${x.w7?r1(x.w7)+' kg':'–'}</b></div>
      <div class="cstat"><span class="label">Streak</span><b class="num">${x.streak?'🔥 '+x.streak:'–'}</b></div></div>`;
  const wk=[];for(let i=6;i>=0;i--){const k=addDays(today(),-i);wk.push({k:k,a:movedOn(k),b:withData(social.partnerData,()=>movedOn(k))});}
  return header('You & '+esc(nm),'Today side by side. Only the two of you can see this.')+
    `<section class="card"><div class="cgrid">${col(me,'You',U.uid)}${col(them,nm,pid)}</div></section>
    <section class="card"><h2 style="font-size:17px">This week together</h2><div class="cweek">${wk.map(d=>`<div><span class="meta">${'SMTWTFS'[new Date(d.k).getDay()]}</span><span class="cdot ${d.a?'on':''}" title="You"></span><span class="cdot b ${d.b?'on':''}" title="${esc(nm)}"></span></div>`).join('')}</div>
      <span class="small-note"><span class="cdot on legend"></span> You moved · <span class="cdot b on legend"></span> ${esc(nm)} moved · ${wk.filter(d=>d.a&&d.b).length} days you both moved</span></section>
    <section class="card row between"><span class="small-note" style="flex:1">${esc(nm)} sees your food, water, sleep and workouts. Weight is ${S.shareWeight===true?'shared':'private'}. Never your routes, birthday or body details.</span><button class="chip" data-act="shareweight">${S.shareWeight===true?'Hide weight':'Share weight'}</button></section>
    <div class="row"><button class="cta" data-act="shout" data-uid="${esc(pid)}" style="flex:1;justify-content:center">👏 Cheer ${esc(nm)}</button><button class="cta ghost small" data-act="dm" data-uid="${esc(pid)}" style="flex:1">Message</button></div>
    ${view.confirm==='endcouple'?`<div class="tip stack">Unlink from ${esc(nm)}? You’ll both stop seeing each other’s logs straight away. You stay friends.<div class="row"><button class="cta small" data-act="partnerend">Unlink</button><button class="cta small ghost" data-act="confirmno2">Keep</button></div></div>`:`<button class="linkbtn" data-act="askendcouple" style="font-size:13px">Unlink partner</button>`}`;
}
async function requestPartner(uid){
  if(social.partner){toast('You’re already linked with a partner. Unlink first.');return;}
  const id=pairId(U.uid,uid);
  if(social.partnerReq&&social.partnerReq.from===uid){await acceptPartner(social.partnerReq);return;}
  try{await fb.set('partners/'+id,{members:[U.uid,uid].sort(),status:'pending',from:U.uid,at:fb.now()});sendNotif(uid,'partner_'+U.uid,{kind:'partner',text:''});toast('Partner request sent. They need to accept.');}
  catch(e){
    // They may have asked you at the same moment: accept theirs.
    try{const d=await fb.get('partners/'+id);if(d&&d.status==='pending'&&d.from===uid){await acceptPartner(Object.assign({id:id},d));return;}if(d&&d.status==='active'){toast('You’re already linked.');return;}}catch(e2){}
    toast('Couldn’t send the request. They may already have one from you.');}
}
async function acceptPartner(r){
  try{await fb.update('partners/'+r.id,{status:'active',at:fb.now()});sendNotif(r.from,'partnered_'+U.uid,{kind:'partnered',text:''});toast('You’re linked 💑 Open your couple view from Kin.');}catch(e){toast('Couldn’t accept. Try again.');}
}

// ---------------- render ----------------
function captureInputs(root){const st={};root.querySelectorAll('input[id],textarea[id],select[id]').forEach(el=>{if(el.type==='checkbox')st[el.id]={c:el.checked};else st[el.id]={v:el.value};});const a=document.activeElement;return {st, focus:a&&root.contains(a)?a.id:null, sel:a&&a.selectionStart!=null?[a.selectionStart,a.selectionEnd]:null};}
function restoreInputs(root,snap){Object.keys(snap.st).forEach(id=>{const el=root.querySelector('#'+CSS.escape(id));if(!el)return;if('c' in snap.st[id])el.checked=snap.st[id].c;else if(id!=='search')el.value=snap.st[id].v;});if(snap.focus){const el=root.querySelector('#'+CSS.escape(snap.focus));if(el){el.focus();if(snap.sel&&el.setSelectionRange)try{el.setSelectionRange(snap.sel[0],snap.sel[1]);}catch(e){}}}}
function hideSplash(){const sp=document.getElementById('splash');if(!sp||sp.dataset.out)return;sp.dataset.out='1';try{ls.set('kinn-opens',String((+(ls.get('kinn-opens')||0))+1));}catch(e){}const wait=Math.max(0,1400-performance.now());setTimeout(()=>{sp.classList.add('out');setTimeout(()=>sp.remove(),450);},wait);}
// Back button / swipe-back: close the open layer instead of dropping out of the app; press back twice to leave.
let backOn=false, backArmed=false, backT=null;
function armBack(){try{history.pushState({k:'kinn'},'');}catch(e){}}
function onPopBack(){
  if(deleting) return;
  if(view.confirm||view.sheet||view.fmenu||view.hmenu){view.confirm=null;view.sheet=null;view.fmenu=false;view.hmenu=false;try{renderLayer();}catch(e){}render();armBack();return;}
  if(storyState){try{closeStories();}catch(e){}armBack();return;}
  if(typeof wm!=='undefined'&&wm){try{closeWatermark();}catch(e){}armBack();return;}
  if(typeof run!=='undefined'&&run){try{
      if(run.status==='live'||run.status==='paused'){toast('Tap Finish to end your activity.');}
      else if(run.status==='detail'){run.detail=null;run.status='history';mountRun();}
      else if(run.status==='history'){run.status='pre';mountRun();}
      else{closeRun();}
    }catch(e){}armBack();return;}
  if(view.hudchat){try{closeHudChat();}catch(e){}armBack();return;}
  if(typeof hud!=='undefined'&&hud&&hud.open){try{closeHuddles();}catch(e){}armBack();return;}
  if(view.chat){try{closeChat();}catch(e){}armBack();return;}
  if(view.tab&&view.tab!=='home'){view.tab='home';view.confirm=null;try{normTab();onTabEnter();}catch(e){}render();window.scrollTo(0,0);armBack();return;}
  if(backArmed){backArmed=false;backOn=false;window.removeEventListener('popstate',onPopBack);history.back();return;}
  backArmed=true;armBack();toast('Press back again to leave KinnFit');clearTimeout(backT);backT=setTimeout(()=>{backArmed=false;},2000);
}
function enableBackGuard(){if(backOn)return;backOn=true;armBack();window.addEventListener('popstate',onPopBack);}
function render(){
  applyTheme(); normTab();
  const app=$('#app'), snap=captureInputs(app), tabs=$('#tabs');
  if(view.screen==='app'){
    if(S.profile) enableBackGuard();
    app.innerHTML=!S.profile?header('Welcome!','Set up your profile to get your daily targets.')+`<button class="cta" data-act="sheet" data-sheet="onboardagain">Set up my profile ${ICON.arrow}</button>`:view.tab==='home'?vHome():view.tab==='track'?((view.trackSeg||'today')==='food'?vFood():view.trackSeg==='gym'?vGym():view.trackSeg==='progress'?vProgress():vToday()):view.tab==='people'?vClub():view.tab==='friends'?vFriends():view.tab==='chats'?header('Chats')+vChats():view.tab==='admin'?vAdmin():view.tab==='alerts'?vAlerts():view.tab==='couple'?vCouple():vMe();
    tabs.parentElement.hidden=false;
    tabs.innerHTML=tabBtn('home','Kin')+tabBtn('people','Club',social.reqIn.length)+`<button class="fabwrap" data-act="quick" aria-label="Log food, a workout, an activity or weight"><span class="fab" aria-hidden="true">+</span><span class="tl">Log</span></button>`+tabBtn('track','Track')+tabBtn('chats','Chats',unreadCount());
  } else {
    tabs.parentElement.hidden=true;
    app.innerHTML=view.screen==='auth'?(!ls.get('kinn-welcomed')?vWelcome():vAuth()):view.screen==='verify'?vVerify():view.screen==='setup'?vSetup():view.screen==='error'?`<div class="authwrap"><h1>Couldn’t load KinnFit</h1><p class="sub">${esc(view.authMsg)}</p><button class="cta" data-act="reload">Try again ${ICON.arrow}</button><button class="linkbtn" data-act="signout">Log out</button></div>`:skelHome();
  }
  if(view.screen!=='loading') hideSplash();
  restoreInputs(app,snap);
  bindAppForms();
  try{app.dataset.tab=view.screen==='app'?(view.tab==='people'?('club-'+(view.clubSeg==='crew'?'crew':'clubs')):view.tab):'';}catch(e){}
  try{syncClubMap();}catch(e){}
  if(view.screen==='app') setTimeout(watchSeen,60);
}
function tabBtn(id,label,badge){const ic={home:ICON.kin,people:ICON.find,track:ICON.track,chats:ICON.chats,alerts:ICON.alerts}[id]||ICON[id];return `<button class="tab" data-act="tab" data-tab="${id}" aria-label="${label}${badge?', '+badge+' new':''}" ${view.tab===id?'aria-current="page"':''}>${ic}<span class="tl">${label}</span>${badge?`<span class="badge">${badge>9?'9+':badge}</span>`:''}</button>`;}

// ---------------- forms ----------------
function bindAppForms(){
  const si=$('#search'); if(si){si.addEventListener('input',e=>{view.search=e.target.value;render();});}
  const fdi=$('#fdinput'); if(fdi){fdi.addEventListener('change',e=>{const v=e.target.value;if(v){view.foodDate=(v===today())?null:v;view.foodAdding=null;render();}});}
  const fsi=$('#frsearch'); if(fsi){fsi.addEventListener('input',e=>{view.frSearch=e.target.value;render();});}
  const gwi=$('#gw'); if(gwi){gwi.addEventListener('input',e=>{const v=parseFloat(e.target.value);view.gW=isNaN(v)?0:Math.max(0,v);});}
  const gri=$('#gr'); if(gri){gri.addEventListener('input',e=>{const v=parseInt(e.target.value,10);view.gR=isNaN(v)?1:Math.max(1,v);});}
  const wf=$('#wform'); if(wf){wf.addEventListener('submit',e=>{e.preventDefault();const v=num($('#wt').value);if(!(v>=30&&v<=300)){toast('Enter your weight in kg between 30 and 300, for example 72.4.');return;}S.weights[today()]=r1(v);S.profile.weight=r1(v);dayWrite(today(),{weight:r1(v)});saveUser({profile:{weight:r1(v)}});$('#wt').value='';render();toast('Saved '+r1(v)+' kg for today.');});}
  // A new mistake replaces the old error message as soon as you start typing again.
  document.querySelectorAll('#f-signin input,#f-signup input,#f-forgot input').forEach(el=>el.addEventListener('input',()=>{if(view.authMsg){view.authMsg='';const m=document.querySelector('.authwrap .formmsg');if(m)m.remove();}}));
  const au=$('#f-adduser'); if(au){const ai=$('#addname'); if(ai)ai.addEventListener('input',e=>{view.addName=e.target.value;}); au.addEventListener('submit',e=>{e.preventDefault();addByUsername($('#addname').value);});}
  const fs=$('#f-signin'); if(fs){fs.addEventListener('submit',async e=>{e.preventDefault();const b=fs.querySelector('button');b.disabled=true;view.authMsg='';try{await fb.signIn($('#si-email').value.trim(),$('#si-pw').value);}catch(err){view.authMsg=authError(err);view.authOk=false;render();}b.disabled=false;});}
  const fu=$('#f-signup'); if(fu){fu.addEventListener('submit',async e=>{e.preventDefault();
    const name=$('#su-name').value.trim(), email=$('#su-email').value.trim(), pw=$('#su-pw').value;
    if(pw.length<8){view.authMsg='Use at least 8 characters for your password.';render();return;}
    const dob=$('#su-dob').value;
    if(!dob||!validDay(dob)){view.authMsg='Enter your date of birth.';render();return;}
    if(ageOn(dob)<18){view.authMsg='Sorry, KinnFit is only for people aged 18 and over. You can join once you turn 18.';view.authOk=false;render();return;}
    if(ageOn(dob)>100){view.authMsg='Check your date of birth.';render();return;}
    if(!$('#su-terms').checked){view.authMsg='Please agree to the terms to continue.';render();return;}
    if(badName(name)){view.authMsg='Please use your own first name.';render();return;}
    ls.set('kinn-dob',dob);
    const b=fu.querySelector('button');b.disabled=true;view.authMsg='';
    let inv=null; try{inv=sessionStorage.getItem('kinn-add')||ls.get('kinn-add');}catch(e){}
    try{const u=await fb.signUp(email,pw,name);const doc={termsVersion:TERMS_VERSION,termsAcceptedAt:fb.now(),adult:true,dob:dob,createdAt:fb.now()};if(inv)doc.inviteCode=String(inv).slice(0,12);await fb.set(`users/${u.uid}`,doc,true);}
    catch(err){view.authMsg=authError(err);view.authOk=false;render();}b.disabled=false;});}
  const ff=$('#f-forgot'); if(ff){ff.addEventListener('submit',async e=>{e.preventDefault();try{await fb.resetPw($('#fp-email').value.trim());view.authMsg='If that email has an account, a reset link is on its way. Check Spam too.';view.authOk=true;}catch(err){view.authMsg=authError(err);view.authOk=false;}render();});}
}
function bindLayerForms(){
  if(view.sheet&&view.sheet.type==='avcrop'){ initCrop(); }
  const tsi=$('#tplsearch'); if(tsi){tsi.addEventListener('input',e=>{if(!view.sheet)return;view.sheet.q=e.target.value;const pos=e.target.selectionStart;renderLayer();const n=$('#tplsearch');if(n){n.focus();try{n.setSelectionRange(pos,pos);}catch(_){}}});}
  const cf=$('#cform'); if(cf){cf.addEventListener('submit',e=>{e.preventDefault();const k=num($('#ck').value);if(!(k>0&&k<5000)){toast('Enter calories as a number, for example 250.');return;}
    const ed=view.sheet&&view.sheet.edit?S.custom.find(x=>x.id===view.sheet.edit):null;
    const f={id:'c'+Date.now(),name:$('#cn').value.trim().slice(0,60),serving:$('#cs').value.trim().slice(0,30),kcal:k,p:num($('#cp').value)||0,c:num($('#cc').value)||0,f:num($('#cf').value)||0};
    if(!f.name||!f.serving){toast('Add a name and what one portion is.');return;}
    S.custom.push(f);
    // Editing keeps your old logs as they were and hides the old version from search.
    if(ed){const hid=Object.assign({},ed,{hidden:true});S.custom=S.custom.map(x=>x===ed?hid:x);saveUser({custom:fb.arrDel(ed)}).then(()=>saveUser({custom:fb.arrAdd(hid,f)}));view.sheet=null;renderLayer();render();toast('Updated '+f.name+'.');return;}
    saveUser({custom:fb.arrAdd(f)});
    view.sheet={type:'pick',food:f.id,qty:1,slot:view.foodSlot};renderLayer();});}
  const es=$('#exsearch'); if(es){es.addEventListener('input',e=>{view.sheet.q=e.target.value;const pos=e.target.selectionStart;renderLayer();const n=$('#exsearch');n.focus();n.setSelectionRange(pos,pos);});}
  const xf=$('#exform'); if(xf){xf.addEventListener('submit',e=>{e.preventDefault();const name=$('#exn').value.trim().slice(0,40);if(!name)return;const kind=$('#exk').value;
    const ex={id:'x'+Date.now(),name:name,group:$('#exg').value,kind:kind,lo:8,hi:12,inc:kind==='db'?2:kind==='bb'||kind==='mc'?2.5:2.5,unit:'reps'};
    S.customEx=(S.customEx||[]).concat([ex]);S.gym=(S.gym||DEFAULT_GYM.slice()).filter(x=>x!==ex.id).concat([ex.id]);saveUser({customEx:fb.arrAdd(ex),gym:S.gym});
    view.sheet=null;view.exOpen=ex.id;view.gW=null;view.gR=null;view.tab='gym';renderLayer();render();toast(name+' added to your list.');});}
  const sf=$('#shoutform'); if(sf){sf.addEventListener('submit',e=>{e.preventDefault();const sh=view.sheet;if(!sh||sh.type!=='shout')return;const t=($('#shouttext').value||sh.text||'').trim().slice(0,100);if(!t){toast('Pick a message or write one.');return;}
    const uid=sh.uid, lk='kinn-shouts-'+uid+'-'+today(), n=+(ls.get(lk)||0);
    if(n>=3){toast('You’ve sent 3 shout-outs to them today. Save some for tomorrow!');return;}
    once('shout'+uid,async()=>{ls.set(lk,String(n+1));if(sh.bday)ls.set('kinn-wish-'+uid+'-'+today(),'1');view.sheet=null;renderLayer();
      await sendNotif(uid,'shout_'+Date.now()+'_'+U.uid,{kind:'shoutout',text:t});bumpC('shout');toast(/🎂/.test(t)?'Birthday wish sent 🎂':'Shout-out sent 👏');render();});});}
  const wf=$('#winform'); if(wf){wf.addEventListener('submit',async e=>{e.preventDefault();readWinForm();const s=view.sheet,t=s.wtype||'',err=$('#winerr');
    const hasPhoto=typeof s.photo==='string'&&s.photo.slice(0,11)==='data:image/', note=(s.note||'').trim().slice(0,80), ach=s.showAch&&t;
    if(!hasPhoto&&!ach){ err.textContent='Add a photo, or add an achievement.'; return; }
    if(busy.has('win'))return; busy.add('win'); setTimeout(()=>busy.delete('win'),1500);
    // ---- editing an existing achievement ----
    if(s.editId){
      const w=(S.wins||[]).find(x=>x.id===s.editId);
      if(!w){err.textContent='That achievement was deleted.';busy.delete('win');return;}
      if(ach){
        if(['run','swim','cycle','walk'].includes(t)){const d=parseFloat(String(s.dist||'').replace(',','.'));if(!(d>0&&d<(t==='swim'?20000:500))){err.textContent='Enter the distance, like '+(t==='swim'?'1000 m.':'5 km.');busy.delete('win');return;}const sec=parseTime(s.time);if(s.time&&!sec){err.textContent='Enter the time like 27:30.';busy.delete('win');return;}w.dist=d;w.sec=sec||0;delete w.kg;delete w.reps;delete w.title;}
        else if(t==='gym'){const kg=num(s.kg),rp=parseInt(s.reps,10);if(!(kg>=0&&kg<600)||!(rp>0&&rp<=50)){err.textContent='Enter the weight (0 for bodyweight) and reps between 1 and 50.';busy.delete('win');return;}w.ex=s.ex||w.ex||(myGym()[0]||EXERCISES[0]).id;w.kg=kg;w.reps=rp;delete w.dist;delete w.sec;delete w.title;}
        else {const ti=(s.title||'').trim().slice(0,80);if(!ti){err.textContent='Say what you did.';busy.delete('win');return;}w.title=ti;delete w.dist;delete w.sec;delete w.kg;delete w.reps;}
        w.type=t;
      }
      w.note=note;
      saveUser({wins:S.wins});
      // Update the posted event (keeps reactions/comments), or create one if it wasn't posted before.
      const sm=winSummary(w),wd={};Object.keys(w).forEach(k=>{if(w[k]!==undefined&&w[k]!==null&&w[k]!==''&&k!=='id'&&k!=='date')wd[k]=w[k];});if(t==='gym'){const ex=exOf(w.ex);if(ex)wd.exName=ex.name;}
      const text=(sm.text+(w.note?' · '+w.note:'')).slice(0,116)+(ach?' '+winEmoji(t):'');
      const ev=(social.myEv||{})['win-'+w.id];
      const upd={win:wd,text:text}; upd.photo=hasPhoto?s.photo:fb.delField();
      if(ev){fb.update(`public/${U.uid}/events/win-${w.id}`,upd).catch(()=>{});}
      else if(s.post!==false){const evd={kind:'win',text:text,at:fb.now(),win:wd};if(hasPhoto)evd.photo=s.photo;fb.set(`public/${U.uid}/events/win-${w.id}`,evd,true).catch(()=>{});}
      busy.delete('win');view.sheet=null;renderLayer();render();toast('Achievement updated.');setTimeout(()=>{loadFeed(true);loadMyEvents(true);},600);
      return;
    }
    if(ach){
      const w={id:'w'+Date.now(),type:t,date:today(),note:note};
      if(['run','swim','cycle','walk'].includes(t)){const d=parseFloat(String(s.dist||'').replace(',','.'));if(!(d>0&&d<(t==='swim'?20000:500))){err.textContent='Enter the distance, like '+(t==='swim'?'1000 m.':'5 km.');busy.delete('win');return;}
        const sec=parseTime(s.time);if(s.time&&!sec){err.textContent='Enter the time like 27:30.';busy.delete('win');return;}w.dist=d;w.sec=sec||0;}
      else if(t==='gym'){const kg=num(s.kg),rp=parseInt(s.reps,10);if(!(kg>=0&&kg<600)||!(rp>0&&rp<=50)){err.textContent='Enter the weight (0 for bodyweight) and reps between 1 and 50.';busy.delete('win');return;}w.ex=s.ex||(myGym()[0]||EXERCISES[0]).id;w.kg=kg;w.reps=rp;}
      else {const ti=(s.title||'').trim().slice(0,80);if(!ti){err.textContent='Say what you did.';busy.delete('win');return;}w.title=ti;}
      S.wins=(S.wins||[]).concat([w]);saveUser({wins:fb.arrAdd(w)});
      if(w.sec&&['run','swim','cycle','walk'].includes(t)){const mn=Math.max(1,Math.round(w.sec/60));addAct(today(),{run:'Run',swim:'Swim',cycle:'Cycle',walk:'Walk'}[t],mn,'win-'+w.id);countArea(mn);}
      if(s.post!==false){const sm=winSummary(w),wd={};Object.keys(w).forEach(k=>{if(w[k]!==undefined&&w[k]!==null&&w[k]!==''&&k!=='id'&&k!=='date')wd[k]=w[k];});if(t==='gym'){const ex=exOf(w.ex);if(ex)wd.exName=ex.name;}const evd={kind:'win',text:(sm.text+(w.note?' · '+w.note:'')).slice(0,116)+' '+winEmoji(t),at:fb.now(),win:wd};if(hasPhoto)evd.photo=s.photo;fb.set(`public/${U.uid}/events/win-${w.id}`,evd,true).catch(()=>{});feedAt=0;}
      confetti();view.sheet={type:'winshare',id:w.id};renderLayer();render();setTimeout(()=>{loadFeed(true);loadMyEvents(true);},800);
    } else {
      // photo-only story (optional caption)
      const id='p'+Date.now();
      if(s.post!==false){const evd={kind:'win',text:(note||'Shared a moment 📸').slice(0,116),at:fb.now(),photo:s.photo};fb.set(`public/${U.uid}/events/win-${id}`,evd,true).catch(()=>{});feedAt=0;}
      view.sheet=null;renderLayer();render();toast('Posted to your story 🎉');setTimeout(()=>{loadFeed(true);loadMyEvents(true);},700);
    }});}
  // Auto-insert the colon as you type the time: 2730 -> 27:30, 13045 -> 1:30:45.
  const wtm=$('#wtime'); if(wtm&&!wtm.dataset.fmt){wtm.dataset.fmt='1';wtm.addEventListener('input',()=>{let d=wtm.value.replace(/\D/g,'').slice(0,6);let out=d;if(d.length>4)out=d.slice(0,d.length-4)+':'+d.slice(-4,-2)+':'+d.slice(-2);else if(d.length>2)out=d.slice(0,d.length-2)+':'+d.slice(-2);wtm.value=out;});}
  const tf=$('#tplform'); if(tf){tf.addEventListener('submit',e=>{e.preventDefault();const name=$('#tplname').value.trim().slice(0,30),ex=[...tf.querySelectorAll('input[name=tx]:checked')].map(x=>x.value);
    if(!name){$('#tplerr').textContent='Give it a name, like Push day.';return;} if(!ex.length){$('#tplerr').textContent='Pick at least one exercise.';return;}
    S.templates=(S.templates||[]).filter(t=>t.name.toLowerCase()!==name.toLowerCase()).concat([{id:'t'+Date.now(),name:name,ex:ex}]).slice(-12);saveUser({templates:S.templates});
    if(view.workout){view.workout.name=name;ls.set(workoutKey(),JSON.stringify(view.workout));}
    view.sheet=null;renderLayer();render();toast('Saved “'+name+'”. Start it from Workouts next time.');});}
  const pl=$('#planform'); if(pl){pl.addEventListener('submit',e=>{e.preventDefault();once('planpost',async()=>{const title=$('#pltitle').value.trim().slice(0,40),place=$('#plplace').value.trim().slice(0,60),when=new Date($('#plwhen').value),err=$('#plerr');
    if(!title||isNaN(when)){err.textContent='Add what and when.';return;} if(when.getTime()<Date.now()-3600e3){err.textContent='Pick a time that hasn’t passed yet.';return;}
    const id=view.chat,pid=rid(),mid=rid(),txt='📅 New plan: '+title+' · '+planTime(when.getTime())+(place?' · '+place:'')+'. Tap “I’m in” at the top.';
    const btn=pl.querySelector('button[type=submit]');if(btn)btn.disabled=true;
    try{await fb.batch([{op:'set',path:`chats/${id}/plans/${pid}`,data:{by:U.uid,title:title,place:place,when:when,going:[U.uid],at:fb.now(),msg:mid}},{op:'set',path:`chats/${id}/messages/${mid}`,data:{from:U.uid,text:txt.slice(0,1000),at:fb.now()}},{op:'update',path:`chats/${id}`,data:{lastText:txt.slice(0,90),lastAt:fb.now(),lastBy:U.uid}}]);
      if(!S.flags.plan){S.flags.plan=true;saveUser({flags:{plan:true}});} bumpStat('plans'); bumpC('plan'); view.sheet=null; renderLayer(); toast('Plan posted.'); refreshAllPlans(true);}
    catch(er){if(btn)btn.disabled=false;err.textContent='Couldn’t post the plan. Check your connection.';}});});}
  const gf2=$('#goalform'); if(gf2){gf2.addEventListener('submit',async e=>{e.preventDefault();const n=parseInt($('#ggoal').value,10);if(!(n>=30&&n<=20000)){toast('Pick a goal between 30 and 20,000 minutes.');return;}
    try{await fb.update('chats/'+view.sheet.id,{goal:n});toast('Group goal set: '+fmt(n)+' minutes in 7 days.');view.sheet=null;renderLayer();setTimeout(renderPlans,300);}catch(er){toast('Only admins can set the goal.');}});}
  const pf=$('#pform'); if(pf){pf.addEventListener('submit',e=>{e.preventDefault();
    const dob=$('#pdob').value; const p={name:$('#pn').value.trim().slice(0,40),dob:dob,age:dob&&validDay(dob)?ageOn(dob):NaN,sex:$('#ps').value,height:num($('#ph').value),weight:num($('#pw').value),activity:parseInt($('#pact').value,10),goal:$('#pg').value,targetWeight:num($('#ptw').value)||null,pace:(S.profile&&S.profile.goal===$('#pg').value&&S.profile.pace)||null};
    const err=!p.name?'Enter your first name.':!dob||!validDay(dob)?'Enter your date of birth.':!(p.age>=18)?'KinnFit is for people aged 18 and over.':!(p.age<=100)?'Check your date of birth.':!(p.height>=120&&p.height<=230)?'Enter your height in centimetres, for example 175.':!(p.weight>=30&&p.weight<=300)?'Enter your weight in kilograms, for example 72.4.':(p.targetWeight&&!(p.targetWeight>=30&&p.targetWeight<=300))?'Enter a target weight in kilograms, or leave it empty.':(p.goal==='lose'&&bmiOf(p.weight,p.height)<18.5)?'Your weight is already at the low end of healthy for your height, so Lose fat isn’t available. Choose Stay where I am or Build muscle.':(p.targetWeight&&p.goal==='lose'&&p.targetWeight<minHealthyKg(p.height))?'That target would be underweight for your height. The lowest healthy target is '+minHealthyKg(p.height)+' kg.':(p.targetWeight&&p.goal==='lose'&&p.targetWeight>=p.weight)?'To lose fat, your target should be below your current weight.':badName(p.name)?'Please use your own first name.':(p.targetWeight&&p.goal==='gain'&&p.targetWeight<=p.weight)?'To build muscle, your target should be above your current weight.':'';
    if(err){$('#perr').textContent=err;return;}
    const first=!S.profile; S.profile=p; if(first){S.challenge=S.challenge||{start:today(),v:2};postEvent('joined','joined','joined '+APP+' 👋');} S.weights[today()]=r1(p.weight); view.sheet=null; saveUser({profile:p,challenge:S.challenge||null}); dayWrite(today(),{weight:r1(p.weight)}); ls.del('kinn-dob'); lastPub=''; publish(); renderLayer(); render(); const ask=first&&pushOK()&&!pushNeedsInstall()&&!pushOn()&&Notification.permission==='default'; if(ask) setTimeout(()=>{if(!view.sheet){view.sheet={type:'pushask'};renderLayer();}},500); else toast(first?'You’re all set. Log your first meal or workout.':'Profile saved.');});}
  const bgf=$('#bgform'); if(bgf){bgf.addEventListener('submit',e=>{e.preventDefault();saveBgoal();});}
  const fbf=$('#fbform'); if(fbf){fbf.addEventListener('submit',async e=>{e.preventDefault();const t=$('#fbtext').value.trim();if(!t)return;
    const fk='kinn-fb-'+today(),fn=+(ls.get(fk)||0);if(fn>=5){toast('Thanks! You’ve sent 5 today. Send more tomorrow.');return;}
    const b=fbf.querySelector('button');if(b.disabled)return;b.disabled=true;ls.set(fk,String(fn+1));
    try{await fb.add('feedback',{by:U.uid,email:$('#fbcontact').checked?U.email:'',type:view.sheet.kind||'Something else',text:t.slice(0,2000),version:VERSION,screen:view.tab,online:navigator.onLine,ua:navigator.userAgent.slice(0,200),at:fb.now()});
      bumpC('feedback');view.sheet=null;renderLayer();toast('Thanks! Your feedback reached the KinnFit team.');}
    catch(err){b.disabled=false;toast('Couldn’t send. Check your connection and try again.');}});}
  const df=$('#delform'); if(df){df.addEventListener('submit',e=>{e.preventDefault();df.querySelector('button').disabled=true;deleteAccount($('#delpw').value).finally(()=>{const b=df.querySelector('button');if(b)b.disabled=false;});});}
  const gf=$('#gform'); if(gf){gf.addEventListener('submit',async e=>{e.preventDefault();
    const name=$('#gname').value.trim().slice(0,40), ids=[...gf.querySelectorAll('input[name=gm]:checked')].map(x=>x.value).slice(0,29);
    if(!name){$('#gerr').textContent='Give the group a name.';return;} if(!ids.length){$('#gerr').textContent='Pick at least one friend.';return;}
    const names={}; names[U.uid]=myName(); ids.forEach(id=>names[id]=((social.pubs[id]||{}).name||'Friend').slice(0,40));
    const btn=gf.querySelector('button[type=submit]'); if(btn.disabled) return; btn.disabled=true; $('#gerr').textContent='Creating…';
    try{const id=rid(); view.chatPendingCreate=true; const nm={}; nm[U.uid]=myName(); await fb.set('chats/'+id,{type:'group',name:name,members:[U.uid],names:nm,admins:[U.uid],createdBy:U.uid,lastText:'',lastAt:fb.now(),lastBy:'',at:fb.now()});
      for(const f of ids){try{await fb.update('chats/'+id,{members:fb.arrAdd(f)});}catch(e){}}
      view.chatPendingCreate=false; view.sheet=null; renderLayer(); openChat(id);}
    catch(err){view.chatPendingCreate=false;btn.disabled=false;$('#gerr').textContent='Couldn’t create the group. Check your connection.';}});}
  const rf=$('#renameform'); if(rf){rf.addEventListener('submit',async e=>{e.preventDefault();const n=$('#rname').value.trim().slice(0,40);if(!n)return;try{await fb.update('chats/'+view.sheet.id,{name:n});toast('Group renamed.');}catch(err){toast('Only admins can rename the group.');}});}
  const ga=$('#gaddform'); if(ga){ga.addEventListener('submit',async e=>{e.preventDefault();const c=social.chats.find(x=>x.id===view.sheet.id);const ids=[...ga.querySelectorAll('input[name=gm]:checked')].map(x=>x.value);if(!ids.length||!c)return;
    const room=30-c.members.length; if(ids.length>room){$('#gaerr').textContent='Only '+room+' more '+(room===1?'person':'people')+' can join (30 max). Untick '+(ids.length-room)+'.';return;}
    const btn=ga.querySelector('button[type=submit]'); if(btn.disabled) return; btn.disabled=true; let ok=0;
    for(const f of ids){try{await fb.update('chats/'+c.id,{members:fb.arrAdd(f)});ok++;}catch(err){}}
    toast(ok===ids.length?'Added '+ok+' to the group.':'Added '+ok+' of '+ids.length+'. You can only add your own friends.');view.sheet=null;renderLayer();});}
  const nf=$('#nickform'); if(nf){nf.addEventListener('submit',async e=>{e.preventDefault();const v=$('#nick').value.trim().slice(0,20);if(v&&badName(v)){toast('Pick a different nickname.');return;}const d={};d['nicks.'+U.uid]=v?v:fb.delField();try{await fb.update('chats/'+view.sheet.id,d);toast(v?'Nickname saved.':'Nickname removed.');}catch(err){toast('Couldn’t save the nickname.');}});}
  const hinv=$('#hinvform'); if(hinv){hinv.addEventListener('submit',async e=>{e.preventDefault();const h=hud.rows.find(x=>x.id===view.sheet.id);if(!h)return;
    const ids=[...hinv.querySelectorAll('input[name=gm]:checked')].map(x=>x.value); if(!ids.length){$('#hinverr').textContent='Pick at least one friend.';return;}
    const btn=hinv.querySelector('button[type=submit]'); if(btn.disabled) return; btn.disabled=true;
    for(const f of ids){try{await sendNotif(f,'hinv_'+h.id,{kind:'hudinvite',text:String(h.title||'').slice(0,80),ref:'hud:'+h.id});}catch(err){}}
    view.sheet=null;renderLayer();toast('Invited '+ids.length+' '+(ids.length===1?'friend':'friends')+'.');});}
  const rp=$('#repform'); if(rp){rp.addEventListener('submit',async e=>{e.preventDefault();const s=view.sheet;if(!s.reason){toast('Pick a reason first.');return;}
    const rb=rp.querySelector('button[type=submit]');if(rb.disabled)return;rb.disabled=true;
    try{await fb.add('reports',{by:U.uid,chat:s.chat,msg:s.msg,about:s.about,text:s.text.slice(0,1000),reason:s.reason,note:$('#repnote').value.trim().slice(0,1000),at:fb.now()});view.sheet=null;renderLayer();toast('Report sent. Thanks for keeping KinnFit safe.');}
    catch(err){toast('Couldn’t send the report. Try again.');}});}
}

// ---------------- clicks ----------------
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]'); if(!b) return;
  const a=b.dataset.act;
  if(a==='closesheet'){ if(b.classList.contains('sheet-back')&&e.target!==b) return; if(view.sheet&&view.sheet.type==='timer')stopTmr(); view.sheet=null; view.confirm=null; view.fmenu=false; view.hmenu=false; renderLayer(); return; }
  if(a==='authmode'){view.authMode=b.dataset.mode;view.authMsg='';view.authOk=false;render();return;}
  if(a==='verified'){b.disabled=true;await checkVerified(false);return;}
  if(a==='resend'){try{await fb.resendVerify();view.authMsg='Sent again. It can take a minute to arrive. Check Spam too.';view.authOk=true;}catch(err){view.authMsg=authError(err);view.authOk=false;}render();return;}
  if(a==='signout'){await signOut();return;}
  if(a==='reload'){location.reload();return;}
  if(a==='tab'){view.tab=b.dataset.tab;view.confirm=null;view.clubDistOpen=false;normTab();onTabEnter();render();window.scrollTo(0,0);return;}
  if(a==='clubseg'){view.clubSeg=b.dataset.v;view.clubDistOpen=false;if(view.clubSeg!=='crew'){if(!hud.center)hud.center=hudDefaultCenter();hud.when='all';loadHuddles(Date.now()-(hud.loadedAt||0)>10000);}render();return;}
  if(a==='clubdist'){view.clubDistOpen=!view.clubDistOpen;render();return;}
  if(a==='clubsetdist'){hud.max=Math.max(1,+b.dataset.v||10);hud.min=0;view.clubDistOpen=false;ls.set('kinn-hrange','0,'+hud.max);render();return;}
  if(a==='clubtype'){view.clubType=b.dataset.v;render();return;}
  if(a==='trackseg'){if(b.dataset.seg!=='food')view.foodDate=null;view.trackSeg=b.dataset.seg;render();window.scrollTo(0,0);return;}
  if(a==='dlreport'){downloadReport();return;}
  if(a==='quick'){view.sheet={type:'quick'};renderLayer();return;}
  if(a==='quickgo'){const q=b.dataset.q;view.sheet=null;renderLayer();
    if(q==='food'){view.tab='food';render();window.scrollTo(0,0);setTimeout(()=>{const s=$('#search');if(s)s.focus();},30);}
    else if(q==='gym'){view.tab='gym';render();window.scrollTo(0,0);}
    else if(q==='win'){openStoryCompose();}
    else if(q==='activity'){view.sheet={type:'activity',kind:'Walk',min:30};renderLayer();}
    else {view.tab='progress';normTab();render();setTimeout(()=>{const w=$('#wt');if(w){w.scrollIntoView({block:'center'});w.focus();}},30);}
    return;}
  if(a==='exgroup'){view.sheet.group=b.dataset.v;renderLayer();return;}
  if(a==='pin'){const id=b.dataset.ex;S.gym=(S.gym||DEFAULT_GYM.slice()).filter(x=>x!==id).concat([id]);saveUser({gym:S.gym});view.exOpen=id;view.gW=null;view.gR=null;view.sheet=null;renderLayer();view.tab='gym';render();
    setTimeout(()=>{const el=document.querySelector('[data-act="exopen"][data-ex="'+CSS.escape(id)+'"]');if(el)el.scrollIntoView({block:'center'});},50);toast(exOf(id).name+' added to your list.');return;}
  if(a==='unpin'){const id=b.dataset.ex;S.gym=(S.gym||DEFAULT_GYM.slice()).filter(x=>x!==id);saveUser({gym:S.gym});view.exOpen=null;render();toast('Removed from your list. Your history is kept.');return;}
  if(a==='slot'){view.foodSlot=b.dataset.slot;render();return;}
  if(a==='foodadd'){view.foodAdding=b.dataset.slot;view.foodSlot=b.dataset.slot;view.search='';render();setTimeout(()=>{const s=$('#search');if(s)s.focus();},30);return;}
  if(a==='foodadddone'){view.foodAdding=null;view.search='';render();return;}
  if(a==='pick'){view.sheet={type:'pick',food:b.dataset.food,qty:1,slot:view.foodSlot};renderLayer();return;}
  if(a==='pslot'){view.sheet.slot=b.dataset.slot;renderLayer();return;}
  if(a==='qty'){view.sheet.qty=Math.max(0.5,r1(view.sheet.qty+parseFloat(b.dataset.d)));renderLayer();return;}
  if(a==='addfood'){const s=view.sheet;if(!s||s.type!=='pick')return;const k=today(),e={id:k+'-'+Date.now(),slot:s.slot,food:s.food,qty:s.qty};const f=foodOf(s.food);
    view.sheet=null;view.search='';view.foodSlot=s.slot;addFoodEntry(k,e);renderLayer();render();toastAction('Added '+f.name.toLowerCase()+' to '+s.slot.toLowerCase()+': '+fmt(f.kcal*s.qty)+' kcal.','Undo',()=>{rmFoodEntry(k,e);render();toast('Removed.');});return;}
  if(a==='rmfood'){const k=today(),e=(S.food[k]||[]).find(x=>x.id===b.dataset.id);if(!e)return;rmFoodEntry(k,e);render();const f=foodOf(e.food);toastAction('Removed '+(f?f.name.toLowerCase():'it')+'.','Undo',()=>{addFoodEntry(k,e);render();toast('Put back.');});return;}
  if(a==='rmact'){const a2=S.acts.find(x=>x.date===today()&&(x.id||'')===b.dataset.id&&x.kind===b.dataset.kind&&String(x.min)===b.dataset.min);if(!a2)return;rmAct(a2);render();toastAction('Removed '+a2.kind.toLowerCase()+' · '+a2.min+' min.','Undo',()=>{addAct(a2.date,a2.kind,a2.min,a2.id);render();});return;}
  if(a==='rmset'){const s2=S.sessions.find(x=>x.date===today());if(!s2)return;const x=s2.sets[+b.dataset.i];if(!x)return;rmSet(today(),x);render();toastAction('Set removed.','Undo',()=>{addSet(today(),x);render();});return;}
  if(a==='editdish'){const f=S.custom.find(x=>x.id===b.dataset.id);if(!f)return;view.sheet={type:'custom',edit:f.id,pre:f};renderLayer();return;}
  if(a==='deldish'){const f=S.custom.find(x=>x.id===b.dataset.id);if(!f)return;const hid=Object.assign({},f,{hidden:true});S.custom=S.custom.map(x=>x===f?hid:x);saveUser({custom:fb.arrDel(f)}).then(()=>saveUser({custom:fb.arrAdd(hid)}));render();toast('Removed '+f.name+' from search. Past logs keep it.');return;}
  if(a==='nonudge'){S.noNudge=S.noNudge!==true;saveUser({noNudge:S.noNudge});lastPub='';publish();render();toast(S.noNudge?'Friends won’t see nudge buttons for you.':'Friends can nudge you again.');return;}
  if(a==='unblock'){const id=b.dataset.uid;S.blocked=(S.blocked||[]).filter(x=>x!==id);saveUser({blocked:fb.arrDel(id)});renderLayer();render();toast('Unblocked.');return;}
  if(a==='homearea'){const v=b.dataset.v||null;S.homeArea=v;saveUser({homeArea:v});view.sheet=null;renderLayer();loadAreas(true);render();toast(v?'Your workouts now count for '+v+'.':'Your workouts no longer count for an area.');return;}
  if(a==='starterend'){if(S.challenge){S.challenge.endSeen=true;S.challenge.hidden=true;saveUser({challenge:S.challenge});}render();return;}
  if(a==='notifmore'){notifLimit=Math.min(500,notifLimit+100);watchNotifs();return;}
  if(a==='msgmore'){msgLimit+=80;watchMsgs(view.chat);return;}
  if(a==='sheet'&&b.dataset.sheet==='onboardagain'){view.sheet={type:'onboard',draft:{name:U.name||'',sex:'m',age:21,height:170,weight:70,activity:1,goal:'keep'}};renderLayer();return;}
  if(a==='sheet'&&b.dataset.sheet==='achieve'){openStoryCompose();return;}
  if(a==='sheet'){const t=b.dataset.sheet;view.confirm=null;view.sheet=t==='activity'?{type:'activity',kind:'Walk',min:30}:t==='profile'?{type:'profile',draft:Object.assign({},S.profile)}:t==='feedback'?{type:'feedback',kind:'Idea'}:{type:t};renderLayer();return;}
  if(a==='fbtype'){const txt=$('#fbtext')?$('#fbtext').value:'';view.sheet.kind=b.dataset.v;renderLayer();$('#fbtext').value=txt;return;}
  if(a==='akind'){view.sheet.kind=b.dataset.kind;renderLayer();return;}
  if(a==='amin'){view.sheet.min=Math.max(5,Math.min(240,view.sheet.min+parseInt(b.dataset.d,10)));renderLayer();return;}
  if(a==='addact'){const sh=view.sheet;if(!sh||sh.type!=='activity')return;const m=sh.min,k=sh.kind;view.sheet=null;addAct(today(),k,m);postDayActs();countArea(m);renderLayer();render();toast(k+' added: '+m+' minutes.');return;}
  if(a==='exopen'){view.exOpen=view.exOpen===b.dataset.ex?null:b.dataset.ex;view.gW=null;view.gR=null;render();return;}
  if(a==='w'||a==='r'){const ex=exOf(view.exOpen);if(!ex)return;const n=nextFor(ex);if(view.gW==null)view.gW=n?n.w:(ex.unit==='sec'?0:startW(ex));if(view.gR==null)view.gR=n?n.r:ex.lo;
    const minW=(ex.kind==='bw'||ex.unit==='sec')?0:ex.inc;
    if(a==='w')view.gW=Math.max(minW,r1(view.gW+parseInt(b.dataset.d,10)*ex.inc));else view.gR=Math.max(1,view.gR+parseInt(b.dataset.d,10)*(ex.unit==='sec'?5:1));
    // Update just the input in place — no full re-render, so it never lags.
    const we=document.getElementById('gw'), re=document.getElementById('gr');
    if(we)we.value=view.gW||0;
    if(re)re.value=view.gR;
    return;}
  if(a==='logset'){const ex=exOf(b.dataset.ex);if(!ex)return;if(busy.has('set'))return;busy.add('set');setTimeout(()=>busy.delete('set'),500);
    const n=nextFor(ex);const w=view.gW!=null?view.gW:(n?n.w:(ex.unit==='sec'?0:startW(ex))),r=view.gR!=null?view.gR:(n?n.r:ex.lo);
    if(!w&&ex.kind!=='bw'&&ex.unit!=='sec'){toast('Add the weight you lifted (a '+(EQUIP[ex.kind]||'').toLowerCase()+' set can’t be 0 kg).');return;}
    const hist=exHistory(ex.id),isBw=bwMode(ex,[{w:w,r:r}]),prevBest=Math.max(0,...hist.filter(x=>x.bw===isBw).map(x=>x.best));
    // Rep record: most reps ever done at this weight or heavier (only for sets above 12 reps, where the 1-rep-max estimate isn't used).
    const prevRepsAt=Math.max(0,...hist.flatMap(h=>h.sets).filter(x=>(x.w||0)>=w).map(x=>x.r));
    const firstToday=!S.sessions.some(s=>s.date===today()&&s.sets.length);
    addSet(today(),{id:'s'+Date.now(),ex:ex.id,w:w,r:r});view.gW=w;view.gR=r;render();
    if(firstToday)countArea(20);
    {const exN=new Set(todaySession().sets.map(x=>x.ex)).size;postEvent('gym-'+today(),'gym','did a gym session · '+exN+' exercise'+(exN>1?'s':''));}
    const score=isBw?r:e1rm(w,r);startRest();
    const pr=score>prevBest+0.01&&prevBest>0, repRec=!isBw&&!pr&&r>12&&prevRepsAt>0&&r>prevRepsAt;
    if(pr){confetti();postEvent('pr-'+today()+'-'+ex.id,'pr','hit a new best on '+ex.name.toLowerCase()+' 💪');const exid=ex.id,kg=w,rp=r;toastAction('New best on '+ex.name.toLowerCase()+'! 🎉','Share it',()=>{view.sheet={type:'achieve',wtype:'gym',ex:exid,kg:kg,reps:rp,showAch:true};renderLayer();});}
    else if(repRec){postEvent('rep-'+today()+'-'+ex.id,'pr','set a rep record on '+ex.name.toLowerCase()+': '+r+' reps at '+w+' kg 💪');toast('Rep record: '+r+' reps at '+w+' kg on '+ex.name.toLowerCase()+' 🎉');}
    else toast('Logged '+setText(ex,{w:w,r:r})+'.');return;}
  if(a==='theme'){S.theme=b.dataset.themeV;ls.set('kinn-theme',S.theme);saveUser({theme:S.theme});render();return;}
  if(a==='export'){once('export',exportData);return;}
  if(a==='import'){importOld();return;}
  // kin
  if(a==='actall'){view.actAll=true;render();return;}
  if(a==='hinvite'){view.hmenu=false;view.sheet={type:'hudinvite',id:b.dataset.id};renderLayer();return;}
  if(a==='startrun'){openRun();return;}
  if(a==='runfromquick'){view.sheet=null;renderLayer();openRun();return;}
  if(a==='cbkdismiss'){ls.set('kinn-cbk-'+today(),'1');render();return;}
  if(a==='opentimer'){openTimer();return;}
  if(a==='openwarmup'){view.sheet={type:'warmup'};renderLayer();return;}
  if(a==='openchallenges'){view.sheet={type:'challenges'};renderLayer();return;}
  if(a==='warmgroup'){const g=b.dataset.g,sel=warmGroupsSel();if(sel.includes(g))view.warmGroups=sel.filter(x=>x!==g);else view.warmGroups=sel.concat([g]);renderLayer();return;}
  if(a==='tmrmode'){if(tmr){tmr.mode=b.dataset.m;tmr.running=false;tmr.acc=0;stopTmrIv();renderLayer();}return;}
  if(a==='tmrset'){if(tmr){tmr.target=+b.dataset.s;renderLayer();}return;}
  if(a==='tmrtoggle'){if(tmr){if(tmr.running){tmr.acc=tmrElapsed();tmr.running=false;stopTmrIv();}else{if(tmr.mode==='down'&&tmrRemain()<=0)tmr.acc=0;tmr.startedAt=Date.now();tmr.running=true;startTmrIv();}renderLayer();}return;}
  if(a==='tmrreset'){if(tmr){tmr.running=false;tmr.acc=0;stopTmrIv();renderLayer();}return;}
  if(a==='tpladd'){const s=view.sheet;if(!s)return;s.name='';s.sel=[];s.groups=[];s.editId=null;s.q='';s.creating=false;s.step='name';renderLayer();return;}
  if(a==='tpledit'){const t=(S.templates||[]).find(x=>x.id===b.dataset.id);if(!t)return;const s=view.sheet;s.name=t.name;s.sel=t.ex.slice();s.editId=t.id;s.groups=[...new Set(t.ex.map(id=>(exOf(id)||{}).group).filter(Boolean))];s.q='';s.creating=false;s.step='name';renderLayer();return;}
  if(a==='tplstep'){const s=view.sheet,to=b.dataset.to;if(!s)return;const ni=$('#tplname');if(ni)s.name=ni.value.trim().slice(0,30);if(to==='groups'&&!s.name){toast('Give it a name first.');return;}s.step=to;renderLayer();return;}
  if(a==='tplgroup'){const s=view.sheet,g=b.dataset.g;if(!s)return;if(!s.groups)s.groups=[];s.groups=s.groups.includes(g)?s.groups.filter(x=>x!==g):s.groups.concat([g]);renderLayer();return;}
  if(a==='tpltoggle'){const id=b.dataset.ex,s=view.sheet;if(!s)return;if(!s.sel)s.sel=[];s.sel=s.sel.includes(id)?s.sel.filter(x=>x!==id):s.sel.concat([id]);renderLayer();return;}
  if(a==='tplnew'){if(view.sheet){view.sheet.creating=true;renderLayer();}return;}
  if(a==='tplnewcancel'){if(view.sheet){view.sheet.creating=false;renderLayer();}return;}
  if(a==='tplcreate'){const s=view.sheet,nm=($('#cxname')?$('#cxname').value:'').trim().slice(0,40),gp=$('#cxgroup')?$('#cxgroup').value:'Full body';
    if(!nm){toast('Give the exercise a name.');return;}
    const ex={id:'cx'+Date.now().toString(36),name:nm,group:EX_GROUPS.includes(gp)?gp:'Full body',kind:'bw',lo:8,hi:12,inc:2.5,unit:'reps'};
    S.customEx=(S.customEx||[]).concat([ex]);saveUser({customEx:fb.arrAdd(ex)});
    s.sel=(s.sel||[]).concat([ex.id]);s.creating=false;s.q='';renderLayer();toast(nm+' added.');return;}
  if(a==='tplsave'){const s=view.sheet,name=((s&&s.name)||($('#tplname')?$('#tplname').value:'')).trim().slice(0,30),ex=(s&&s.sel)||[],err=$('#tplerr');
    if(!name){if(err)err.textContent='Give it a name, like Push day.';if(s){s.step='name';renderLayer();}return;} if(!ex.length){if(err)err.textContent='Add at least one exercise.';return;}
    const keep=(S.templates||[]).filter(t=> s&&s.editId ? t.id!==s.editId : t.name.toLowerCase()!==name.toLowerCase());
    S.templates=keep.concat([{id:(s&&s.editId)||('t'+Date.now()),name:name,ex:ex.slice()}]).slice(-12);saveUser({templates:S.templates});
    if(view.workout){view.workout.name=name;view.workout.ex=ex.slice();ls.set(workoutKey(),JSON.stringify(view.workout));}
    view.sheet=null;renderLayer();render();toast('Saved “'+name+'”. Start it from Workouts next time.');return;}
  if(a==='runclose'){closeRun();return;}
  if(a==='runkind'){if(run){run.kind=b.dataset.k;run.chosen=true;mountRun();}return;}
  if(a==='runrechoose'){if(run){if(run.map){try{run.map.remove();}catch(e){}run.map=null;}run.chosen=false;mountRun();}return;}
  if(a==='runstart2'){startRun();return;}
  if(a==='runpause'){pauseRun();return;}
  if(a==='runresume'){resumeRun();return;}
  if(a==='runfinish'){finishRun();return;}
  if(a==='runwm'){openWatermark(b.dataset.id);return;}
  if(a==='rundelete'){deleteRun(b.dataset.id);return;}
  if(a==='runhistory'){openRunHistory();return;}
  if(a==='runhistback'){if(run){run.status='pre';mountRun();}return;}
  if(a==='rundetailopen'){openRunDetail(b.dataset.id);return;}
  if(a==='rundetailback'){if(run){run.detail=null;run.status='history';mountRun();}return;}
  if(a==='wmclose'){closeWatermark();return;}
  if(a==='wmsave'){wmSave();return;}
  if(a==='wmstory'){wmStory();return;}
  if(a==='hudchat'){const id=b.dataset.id;view.hmenu=false;view.sheet=null;renderLayer();openHudChat(id);return;}
  if(a==='closehudchat'){closeHudChat();return;}
  if(a==='hudmsg'){view.msgAction=view.msgAction===b.dataset.id?null:b.dataset.id;renderHudMsgs();return;}
  if(a==='hudmsgmore'){hudMsgLimit+=60;watchHudMsgs(view.hudchat);return;}
  if(a==='hdelmsg'){const hid=view.hudchat,mid=b.dataset.id;try{await fb.del(`huddles/${hid}/messages/${mid}`);view.msgAction=null;}catch(err){toast('Couldn’t delete the message.');}return;}
  if(a==='hudreport'){const m=hudMsgs.find(x=>x.id===b.dataset.id);if(!m)return;view.sheet={type:'report',chat:'hud:'+view.hudchat,msg:m.id,about:m.from,text:m.text};view.msgAction=null;renderHudMsgs();renderLayer();return;}
  if(a==='notifopen'){const n=(social.notifs||[]).find(x=>x.id===b.dataset.id);if(!n)return;
    if(n.kind==='reaction'&&n.ref){loadMyEvents(true);view.sheet={type:'reactors',uid:U.uid,id:n.ref};renderLayer();}
    else if(n.kind==='comment'&&n.ref){const own=(social.myEv||{})[n.ref]||(social.feed||[]).find(x=>x.uid===U.uid&&x.id===n.ref);const ouid=own?U.uid:((social.feed||[]).find(x=>x.id===n.ref)||{}).uid||U.uid;view.sheet={type:'cmts',uid:ouid,id:n.ref};renderLayer();loadComments(ouid,n.ref);}
    else if(n.kind==='plan'){const cid=n.ref&&n.ref.startsWith('chat:')?n.ref.slice(5):null;if(cid&&social.chats.find(c=>c.id===cid))openChat(cid);else{view.tab='chats';render();}}
    else if(n.kind==='partnered'){view.tab='couple';onTabEnter();render();}
    else if(n.kind==='partner'){if(social.partnerReq){window.scrollTo(0,0);const el=document.querySelector('.couplecard');if(el){el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600);}}else toast('That request was already answered.');}
    else if(n.kind==='hudinvite'){const hid=n.ref&&n.ref.indexOf('hud:')===0?n.ref.slice(4):null;if(hid)openHuddleInvite(hid);else toast('That club isn’t available anymore.');}
    else {view.fmenu=false;view.sheet={type:'friend',uid:n.from};view.confirm=null;renderLayer();}return;}
  if(a==='shout'){if(S.blocked.includes(b.dataset.uid)){toast('You’ve blocked this person.');return;}view.sheet={type:'shout',uid:b.dataset.uid,text:''};renderLayer();return;}
  if(a==='shoutpick'){view.sheet.text=SHOUTS[+b.dataset.i];renderLayer();return;}
  if(a==='favfriend'){view.fmenu=false;const id=b.dataset.uid;S.favFriends=S.favFriends||[];const was=S.favFriends.includes(id);if(!was&&S.favFriends.length>=12){toast('You can star up to 12 friends.');return;}S.favFriends=was?S.favFriends.filter(x=>x!==id):S.favFriends.concat([id]);saveUser({favFriends:was?fb.arrDel(id):fb.arrAdd(id)});renderLayer();render();toast(S.favFriends.includes(id)?'Added to favourites. They’re at the top of Kin now.':'Removed from favourites.');return;}
  if(a==='fmenu'){view.fmenu=!view.fmenu;renderLayer();if(view.fmenu){const m=document.querySelector('.fmenu .mitem');if(m)m.focus();}return;}
  if(a==='partnerreq'){view.fmenu=false;view.confirm='partner';renderLayer();return;}
  if(a==='partnerreqyes'){const id=b.dataset.uid;view.confirm=null;await once('partner'+id,()=>requestPartner(id));renderLayer();return;}
  if(a==='partneraccept'){const r=social.partnerReq;if(!r||busy.has('pacc'))return;busy.add('pacc');setTimeout(()=>busy.delete('pacc'),2000);await acceptPartner(r);return;}
  if(a==='shareweight'){S.shareWeight=S.shareWeight!==true;saveUser({shareWeight:S.shareWeight});shareFullDone=false;syncShareOnce();render();toast(S.shareWeight?'Your partner can now see your weight.':'Weight is private again.');return;}
  if(a==='partnerend'){const d=social.partnerDoc||social.partnerReq||social.partnerOut;if(!d)return;try{await fb.del('partners/'+d.id);clearShare(U.uid);social.partnerData=null;view.confirm=null;if(view.tab==='couple'){view.tab='home';}render();toast('Unlinked.');}catch(e){toast('Couldn’t unlink. Try again.');}return;}
  if(a==='askendcouple'){view.confirm='endcouple';render();return;}
  if(a==='confirmno2'){view.confirm=null;render();return;}
  if(a==='story'){openStories(b.dataset.uid);return;}
  if(a==='storynext'){storyStep(1);return;}
  if(a==='storyprev'){storyStep(-1);return;}
  if(a==='storyclose'){closeStories();return;}
  if(a==='storydel'){if(storyState){storyState.confirmDel=true;renderStory();}return;}
  if(a==='storydelno'){if(storyState){storyState.confirmDel=false;renderStory();}return;}
  if(a==='storydelyes'){const st=storyState;if(!st)return;const uid=st.order[st.ui],list=st.g[uid],ev=list&&list[st.si];if(!ev||uid!==U.uid){if(st)st.confirmDel=false;renderStory();return;}
    const id=ev.id;
    if(id.indexOf('win-')===0){const wid=id.slice(4);const w=(S.wins||[]).find(x=>x.id===wid);if(w){S.wins=S.wins.filter(x=>x!==w);saveUser({wins:fb.arrDel(w)});const la=S.acts.find(x=>x.id===id);if(la)rmAct(la);}}
    delEventWithComments(`public/${U.uid}/events/${id}`).catch(()=>{});
    if(social.myEv)delete social.myEv[id];
    social.feed=(social.feed||[]).filter(e=>!(e.uid===U.uid&&e.id===id));
    closeStories();toast('Story deleted.');return;}
  if(a==='storydm'){const u=b.dataset.uid;closeStories();openDM(u);return;}
  if(a==='reactors'){if(b.dataset.clearrx||b.dataset.uid===U.uid){ls.set('kinn-rx-'+U.uid,JSON.stringify(rxKeys().slice(-500)));}view.sheet={type:'reactors',uid:b.dataset.uid,id:b.dataset.id};renderLayer();render();return;}
  if(a==='winsharebyevent'){const w=(S.wins||[]).find(x=>'win-'+x.id===b.dataset.id);if(w){b.disabled=true;await shareWin(w);b.disabled=false;}else toast('That achievement was deleted.');return;}
  if(a==='wintype'){readWinForm();view.sheet.wtype=b.dataset.v;view.sheet.showAch=true;renderLayer();return;}
  if(a==='winachon'){readWinForm();view.sheet.showAch=true;if(!view.sheet.wtype)view.sheet.wtype='run';renderLayer();return;}
  if(a==='winachoff'){readWinForm();view.sheet.showAch=false;view.sheet.wtype='';renderLayer();return;}
  if(a==='winphoto'||a==='winphotocam'){readWinForm();pickImage(f=>{shrinkImage(f,{max:1080,maxBytes:150000,quality:0.72}).then(d=>{if(view.sheet&&view.sheet.type==='achieve'){view.sheet.photo=d;renderLayer();}}).catch(er=>toast(er.message||'Could not add that photo.'));},{camera:a==='winphotocam'});return;}
  if(a==='winphotodel'){readWinForm();if(view.sheet)view.sheet.photo=null;renderLayer();return;}
  if(a==='winshare'){const w=(S.wins||[]).find(x=>x.id===b.dataset.id);if(w){b.disabled=true;await shareWin(w);b.disabled=false;}return;}
  if(a==='windel'){const w=(S.wins||[]).find(x=>x.id===b.dataset.id);if(!w)return;S.wins=S.wins.filter(x=>x!==w);saveUser({wins:fb.arrDel(w)});
    // Also take the post off friends' feeds, and remove the minutes it added.
    delEventWithComments(`public/${U.uid}/events/win-${w.id}`).catch(()=>{});if(social.myEv)delete social.myEv['win-'+w.id];social.feed=(social.feed||[]).filter(e=>!(e.uid===U.uid&&e.id==='win-'+w.id));
    const la=S.acts.find(x=>x.id==='win-'+w.id);if(la)rmAct(la);render();renderLayer();toast('Deleted.');return;}
  if(a==='achedit'){const w=(S.wins||[]).find(x=>x.id===b.dataset.id);if(!w){toast('That achievement was deleted.');return;}
    const ev=(social.myEv||{})['win-'+w.id];
    view.sheet={type:'achieve',editId:w.id,wtype:w.type,showAch:true,note:w.note||'',dist:w.dist!=null?String(w.dist):'',time:w.sec?fmtTime(w.sec):'',kg:w.kg!=null?String(w.kg):'',reps:w.reps!=null?String(w.reps):'',title:w.title||'',ex:w.ex,photo:(ev&&typeof ev.photo==='string')?ev.photo:null,post:!!ev};
    renderLayer();return;}
  if(a==='privacy'){S.private=S.private!==true;saveUser({private:S.private});lastPub='';publish();renderLayer();render();toast(S.private?'Private — only your crew can see your achievements and posts.':'Public — anyone on KinnFit can see your achievements and posts.');return;}
  if(a==='setopen'){if(view.sheet&&view.sheet.type==='settings'){view.sheet.sec=b.dataset.sec;renderLayer();}return;}
  if(a==='setback'){if(view.sheet&&view.sheet.type==='settings'){view.sheet.sec='';renderLayer();}return;}
  if(a==='shareuser'){const handle='@'+(S.username||''),url=location.origin+location.pathname,text='Add me on KinnFit: '+handle;try{if(navigator.share){await navigator.share({text:text+' '+url});}else{await navigator.clipboard.writeText(handle);toast('Copied '+handle);}}catch(e){}return;}
  if(a==='pace'){S.profile.pace=b.dataset.v;saveUser({profile:{pace:S.profile.pace}});render();const T=targets();toast('Plan updated: '+fmt(T.kLo)+'–'+fmt(T.kHi)+' kcal a day.');return;}
  if(a==='undo'){const f=undoFn;undoFn=null;toast('');if(f)f();return;}
  if(a==='qfood'){const f=foodOf(b.dataset.food);if(!f)return;const q=parseFloat(b.dataset.qty)||1;addFoods([{food:f.id,qty:q}],view.foodSlot,'Added '+f.name.toLowerCase()+' to '+view.foodSlot.toLowerCase()+'.');return;}
  if(a==='favtoggle'){const id=b.dataset.food;S.favFoods=(S.favFoods||[]);const was=S.favFoods.includes(id);if(!was&&S.favFoods.length>=16){toast('You can keep up to 16 favourites.');return;}S.favFoods=was?S.favFoods.filter(x=>x!==id):S.favFoods.concat([id]);saveUser({favFoods:was?fb.arrDel(id):fb.arrAdd(id)});renderLayer();return;}
  if(a==='sameyday'){const sl=b.dataset.slot,prev=(S.food[addDays(fdate(),-1)]||[]).filter(e=>e.slot===sl&&foodOf(e.food));addFoods(prev.map(e=>({food:e.food,qty:e.qty})),sl,'Added yesterday’s '+sl.toLowerCase()+'.');return;}
  if(a==='fooddate'){const nk=addDays(fdate(),+b.dataset.d||0);if(nk<=addDays(today(),60)&&nk>=addDays(today(),-365)){view.foodDate=nk===today()?null:nk;view.foodAdding=null;render();}return;}
  if(a==='sameallyday'){const k=fdate(),prev=(S.food[addDays(k,-1)]||[]).filter(e=>foodOf(e.food));if(!prev.length){toast('Nothing logged the day before to copy.');return;}
    const es=prev.map((e,i)=>({id:k+'-'+Date.now()+'-'+i,slot:e.slot,food:e.food,qty:e.qty}));
    es.forEach(e=>{S.food[k]=(S.food[k]||[]).concat([e]);}); dayWrite(k,{food:fb.arrAdd(...es)}); render();
    toastAction('Copied yesterday’s '+prev.length+' items to '+foodDateLabel(k).toLowerCase()+'.','Undo',()=>{S.food[k]=(S.food[k]||[]).filter(e=>!es.includes(e));dayWrite(k,{food:fb.arrDel(...es)});render();toast('Removed.');});
    return;}
  if(a==='repeatlast'){const l=lastSessionBefore(today());if(l)startWorkout('Repeat of '+short(l.date),[...new Set(l.sets.map(x=>x.ex))]);return;}
  if(a==='starttpl'){const t=(S.templates||[]).find(x=>x.id===b.dataset.id);if(t)startWorkout(t.name,t.ex);return;}
  if(a==='endworkout'){const w=view.workout,sess=S.sessions.find(s=>s.date===today()),n=sess?sess.sets.length:0;view.workout=null;ls.del(workoutKey());clearInterval(restT);restT=null;$('#rest').innerHTML='';render();toast(n?'Workout done: '+n+' sets today. Nice work 💪':'Workout ended.');return;}
  if(a==='resttoggle'){S.restSec=(S.restSec>0)?0:(S.restLast||90);if(S.restSec)S.restLast=S.restSec;saveUser({restSec:S.restSec});render();toast(S.restSec?'Rest timer on · '+restStr(S.restSec):'Rest timer off.');return;}
  if(a==='restsave'){const el=$('#restin');S.restSec=parseRest(el?el.value:'');S.restLast=S.restSec;saveUser({restSec:S.restSec});render();toast('Rest timer set to '+restStr(S.restSec)+' after each set.');return;}
  if(a==='restadd'){restEnd+=parseInt(b.dataset.v,10)*1000;tickRest();return;}
  if(a==='restskip'){clearInterval(restT);restT=null;$('#rest').innerHTML='';return;}
  if(a==='deltpl'){S.templates=(S.templates||[]).filter(t=>t.id!==b.dataset.id);saveUser({templates:S.templates});renderLayer();render();return;}
  if(a==='calprev'){view.calOff=(view.calOff||0)-1;render();return;}
  if(a==='calnext'){view.calOff=Math.min(0,(view.calOff||0)+1);render();return;}
  if(a==='water'){const k=today(),d=parseInt(b.dataset.d,10);S.water=S.water||{};const cur=S.water[k]||0;if((d<0&&cur<=0)||(d>0&&cur>=20))return;S.water[k]=cur+d;dayWrite(k,{water:fb.inc(d)});render();if(S.water[k]===8&&b.dataset.d==='1'){toast('💧 8 glasses. Nicely done.');}return;}
  if(a==='sleep'){const k=today();S.sleep=S.sleep||{};const cur=S.sleep[k];const d=parseFloat(b.dataset.d);S.sleep[k]=cur==null?(d>0?7:6.5):Math.max(0,Math.min(14,cur+d));dayWrite(k,{sleep:S.sleep[k]});render();return;}
  if(a==='avphoto'){ pickImage(f=>openCropper(f)); return; }
  if(a==='avcropsave'){ const data=cropResult(); if(!data){ toast('That image is too large even after shrinking. Try another one.'); return; } S.photo=data; saveUser({photo:data}); lastPub=''; publish(); cropImg=null; cropSt=null; view.sheet=null; renderLayer(); render(); toast('Photo updated.'); return; }
  if(a==='avphotodel'){ S.photo=null; saveUser({photo:fb.delField()}); lastPub=''; publish(); renderLayer(); render(); return; }
  if(a==='avpick'){const s=view.sheet;s.cur=Object.assign({},s.cur);if(b.dataset.e)s.cur.e=b.dataset.e;if(b.dataset.c)s.cur.c=b.dataset.c;renderLayer();return;}
  if(a==='avsave'){S.avatar=view.sheet.cur;saveUser({avatar:S.avatar});lastPub='';publish();if(social.myNearby)fb.update(nearPath(social.myNearby.cell),{avatar:avString()}).catch(()=>{});view.sheet=null;renderLayer();render();toast('Avatar saved.');return;}
  if(a==='avclear'){S.avatar=null;saveUser({avatar:null});lastPub='';publish();view.sheet=null;renderLayer();render();return;}
  if(a==='installnow'){if(installEvt){installEvt.prompt();try{await installEvt.userChoice;}catch(err){}installEvt=null;}view.sheet=null;renderLayer();render();return;}
  if(a==='push'){ if(pushOn()) await disablePush(); else await enablePush(); return; }
  if(a==='pushyes'){view.sheet=null;renderLayer();await enablePush();return;}
  if(a==='pushno'){view.sheet=null;renderLayer();toast('No problem. You can turn it on later in Profile → Settings.');return;}
  if(a==='pushdismiss'){ls.set('kinn-push-dismiss','1');render();toast('Got it. You can turn notifications on in Profile → Settings.');return;}
  if(a==='remn'){S.remN=+b.dataset.n===1?1:2;saveUser({remN:S.remN});render();pushStatus(true);return;}
  if(a==='pushkind'){const k=b.dataset.k,off=new Set(S.pushOff||[]);off.has(k)?off.delete(k):off.add(k);S.pushOff=[...off];saveUser({pushOff:S.pushOff});render();
    pushSubscribe().catch(()=>toast('Couldn’t save that. Check your connection and try again.'));return;}
  if(a==='installdismiss'){ls.set('kinn-install-dismiss','1');render();toast('Got it. You can find this in Profile → Settings.');return;}
  if(a==='wnext'){view.welcome=(view.welcome||0)+1;render();return;}
  if(a==='wdone'){ls.set('kinn-welcomed','1');view.authMode=b.dataset.mode;view.authMsg='';render();return;}
  if(a==='react'){const uid=b.dataset.uid,id=b.dataset.id,em=b.dataset.e;const ev=(social.feed||[]).find(x=>x.uid===uid&&x.id===id);if(!ev||busy.has('rx'+id))return;busy.add('rx'+id);setTimeout(()=>busy.delete('rx'+id),400);ev.reactions=ev.reactions||{};const nv=ev.reactions[U.uid]===em?'':em;ev.reactions[U.uid]=nv;render();
    if(storyState)renderStory();const upd={};upd['reactions.'+U.uid]=nv;try{await fb.update(`public/${uid}/events/${id}`,upd);if(uid!==U.uid){if(nv)sendNotif(uid,'rx_'+id+'_'+U.uid,{kind:'reaction',emoji:nv,ref:id,text:String(ev.text||'').slice(0,80)});else fb.del(`notifs/${uid}/items/rx_${id}_${U.uid}`).catch(()=>{});}if(nv){bumpStat('reacts');if(uid!==U.uid)bumpC('react');if(!S.flags.social){S.flags.social=true;saveUser({flags:{social:true}});}}}catch(err){toast('Couldn’t react. Try again.');}return;}
  if(a==='cmts'){view.sheet={type:'cmts',uid:b.dataset.uid,id:b.dataset.id};renderLayer();loadComments(b.dataset.uid,b.dataset.id);return;}
  if(a==='cmtdel'){deleteComment(b.dataset.uid,b.dataset.id,b.dataset.cid);return;}
  if(a==='feedrefresh'){loadFeed(true);return;}
  if(a==='sharefeed'){S.shareFeed=S.shareFeed===false;saveUser({shareFeed:S.shareFeed});render();toast(S.shareFeed?'Friends will see your workouts in their feed.':'Your workouts are hidden from the feed.');return;}
  if(a==='starter'){const go=b.dataset.go;
    if(go==='activity'){view.sheet={type:'activity',kind:'Walk',min:30};renderLayer();return;}
    if(go==='achieve'){view.sheet={type:'achieve',wtype:'run'};renderLayer();return;}
    if(go==='feedback'){view.sheet={type:'feedback',kind:'Idea'};renderLayer();return;}
    if(go==='nearby'){openHuddles('list');return;}
    view.tab=go;normTab();onTabEnter();render();window.scrollTo(0,0);
    // "Log water or sleep" lands on Today: bring the water card into view so the tap visibly does something.
    if(go==='today'){const w=document.querySelector('[aria-label="Water and sleep"]');if(w){w.scrollIntoView({behavior:'smooth',block:'center'});w.classList.add('flash');setTimeout(()=>w.classList.remove('flash'),1200);}}
    return;}
  if(a==='stseg'){view.stSeg=b.dataset.seg;render();return;}
  if(a==='frall'){view.frAll=!view.frAll;render();return;}
  if(a==='addopen'){view.addOpen=!view.addOpen;render();if(view.addOpen)setTimeout(()=>{const x=$('#addcode');if(x)x.focus();},30);return;}
  if(a==='feedall'){view.feedAll=!view.feedAll;render();return;}
  if(a==='bgtype'){view.sheet.gtype=b.dataset.v;renderLayer();return;}
  if(a==='bgdone'){if(S.bgoal){S.bgoal.done=true;saveUser({bgoal:S.bgoal});render();toast('🎉 Goal reached. Proud of you!');confetti();}return;}
  if(a==='sharebday'){S.shareBday=S.shareBday!==true;saveUser({shareBday:S.shareBday});lastPub='';publish();render();toast(S.shareBday?'Friends will see your birthday (day and month).':'Your birthday is hidden from friends.');return;}
  if(a==='bdaywish'){const id=b.dataset.uid,nm=String((social.pubs[id]||{}).name||'').split(' ')[0];view.sheet={type:'shout',uid:id,text:'🎂 Happy birthday'+(nm?', '+nm:'')+'! Have an amazing year',bday:true};renderLayer();return;}
  if(a==='progseg'){view.progSeg=b.dataset.v;render();return;}
  if(a==='progrange'){view.progRange=+b.dataset.v;render();return;}
  if(a==='sharerecap'){shareRecap();return;}
  if(a==='newplan'){view.sheet={type:'newplan',kind:''};renderLayer();return;}
  if(a==='plankind'){const s=view.sheet,t=$('#pltitle');s.when=$('#plwhen').value;s.place=$('#plplace').value;const cur=t.value.trim();s.title=(!cur||PLAN_KINDS.includes(cur))?b.dataset.v:cur;s.kind=b.dataset.v;renderLayer();return;}
  if(a==='planin'){const p=(social.chatPlans||[]).find(x=>x.id===b.dataset.id)||(social.allPlans||[]).find(x=>x.id===b.dataset.id);if(!p)return;const cid=p.chatId||view.chat;const going=(p.going||[]).includes(U.uid);
    if(busy.has('plan'+p.id))return;busy.add('plan'+p.id);
    // Add or remove only yourself, so many people can tap "I'm in" at the same moment.
    try{await fb.update(`chats/${cid}/plans/${p.id}`,{going:going?fb.arrDel(U.uid):fb.arrAdd(U.uid)});
      const ng=going?(p.going||[]).filter(x=>x!==U.uid):(p.going||[]).concat([U.uid]);
      if(!going&&p.by&&p.by!==U.uid)sendNotif(p.by,'plan_'+p.id+'_'+U.uid,{kind:'plan',text:String(p.title||'').slice(0,60),ref:'chat:'+cid});p.going=ng;(social.allPlans||[]).forEach(x=>{if(x.id===p.id)x.going=ng;});if(!going){bumpC('plan');if(!S.flags.plan){S.flags.plan=true;saveUser({flags:{plan:true}});}}renderPlans();render();toast(going?'You’re out of this plan.':'You’re in! See you there.');}
    catch(err){const gone=err&&(err.code==='not-found'||/not-found|missing|No document/i.test(String(err.message||err.code)));toast(gone?'This plan was cancelled.':'Couldn’t update the plan. Try again.');if(gone){social.chatPlans=(social.chatPlans||[]).filter(x=>x.id!==p.id);social.allPlans=(social.allPlans||[]).filter(x=>x.id!==p.id);renderPlans();render();}}
    finally{setTimeout(()=>busy.delete('plan'+p.id),400);}return;}
  if(a==='plancancel'){const p=(social.chatPlans||[]).find(x=>x.id===b.dataset.id);const cid=view.chat;if(!p||busy.has('pc'+p.id))return;busy.add('pc'+p.id);
    try{const txt='❌ Plan cancelled: '+p.title+' · '+planTime(p.when);const ops=[{op:'delete',path:`chats/${cid}/plans/${p.id}`},{op:'set',path:`chats/${cid}/messages/${rid()}`,data:{from:U.uid,text:txt,at:fb.now()}},{op:'update',path:`chats/${cid}`,data:{lastText:txt.slice(0,90),lastAt:fb.now(),lastBy:U.uid}}];
      await fb.batch(ops); if(p.msg&&p.by===U.uid) fb.del(`chats/${cid}/messages/${p.msg}`).catch(()=>{});
      toast('Plan cancelled.');refreshAllPlans(true);}catch(err){toast('Couldn’t cancel the plan.');}finally{busy.delete('pc'+p.id);}return;}
  if(a==='nint'){const s=view.sheet,v=b.dataset.v;s.area=$('#narea').value;s.interests=s.interests.includes(v)?s.interests.filter(x=>x!==v):s.interests.concat([v]).slice(0,6);renderLayer();return;}
  if(a==='npick'){view.sheet.area=$('#narea').value;view.sheet.pick=b.dataset.v;if(b.dataset.v&&!view.sheet.area)view.sheet.area=b.dataset.v;renderLayer();return;}
  if(a==='ndur'){view.sheet.area=$('#narea').value;view.sheet.dur=b.dataset.v;renderLayer();return;}
  if(a==='nearbygo'){const s=view.sheet,area=$('#narea').value.trim(),err=$('#nerr');b.disabled=true;err.textContent='Getting your rough location…';err.classList.add('ok');
    const end=new Date();end.setHours(23,59,0,0);const hours=s.dur==='2h'?2:s.dur==='today'?Math.max(1,(end-Date.now())/3600e3):24*30;
    try{await goNearby({area:area||s.pick||'',interests:s.interests,hours:hours,pick:s.pick||''});view.sheet=null;renderLayer();render();toast('You’re visible to people nearby.');}
    catch(e2){err.classList.remove('ok');err.textContent=e2&&typeof e2.code==='string'?(e2.code.includes('permission')?'Couldn’t save: the database refused it. If you run KinnFit, publish the latest firestore.rules in Firebase.':'Couldn’t save. Check your internet connection and try again.'):e2&&e2.code===1?'Location is blocked for KinnFit in this browser. Pick your area above instead, or allow location in your browser settings.':e2&&e2.code===9?'This browser can’t share location. Pick your area above instead.':'Couldn’t get your location. Pick your area above instead, or check that location is on.';b.disabled=false;}return;}
  if(a==='hudopen'){openHuddles('list');return;}
  if(a==='hudhost'){view.sheet=null;renderLayer();if(!hud.open){hud.open=true;document.body.classList.add('noscroll');}if(!hud.center)hud.center=hudDefaultCenter();hud.edit=null;hud.hostStep=1;hud.page='host';destroyMaps();renderHud(true);return;}
  if(a==='hoststep'){showHostStep(+b.dataset.to||1);return;}
  if(a==='hkpick'){const hk=$('#hk');if(hk)hk.value=b.dataset.k;document.querySelectorAll('#hostform .acttile2').forEach(t=>t.classList.toggle('on',t.dataset.k===b.dataset.k));return;}
  if(a==='hudclose'){closeHuddles();return;}
  if(a==='hudclosehost'){hud.hostStep=1;closeHuddles();loadHuddles(false);return;}
  if(a==='hudback'){hud.hostStep=1;hud.edit=null;closeHuddles();loadHuddles(false);return;}
  if(a==='hudreload'){loadHuddles(true);return;}
  if(a==='hudwhen'){hud.when=b.dataset.v;renderHud();return;}
  if(a==='hudhere'){const c=hud.map&&hud.map.getCenter();if(c){hudSetCenter({lat:c.lat,lng:c.lng,label:'this area',gps:false});b.hidden=true;drawRadius();loadHuddles(true);}return;}
  if(a==='hudloc'){view.sheet={type:'hudloc'};renderLayer();return;}
  if(a==='hudlocarea'){const ar=AREAS.find(x=>x[0]===b.dataset.v);if(ar){hudSetCenter({lat:ar[1],lng:ar[2],label:ar[0],gps:false});view.sheet=null;renderLayer();if(hud.map)hud.map.jumpTo({center:[ar[2],ar[1]]});drawRadius();loadHuddles(true);}return;}
  if(a==='hudlocme'){const er=$('#hlerr');if(er){er.textContent='Finding where you are…';er.classList.add('ok');}b.disabled=true;
    try{const c=await getPos();hudSetCenter({lat:c.latitude,lng:c.longitude,label:'you',gps:true});view.sheet=null;renderLayer();if(hud.map)hud.map.jumpTo({center:[c.longitude,c.latitude]});drawRadius();loadHuddles(true);}
    catch(e){if(er){er.classList.remove('ok');er.textContent=e&&e.code===1?'Location is blocked for KinnFit. Pick an area below instead, or allow location in your browser settings.':'Couldn’t get your location. Pick an area below instead.';}b.disabled=false;}return;}
  if(a==='hpinme'){b.disabled=true;try{const c=await getPos();if(hud.pinMap)hud.pinMap.jumpTo({center:[c.longitude,c.latitude],zoom:15});else hud.pin={lat:c.latitude,lng:c.longitude};}catch(e){toast('Couldn’t get your location. Drag the map or jump to an area instead.');}b.disabled=false;return;}
  if(a==='hcapstep'){const i=$('#hcap');if(i){const v=Math.max(2,Math.min(50,(Math.round(num(i.value))||8)+(+b.dataset.d)));i.value=v;}return;}
  if(a==='hopen'){openHuddleSheet(b.dataset.id);return;}
  if(a==='hmenu'){view.hmenu=!view.hmenu;renderLayer();if(view.hmenu){const m=document.querySelector('.fmenu .mitem');if(m)m.focus();}return;}
  if(a==='hjoin'){hJoin(b.dataset.id);return;}
  if(a==='hsafeok'){ls.set('kinn-hsafe','1');const id=b.dataset.id;view.sheet=null;renderLayer();if(id)hJoin(id);return;}
  if(a==='hleave'){view.confirm='hleave';renderLayer();return;}
  if(a==='hleaveyes'){hLeave(b.dataset.id);return;}
  if(a==='hunask'){hUnask(b.dataset.id);return;}
  if(a==='hyes'||a==='hno'){hApprove(b.dataset.id,b.dataset.uid,a==='hyes');return;}
  if(a==='hremoveask'){view.confirm={k:'hremove',uid:b.dataset.uid};renderLayer();return;}
  if(a==='hremoveyes'){hRemove(b.dataset.id,b.dataset.uid);return;}
  if(a==='hcancelask'){view.hmenu=false;view.confirm='hcancel';renderLayer();return;}
  if(a==='hcancelyes'){hCancel(b.dataset.id);return;}
  if(a==='hedit'){view.hmenu=false;hud.edit=b.dataset.id;hud.page='host';view.sheet=null;renderLayer();if(!hud.open){hud.open=true;document.body.classList.add('noscroll');}destroyMaps();renderHud(true);return;}
  if(a==='hreport'){const h=hud.rows.find(x=>x.id===b.dataset.id);view.hmenu=false;if(h)view.sheet={type:'report',title:'Report Club',chat:'huddle',msg:h.id,about:h.by,text:('Club: '+h.title+' at '+h.place).slice(0,1000)};renderLayer();return;}
  if(a==='hblockhost'){const h=hud.rows.find(x=>x.id===b.dataset.id);view.hmenu=false;if(h){if(!S.blocked.includes(h.by))S.blocked.push(h.by);view.blockNames=Object.assign(view.blockNames||{},{[h.by]:h.byName});saveUser({blocked:fb.arrAdd(h.by)});view.sheet=null;renderLayer();toast('Blocked. You won’t see their Clubs.');hud.rows=hud.rows.filter(x=>x.by!==h.by);renderHud();render();}return;}
  if(a==='nearbystop'){stopNearby();return;}
  if(a==='nearbyrefresh'){refreshMyNearby();bumpC('nearby',true);toast('Looking for people nearby…');return;}
  if(a==='nearbyadd'){requestNearby(b.dataset.uid,b.dataset.name);return;}
  if(a==='nearbyopts'){view.sheet={type:'nearbyopts',uid:b.dataset.uid,name:b.dataset.name};renderLayer();return;}
  if(a==='nearbyreport'){const s=view.sheet;view.sheet={type:'report',chat:'nearby',msg:'-',about:s.uid,text:'Nearby profile: '+s.name};renderLayer();return;}
  if(a==='nearbyblock'){const s=view.sheet;if(!S.blocked.includes(s.uid))S.blocked.push(s.uid);view.blockNames=Object.assign(view.blockNames||{},{[s.uid]:s.name});saveUser({blocked:fb.arrAdd(s.uid)});social.nearby=(social.nearby||[]).filter(x=>x.id!==s.uid);if(social.myNearby)fb.update(nearPath(social.myNearby.cell),{hide:S.blocked.slice(-50)}).catch(()=>{});view.sheet=null;renderLayer();render();toast('Blocked. You won’t see '+s.name+' again.');return;}
  if(a==='adminrefresh'){social.admin=null;loadAdmin();return;}
  if(a==='admpurge'){try{const cut=new Date(Date.now()-365*864e5);const old=await fb.list('reports',{where:[['at','<',cut]],limit:200});for(const r of old)await fb.del('reports/'+r.id);toast(old.length?'Deleted '+old.length+' old reports.':'No reports older than 12 months.');social.admin=null;loadAdmin();}catch(err){toast('Couldn’t delete old reports ('+((err&&err.code)||'error')+').');}return;}
  if(a==='admcheck'||a==='admremove'||a==='admdone'){const A=social.admin;if(!A||!Array.isArray(A.rep))return;const r=A.rep.find(x=>x.id===b.dataset.id);if(!r)return;A.chk=A.chk||{};
    try{
      if(a==='admcheck'){const path=reportPath(r),d=path?await fb.get(path):null;A.chk[r.id]={path,text:d?String(d.text||d.title||(d.photo?'(photo)':'(no text)')):null};}
      else if(a==='admremove'){const k=A.chk[r.id];if(!k||!k.path)return;await fb.del(k.path);k.removed=true;toast('Removed.');}
      else{await fb.del('reports/'+r.id);A.rep=A.rep.filter(x=>x.id!==r.id);toast('Report closed.');}
    }catch(err){toast('Couldn’t do that ('+((err&&err.code)||'error')+').');}
    render();return;}
  if(a==='kinseg'){view.kinSeg=b.dataset.seg;if(view.kinSeg==='feed')loadFeed(false);render();return;}
  if(a==='share'){const url=location.origin+location.pathname+'?add='+social.myCode;const text='Join me on KinnFit so we can keep each other moving. My code is '+social.myCode+'.';
    if(navigator.share){try{await navigator.share({title:'KinnFit',text:text,url:url});}catch(err){}}else{try{await navigator.clipboard.writeText(text+' '+url);toast('Invite link copied. Paste it in WhatsApp or anywhere.');}catch(err){toast('Your code is '+social.myCode);}}return;}
  if(a==='copycode'){try{await navigator.clipboard.writeText(social.myCode);toast('Code copied.');}catch(err){toast('Your code is '+social.myCode);}return;}
  if(a==='accept'){const u=b.dataset.uid;once('acc'+u,()=>acceptReq(u));return;}
  if(a==='decline'){try{await fb.del(`requests/${b.dataset.uid}_${U.uid}`);toast('Request declined.');}catch(err){}return;}
  if(a==='cancelreq'){try{await fb.del(`requests/${U.uid}_${b.dataset.uid}`);toast('Request cancelled.');}catch(err){}return;}
  if(a==='friend'){view.confirm=null;view.fmenu=false;view.sheet={type:'friend',uid:b.dataset.uid};renderLayer();return;}
  if(a==='unfriend'){view.fmenu=false;view.confirm='unfriend';renderLayer();return;}
  if(a==='block'){if(!view.sheet||view.sheet.type!=='friend'){view.fmenu=false;view.sheet={type:'friend',uid:b.dataset.uid};}view.fmenu=false;view.confirm='block';renderLayer();return;}
  if(a==='confirmno'){view.confirm=null;renderLayer();return;}
  if(a==='unfriendyes'){const id=b.dataset.uid;view.sheet=null;view.confirm=null;renderLayer();await removeFriend(id);toast('Removed from your friends.');return;}
  if(a==='blockyes'){const id=b.dataset.uid;if(!S.blocked.includes(id))S.blocked.push(id);saveUser({blocked:fb.arrAdd(id)});view.sheet=null;view.confirm=null;renderLayer();await removeFriend(id);
    const c=social.chats.find(x=>x.id===view.chat);if(c&&c.type==='dm'&&c.members.includes(id))closeChat();else renderMsgs();toast('Blocked. You won’t see their messages.');return;}
  if(a==='dm'){const u=b.dataset.uid;once('dm'+u,()=>openDM(u));return;}
  if(a==='nudge'){const uid=b.dataset.uid,key='kinn-nudge-'+uid+'-'+today();if(ls.get(key)){toast('You already nudged them today.');return;}
    if(busy.has('nudge'))return;busy.add('nudge');ls.set(key,'1');try{const id=await openDM(uid);if(id&&U){await sendMsg(NUDGES[+b.dataset.i]);toast('Nudge sent.');}else ls.del(key);}finally{setTimeout(()=>busy.delete('nudge'),800);}return;}
  if(a==='openchat'){openChat(b.dataset.id);return;}
  if(a==='closechat'){closeChat();return;}
  if(a==='groupinfo'){view.sheet={type:'groupinfo',id:view.chat};renderLayer();return;}
  if(a==='gremove'){const c=social.chats.find(x=>x.id===view.sheet.id);if(!c)return;const id=b.dataset.uid;
    try{await fb.update('chats/'+c.id,{members:fb.arrDel(id),admins:fb.arrDel(id)});toast('Removed from the group.');}catch(err){toast('Only admins can remove people.');}
    setTimeout(renderLayer,150);return;}
  if(a==='leave'){const c=social.chats.find(x=>x.id===view.sheet.id);if(!c||busy.has('leave'))return;busy.add('leave');
    try{const others=c.members.filter(m=>m!==U.uid);
      // If you're the only admin, hand admin to the next member first.
      if(c.type==='group'&&(c.admins||[]).length===1&&c.admins[0]===U.uid&&others.length) await fb.update('chats/'+c.id,{admins:fb.arrAdd(others[0])});
      view.leaving=c.id; await fb.update('chats/'+c.id,{members:fb.arrDel(U.uid),admins:fb.arrDel(U.uid)});
      view.sheet=null;renderLayer();closeChat();toast('You left '+(c.name||'the group')+'.');}
    catch(err){toast('Couldn’t leave. Check your connection.');}finally{busy.delete('leave');}return;}
  if(a==='msg'){view.msgAction=view.msgAction===b.dataset.id?null:b.dataset.id;renderMsgs();return;}
  if(a==='chatphoto'){const cid=view.chat;if(!cid||(social.chats.find(x=>x.id===cid)||{}).type!=='dm')return;pickImage(f=>{toast('Preparing your photo…');shrinkImage(f,{max:1080,maxBytes:150000,quality:0.72}).then(d=>sendPhotoMsg(cid,d)).catch(er=>toast((er&&er.message)||'Couldn’t use that image.'));});return;}
  if(a==='delmsg'){const cid=view.chat,mid=b.dataset.id,m=social.msgs.find(x=>x.id===mid);try{await fb.del(`chats/${cid}/messages/${mid}`);view.msgAction=null;
    // If it was the last message, the chat list no longer shows its text.
    const c=social.chats.find(x=>x.id===cid);if(c&&m&&c.lastBy===U.uid&&c.lastText===String(m.text).slice(0,90))fb.update('chats/'+cid,{lastText:'Message deleted',lastAt:c.lastAt||fb.now(),lastBy:U.uid}).catch(()=>{});
  }catch(err){toast('Couldn’t delete the message.');}return;}
  if(a==='report'){const m=social.msgs.find(x=>x.id===b.dataset.id);if(!m)return;view.sheet={type:'report',chat:view.chat,msg:m.id,about:m.from,text:m.text};view.msgAction=null;renderMsgs();renderLayer();return;}
  // TS-01: report comments, posts/stories and friend profiles too.
  if(a==='cmtreport'){const c=(cmtCache[b.dataset.uid+'/'+b.dataset.id]||[]).find(x=>x.id===b.dataset.cid);if(!c)return;view.sheet={type:'report',title:'Report comment',chat:'comment',msg:`public/${b.dataset.uid}/events/${b.dataset.id}/comments/${c.id}`,about:c.from,text:String(c.text||'')};renderLayer();return;}
  if(a==='postreport'){const u=b.dataset.uid;if($('#storylayer')&&$('#storylayer').innerHTML)closeStories();view.sheet={type:'report',title:'Report post',chat:'post',msg:`public/${u}/events/${b.dataset.id}`,about:u,text:(personName(u)+': '+(b.dataset.text||'(photo or activity)'))};renderLayer();return;}
  if(a==='freport'){const u=b.dataset.uid,p=social.pubs[u]||{};view.fmenu=false;view.sheet={type:'report',title:'Report profile',chat:'profile',msg:u,about:u,text:'Profile: '+(p.name||'Someone')+(p.username?' (@'+p.username+')':'')};renderLayer();return;}
  if(a==='rreason'){view.sheet.reason=b.dataset.v;const note=$('#repnote')?$('#repnote').value:'';renderLayer();$('#repnote').value=note;return;}
});

// ---------------- start ----------------
window.addEventListener('online',()=>{online=true;render();});
// v3.2.4: if the app stays open past midnight (or comes back from the background on a new day), move the screen to the new day.
let shownDay=today();
function checkNewDay(){if(today()===shownDay)return;shownDay=today();if(view.screen==='app'&&U){render();onTabEnter();}}
setInterval(checkNewDay,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkNewDay();pushStatusSoon(3000);}});
window.addEventListener('focus',checkNewDay);
document.addEventListener('submit',e=>{const f=e.target.closest&&e.target.closest('.cmtform');if(!f)return;e.preventDefault();const i=f.querySelector('.cmtin');postComment(f.dataset.uid,f.dataset.id,i.value,i);});
// v3.1: block pinch-zoom (iPhone Safari ignores user-scalable=no).
['gesturestart','gesturechange','gestureend'].forEach(t=>document.addEventListener(t,e=>{if(e.target&&e.target.closest&&e.target.closest('.maplibregl-map'))return;e.preventDefault();},{passive:false}));
document.addEventListener('touchmove',e=>{if(e.target&&e.target.closest&&e.target.closest('.maplibregl-map'))return;if(e.touches.length>1||(e.scale&&e.scale!==1))e.preventDefault();},{passive:false});
{let sx=null;document.addEventListener('touchstart',e=>{sx=e.target.closest('#welcome')?e.touches[0].clientX:null;},{passive:true});
 document.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)<50)return;const i=view.welcome||0;view.welcome=dx<0?Math.min(2,i+1):Math.max(0,i-1);render();},{passive:true});}
window.addEventListener('offline',()=>{online=false;render();});
window.addEventListener('keydown',e=>{if(storyState&&!view.sheet){if(e.key==='Escape'){closeStories();return;}if(e.key==='ArrowRight'){storyStep(1);return;}if(e.key==='ArrowLeft'){storyStep(-1);return;}}if(e.key==='Escape'&&hud.open&&!view.sheet){if(hud.page==='host'){hud.page='list';hud.edit=null;destroyMaps();renderHud(true);loadHuddles(false);}else closeHuddles();return;}if(e.key==='Escape'&&view.hmenu){view.hmenu=false;renderLayer();return;}if(e.key==='Escape'&&view.fmenu){view.fmenu=false;renderLayer();const mb=document.querySelector('.morebtn');if(mb)mb.focus();return;}if(e.key==='Escape'){if(view.sheet&&view.sheet.type!=='onboard'){view.sheet=null;renderLayer();}else if(view.hudchat)closeHudChat();else if(view.chat)closeChat();}});
// ---------------- phone notifications (web push through the kinnfit-push worker) ----------------
// The worker checks each item in the database with the sender's own login, then pings the other person's phone.
const PUSH_URL=String(CFG.pushUrl||'').replace(/\/$/,''), PUSH_KEY=CFG.pushKey||'';
const PUSH_KINDS=[['msg','Messages'],['cmt','Comments and replies'],['req','Friend requests'],['hud','Clubs'],['rem','Health reminders']];
let pushBusy=false;
const pushReady=()=>!!(PUSH_URL&&PUSH_KEY&&(!fb.isMock||CFG.pushTest));
const pushOK=()=>pushReady()&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const pushNeedsInstall=()=>pushReady()&&isIOS()&&!isStandalone();
const pushOn=()=>!!(U&&ls.get('kinn-push')===U.uid&&window.Notification&&Notification.permission==='granted');
function pushKey(){const s=PUSH_KEY.replace(/-/g,'+').replace(/_/g,'/'),b=atob(s+'==='.slice((s.length+3)%4)),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
async function pushCall(path,body){
  const t=await fb.idToken(); if(!t) throw new Error('not logged in');
  const r=await fetch(PUSH_URL+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body),keepalive:true});
  if(!r.ok) throw new Error('push '+r.status); return r.json();
}
// Fire and forget: a notification failing must never stop a message or comment.
function pushSend(body){ if(!pushReady()||!U||deleting) return; pushCall('/send',body).catch(()=>{}); }
async function pushReg(){ const reg=await navigator.serviceWorker.ready; return reg; }
async function pushSubscribe(){
  const reg=await pushReg(); let sub=await reg.pushManager.getSubscription();
  // A subscription made with a different key can't be used; replace it.
  if(sub&&sub.options&&sub.options.applicationServerKey){const k=new Uint8Array(sub.options.applicationServerKey),m=pushKey();if(k.length!==m.length||k.some((x,i)=>x!==m[i])){await sub.unsubscribe().catch(()=>{});sub=null;}}
  if(!sub) sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushKey()});
  await pushCall('/sub',{sub:sub.toJSON(),off:S.pushOff||[]});
  ls.set('kinn-push',U.uid); ls.set('kinn-push-sync',today());
  pushStatus(true);
}
async function enablePush(){
  if(pushNeedsInstall()){view.sheet={type:'install'};renderLayer();toast('On iPhone, add KinnFit to your home screen first. Then open it from the icon and turn notifications on.');return;}
  if(!pushOK()){toast('This browser can’t show notifications. Try Chrome on Android, or Safari on iPhone after adding KinnFit to your home screen.');return;}
  if(pushBusy) return; pushBusy=true; render();
  try{
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){toast(perm==='denied'?'Notifications are blocked for KinnFit. Allow them in your phone or browser settings, then try again.':'Notifications are still off.');return;}
    await pushSubscribe(); ls.set('kinn-push-dismiss','1');
    toast('🔔 Notifications are on. Pings for friends, plus up to 2 gentle reminders a day.');
  }catch(e){console.warn(e);toast('Couldn’t turn on notifications. Check your connection and try again.');}
  finally{pushBusy=false;render();}
}
// Turns notifications off for this phone (also used when logging out or deleting the account).
async function disablePush(quiet,all){
  try{
    let sub=null; if('serviceWorker' in navigator&&navigator.serviceWorker.controller){const reg=await Promise.race([pushReg(),new Promise(r=>setTimeout(()=>r(null),2000))]); sub=reg&&await reg.pushManager.getSubscription();}
    if(pushReady()&&(sub||all)) await Promise.race([pushCall('/unsub',all?{all:true}:{endpoint:sub.endpoint}).catch(()=>{}),new Promise(r=>setTimeout(r,3000))]);
    if(sub) await sub.unsubscribe().catch(()=>{});
  }catch(e){}
  ls.del('kinn-push'); ls.del('kinn-push-sync');
  if(!quiet){toast('Notifications are off on this phone.');render();}
}
// Once a day, re-send this phone's subscription (it can change), so notifications keep working.
async function pushSync(){
  if(!pushReady()||!U||ls.get('kinn-push')!==U.uid) return;
  if(!window.Notification||Notification.permission!=='granted'){ls.del('kinn-push');return;}
  if(ls.get('kinn-push-sync')===today()){pushStatus();return;}
  try{await pushSubscribe();}catch(e){}
}
// Reminders: send a tiny summary of today (which meals are logged, glasses, moved or not, streak) so the
// worker can skip reminders you don't need. Only while notifications are on.
let pushStatusT=null;
function pushStatusSoon(ms){ if(!pushOn()) return; clearTimeout(pushStatusT); pushStatusT=setTimeout(()=>pushStatus(),ms==null?15000:ms); }
async function pushStatus(force){
  if(!pushReady()||!pushOn()||!U||!S.profile||deleting) return;
  try{
    const k=today(), meals=[...new Set((S.food[k]||[]).map(f=>f.slot).filter(Boolean))], off=S.pushOff||[];
    const wd=lastWorkoutDay();
    const body={day:k,meals,water:S.water[k]||0,moved:movedOn(k),streak:activity().streak,name:firstName(myName()),p:targets().p,tz:-new Date().getTimezoneOffset(),lim:off.includes('rem')?0:(S.remN||2),woAt:wd?Date.parse(wd+'T12:00:00'):0};
    const sig=JSON.stringify(body), at=+(ls.get('kinn-pst-at')||0);
    if(!force&&sig===ls.get('kinn-pst')&&Date.now()-at<30*60000) return;
    await pushCall('/status',body); ls.set('kinn-pst',sig); ls.set('kinn-pst-at',String(Date.now()));
  }catch(e){}
}
function pushKinds(){
  const off=S.pushOff||[];
  const n=S.remN||2;
  return PUSH_KINDS.map(k=>`<div class="row between pushkind"><span>${k[1]}${k[0]==='rem'?'<span class="small-note" style="display:block;font-weight:600">Breakfast, water and move nudges. Never after 10 pm.</span>':''}</span><button class="switch" role="switch" aria-checked="${!off.includes(k[0])}" data-act="pushkind" data-k="${k[0]}" aria-label="${k[1]}"><span></span></button></div>`).join('')
    +(off.includes('rem')?'':`<div class="row between pushkind"><span>How often</span><div class="seg" style="grid-template-columns:repeat(2,auto)" role="tablist" aria-label="Reminders a day">${[[1,'1 a day'],[2,'Up to 2']].map(o=>`<button role="tab" aria-selected="${n===o[0]}" data-act="remn" data-n="${o[0]}">${o[1]}</button>`).join('')}</div></div>`);
}
function pushRow(){
  if(!pushReady()) return '';
  const title='<span style="font-weight:700">Phone notifications';
  if(pushNeedsInstall()) return `<div class="row between">${title}<span class="small-note" style="display:block;font-weight:600">On iPhone, add KinnFit to your home screen first, then turn this on there</span></span><button class="chip" data-act="sheet" data-sheet="install" style="white-space:nowrap;flex-shrink:0">Show me</button></div>`;
  if(!pushOK()) return `<div class="row between">${title}<span class="small-note" style="display:block;font-weight:600">This browser can’t show notifications</span></span></div>`;
  const on=pushOn(), blocked=Notification.permission==='denied';
  return `<div class="row between">${title}<span class="small-note" style="display:block;font-weight:600">${blocked?'Blocked in your phone or browser settings. Allow notifications for KinnFit there.':on?'On for this phone':'Messages, comments, requests, Clubs and gentle reminders'}</span></span><button class="switch" role="switch" aria-checked="${on}" data-act="push" aria-label="Phone notifications" ${pushBusy?'disabled':''}><span></span></button></div>${on?`<div class="pushkinds">${pushKinds()}</div>`:''}`;
}
function pushCard(){
  if(!pushOK()||pushNeedsInstall()||pushOn()||ls.get('kinn-push-dismiss')||!social.friends.length) return '';
  if(window.Notification&&Notification.permission==='denied') return '';
  return `<div class="banner installb pushb"><span>🔔 Get pings for messages, plus gentle health reminders (max 2 a day).</span><button data-act="push" ${pushBusy?'disabled':''}>Turn on</button><button class="x" data-act="pushdismiss" aria-label="Not now" style="background:transparent">×</button></div>`;
}
// Tapping a notification opens the right place: ?go=chat:ID, post:OWNER:ID, people, hud:ID.
let pendingGo=null;
function handleGo(g){
  if(!g) return; if(!U||view.screen!=='app'){pendingGo=g;return;} pendingGo=null;
  const p=String(g).split(':'), k=p[0], ok=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(x);
  if(view.sheet){view.sheet=null;renderLayer();}
  if(k==='chat'&&ok(p[1])){ if(hud.open) closeHuddles(); if(view.chat!==p[1]){view.tab='chats';normTab();render();
    // Wait (up to 4 s) for the chat list on a cold start, so the header shows the right name.
    let n=0; const go=()=>{ if(social.chats.find(c=>c.id===p[1])||++n>20){ if(view.chat!==p[1]) openChat(p[1]); } else setTimeout(go,200); }; go(); } }
  else if(k==='post'&&ok(p[1])&&ok(p[2])){ if(hud.open) closeHuddles(); if(view.chat) closeChat(); view.tab='home';normTab();render();view.sheet={type:'cmts',uid:p[1],id:p[2]};renderLayer();loadComments(p[1],p[2]); }
  else if(k==='today'){ if(hud.open) closeHuddles(); if(view.chat) closeChat(); view.tab='today';normTab();render();window.scrollTo(0,0); }
  else if(k==='people'){ if(hud.open) closeHuddles(); if(view.chat) closeChat(); view.tab='people';normTab();render();window.scrollTo(0,0); }
  else if(k==='hud'&&ok(p[1])){ if(view.chat) closeChat(); openHudById(p[1]); }
}
async function openHudById(id){
  let h=hud.rows.find(x=>x.id===id);
  if(!h){ try{const d=await fb.get('huddles/'+id); if(!d){toast('This Club is no longer around.');return;} h=Object.assign({},d,{id}); hud.rows.push(h);}catch(e){toast('Couldn’t open the Club. Check your connection.');return;} }
  openHuddleSheet(id); if(h.by===U.uid&&h.mode==='ask') loadHostAsks();
}
if('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.kinnGo) handleGo(e.data.kinnGo);});
try{const go=new URLSearchParams(location.search).get('go');if(go){pendingGo=go;history.replaceState(null,'',location.pathname);}}catch(e){}
try{const add=new URLSearchParams(location.search).get('add');if(add){sessionStorage.setItem('kinn-add',add);ls.set('kinn-add',add);history.replaceState(null,'',location.pathname);}}catch(e){}
// Email verification: once they tap the link and come back to KinnFit, sign them in automatically —
// no "I've verified" tap, no log out / log in. We re-check on a timer and whenever the app regains focus.
let verifyTimer=null, verifyBusy=false;
async function checkVerified(auto){
  if(!U||view.screen!=='verify'||verifyBusy) return false;
  verifyBusy=true;
  try{
    const u=await fb.refreshUser();
    if(u&&u.emailVerified){ stopVerifyWatch(); U=u; view.authMsg=''; loadAll(); return true; }
    if(!auto){ view.authMsg='Not verified yet. Tap the link in the email, then come back here.'; view.authOk=false; render(); }
  }catch(e){ if(!auto){ view.authMsg=authError(e); view.authOk=false; render(); } }
  finally{ verifyBusy=false; }
  return false;
}
function onVerifyFocus(){ if(!document.hidden) checkVerified(true); }
function startVerifyWatch(){
  stopVerifyWatch();
  verifyTimer=setInterval(()=>{ if(!document.hidden) checkVerified(true); }, 4000);
  document.addEventListener('visibilitychange', onVerifyFocus);
  window.addEventListener('focus', onVerifyFocus);
}
function stopVerifyWatch(){
  if(verifyTimer){ clearInterval(verifyTimer); verifyTimer=null; }
  document.removeEventListener('visibilitychange', onVerifyFocus);
  window.removeEventListener('focus', onVerifyFocus);
}
applyTheme();
const keyMissing=!CFG.firebase||!CFG.firebase.apiKey||/PASTE/.test(CFG.firebase.apiKey);
if(keyMissing&&!fb.isMock){view.screen='setup';render();}
else{
  fb.init(CFG.firebase, CFG.appCheckKey);
  fb.onPending(n=>{const was=pendingWrites;pendingWrites=n;if((was>0)!==(n>0)&&view.screen==='app'){const el=document.querySelector('.syncpill');if(!el||!n)render();}});
  fb.onUser(u=>{
    if(!u){stopVerifyWatch();U=null;S=emptyState();social={friends:[],pubs:{},pubsAt:0,reqIn:[],reqOut:[],chats:[],msgs:[],myCode:''};lastPub='';view.screen='auth';view.tab='home';render();return;}
    U=u;
    if(!u.emailVerified){view.screen='verify';view.authMsg='';render();startVerifyWatch();return;}
    loadAll();
  });
}
if('serviceWorker' in navigator && !fb.isMock){window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{});});}
