import * as fb from './fb.js';
import {plural,esc,dayKey,addDays,today,fmt,r1,num,MON,short,validDay,ageOn,fmtTime,ago,cleanLink,cleanBio,bioLinkHTML} from './ui4/core/format.js';
import {pic, guardPhotos, brokenPhotos, cropKey} from './ui4/core/photo.js';
import {$,ls,announce,layerInert,tabWrap,FOCUSABLE,dialogName} from './ui4/core/dom.js';
import {icon as K_ICON} from './ui4/icons.js';
import * as K from './ui4/shell.js';
import * as KF from './ui4/kf.js';
import * as ST from './ui4/states.js';
import {toastHTML,toastActionHTML,TOAST_MS,TOAST_ACTION_MS,TOAST_FOCUS_MS,dismissOnTouch} from './ui4/core/toast.js';
import * as P1 from './ui4/p1.js';
import * as P2 from './ui4/p2.js';
import * as SC from './ui4/storycam.js';
import * as DS from './ui4/discover.js';
import * as P3 from './ui4/p3.js';
import * as P4 from './ui4/p4.js';
import * as CR4 from './ui4/crew.js';
import * as P5 from './ui4/p5.js';
import * as P8 from './ui4/p8.js';
import * as TD from './ui4/trackday.js';
import * as P6 from './ui4/p6.js';
import * as P7 from './ui4/p7.js';
import * as SF from './ui4/safety.js';
import * as V6 from './ui6/core.js'; // v6: shared api + click router for ui6 modules
import {initPreview as v6Preview} from './ui6/flags.js';
import * as BLR from './ui6/blr.js'; // v6 nav: Bengaluru hooks (Kin cards, Club › Pods, Create tiles); empty while their switches are off
import * as NAV from './ui6/nav.js'; // v6 nav: Kin Crew | Communities, solo Kin, Crew page extras, scan a code
import * as CH6 from './ui6/chal.js'; // v5.1.0: monthly community challenges
import * as LAP from './ui6/lap.js'; // The Lap: rings that close, the opening, banners that grow, the streak celebration
import * as NP from './ui6/newp.js'; // v5.1.0: new people, and which notices ring the phone
import * as POST from './ui6/post.js'; // v6.2.0: one post being saved, with a real Cancel
import {unflatRoute} from './ui4/log.js';
import {usernameProblem,squash,IMPOSTER,okNameRules,nameHint} from './ui4/setup.js';
import {morph} from './ui4/core/morph.js';
import {keepWipe} from './ui4/core/keep.js'; // v6.1.0
import {isOpen as pageOpen,onClose as onPageClose} from './ui4/core/pages.js';
import * as TAP from './ui4/core/tap.js';
import {watchKeyboard} from './ui4/core/keyboard.js';
import {confirmDialog} from './ui4/core/dialog.js';
import {heightField,wireHeight} from './ui4/core/height.js';
import {wirePinch} from './ui4/pinch.js';

const CFG = window.KINN_CONFIG || {};
const VERSION = '6.5.0';
const APP = 'KinnFit';
// v4.0.0-alpha.3: bumped so every existing account sees the "We've updated our terms" screen once (LC-10). The change list is TERMS_CHANGES in ui4/auth.js.
// v4.0.0 (pre-release review): bumped again so everyone sees the new 4.0 text once (Clubs areas, challenges, couple sharing, close friends, reports and suspension).
// v4.1.0: bumped so everyone agrees once to the clubs, Discover, levels and monthly report text (owner decision, 4 Dec 2026).
const TERMS_VERSION = '2026-12-12'; // v5.0.2: public posts show your city, new people see public accounts to add. v4.2: privacy notice adds profile bio and link, 24-hour stories, posts that stay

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
const ACTIVITY = [['Mostly sitting',1.2],['Light (1–3 days a week)',1.375],['Moderate (3–5 days)',1.55],['Very active (6–7 days)',1.725]];
const GOALS = [['lose','Lose fat',-400],['keep','Stay where I am',0],['gain','Build muscle',250]];
const FEEDBACK_TYPES = ['Idea','Bug','Slow loading','Lost data','Stats','Something else'];
const REPORT_REASONS = SF.REASON_LABELS; // v4.0.0-alpha.8 (LC-11): one list for every surface, in ui4/safety.js (child safety first; adds hate, self-harm and intimate images)

// ---------------- helpers ----------------
// Pick an image file from the device.
function pickImage(cb,opt){const i=document.createElement('input');i.type='file';i.accept='image/*';if(opt&&opt.camera){i.capture='environment';}i.onchange=()=>{const f=i.files&&i.files[0];i.value='';if(f)cb(f);};i.click();}
// Shrink + compress an image to a small JPEG data URL. Square center-crop for avatars; fit-to-max for photos.
// v4.5.0 (owner): post and story photos in very high quality at a moderate size. A big camera picture is halved step by
// step with high-quality smoothing (sharp, no jagged edges), then saved at the best JPEG quality that fits the size limit;
// only if even 0.6 does not fit does the picture get a little smaller. Profile photos and others keep the simple path.
const PHOTO_HQ={max:1440,maxBytes:210000};
// D-23 (swarm 2026-12-25): WebKit gives up on a canvas over 16.7 million pixels and answers "data:,"; no canvas here is bigger than 4096 px a side.
const CANVAS_MAX=4096;
const jpegOk=d=>typeof d==='string'&&/^data:image\/jpeg;base64,./.test(d);
// v5.0.2 (owner): a camera post or story is saved at full quality first (up to 1920 px), then after 24 hours the author's app
// saves it again at PHOTO_HQ (1440 px, best JPEG quality that fits): still sharp, a third of the size. Rules: PHOTO_FULL_MAX.
const PHOTO_FULL={max:1920,maxBytes:680000};
// A stored photo made smaller (same picture, PHOTO_HQ size). Small ones come back as they are.
function downsizePhoto(d,o){o=o||{};const over=o.over||PHOTO_HQ.maxBytes+5000;if(typeof d!=='string'||d.length<=over)return Promise.resolve(d);
  return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{try{const r=bestFit(img,img.naturalWidth,img.naturalHeight,PHOTO_HQ.max,PHOTO_HQ.maxBytes);r?resolve(r):reject(new Error('too large'));}catch(e){reject(e);}};img.onerror=()=>reject(new Error('Couldn’t read that image.'));img.src=d;});}
// v5.0.1 (owner): a post photo is square and a story fills the phone screen (9:16). The middle of the picture is kept.
const POST_RATIO=1, STORY_RATIO=9/16;
function cropBox(w,h,ratio){if(!ratio)return {x:0,y:0,w,h};let cw=w,ch=Math.round(w/ratio);if(ch>h){ch=h;cw=Math.round(h*ratio);}return {x:Math.round((w-cw)/2),y:Math.round((h-ch)/2),w:cw,h:ch};}
function bestFit(img,w,h,max,maxBytes){
  let sc=Math.min(1,max/Math.max(w,h));
  for(let round=0;round<5;round++){
    const tw=Math.max(1,Math.round(w*sc)),th=Math.max(1,Math.round(h*sc));
    let src=img,sw=w,sh=h;
    while(sw/2>=tw*1.5){const f=Math.min(0.5,CANVAS_MAX/Math.max(sw,sh)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(sw*f));c.height=Math.max(1,Math.round(sh*f));const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,c.width,c.height);src=c;sw=c.width;sh=c.height;}
    const cv=document.createElement('canvas');cv.width=tw;cv.height=th;const ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,tw,th);ctx.imageSmoothingQuality='high';ctx.drawImage(src,0,0,tw,th); // D-23: white behind a transparent picture
    // v6.2.0: the best quality that fits is found by halving (at most 5 tries) instead of trying 92, 88, 84 … in turn (up to 9).
    // The picture saved is the same whenever a lower quality makes a smaller file (as JPEG does); each try is a full encode.
    const d=POST.bestQuality(q=>cv.toDataURL('image/jpeg',q/100),maxBytes); if(d&&!jpegOk(d)) throw new Error('Couldn’t process that image. Try a smaller one.'); /* D-23: "data:," is refused */ if(d) return d;
    sc*=0.85;
  }
  return null;
}
function shrinkImage(file,opt){opt=opt||{};if(opt.hq){return new Promise((resolve,reject)=>{
    if(!file||!/^image\//.test(file.type)){reject(new Error('Please pick an image.'));return;}
    const img=new Image(),url=URL.createObjectURL(file);
    img.onload=()=>{URL.revokeObjectURL(url);try{const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h){reject(new Error('Couldn’t read that image.'));return;}
      let src=img,sw=w,sh=h; if(opt.ratio){const b=cropBox(w,h,opt.ratio);const f=Math.min(1,CANVAS_MAX/Math.max(b.w,b.h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.w*f));c.height=Math.max(1,Math.round(b.h*f));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(img,b.x,b.y,b.w,b.h,0,0,c.width,c.height);src=c;sw=c.width;sh=c.height;} // D-23: the crop is drawn straight into a canvas of at most 4096 px
      const PQ=opt.full?PHOTO_FULL:PHOTO_HQ; const d=bestFit(src,sw,sh,opt.max||PQ.max,opt.maxBytes||PQ.maxBytes); /* v5.0.2: full quality for camera posts; covers ask for a smaller size */ if(!d){reject(new Error('That image is too large even after shrinking. Try a different one.'));return;} resolve(d);}catch(e){reject(e);}};
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Couldn’t read that image.'));};
    img.src=url;});}
  const square=!!opt.square,max=opt.max||256,maxBytes=opt.maxBytes||0;let q=opt.quality||0.72;
  return new Promise((resolve,reject)=>{
    if(!file||!/^image\//.test(file.type)){reject(new Error('Please pick an image.'));return;}
    const img=new Image(),url=URL.createObjectURL(file);
    img.onload=()=>{URL.revokeObjectURL(url);try{
      const w=img.naturalWidth,h=img.naturalHeight; if(!w||!h){reject(new Error('Couldn’t read that image.'));return;}
      const cv=document.createElement('canvas'),ctx=cv.getContext('2d');
      if(square){const s=Math.min(w,h),m=Math.min(max,CANVAS_MAX);cv.width=cv.height=m;ctx.fillStyle='#fff';ctx.fillRect(0,0,m,m);ctx.drawImage(img,(w-s)/2,(h-s)/2,s,s,0,0,m,m);}
      else{const sc=Math.min(1,Math.min(max,CANVAS_MAX)/Math.max(w,h));cv.width=Math.max(1,Math.round(w*sc));cv.height=Math.max(1,Math.round(h*sc));ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(img,0,0,cv.width,cv.height);}
      let data=cv.toDataURL('image/jpeg',q),guard=0;
      if(maxBytes){while(data.length>maxBytes&&q>0.4&&guard++<6){q-=0.1;data=cv.toDataURL('image/jpeg',q);}}
      if(!jpegOk(data)){reject(new Error('Couldn’t process that image. Try a smaller one.'));return;}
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
  const nudge=(key,shift)=>{const n=cropKey(cropSt,key,shift,cv.width); if(!n)return false; Object.assign(cropSt,n); cropClamp(); cropDraw(); const z=document.getElementById('cropzoom'); if(z)z.value=String(cropSt.scale/cropSt.min); return true;}; // D-37: no drag needed
  cv.onkeydown=e=>{ if(nudge(e.key,e.shiftKey)) e.preventDefault(); };
  const bm=document.getElementById('cropminus'), bp=document.getElementById('cropplus'); if(bm)bm.onclick=()=>nudge('-'); if(bp)bp.onclick=()=>nudge('+');
  cropDraw();
}
function cropResult(){const cv=document.getElementById('cropcv'); if(!cv)return null; let q=0.72, data=cv.toDataURL('image/jpeg',q), g=0; while(data.length>52000&&q>0.4&&g++<6){q-=0.1; data=cv.toDataURL('image/jpeg',q);} return (data.length>52000||!jpegOk(data))?null:data;} // D-23: "data:," (canvas too big) is refused
// Estimated 1-rep max. Only trustworthy up to about 12 reps, so higher reps count as 12 (light high-rep sets can't fake a "new best").
const e1rm = (w,r)=>w*(1+Math.min(r,12)/30);
// Numbers typed with a comma (72,4) are read as 72.4.
const bmiOf = (kg,cm)=>kg/((cm/100)*(cm/100));
const minHealthyKg = cm=>Math.ceil(18.5*(cm/100)*(cm/100)*10)/10;
const pairId = (a,b)=>a<b?a+'_'+b:b+'_'+a;
const rid = ()=>{const c='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';let s='';const a=crypto.getRandomValues(new Uint8Array(20));a.forEach(x=>s+=c[x%62]);return s;};
const COLORS = ['var(--kf-tint-mint)','var(--kf-tint-peach)','var(--kf-tint-lavender)','var(--kf-tint-butter)','var(--kf-tint-sky)','var(--kf-tint-rose)'];
const colorFor = uid=>{let h=0;for(const c of String(uid))h=(h*31+c.charCodeAt(0))>>>0;return COLORS[h%COLORS.length];};
function timeLabel(ms){if(!ms)return '';const d=new Date(ms);if(dayKey(d)===today())return d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});if(dayKey(d)===addDays(today(),-1))return 'Yesterday';return d.getDate()+' '+MON[d.getMonth()];}
function authError(e){
  const c=(e&&e.code)||'';
  if(c.includes('email-already-in-use')) return 'An account with this email already exists. Log in instead.';
  if(c.includes('invalid-email')) return 'That email address doesn’t look right.';
  if(c.includes('weak-password')) return 'Use at least 8 characters for your password.';
  if(c.includes('invalid-credential')||c.includes('wrong-password')||c.includes('user-not-found')) return 'Email or password is wrong. Try again or reset your password.';
  if(c.includes('too-many-requests')){view.tooMany=true;return 'Too many tries. Wait a few minutes and try again.';}
  if(c.includes('user-disabled')){view.suspended=true;return 'This account is suspended.';}
  if(c.includes('network')) return 'No internet connection. Check it and try again.';
  if(c.includes('requires-recent-login')) return 'For safety, enter your password again.';
  return 'Something went wrong. Check your connection and try again.';
}

// ---------------- state ----------------
let U = null;                 // signed-in user
let S = emptyState();         // the user's own data
let social = {friends:[], pubs:{}, pubsAt:0, reqIn:[], reqOut:[], chats:[], msgs:[], myCode:'', feed:[], feedLoaded:false, chatPlans:[], allPlans:[], admin:null};
let view = {screen:'loading', authMode:'signin', authMsg:'', tab:'home', kinSeg:'feed', foodSlot:slotForNow(), search:'', exOpen:null, gW:null, gR:null, sheet:null, chat:null, msgAction:null};
let deleting = false; let delStarting = false; // delStarting: this phone is writing the deleting marker (QA swarm D-01 review)          // true while the account is being deleted: no more saves
const busy = new Set();        // actions in progress, so a double tap can't run them twice
async function once(key, fn){ if(busy.has(key)) return; busy.add(key); try{ return await fn(); } finally { setTimeout(()=>busy.delete(key),350); } }
let unsubs = [], msgUnsub = null, pendingWrites = 0, online = navigator.onLine;
let importOffer = false;

function emptyState(){return {profile:null, theme:ls.get('kinn-theme')||'auto', custom:[], blocked:[], food:{}, weights:{}, sessions:[], acts:[], flags:{}, challenge:null, shareFeed:true, stats:null, favFoods:[], templates:[], restSec:90, avatar:null, water:{}, sleep:{}, sleepd:{}, wnote:{}, wmeta:{}, wins:[], favFriends:[], chatMute:[], notifSeenAt:0, bgoal:null, shareBday:false, private:true, away:false};}
function applyTheme(){const r=document.documentElement;if(S.theme==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',S.theme);
  document.querySelectorAll('meta[name="theme-color"]').forEach(m=>{const dark=S.theme==='auto'?/dark/.test(m.media):S.theme==='dark';m.content='#08080A'; /* v5.0 Monochrome: one dark theme */});}
let toastT; function toast(msg){const el=$('#toast');el.innerHTML=msg?toastHTML(msg):'';clearTimeout(toastT);if(msg)toastT=setTimeout(()=>toast(''),TOAST_MS);}

// ---------------- saving ----------------
// Every save changes only what changed (one food entry, one set, one field), so two phones never wipe each other's logs.
function dayWrite(k, data){
  if(!U||deleting) return Promise.resolve();
  const p=fb.set(`users/${U.uid}/days/${k}`, data, true).catch(e=>{if(U&&!deleting)toast('Couldn’t save. '+authError(e));});
  p.then(()=>shareSoon(k)); schedulePublish(); pushStatusSoon(); try{P6.onLog();CH6.onLog();}catch(e){} return p;
}
// v6.2.0 (BUG-077): an edit (take the old entry out, put the new one in) is one batch, so both halves land or neither does.
function dayEdit(k, field, oldItem, newItem){
  if(!U||deleting) return Promise.resolve();
  const path=`users/${U.uid}/days/${k}`;
  const p=fb.batch([{op:'set',path,data:{[field]:fb.arrDel(oldItem)},merge:true},{op:'set',path,data:{[field]:fb.arrAdd(newItem)},merge:true}]).catch(e=>{if(U&&!deleting)toast('Couldn’t save. '+authError(e));});
  p.then(()=>shareSoon(k)); schedulePublish(); pushStatusSoon(); try{P6.onLog();CH6.onLog();}catch(e){} return p;
}
const actRaw = a=>a._raw||(a.id?{id:a.id,kind:a.kind,min:a.min}:{kind:a.kind,min:a.min});
function addFoodEntry(k,e){S.food[k]=(S.food[k]||[]).concat([e]);return dayWrite(k,{food:fb.arrAdd(e)});}
function addSet(k,x){let s=S.sessions.find(z=>z.date===k);if(!s){s={date:k,sets:[]};S.sessions.push(s);S.sessions.sort((a,b)=>a.date<b.date?-1:1);}s.sets.push(x);return dayWrite(k,{sets:fb.arrAdd(x)});}
function addAct(k,kind,min,id){const raw={id:id||('a'+Date.now()),kind:kind,min:min};S.acts.push({date:k,kind:kind,min:min,id:raw.id,_raw:raw});return dayWrite(k,{acts:fb.arrAdd(raw)});}
function rmAct(a){S.acts=S.acts.filter(x=>x!==a);return dayWrite(a.date,{acts:fb.arrDel(actRaw(a))});}
// Profile and settings: write only the fields that changed (nested maps merge field by field).
// D-16: resolves true when saved, false when refused or failed (never throws), so callers can say "done" only when it is.
function saveUser(patch){
  if(!U||deleting||!patch) return Promise.resolve(false);
  return fb.set(`users/${U.uid}`, patch, true).then(()=>true,()=>false);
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
  if(S.strOff===true) body.strOff=true; // v6.3.0 (TS8): people who aren't friends can't comment or cheer (the rules read it here)
  if(S.away===true) body.away=true;
  if(lastAtPub) body.lastAt=lastAtPub;
  if(S.shareBday===true&&S.profile&&S.profile.dob) body.bday=S.profile.dob.slice(5);
  if(S.private===false){ const pals=DS.palsOf(social.friends,social.pubs); if(pals.length) body.pals=pals; } // v4.5.0: "people you may know"; only friends whose own account is public, never on a private account
  if(S.bio) body.bio=S.bio; if(S.link) body.link=S.link; // v4.2: profile bio and link (anyone who opens your profile can see them)
  const key=JSON.stringify(Object.assign({},body,{lastAt:0,photo:S.photo?'y':''}))+'|'+today();
  if(key===lastPub) return; lastPub=key;
  // SP-A3: a refused or failed write is tried again on the next publish, and "Private" never stands while the card stays public.
  fb.set(`public/${U.uid}`, Object.assign(body,{updatedAt:fb.now()})).catch(()=>{ if(lastPub===key) lastPub=''; if(body.private===true&&S.private===true) toast('Couldn’t make your public card private yet. KinnFit tries again when you’re online.'); });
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
function badName(n){const raw=String(n||''), l=raw.replace(/[\u00AD\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g,'').toLowerCase(), q=squash(raw), rtl=/[\u202A-\u202E\u2066-\u2069]/.test(raw);return /^ *kinn *$/.test(l)||/(kinnfit|kinn ?team|(^|[^a-z])(official|admin|moderator|support)s?([^a-z]|$))/.test(l)||IMPOSTER.test(q)||(rtl&&IMPOSTER.test([...q].reverse().join('')))||(raw!==''&&!okNameRules(raw))||hasBadWords(n);} // D-03: invisible characters, separators, 1/l for i and reversed text no longer slip past
const badBio=b=>{const q=squash(b);return IMPOSTER.test(q)||IMPOSTER.test([...q].reverse().join(''));}; // D-03: a bio can't pose as KinnFit

// ---------------- loading ----------------
// v5.3.0 (audit F1): one load at a time. Two auth events in a row used to run two loads and claim two friend codes at once.
let loadP=null, loadUid=null;
// code review: reuse a load only for the same account, and never wait on one for more than 60 s
function loadAll(){const id=U&&U.uid; if(loadP&&loadUid===id)return loadP; loadUid=id; const p=Promise.race([loadAllNow(id),new Promise(r=>setTimeout(r,60000))]).finally(()=>{if(loadP===p){loadP=null;loadUid=null;}}); loadP=p; return p;}
async function loadAllNow(forUid){
  const gone=()=>!U||U.uid!==forUid; // the account changed while this load waited
  stopVerifyWatch(); view.screen='loading'; render();
  try{
    // Load the profile, stats and the last 5 weeks of logs at the same time (faster first screen, fewer database reads).
    const recentFrom=addDays(today(),-35);
    const [u0,st,rows,susp,sentDoc]=await Promise.all([fb.get(`users/${U.uid}`),fb.get('stats/'+U.uid).catch(()=>null),fb.list(`users/${U.uid}/days`,{idFrom:recentFrom}),fb.get('suspended/'+U.uid).catch(()=>null),fb.get(`users/${U.uid}/private/sent`).catch(()=>null)]); // QA swarm D-34: the erasure list
    let u=u0;
    if(!u0&&ls.get('kinn-del-pending-'+U.uid)==='1'){view.finishDelete=true;view.screen='auth';render();return;} // QA swarm D-01 review: the record went but the sign-in did not
    // Review fix (age gate): the rules now refuse a users document without an adult dob. If the sign-up write never landed, recreate it from the date saved on this phone at sign-up; with no saved date nothing is written and setup asks for it.
    let saved=!!u0; // v5.3.0 (security review): the account record exists (or was just recreated), so a friend code can be claimed
    if(!u){u={termsVersion:TERMS_VERSION, termsAcceptedAt:fb.now(), createdAt:fb.now()}; /* QA swarm D-12: adult only with a dob */ const d0=ls.get('kinn-dob-'+U.uid); ls.del('kinn'+'-dob'); /* v5.3.1: the old one-for-every-account key is never read again */ if(d0){u.dob=d0; u.adult=true; try{await fb.set(`users/${U.uid}`,u,true);saved=true;}catch(e){}}}
    if(gone())return;
    S=emptyState(); S.hasUserDoc=saved;
    applyUserDoc(u); S.sentP=(sentDoc&&Array.isArray(sentDoc.paths))?sentDoc.paths.slice():[];
    // A delete that didn't finish: offer to finish it (F1-10).
    S.pendingDob=u.dob||null; // QA swarm D-01 review: a resumed delete needs the dob to re-set the marker
    if(u.deleting===true){view.finishDelete=true;view.screen='auth';render();return;}
    S.pendingDob=u.dob||null;
    S.stats=st||{joined:+u.createdAt>0?dayKey(+u.createdAt):today()}; // v5.0.5: createdAt is not a number yet when the record was made just above
    rows.forEach(addDayRow);
    S.sessions.sort((a,b)=>a.date<b.date?-1:1);
    // v4.0.0-alpha.8 (US-073): the owner marked this account suspended. Show the suspended screen (export and delete still work); nothing social starts.
    if(susp){view.suspended=true;view.banned=susp.ban===true;view.suspendedIn=true;view.suspDel=false;view.screen='auth';render();return;}
    // v5.3.0 (audit F1): with no saved profile and no date of birth the rules refuse any users write, so claiming a code here
    // dead-ended on "Something went wrong". Setup asks for the date of birth first; the code is claimed once the profile exists.
    social.myCode=(u.code&&u.codeV===2)?u.code:(saved?await claimCode(u.code):'');
    if(S.profile){try{await claimUsername();}catch(e){}}
    if(S.profile&&(!S.challenge||(S.challenge.v!==2&&!S.challenge.hidden))){S.challenge={start:today(),v:2};saveUser({challenge:S.challenge});}
    if(gone())return; // code review: never start one account's listeners on another account's data
    startListeners(); scheduleStats(); setTimeout(()=>P2.retryUnpublish(),4000); // v4.5.0: finish removing Discover copies after going private
    try{const old=JSON.parse(ls.get('kinn-tracker-v1')||'null');importOffer=!!(old&&!old.sample&&(Object.keys(old.food||{}).length||(old.sessions||[]).length||Object.keys(old.weights||{}).length))&&!ls.get('kinn-imported-'+U.uid);}catch(e){importOffer=false;}
    try{ls.del('kinn-workout-'+today());const wk=JSON.parse(ls.get(workoutKey())||'null');if(wk&&wk.ex)view.workout=wk;}catch(e){}
    try{P3.restore();}catch(e){}
    view.screen='app'; view.tab='home'; ls.set('kinn-was-in','1'); view.suspended=false; view.finishDelete=false;
    // Gates (LC-10, Take a break): updated terms first, then the "End your break?" prompt, then first-time setup.
    view.reconsent=P1.needsReconsent(u); let asked=false; try{asked=sessionStorage.getItem('kinn-break-asked')==='1';}catch(e){}
    view.breakPrompt=!!S.profile&&S.away===true&&!view.reconsent&&!asked&&!view.breakAsked;
    view.setup=null; if(!S.profile||P1.setupPending()) P1.startSetup(); // v6 start: also resume Join a community / Find your crew
    applyTheme(); render(); renderLayer();
    schedulePublish();
    loadOlderDays();
    pushSync(); if(pendingGo&&S.profile) setTimeout(()=>handleGo(pendingGo),300);
    // An invite link is remembered in this browser and in the account, so verifying the email in another tab doesn't lose it.
    let pend=null; try{pend=sessionStorage.getItem('kinn-add')||ls.get('kinn-add');}catch(e){}
    pend=pend||u.inviteCode||null;
    if(pend){try{sessionStorage.removeItem('kinn-add');}catch(e){} ls.del('kinn-add'); if(u.inviteCode) saveUser({inviteCode:fb.delField()}); ls.set('kinn-add',String(pend));view.tab='friends';render();} // v4.0.0-alpha.5 (F1-G9): an invite link opens a preview, never an automatic request
  }catch(e){
    console.error(e);
    if(String((e&&e.code)||'').includes('user-disabled')){view.suspended=true;view.screen='auth';render();return;}
    view.screen=online?'error':'offline'; view.errCode=(e&&e.code)||'unavailable'; render();
  }
}
function applyUserDoc(u){
  if(!u) return;
  S.closeFriends=Array.isArray(u.closeFriends)?u.closeFriends:[]; S.muted=Array.isArray(u.muted)?u.muted:[]; S.recapWeight=u.recapWeight===true; // v4.0.0-alpha.3
  S.xp=u.xp&&typeof u.xp==='object'?{best:+u.xp.best||0,seen:+u.xp.seen||0}:{best:0,seen:0}; // v2 E4: best XP seen and the last level announced (owner-only)
  if(u.profile){S.profile=u.profile; if(S.profile.dob) S.profile.age=ageOn(S.profile.dob);}
  if(u.theme) S.theme=u.theme;
  S.custom=u.custom||[]; S.blocked=u.blocked||[]; S.customEx=u.customEx||[]; if(Array.isArray(u.gym)) S.gym=u.gym;
  S.flags=u.flags||{}; S.bio=typeof u.bio==='string'?cleanBio(u.bio):''; S.link=(typeof u.link==='string'&&cleanLink(u.link))||''; S.photo=(typeof u.photo==='string'&&u.photo.slice(0,11)==='data:image/')?u.photo:null; S.pushOff=Array.isArray(u.pushOff)?u.pushOff:[]; S.remN=u.remN===1?1:2; S.challenge=u.challenge||null; S.favFoods=u.favFoods||[]; S.templates=u.templates||[]; S.restSec=u.restSec==null?90:u.restSec; S.avatar=u.avatar||null; S.wins=u.wins||[]; S.favFriends=u.favFriends||[]; S.chatMute=Array.isArray(u.chatMute)?u.chatMute:[]; S.notifSeenAt=u.notifSeenAt||0; S.sentN=u.sentN||[]; S.shareFeed=u.shareFeed!==false; S.bgoal=u.bgoal||null; S.shareBday=u.shareBday===true; S.shareWeight=u.shareWeight===true; S.reads=u.reads||{}; S.noNudge=u.noNudge===true;S.strOff=u.strOff===true; S.homeArea=u.homeArea||null; S.hAsks=u.hAsks||[]; S.hMine=u.hMine||[];S.kclubs=Array.isArray(u.kclubs)?u.kclubs:[];S.cposts=Array.isArray(u.cposts)?u.cposts.filter(x=>x&&typeof x.p==='string'):[];S.kasks=Array.isArray(u.kasks)?u.kasks:[]; S.hWait=u.hWait||[]; S.hsafe=u.hsafe===true; S.hrules=u.hrules===true; /* v4.0.0-alpha.6: my Clubs */ S.myCmts=u.myCmts||[]; S.username=(typeof u.username==='string')?u.username:null; S.private=u.private!==false; S.away=u.away===true; S.usernameChangedAt=(typeof u.usernameChangedAt==='number')?u.usernameChangedAt:0; S.routePriv=[200,300,500,1000].includes(u.routePriv)?u.routePriv:300; /* v4.0.0-alpha.7 (P6): couple categories, alert settings */ S.shareCats=(u.shareCats&&typeof u.shareCats==='object')?u.shareCats:null; S.sharePaused=u.sharePaused===true; S.alerts=(u.alerts&&typeof u.alerts==='object')?u.alerts:null; S.consentHist=Array.isArray(u.consentHist)?u.consentHist.slice(-10):[];
}
function clearDay(k){delete S.food[k];delete S.weights[k];delete S.water[k];delete S.sleep[k];delete S.sleepd[k];delete S.wnote[k];delete S.wmeta[k];S.sessions=S.sessions.filter(s=>s.date!==k);S.acts=S.acts.filter(a=>a.date!==k);}
// Speed 1.6: Firestore echoes the app's own saves back (local copy, then the server's confirmation). Redraw only when the data the app holds
// actually changed. daySig = everything clearDay/addDayRow touch for one day; USER_KEYS = every S field applyUserDoc writes (a test keeps it complete).
function daySig(k){return JSON.stringify([S.food[k],S.weights[k],S.water[k],S.sleep[k],S.sleepd[k],S.wnote[k],S.wmeta[k],S.sessions.filter(s=>s.date===k).map(s=>s.sets),S.acts.filter(a=>a.date===k).map(a=>a._raw)]);}
function daysChanged(rows){const ks=[...new Set(rows.map(r=>r.id))],was=ks.map(daySig).join('|');rows.forEach(r=>{clearDay(r.id);addDayRow(r);});S.sessions.sort((a,b)=>a.date<b.date?-1:1);return ks.map(daySig).join('|')!==was;}
const USER_KEYS=['alerts','avatar','away','bgoal','bio','blocked','challenge','chatMute','closeFriends','consentHist','cposts','custom','customEx','favFoods','favFriends','flags','gym','hAsks','hMine','hWait','homeArea','hrules','hsafe','kasks','kclubs','link','muted','myCmts','noNudge','notifSeenAt','photo','private','profile','pushOff','reads','recapWeight','remN','restSec','routePriv','sentN','shareBday','shareCats','shareFeed','sharePaused','shareWeight','strOff','templates','theme','username','usernameChangedAt','wins','xp'];
function userSig(){return JSON.stringify(USER_KEYS.map(k=>S[k]));}
function addDayRow(r){
  const k=r.id;
  if(r.food&&r.food.length) S.food[k]=r.food;
  if(r.weight!=null) S.weights[k]=r.weight;
  if(r.water) S.water[k]=r.water; if(r.sleep!=null) S.sleep[k]=r.sleep;
  if(r.sleepd&&typeof r.sleepd==='object') S.sleepd[k]=r.sleepd; if(typeof r.wnote==='string'&&r.wnote) S.wnote[k]=r.wnote; if(Array.isArray(r.wk)&&r.wk.length) S.wmeta[k]=r.wk; // v4.0.0-alpha.4: sleep detail, private weight note, workout list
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
  S.olderDone=true; try{render();}catch(e){} // v4.0.0-alpha.7: streak passes are worked out once the 180 days are in
  pushStatusSoon(500); // D-30: the streak is right now, send it
  try{P6.replayScores();CH6.replaySync();}catch(e){} // D-31 (+ community goals): a score update cut off by a closed tab is sent now
}
// v4.0.0-alpha.7: the Progress one-year range loads older logs once, from this phone's saved copy when it can.
async function loadDaysRange(from,to){
  const rows=await fb.list(`users/${U.uid}/days`,{idFrom:from,idTo:to,cacheFirst:true});
  rows.forEach(r=>{if(r.id<addDays(today(),-180)){clearDay(r.id);addDayRow(r);}});
  S.sessions.sort((a,b)=>a.date<b.date?-1:1); return rows.length;
}
// v5.3.0 (audit F1): the profile was just created in setup, so the friend code can be claimed now.
let codeBusy=false;
function laterCode(u){if(social.myCode||codeBusy||!u||!u.dob)return;if(u.code&&u.codeV===2){social.myCode=u.code;return;}codeBusy=true;claimCode(u.code).then(c=>{social.myCode=c;renderSoon();}).catch(()=>{}).finally(()=>{codeBusy=false;});}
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
    try{ if(await fb.get('usernames/'+name)) continue; await fb.batch(nameOps(name)); // D-12: one batch (the rule reads users/me after it)
      S.username=name; return name; }catch(e){ /* taken in a race, try next */ }
  }
  return null;
}
// D-12: the usernames/{id} create rule needs users/{me}.username == id after the write, so both go in one batch.
function nameOps(name,extra){return [{op:'set',path:'usernames/'+name,data:{uid:U.uid}},{op:'set',path:`users/${U.uid}`,data:Object.assign({username:name},extra||{}),merge:true}];}
// First @username (no cooldown stamp): claim it (create-only) and record it on the private doc, in one batch.
async function claimFirstUsername(next){
  next=slugName(next); const why=usernameProblem(next); if(why) return {err:why};
  try{ if(await fb.get('usernames/'+next)) return {err:'@'+next+' is taken. Try another.',taken:true}; }catch(e){}
  try{ await fb.batch(nameOps(next)); }catch(e){ return {err:'@'+next+' is taken. Try another.',taken:true}; }
  S.username=next;
  lastPub=''; schedulePublish(); return {ok:true,name:next};
}
// Change your handle later (F12-04): once every 30 days. The rules need usernameChangedAt == server time on the same write.
async function changeUsername(next){
  next=slugName(next); const why=usernameProblem(next); if(why) return {err:why};
  if(next===S.username) return {ok:true,name:next};
  if(!S.username) return claimFirstUsername(next);
  const until=(S.usernameChangedAt||0)+30*864e5;
  if(until>Date.now()) return {err:'You can change it again on '+new Date(until).toLocaleDateString('en-IN',{day:'numeric',month:'short'})+'.'};
  try{ if(await fb.get('usernames/'+next)) return {err:'@'+next+' is taken. Try another.',taken:true}; }catch(e){}
  const old=S.username;
  try{ await fb.batch(nameOps(next,{usernameChangedAt:fb.now()})); } // D-12: one batch
  catch(e){ return {err:'@'+next+' is taken, or you changed it recently. Try again later.',taken:true}; }
  S.username=next; S.usernameChangedAt=Date.now();
  if(old&&old!==next) fb.del('usernames/'+old).catch(()=>{});
  lastPub=''; schedulePublish(); return {ok:true,name:next};
}
function workoutKey(){return 'kinn-workout-'+(U?U.uid:'')+'-'+today();}
function stopListeners(){unsubs.forEach(f=>{try{f();}catch(e){}});unsubs=[];partnerUnsubs.forEach(f=>{try{f();}catch(e){}});partnerUnsubs=[];if(msgUnsub){msgUnsub();msgUnsub=null;}}
function startListeners(){
  let dayFirst=true,userFirst=true,friendsFirst=true; // the first snapshot of each listener always redraws (speed 1.6)
  stopListeners();
  const err=e=>console.warn('listener',e);
  unsubs.push(fb.watch('friends',{where:[['members','array-contains',U.uid]]},rows=>{
    const prevF=social.friends||[]; social.friendsReady=true;
    social.friends=rows.map(r=>r.members.find(m=>m!==U.uid)).filter(Boolean);
    // If the person you're linked with stops being your friend, the couple link ends too.
    const pd=social.partnerDoc||social.partnerOut||social.partnerReq, po=pd&&pd.members.find(m=>m!==U.uid); if(po&&prevF.includes(po)&&!social.friends.includes(po)) fb.del('partners/'+pd.id).catch(()=>{});
    if(!prevF.length&&social.friends.length&&!(social.feed||[]).some(e=>e.uid!==U.uid)) social.feedLoaded=false; // v4.5.2: the loading picture, not a feed of only my own posts
    social.friendsErr=false; // QA swarm D-15: a good snapshot clears the error flag
    // QA swarm D-25: force the cards and the feed only on the first snapshot or when the set of friend ids changed.
    const same=!friendsFirst&&prevF.length===social.friends.length&&social.friends.every(x=>prevF.includes(x)); friendsFirst=false;
    if(!same){refreshPubs(true); loadFeed(true);}
  },e=>{err(e);social.friendsErr=true;friendsKnown();renderSoon();})); // QA swarm D-15: a failed read is flagged (the Retry banner reads social.friendsErr), never shown as no friends
  // v4.5.2: Kin waits for the friends list, so it never loads a feed with only my own posts. Not for longer than 8 s.
  social.friendsReady=false; const soc=social, friendsKnown=()=>{if(U&&social===soc&&!soc.friendsReady){soc.friendsReady=true;loadFeed(true);}};
  setTimeout(friendsKnown,8000);
  unsubs.push(fb.watch('requests',{where:[['to','==',U.uid]]},rows=>{social.reqIn=rows.filter(r=>!S.blocked.includes(r.from)&&CR4.reqInVisible(r,Date.now()));autoMatchRequests();renderSoon();},err));
  watchNotifs();
  unsubs.push(P4.start()); // v4.0.0-alpha.5: group invites addressed to me
  setTimeout(()=>{try{P2.cleanCity(false);}catch(e){}},4000); // v2 E6: delete my Discover copies whose 30 days are up
  unsubs.push(P5.start()); // v4.0.0-alpha.6: my Clubs (hosting, going, requests) load in ui4/p5x.js
  unsubs.push(P7.start()); // v4.0.0-alpha.8: checks suspended/{me} again at most every 20 minutes while the app is open
  unsubs.push(P6.start()); // v4.0.0-alpha.7: challenges (invites), alert reminders, and the Alerts settings live in ui4/p6*.js
  watchPartner();
  unsubs.push(fb.watch('requests',{where:[['from','==',U.uid]]},rows=>{social.reqOut=rows;autoMatchRequests();renderSoon();},err));
  unsubs.push(fb.watch('chats',{where:[['members','array-contains',U.uid]]},rows=>{
    social.chats=rows.sort((a,b)=>(b.lastAt||0)-(a.lastAt||0));
    renderSoon(); refreshAllPlans(false);
  },err));
  // Changes made on your other phone or tab show up here too.
  unsubs.push(fb.watch(`users/${U.uid}/days`,{idFrom:addDays(today(),-2)},rows=>{
    if(deleting) return; const ch=daysChanged(rows); if(dayFirst||ch){dayFirst=false;renderSoon();}
  },err));
  unsubs.push(fb.watchDoc(`users/${U.uid}`,u=>{if(!u||deleting)return;
    if(u.deleting===true){if(delStarting)return; /* this phone's own marker (its local echo): stay on the delete flow */ cancelTimers();stopListeners();view.finishDelete=true;view.screen='auth';render();return;} // QA swarm D-01: the account is being deleted on another phone: stop here and offer to finish
    laterCode(u);const keepDob=S.pendingDob,was=userSig();applyUserDoc(u);S.pendingDob=keepDob;if(!view.sheet&&(userFirst||userSig()!==was))renderSoon();userFirst=false;},err));
}
let notifLimit=60;
function watchNotifs(){
  if(social.notifUnsub){try{social.notifUnsub();}catch(e){}}
  social.notifUnsub=fb.watch(`notifs/${U.uid}/items`,{orderBy:['at','desc'],limit:notifLimit},rows=>{social.notifsErr=false;social.notifs=rows;renderSoon();},e=>{console.warn(e);social.notifsErr=true;renderSoon();}); // D-15: social.notifsErr = the list could not be read (screens show Retry, not "no notices")
  unsubs.push(social.notifUnsub);
}
// Two people who add each other at the same moment become friends straight away.
async function autoMatchRequests(){
  for(const r of social.reqIn){
    // Auto-connect only when you both added each other. Invite-link requests wait for your OK (LC-05).
    const connect=social.reqOut.some(o=>o.to===r.from&&!CR4.reqExpired(o,Date.now())&&o.declined!==true); // SP-F5: an expired request of yours is not a yes
    if(connect&&!social.friends.includes(r.from)&&!S.blocked.includes(r.from)&&!busy.has('match'+r.from)){busy.add('match'+r.from);try{await acceptReq(r.from,true);}finally{setTimeout(()=>busy.delete('match'+r.from),3000);}}
  }
  // A request to someone who is already a friend is left over: tidy it up.
  social.reqOut.filter(o=>social.friends.includes(o.to)).forEach(o=>fb.del(`requests/${U.uid}_${o.to}`).catch(()=>{}));
}
// Speed 5.3: a friend's public card is read again only when it is older than 5 minutes (a new friend is read at once),
// at most 6 reads at a time. It used to read every friend's card each time the friends list changed.
const pubAt={}, PUB_MS=300000;
async function pool(items,n,fn){let i=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(i<items.length){const x=items[i++];await fn(x);}}));}
async function refreshPubs(force){
  if(!force && Date.now()-social.pubsAt<60000) return;
  social.pubsAt=Date.now();
  const now=Date.now(), ids=[...new Set(social.friends.concat(social.reqOut.map(r=>r.to)))].filter(id=>!social.pubs[id]||!pubAt[id]||now-pubAt[id]>PUB_MS);
  if(!ids.length) return;
  await pool(ids,6,async id=>{try{const p=await fb.get('public/'+id);pubAt[id]=Date.now();if(p)social.pubs[id]=p;}catch(e){if(e&&/permission/i.test(e.code||e.message||'')){delete social.pubs[id];delete pubAt[id];}}}); // a card you may no longer read goes
  renderSoon();
}

// ---------------- calculations ----------------
// Speed 2.1: during one redraw the logs cannot change (saves wait until it is over), so each scan of the history runs
// once per redraw and is reused: food lookups, day totals, exercise history, week minutes, the latest workout day.
// Outside a redraw every helper reads the logs directly, exactly as before (nothing can go stale between redraws).
let rgen=0, rcGen=-1, rc=null, rcS=null;
function rmemo(k,fn){ if(!inRender) return fn(); if(rcGen!==rgen||rcS!==S){rc=new Map();rcGen=rgen;rcS=S;} if(!rc.has(k)) rc.set(k,fn()); return rc.get(k); }
function foodOf(id){ if(!inRender) return FOODS.find(f=>f.id===id)||S.custom.find(f=>f.id===id); const m=rmemo('foods',()=>{const x=new Map();FOODS.forEach(f=>{if(!x.has(f.id))x.set(f.id,f);});S.custom.forEach(f=>{if(!x.has(f.id))x.set(f.id,f);});return x;}); return m.get(id); }
function dayTotals(k){return {...rmemo('dt'+k,()=>dayTotalsNow(k))};}
function dayTotalsNow(k){const t={kcal:0,p:0,c:0,f:0};(S.food[k]||[]).forEach(e=>{const f=foodOf(e.food);if(!f)return;t.kcal+=f.kcal*e.qty;t.p+=f.p*e.qty;t.c+=f.c*e.qty;t.f+=f.f*e.qty;});return t;}
function bmr(p){return 10*p.weight+6.25*p.height-5*p.age+(p.sex==='f'?-161:p.sex==='x'?-78:5);}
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
function exHistory(id){return rmemo('ex'+id,()=>exHistoryNow(id)).slice();}
function exHistoryNow(id){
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
function weekMinutes(){return rmemo('wm',weekMinutesNow);}
function weekMinutesNow(){
  const from=addDays(today(),-6); let m=0;
  S.sessions.forEach(s=>{if(s.date>=from) m+=s.sets.length*3;});
  S.acts.forEach(a=>{if(a.date>=from) m+=a.min;});
  return m;
}
// v4.2.7 speed: a redraw asks "was this day active?" for up to 180 days several times (streak, pass, XP, starter card).
// Scanning every workout and activity for each day made one redraw take seconds on a phone with months of logs, so during a
// redraw the days with a workout or activity are listed once. Outside a redraw it reads the logs directly, as before.
let inRender=0, actIdx=null;
function actDays(){if(!actIdx){actIdx=new Set();S.sessions.forEach(s=>{if(s.sets.length)actIdx.add(s.date);});S.acts.forEach(a=>actIdx.add(a.date));}return actIdx;}
function activeOn(k){return !!((S.food[k]&&S.food[k].length)||S.weights[k]!=null||(inRender?actDays().has(k):(S.sessions.some(s=>s.date===k&&s.sets.length)||S.acts.some(a=>a.date===k))));}
function activity(){
  let last=''; for(let i=0;i<180;i++){const k=addDays(today(),-i);if(activeOn(k)){last=k;break;}}
  let streak=0;
  try{const ps=P6.passInfo();if(ps&&typeof ps.streak==='number')streak=ps.streak;}catch(e){} // v6.4.0: one forgiving streak everywhere (Progress, Profile, your card): active days, broken only by 3 missed days in a row
  return {lastActive:last, streak:streak};
}
function exOf(id){return EXERCISES.find(e=>e.id===id)||(S.customEx||[]).find(e=>e.id===id);}
function startW(ex){return {bb:20,db:5,mc:10,cb:10,kb:8,bw:0}[ex.kind]??10;}
function myGym(){return (S.gym||DEFAULT_GYM).map(exOf).filter(Boolean);}
function bwMode(ex,sets){return (ex.kind==='bw'||ex.unit==='sec')&&sets.every(x=>!x.w);}
function setText(ex,x){if(ex.unit==='sec')return (x.w?x.w+' kg · ':'')+x.r+' sec';return (x.w?x.w+' kg × ':(ex.kind==='bw'?'BW × ':''))+x.r;}
// What friends see. "Moved" means a workout or activity; logging food or water only counts as "checked in".
// Times are shown in the viewer's own time zone, and old streaks and minutes aren't shown as if they were current.
function lastDayOf(p){if(!p)return '';if(p.lastAt&&p.lastActive)return dayKey(p.lastAt);return p.lastActive||'';}
function movedDayOf(p){if(!p)return '';if(p.lastMoved===undefined)return p.lastActive||'';if(p.lastMoved&&p.lastMoved===p.lastActive)return lastDayOf(p);return p.lastMoved||'';}
function statusOf(p){
  if(!p||!p.lastActive) return {text:'Not active yet', on:false, moved:false};
  const last=lastDayOf(p), mv=movedDayOf(p), t=today(), y=addDays(t,-1);
  if(mv===t||(mv&&mv>=t)) return {text:'Moved today', on:true, moved:true};
  if(last>=t) return {text:'Opened the app today, no workout yet', on:false, checked:true, moved:false}; // v4.2.2 (U3): reads clearly next to Nudge
  if(mv===y) return {text:'Moved yesterday', on:false, moved:false};
  if(last===y) return {text:'Checked in yesterday', on:false, moved:false};
  return {text:'Last active '+short(last), on:false, moved:false, days:Math.round((new Date(t)-new Date(last))/864e5)};
}
// v6.4.0: a streak still counts while they missed at most 2 full days since their last active day (3 missed days in a row break it); weekly minutes only if they were active this week.
function liveStreak(p){const l=lastDayOf(p);return p&&l>=addDays(today(),-3)?(p.streak||0):0;}
function liveWeekMin(p){const l=lastDayOf(p);return p&&l>=addDays(today(),-6)?(p.weekMin||0):0;}
function unreadCount(){
  let n=0; social.chats.forEach(c=>{const seen=readAt(c.id); if(c.lastAt&&c.lastBy&&c.lastBy!==U.uid&&c.lastAt>seen&&!isHiddenChat(c)&&!(S.chatMute||[]).includes(c.id)) n++;});
  return n;
}
function isHiddenChat(c){return c.type==='dm'&&c.members.some(m=>S.blocked.includes(m));}
function chatTitle(c){if(c.type==='group')return c.name||'Group';const o=Object.keys(c.names||{}).find(k=>k!==U.uid)||c.members.find(m=>m!==U.uid);return (social.pubs[o]&&social.pubs[o].name)||(c.names&&c.names[o])||'Friend';}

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
function photoOf(uid){ if(U&&uid===U.uid) return S.photo||null; const p=social.pubs[uid]; if(p&&p.photo) return p.photo; return null; }
const av = (uid,name,size=40,on=false)=>{const ph=photoOf(uid),A=avatarOf(uid);
  const inner=ph?`<img class="avimg" src="${pic(ph)}" alt="" draggable="false">`:(A?A.e:esc((name||'?')[0].toUpperCase()));
  return `<span class="av" style="width:${size}px;height:${size}px;background:${ph?'var(--s2)':(A?A.c:colorFor(uid))};font-size:${Math.round(size*(A?.52:.4))}px;overflow:hidden">${inner}${on?'<span class="on" aria-label="Active today"></span>':''}</span>`;};

// ---------------- auth screens ----------------
function legalLinks(){return `<a href="terms.html">Terms</a> · <a href="privacy.html">Privacy</a> · <a href="guidelines.html">Community guidelines</a>`;}
function vVerify(){ return P1.verifyHTML(); }
function vSetup(){
  return `<div class="authwrap"><div class="authhero"><span class="wordmark" style="font-size:40px">kinnfit</span><h1>Almost live</h1>
    <p class="sub">This copy of KinnFit isn’t connected to a database yet. Open <b>config.js</b>, paste your Firebase web app settings, and upload the folder again.</p></div></div>`;
}

// ---------------- app views ----------------
function syncText(){if(!online)return '';if(pendingWrites>0)return 'Saving…';return '';}
// Speed 1.5: saving starts or ends -> patch only the "Saving…" pill. The one redraw left is when saving starts and no pill is on screen yet
// (so "Saving…" still appears); the end of a save never redraws the whole screen (was: a redraw at the start and another at the end).
function syncPill(){const el=document.querySelector('.syncpill'),t=syncText();if(!el){if(t)render();return;}if(t)el.textContent=t;else el.remove();}
// Offline, the banner counts the logs still waiting, so that one case still redraws (as before).
function onSaving(n){const was=pendingWrites;pendingWrites=n;try{P3.onPending();}catch(e){}if((was>0)===(n>0)||view.screen!=='app')return;if(!online){render();return;}syncPill();}
// v2 reskin (C1): every tab root gets the tab header: eyebrow + Large Title, bell (Inbox) and avatar (Profile).
function meInfo(){return {uid:U&&U.uid,name:myName(),photo:S.photo||null};}
function headIcons(){ // v5.5.1 (owner): top left is Chats on Kin, Your clubs on Club, History (calendar) on Track
  const left=view.tab==='people'?P5.clubMapBtnHTML():view.tab==='track'?KF.kfIconBtn({icon:'calendar',label:'History',act:'data-act="youseg" data-seg="progress"',className:'kf-tabhead-chats'}):view.tab==='home'?null:'';
  return K.headerIconsHTML(view,unreadNotifs(),meInfo(),unreadCount()+social.reqIn.length,left);}
function pageOf(){const t=view.tab;return t==='home'?'kin':t==='people'?'club':t==='track'?'track':t==='chats'?'chats':'profile';}
// Tab header for the ui4 tab roots (Club, Chats). extra = icon buttons placed before the bell.
function tabHead(title,eyebrow,extra){return K.tabHeadHTML({page:pageOf(),eyebrow:eyebrow||'',title,actionsHTML:headIcons().replace('<div class="kf-tabhead-act">','<div class="kf-tabhead-act">'+(extra||''))});}
// Club eyebrow: your own area (only you see it), else today's date.
function clubEyebrow(){if(S.homeArea)return S.homeArea;const d=new Date();return ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][d.getDay()]+', '+d.getDate()+' '+MON[d.getMonth()];}
function clubHead(extra){return tabHead('Club',clubEyebrow(),extra)+K.clubSegHTML(view.clubSeg==='pods'?'pods':'clubs',BLR.hasPodsTab());} // v5.4: Communities | Pods, only when Pods is on
// Phase D (spec 46): offline banner under the tab header, butter tint, with the number of logs Firestore still holds.
function offlineBanner(){return online?'':K.offlineBannerHTML(pendingWrites);}
function header(title, sub, eyebrow){
  const st=syncText();
  return K.tabHeadHTML({page:pageOf(),eyebrow:eyebrow||'',title:title||'KinnFit',actionsHTML:headIcons()})+offlineBanner()+(st?`<span class="syncpill" style="align-self:center;margin-top:-8px">${esc(st)}</span>`:'')+(title&&sub?`<p class="sub" style="margin-top:-6px">${sub}</p>`:'');
}
function vToday(){
  const T=targets(), d=dayTotals(today()), mins=weekMinutes(), pct=Math.min(100,Math.round(mins/150*100));
  const w7=avg7(today()), w7prev=avg7(addDays(today(),-7)), needP=T.p-d.p;
  const nextEx=myGym().map(e=>({e:e,n:nextFor(e)})).filter(x=>x.n)[0];
  const fr=social.friends.map(id=>({id, p:social.pubs[id]})).filter(x=>x.p).sort((a,b)=>(b.p.lastActive||'')>(a.p.lastActive||'')?1:-1);
  const activeN=fr.filter(x=>statusOf(x.p).on).length;
  // v2 reskin (C2, spec 65/65b): week strip, Calories hero, Protein / Move / Water tiles, Up next. One top card at a time
  // (comeback before starter; both still run so the starter completion check is unchanged). Same numbers and routes as before.
  const stk=P6.streakMilestoneCard()||P6.levelUpCard(), cb=comebackCard(), sc=starterCard(), top=stk||cb||sc;
  void top; void w7; void w7prev; void nextEx; void activeN; // v5.0: these cards are not in the Monochrome Today screen; computing them keeps the starter check running
  return trackHead()+TD.trackTodayHTML(todayModel(T,d,mins,needP));
}
// v5.0 Monochrome (Figma 8.1): the numbers behind Track · Today. Workout, Move, Water and Protein are the four goals
// (a web app cannot read steps, so Move uses the active minutes KinnFit already counts).
function todayModel(T,d,mins,needP){
  const k=today(), wat=S.water[k]||0, sess=S.sessions.filter(x=>x.date===k&&x.sets&&x.sets.length), acts=S.acts.filter(a=>a.date===k);
  const wmin=sess.reduce((n,x)=>n+x.sets.length*3,0)+acts.reduce((n,a)=>n+(+a.min||0),0);
  const wname=sess.length?(sess[0].name||'Workout'):acts.length?acts[0].kind:'';
  const toGo=(n,u,w)=>fmt(n)+' '+u+' to go '+w, glasses=8-wat;
  const goals=[
    {icon:'dumbbell',label:'Workout',value:wname?(wname==='Workout'?'':wname+' · ')+wmin+' min':'Not yet',left:'Any workout or activity counts',done:!!(sess.length||acts.length),act:'data-act="k3" data-k3="log" data-q="gym"',addLabel:'Log a workout'},
    {icon:'water',label:'Water',value:wat+' of 8',left:toGo(glasses,glasses===1?'glass':'glasses','today'),done:wat>=8,pct:wat/8,act:'data-act="k3" data-k3="log" data-q="water"',addLabel:'Log water'},
    {icon:'food',label:'Protein',value:fmt(d.p)+' of '+T.p+' g',left:toGo(Math.max(1,Math.ceil(needP)),'g','today'),done:T.p>0&&d.p>=T.p,pct:T.p?d.p/T.p:0,act:'data-act="k3" data-k3="log" data-q="food"',addLabel:'Log food'},
    {icon:'run',label:'Move',sub:'This week',value:fmt(mins)+' of 150 min',left:toGo(Math.max(1,Math.ceil(150-mins)),'min','this week'),done:mins>=150,pct:mins/150,act:'data-act="sheet" data-sheet="activity"',addLabel:'Log activity'}];
  const left=goals.filter(g=>!g.done);
  const tip=!left.length?'Every goal is done. Rest well.':d.kcal===0&&left.length===goals.length?'Nothing logged yet today. Start with what you ate last.':''; // v5.0.1: never "nothing logged" when a goal is already done
  let next=null;
  try{ const now=Date.now(); const ev=(P5.myClubs()||[]).map(h=>({h,t:+new Date(h.when&&h.when.toMillis?h.when.toMillis():h.when)})).filter(x=>x.t>now&&x.h.status!=='cancelled').sort((a,b)=>a.t-b.t)[0];
    if(ev){ const dt=new Date(ev.t), hh=dt.getHours(), mm=dt.getMinutes(); const time=(hh%12||12)+(mm?':'+String(mm).padStart(2,'0'):'')+(hh<12?' am':' pm');
      next={title:WD[dt.getDay()]+' '+time+' · '+String(ev.h.title||'Event'),sub:[ev.h.place,'you’re going'].filter(Boolean).join(' · '),act:`data-act="kc" data-kc="clopen" data-id="${esc(ev.h.id)}"`}; } }catch(e){ /* clubs not loaded yet */ }
  return {week:TD.weekOf(k,activeOn),goals,tip,next,editAct:'data-act="k4" data-k4="legacy" data-sec="plan"'};
}
// v5.9.0: the one big button in Create. The meal for this time of day if it isn't logged yet, else the next open goal.
function createNext(){
  const k=today(), slot=slotForNow(), have=new Set((S.food[k]||[]).map(f=>f.slot));
  if(slot!=='Snack'&&!have.has(slot)) return {icon:'food',label:'Log '+slot.toLowerCase(),q:'food'};
  if(((S.water||{})[k]||0)<8) return {icon:'water',label:'Log water',q:'water'};
  if(!movedOn(k)) return {icon:'dumbbell',label:'Log a workout',q:'gym'};
  return null;
}
// ---- Track · Today (v2 reskin) ----
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function weekStrip(){
  const t=today(); let h='';
  for(let i=6;i>=0;i--){const k=addDays(t,-i), dt=new Date(k+'T12:00:00'), on=activeOn(k);
    h+=KF.kfWeekDay({weekday:WD[dt.getDay()],date:String(dt.getDate()),state:i===0?'today':on?'logged':'missed',logged:on,selected:i===0,label:WD[dt.getDay()]+' '+dt.getDate()}); /* v4.2.2 (A1): the component adds the state once */}
  return `<div class="kf-week kf-trackweek" role="group" aria-label="Last 7 days">${h}</div>`;
}
function caloriesHero(T,d){
  const over=d.kcal>T.kHi, left=Math.max(0,T.kcal-d.kcal), pct=T.kcal?Math.round(d.kcal/T.kcal*100):0;
  return `<section class="kf-hero kf-tint--peach" aria-label="Calories today"><p class="kf-hero-eyebrow">${over?'OVER TODAY':d.kcal>=T.kLo?'IN YOUR RANGE':'CALORIES LEFT'}</p>
    <div class="kf-hero-row"><span class="t-metric-xl">${over?'+'+fmt(d.kcal-T.kcal):fmt(left)}</span><span class="kf-hero-pct">${pct}%</span></div>
    <div class="kf-bar" role="img" aria-label="${fmt(d.kcal)} of ${fmt(T.kcal)} kcal eaten"><span style="width:${Math.min(100,pct)}%"></span></div>
    <p class="kf-hero-foot">${fmt(d.kcal)} of ${fmt(T.kcal)} kcal eaten · your range ${fmt(T.kLo)}–${fmt(T.kHi)}</p></section>`;
}
function todayTiles(T,d,mins){
  const wat=S.water[today()]||0;
  const tile=(tone,label,val,unit,of,pct,act,done)=>`<button type="button" class="kf-ttile kf-tint--${tone} kf-press" ${act}><span class="kf-ttile-l">${label}</span><span class="kf-ttile-v t-metric-m">${val}<small> ${unit}</small></span><span class="kf-ttile-of${done?' is-done':''}">${done?'goal hit ✓':of}</span><span class="kf-bar is-thin" aria-hidden="true"><span style="width:${Math.min(100,Math.round(pct*100))}%"></span></span></button>`;
  return `<div class="kf-ttiles">${tile('peach','Protein',fmt(d.p),'g','of '+T.p+' g',T.p?d.p/T.p:0,'data-act="k3" data-k3="log" data-q="food" aria-label="Protein: '+fmt(d.p)+' of '+T.p+' grams. Log food."',d.p>=T.p&&T.p>0)}${tile('sky','Move',fmt(mins),'min','of 150 min',mins/150,'data-act="sheet" data-sheet="activity" aria-label="Move: '+fmt(mins)+' of 150 active minutes in the last 7 days. Log activity."',mins>=150)}${tile('sky','Water',wat,'','of 8 glasses',wat/8,'data-act="k3" data-k3="log" data-q="water" aria-label="Water: '+wat+' of 8 glasses. Log water."',wat>=8)}</div>`;
}
function upNextCard(T,d,needP){
  if(d.kcal>T.kHi) return `<section class="kf-card"><p class="kf-card-eyebrow">DONE FOR TODAY</p><p class="t-callout">You’re over by ${fmt(d.kcal-T.kHi)} kcal. A 30-min walk covers some of it. No pressure, tomorrow is a new day.</p></section>`;
  const txt=d.kcal===0?'Nothing logged yet today. Start with what you ate last.':needP>0?`${fmt(needP)} g protein to go. Paneer bhurji, 3 eggs or a bowl of soya chunks closes most of it.`:kcalLeft(T,d)+'.';
  return `<section class="kf-card"><p class="kf-card-eyebrow">UP NEXT</p><p class="t-callout">${esc(txt)}</p><div class="kf-btnrow">${KF.kfBtn({label:'Log food',size:'medium',act:'data-act="k3" data-k3="log" data-q="food"'})}${KF.kfBtn({label:'Log activity',style:'gray',size:'medium',act:'data-act="sheet" data-sheet="activity"'})}</div></section>`;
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
// Anatomical body map: a human silhouette with the target muscle group highlighted.

// Rep records: the most reps you've done at any weight (sets above 12 reps).
// Crew = the social half of Club: your friends, their activity, who's missing, and add-by-username.
// Kept for any deep link that still lands on the old "friends" tab — normTab routes it into Club → Crew.
function vFriends(){ view.tab='chats'; P4.openCrew(); return P4.crewPage('chats'); } // v5.4: Crew lives in Chats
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
  // v5.0 Monochrome (Figma 10.1): back, @username and the gear; photo, name, bio, four numbers, Edit profile and Share, then every post in one grid.
  const p=S.profile, evs=Object.values(social.myEv||{});
  const level=P6.myLevel(), streak=activity().streak||0;
  const myEv=social.myEv||{}, priv=(S.wins||[]).filter(w=>!myEv['win-'+w.id]).slice().reverse().map(w=>{const sm=winSummary(w);return {val:sm.stat||w.title||'Win',sub:'Only you',label:sm.text||'Win'};});
  const posts=P2.myPostsHTML(evs,[],U.uid,priv);
  // v5.8.0 (owner): photo on the left with the name and numbers beside it, the bio below, then two sides: Posts and Communities.
  const pt=view.profTab==='clubs'?'clubs':'posts', ptab=(id,l)=>`<button type="button" role="tab" aria-selected="${pt===id}" class="kf-proftab kf-press" data-act="proftab" data-v="${id}"><span>${l}</span></button>`;
  return `<header class="kf-tabhead kf-profhead" data-page="profile">${KF.kfIconBtn({icon:'edit',label:'Edit profile',act:'data-act="sheet" data-sheet="profile"',className:'kf-tabhead-chats'})}<h1 class="kf-profhandle" tabindex="-1"><span class="sr">Profile, </span>${esc(S.username||p.name||'You')}</h1>${KF.kfIconBtn({icon:'settings',label:'Settings',act:'data-act="sheet" data-sheet="settings"'})}</header>
  <section class="kf-prof kf-prof--row" aria-label="Your profile">
    <button type="button" data-act="sheet" data-sheet="avatar" aria-label="${P2.photoLabel(streak)}" class="kf-profav kf-press">${P2.streakRingHTML(av(U.uid,myName(),88),streak)}</button>
    <div class="kf-profside"><h2 class="kf-profname${String(p.name||'').length>20?' is-long':''}">${esc(p.name||'You')}</h2>${P2.profileStatsHTML(P2.myPostCount(evs),P2.crewCount(social.friends,S.blocked),level)}</div>
    ${S.bio||S.link?`<div class="kf-profbio">${bioLinkHTML(S.bio,S.link)}</div>`:''}
  </section>
  <div class="kf-proftabs" role="tablist" aria-label="Your profile">${ptab('posts','Posts')}${ptab('clubs','Communities')}</div>
  ${pt==='clubs'?P8.hostedHTML():posts||`<div class="kf-empty-posts"><p>Your posts show here, newest first.</p><button type="button" class="kf-pill kf-btn--primary kf-press" data-act="quick">Share something</button></div>`}`;
}
// A reel-ratio (9:16) achievement card: your photo if there is one, otherwise a tinted card.
function achReelCard(w){
  const sm=winSummary(w), ev=(social.myEv||{})['win-'+w.id], photo=ev&&typeof ev.photo==='string'&&ev.photo.slice(0,11)==='data:image/'?ev.photo:null;
  const stat=sm.stat||'';
  return `<figure class="achcard${photo?' haspic':''}"${photo?` style="background-image:url('${pic(photo)}')"`:` style="background:${WIN_BG[w.type]||'#FFC6B4'}"`}>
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
  if(sec==='notif') return H('Notifications')+`<section class="card setcard">${pushRow()}</section><button class="k-btn k-btn--ghost" data-act="kc" data-kc="alsettings">Mute, quiet hours and reminders</button>`;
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
// v4.0.0-alpha.7 (F6): trends, streak passes, records and challenges are built in ui4/p6.js. The old 14/30-day charts and the weight card are replaced
// (weight is logged from the + Log sheet). The birthday goal, wins, calendar and recap cards stay until their own screens are built.
function vProgress(){
  // v5.9.0: one calm page. Goals you set once (birthday, achievements) and the report are rows that open on their own.
  const p=S.profile, nb=p&&p.dob?daysUntil(upcomingBday(p.dob.slice(5))):null, nw=(S.wins||[]).length;
  const more=[
    ['Birthday goal',nb==null?'Add your birthday':S.bgoal&&S.bgoal.due>=today()?(nb===0?'Today':plural(nb,'day')+' to go'):'Set a goal','data-act="sheet" data-sheet="bday"'],
    ['Achievements',nw?nw+' saved':'Add your first','data-act="sheet" data-sheet="wins"']];
  return trackHead()+`<div class="kx-prog">${P6.progressTopHTML()}${recapCard()}${calendarCard()}${P6.prCard()}${P6.progressRowsHTML(more)}</div>`;
}

// ---------------- sheets ----------------
function sheetHTML(){
  const s=view.sheet; if(!s) return '';
  if(s.type==='settings4') return P1.settingsHTML();
  if(P2.isK2Sheet(s.type)) return P2.sheetHTML(s);
  let inner='', closable=s.type!=='onboard';
  if(s.type==='avatar'){
    const cur=s.cur||S.avatar||{e:AV_EMOJI[0],c:AV_COLORS[0]};s.cur=cur;
    const prev=S.photo?`<span class="av" style="width:64px;height:64px;overflow:hidden;background:var(--s2)"><img class="avimg" src="${pic(S.photo)}" alt=""></span>`:`<span class="av" style="width:64px;height:64px;background:${cur.c};font-size:34px">${cur.e}</span>`;
    inner=`<div class="row">${prev}<div><h2>Your photo</h2></div></div>
      <button class="cta" data-act="avphoto">${S.photo?'Change photo':'Upload a photo'} ${ICON.arrow}</button>${S.photo?'<button class="linkbtn" data-act="avphotodel">Remove photo</button>':''}
      <div class="orline"><span>or pick an emoji</span></div>
      <div class="avgrid">${AV_EMOJI.map(e=>`<button class="avopt ${!S.photo&&cur.e===e?'on':''}" data-act="avpick" data-e="${e}" aria-label="${e}" aria-pressed="${!S.photo&&cur.e===e}">${e}</button>`).join('')}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap">${AV_COLORS.map(c=>`<button class="avcol ${!S.photo&&cur.c===c?'on':''}" data-act="avpick" data-c="${c}" style="background:${c}" aria-label="Colour" aria-pressed="${!S.photo&&cur.c===c}"></button>`).join('')}</div>
      <button class="cta ghost" data-act="avsave">Save emoji avatar</button>${S.avatar?'<button class="linkbtn" data-act="avclear">Use my initial instead</button>':''}`;
  } else if(s.type==='avcrop'){
    inner=`<h2>Position your photo</h2>
      <div class="cropwrap"><canvas id="cropcv" width="256" height="256" tabindex="0" role="img" aria-label="Your photo. Arrow keys move it, plus and minus zoom."></canvas><div class="cropring" aria-hidden="true"></div></div>
      <label class="sr" for="cropzoom">Zoom</label><div class="cropzrow"><button type="button" class="cropstep" id="cropminus" aria-label="Zoom out">−</button><input type="range" id="cropzoom" class="cropzoom" aria-label="Zoom"><button type="button" class="cropstep" id="cropplus" aria-label="Zoom in">+</button></div>
      <button class="cta" data-act="avcropsave">Use photo ${ICON.arrow}</button>
      <button class="linkbtn" data-act="avphoto">Choose a different photo</button>`;
  } else if(s.type==='pushask'){
    inner=`<div class="pushask"><span class="pushbell" aria-hidden="true">🔔</span><h2>You’re all set! Want a nudge?</h2>
      <ul class="pushlist"><li><b>Friends</b> — messages, comments, friend requests and events</li><li><b>Gentle reminders</b> — breakfast, water and a walk, only when you haven’t logged them</li><li><b>Never spammy</b> — max 2 reminders a day, nothing after 10 pm. Change it any time in Settings.</li></ul>
      <button class="cta" data-act="pushyes">Turn on notifications ${ICON.arrow}</button></div>`;
  } else if(s.type==='install'){
    inner=installSheet();
  } else if(s.type==='winshare'){
    const w=(S.wins||[]).find(x=>x.id===s.id)||{}, sm=winSummary(w);
    inner=`<div class="wincard" style="background:${WIN_BG[w.type]}"><span style="font-size:15px;font-weight:800">kinnfit</span><span style="font-size:54px;line-height:1">${winIcon(w.type)}</span><span style="font-size:24px;font-weight:800;letter-spacing:-.02em">${esc(sm.title)}</span>${sm.stat?`<span class="num" style="font-size:40px;font-weight:800;letter-spacing:-.03em;line-height:1">${esc(sm.stat)}</span>`:''}${sm.sub?`<span style="font-weight:700">${esc(sm.sub)}</span>`:''}${w.note?`<span style="opacity:.75;font-weight:600">“${esc(w.note)}”</span>`:''}</div>
      <h2>Saved 🎉</h2><span class="sub">${s.posted===false?'':'Your friends will see it in their feed. '}Share the picture on Instagram, WhatsApp or anywhere.</span>
      <button class="cta" data-act="winshare" data-id="${esc(w.id)}">Share picture ${ICON.arrow}</button>`;
  } else if(s.type==='achieve'){
    inner=achieveSheet(s);
  } else if(s.type==='quick'){
    inner=K.logSheetHTML(Object.assign(P3.logState(),{next:createNext()}),BLR.createTiles()); // v6 nav: + Create circles; Together appends the Bengaluru tiles
  } else if(s.type==='timer'){
    inner=timerSheet();
  } else if(s.type==='challenges'){
    inner=challengesSheet();
  } else if(s.type==='activity'){
    inner=`<h2>Add an activity</h2>
      <div class="chips" role="group" aria-label="Activity">${['Walk','Run','Cycle','Swim','Hike','Yoga','Sport','Dance'].map(x=>`<button class="chip" data-act="akind" data-kind="${x}" aria-pressed="${s.kind===x}">${x}</button>`).join('')}</div>
      <div class="row"><span class="label" style="width:80px">Minutes</span><div class="stepper"><button data-act="amin" data-d="-5" aria-label="Fewer minutes">−</button><span class="num">${s.min}</span><button data-act="amin" data-d="5" aria-label="More minutes">+</button></div></div>
      <button class="cta" data-act="addact">Add ${plural(s.min,'minute')} ${ICON.arrow}</button>`;
  } else if(s.type==='profile'||s.type==='onboard'){
    const p=s.draft;
    inner=`<h2>${s.type==='onboard'?'Let’s set your targets':'Edit profile'}</h2><span class="sub">${s.type==='profile'?'Only your name, bio and link are shared. Your body details stay private.':'Only your first name is shared with friends.'}</span>
      <form id="pform" class="stack">
      <label class="label" for="pn">First name</label><input class="input" id="pn" value="${esc(p.name)}" maxlength="40" required>${s.type==='profile'?`<label class="label" for="pbio">Bio (optional)</label><textarea class="input k-biofield" id="pbio" maxlength="150" rows="2" placeholder="For example: Morning runner, learning to lift" aria-describedby="pbioh">${esc(S.bio||'')}</textarea><label class="label" for="plink">Link (optional)</label><input class="input" id="plink" type="text" inputmode="url" maxlength="100" autocomplete="url" autocapitalize="off" spellcheck="false" placeholder="yoursite.com" value="${esc(S.link||'')}" aria-describedby="pbioh"><span class="small-note" id="pbioh">Anyone who opens your profile can see your bio and link.</span>`:''}
      <div class="grid2"><div><label class="label" for="pdob">Date of birth</label><input class="input" id="pdob" type="date" value="${esc(p.dob||S.pendingDob||ls.get('kinn-dob-'+U.uid)||'')}" min="1925-01-01" required></div>
      <div><label class="label" for="ps">Sex (for the formula)</label><select class="input" id="ps"><option value="m" ${p.sex==='m'?'selected':''}>Male</option><option value="f" ${p.sex==='f'?'selected':''}>Female</option></select></div></div>
      ${heightField({id:'ph',value:p.height,inputCls:'input',labelCls:'label'})}<div><label class="label" for="pw">Weight (kg)</label><input class="input" id="pw" inputmode="decimal" value="${p.weight}" required></div>
      <label class="label" for="pact">How active are you?</label><select class="input" id="pact">${ACTIVITY.map((a,i)=>`<option value="${i}" ${p.activity==i?'selected':''}>${a[0]}</option>`).join('')}</select>
      <label class="label" for="pg">Goal</label><select class="input" id="pg">${GOALS.map(g=>`<option value="${g[0]}" ${p.goal===g[0]?'selected':''}>${g[1]}</option>`).join('')}</select>
      <label class="label" for="ptw">Target weight in kg (optional)</label><input class="input" id="ptw" inputmode="decimal" placeholder="For example 78" value="${p.targetWeight||''}">
      <p class="formmsg" id="perr" role="alert"></p>
      <button class="cta" type="submit">Save ${ICON.arrow}</button></form>${s.type==='profile'?`<h3 class="sechead k-edpeople">People</h3>${P6.coupleCard()}${P2.closeRow()}`:''}`;
  } else if(s.type==='bday'){
    inner=bgoalCard();
  } else if(s.type==='wins'){
    inner=winsCard();
  } else if(s.type==='bgoal'){
    inner=bgoalSheet(s);
  } else if(s.type==='feedback'){
    inner=`<h2>Send feedback</h2>
      <div class="chips" role="group" aria-label="Type">${FEEDBACK_TYPES.map(x=>`<button class="chip" data-act="fbtype" data-v="${x}" aria-pressed="${s.kind===x}">${x}</button>`).join('')}</div>
      <form id="fbform" class="stack">
      <label class="label" for="fbtext">${s.kind==='Bug'||s.kind==='Lost data'?'What happened, and what were you doing just before?':s.kind==='Slow loading'?'Which screen was slow, and roughly how long did it take?':s.kind==='Stats'?'Which stats do you want to see?':'Tell us more'}</label>
      <textarea class="input" id="fbtext" rows="5" maxlength="2000" required></textarea>
      <label class="check"><input type="checkbox" id="fbcontact"> You can email me about this (optional)</label>
      <button class="cta" type="submit">Send feedback ${ICON.arrow}</button></form>`;
  } else if(s.type==='homearea'){
    inner=`<h2>Your area</h2><span class="sub">Your workouts are added to your area’s weekly total. Only the totals are shown, never names.</span>
      <div class="chips" role="group" aria-label="Area">${AREAS.map(a=>`<button class="chip" data-act="homearea" data-v="${esc(a[0])}" aria-pressed="${S.homeArea===a[0]}">${esc(a[0])}</button>`).join('')}</div>
      ${S.homeArea?'<button class="linkbtn" data-act="homearea" data-v="">Don’t count my workouts</button>':''}`;
  } else if(s.type==='blocked'){
    const list=S.blocked||[];
    inner=`<h2>Blocked people</h2><span class="sub">They can’t message you, and you won’t see their posts or events. Unblocking doesn’t make you friends again.</span>
      ${list.length?`<div class="list">${list.map(id=>{const n=(social.pubs[id]||{}).name||(view.blockNames||{})[id]||'Someone';return `<div class="item">${av(id,n,34)}<span class="grow name">${esc(n)}</span><button class="chip" data-act="unblock" data-uid="${esc(id)}">Unblock</button></div>`;}).join('')}</div>`:'<span class="small-note">You haven’t blocked anyone.</span>'}`;
  } else if(s.type==='settings'){
    inner=settingsSheet(s);
  }
  if(isStoryEditor(s)) return `<div class="sheet-back is-story"><div class="sheet sheet--story" role="dialog" aria-modal="true" aria-label="Share to your story">${inner}</div></div>`;
  return `<div class="sheet-back" ${closable?'data-act="closesheet"':''}><div class="sheet" role="dialog" aria-modal="true"><span class="grab" aria-hidden="true"></span>${inner}${closable&&s.type==='settings'?`<button class="sheetclose" data-act="setback">Back to Settings</button>`:closable?`<button class="sheetclose" data-act="closesheet">${s.type==='winshare'||s.type==='reactors'?'Done':s.type==='pushask'?'Not now':'Cancel'}</button>`:''}</div></div>`;
}
// Sheets: focus moves in when one opens and returns to the opener when it closes (WCAG 2.4.3).
let layerOpener=null;
// What makes a sheet "the same sheet": its kind plus the post or person it is about.
let lastLayer='';
function layerKey(){const s=view.sheet;if(s)return [s.type,s.uid||'',s.id||'',s.chat||'',s.step||'',s.page||''].join('|');return view.hmenu?'hmenu':view.fmenu?'fmenu':'';}
// v5.3.1 (audit F4/F22 follow-up): the closed sheet is kept for 150 ms in an inert, unclickable copy of the layer and faded
// out. Its ids are removed so nothing finds it. Under reduced motion this is the only motion a sheet has: a short fade.
function fadeOut(node){
  try{if(!node||typeof node.animate!=='function'||document.hidden)return;node.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));node.removeAttribute('id');
    const g=document.createElement('div');g.className='kf-ghost';g.setAttribute('aria-hidden','true');g.inert=true;g.appendChild(node);document.body.appendChild(g);
    const done=()=>{try{g.remove();}catch(e){}};setTimeout(done,400); /* code review: set first, so an old browser without .finished still cleans up */ const an=node.animate([{opacity:1},{opacity:0}],{duration:150,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});if(an&&an.finished)an.finished.then(done,done);
  }catch(e){}
}
function renderLayer(){
  if(tmr&&!(view.sheet&&view.sheet.type==='timer')) stopTmr(); // v4.4.0 (audit client 18): closing the timer any way (Escape, Back, scrim) stops it

  const L=$('#layer'), had=!!L.firstElementChild;
  document.documentElement.classList.toggle('kf-create-open',!!(view.sheet&&view.sheet.type==='quick')); // v5.0: the + turns into an x while Create is open
  // Speed 1.2 (was v4.2.5 for posts and comments only): an open sheet whose kind did not change is updated in place, so
  // typing, scroll and photos stay. A new sheet, a different kind, another post, or the photo crop is drawn fresh.
  const html=sheetHTML(), key=layerKey();
  const leaving=had&&!html?L.firstElementChild:null; // v5.3.1: a closing sheet fades out (150 ms, quicker than it came in) instead of vanishing
  if(had&&html&&key&&key===lastLayer&&view.sheet&&view.sheet.type!=='avcrop'){try{morph(L,html);}catch(e){L.innerHTML=html;}} else L.innerHTML=html;
  if(leaving) fadeOut(leaving);
  const swapped=had&&!!html&&!!key&&!!lastLayer&&key!==lastLayer; // SP-E5: one sheet replaced by another (the story, then "Viewed by")
  lastLayer=html?key:'';;
  bindLayerForms();
  // v4.2.4: a post opened from a full-screen page (a friend's profile) used to open behind that page. When a page is open,
  // the sheet layer goes on top of it and the page waits behind until the sheet closes.
  try{const kp=document.getElementById('k3page'),kl=document.getElementById('k3layer'),over=!!(L.firstElementChild&&kp&&kp.firstElementChild);L.classList.toggle('over-k3',over);if(over)L.inert=false;if(kl)kl.inert=over;}catch(e){}
  const sh=L.querySelector('.sheet,.k-page');
  // A full-screen settings page makes the screen behind it inert, so keyboard focus and screen readers stay inside it.
  try{const kp=document.getElementById('k3page'),full=!!L.querySelector('.k-page')||!!(kp&&kp.firstElementChild);const ap=document.getElementById('app'),tb=document.querySelector('.k-tabbar');const ni=layerInert({full,sheet:!!L.querySelector('.sheet'),create:!!(view.sheet&&view.sheet.type==='quick')});if(ap)ap.inert=ni.app;if(tb)tb.inert=ni.tabs;}catch(e){}
  dialogName(L.querySelector('.sheet'));
  if(sh&&(!had||swapped)){if(!had)layerOpener=document.activeElement;const h=sh.querySelector('h1,h2')||sh;h.setAttribute('tabindex','-1');try{h.focus({preventScroll:true});}catch(e){}}
  else if(!sh&&had){const o=layerOpener;layerOpener=null;if(o&&o.isConnected&&o.focus&&!view.sheet){try{o.focus({preventScroll:true});}catch(e){}}}
}

// ---------------- chat screen ----------------
function openChat(id){ P4.openChat(id); } // conversations live in ui4/p4m.js
// v3.1: keep the chat box above the phone keyboard (iPhone doesn't shrink the page when the keyboard opens).
let vvFit=null;
function unfitChat(){const vv=window.visualViewport; if(vv&&vvFit){vv.removeEventListener('resize',vvFit);vv.removeEventListener('scroll',vvFit);} vvFit=null;}
function closeChat(){unfitChat();view.chat=null;if(msgUnsub){msgUnsub();msgUnsub=null;}if(planUnsub){planUnsub();planUnsub=null;}$('#chatlayer').innerHTML='';document.body.classList.remove('noscroll');render();}
let readsT=null;
// v4.4.0 (audit client 5): reads waiting to be saved are collected, so opening chat B within 3 s no longer drops chat A's.
let pendReads={};
function markReadId(id){if(!id||!U)return;const t=Date.now();ls.set('kinn-read-'+id,String(t));S.reads=S.reads||{};S.reads[id]=t;pendReads[id]=t;clearTimeout(readsT);readsT=setTimeout(()=>{const r=pendReads;pendReads={};if(Object.keys(r).length)saveUser({reads:r});},3000);}
function readAt(id){return Math.max(+(ls.get('kinn-read-'+id)||0),(S.reads||{})[id]||0);}
// ---- Club chat: isolated from the DM/group chat engine. Text-only. huddles/{hid}/messages ----
let hudMsgUnsub=null, hudMsgs=[], hudMsgsMore=false, hudMsgLimit=60, lastHudSent={t:'',at:0,hid:''};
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

// A story reply is a normal DM (so block and report apply). It does not open the chat screen.
async function sendDMQuiet(uid,text){
  if(!U||!uid||deleting) throw new Error('not signed in');
  const id=pairId(U.uid,uid), t=String(text).trim().slice(0,1000);
  if(!social.chats.find(c=>c.id===id)){
    const nm=(social.pubs[uid]||{}).name||'Friend', names={}; names[U.uid]=myName(); names[uid]=nm;
    await fb.set('chats/'+id,{type:'dm',name:'',members:[U.uid,uid].sort(),names:names,admins:[],createdBy:U.uid,lastText:'',lastAt:fb.now(),lastBy:'',at:fb.now()});
  }
  const mid=rid();
  await fb.batch([{op:'set',path:`chats/${id}/messages/${mid}`,data:{from:U.uid,text:t,at:fb.now()}},{op:'update',path:`chats/${id}`,data:{lastText:t.slice(0,90),lastAt:fb.now(),lastBy:U.uid}}]);
  pushSend({t:'msg',chat:id,msg:mid}); bumpStat('msgs'); bumpC('msg');
}

// ---------------- social actions ----------------
// Add a friend by exact @username (the way friends are added now — codes stay only for old invite links).
// Shared core: send (or auto-accept) a friend request to a known uid.
// Kept for old invite links (?add=CODE) and the auto-connect on verify. The in-app UI uses @usernames now.
// SP-F1/F2: returns true when the friendship was saved, false when not; a second tap while saving does nothing.
async function acceptReq(from,quiet){
  const r=social.reqIn.find(x=>x.from===from);
  if(busy.has('acc'+from)) return false; busy.add('acc'+from);
  try{
    await fb.batch([{op:'set',path:'friends/'+pairId(U.uid,from),data:{members:[U.uid,from].sort(),at:fb.now()}},{op:'delete',path:`requests/${from}_${U.uid}`}]);
    fb.del(`requests/${U.uid}_${from}`).catch(()=>{});
    toast('You and '+((r&&r.fromName)||(social.pubs[from]||{}).name||'your friend')+' are now friends.');
    sendNotif(from,'acc_'+U.uid,{kind:'accepted',text:''}); pushSend({t:'acc',to:from});
    return true;
  }catch(e){console.warn(e);if(!quiet)toast('Couldn’t accept. Check your connection and try again.');return false;}
  finally{busy.delete('acc'+from);}
}
async function removeFriend(uid){
  // Unfriending (or blocking) also ends a couple link, so they can't keep reading your logs.
  const pd=pairId(U.uid,uid);
  try{await fb.del('partners/'+pd);}catch(e){}
  if(social.partner===uid){social.partner=null;social.partnerData=null;social.partnerDoc=null;}
  // SP-F3: a friendship that could not be removed says so (the caller puts the friend back and shows "Couldn't remove").
  // v6.2.2 (recheck): the Remove screen takes the friend off the list first, so the old "still in the list" test never threw. Every
  // failure now throws, except "refused", which here can only mean the friendship is already gone (the other person removed it).
  try{await fb.del('friends/'+pd);}catch(e){if(!(e&&(e.code==='permission-denied'||e.code==='not-found')))throw e;}
  fb.del(`requests/${U.uid}_${uid}`).catch(()=>{}); fb.del(`requests/${uid}_${U.uid}`).catch(()=>{});
  social.friends=social.friends.filter(x=>x!==uid); P2.onUnfriend(uid); render();
}

// ---------------- account ----------------
// v4.4.0 (owner, 10 Dec 2026): never lose a save silently at log-out. Wait a little for saves still uploading; if some
// still have not reached the cloud (offline, or a slow line), say so and let the person stay logged in.
function unsyncedMsg(n,isOnline){
  return {title:'Log out and lose unsaved changes?',
    body:(n===1?'1 change hasn’t':n+' changes haven’t')+' reached the cloud yet'+(isOnline?'':' because you’re offline')+'. If you log out now, '+(n===1?'it is':'they are')+' lost. '+(isOnline?'Wait a moment':'Connect to the internet')+', then log out.',
    confirmLabel:'Log out anyway',cancelLabel:'Stay logged in',danger:true};
}
async function safeSignOut(){
  if(pendingWrites>0){showBlocker('Saving your changes…');await waitPending(8000);hideBlocker();}
  if(pendingWrites>0&&!(await confirmDialog(unsyncedMsg(pendingWrites,online)))) return false;
  try{SC.dropWarm();}catch(e){} await signOut(); return true;
}
async function signOut(){
  stopVerifyWatch(); cancelTimers(); stopListeners(); closeChat(); view.sheet=null; renderLayer(); showBlocker('Logging out…');
  // This phone stops getting the account's notifications.
  await disablePush(true); deleting=true;
  // Nothing personal stays behind on this browser for the next person.
  ls.set('kinn-wipe-pending','1'); wipeLocal();
  try{await fb.logOut();}catch(e){}
  try{await fb.clearCache();}catch(e){}
  wipeLocal(); await Promise.race([keepWipe(),new Promise(r=>setTimeout(r,1500))]); // anything personal saved during the awaits above goes too
  if(fb.isMock){deleting=false;hideBlocker();return;}
  location.reload();
}
// Returns {ok:true}, {wrongPassword:true,err}, or {err}. onStep(i) reports progress for the checklist (F12-14 step 3).
// v4.4.0 (audit client 4): sign-out and account deletion leave nothing personal on this browser: no "Near me" location,
// today's meals, friends' posts, drafts or email. Only device settings (theme, sounds, dismissed tips) stay.
// Your account data is never touched: it lives in the cloud and comes back when you log in again.
// Also kept: the under-18 lock, the change-email hand-over to the sign-up screen (cleared when read), the wipe-pending mark,
// and kinn-share-purge-* (a partner-share clear still to retry after the next sign-in).
// Kept because it exists nowhere else (owner, 10 Dec 2026): the pre-account log (kinn-tracker-v1) and its per-account
// "already imported" marks, and the backup of a run or workout still in progress. Those backups are per account
// (kinn-run-<uid>, kinn-wk-<uid>, kinn-workout-<uid>-<day>), so only the same person sees them after logging in again.
const KEEP_LS=['kinn-theme','kinn-install-dismiss','kinn-push-dismiss','kinn-run-voice','kinn-run-keepon','kinn-rest-sound','kinn-loc-primed','kinn-welcomed',
  'kinn-u18-until','kinn-auth-next','kinn-prefill-email','kinn-wipe-pending','kinn-tracker-v1'];
const KEEP_LS_RE=[/^kinn-share-purge-/,/^kinn-imported-[A-Za-z0-9]{6,}$/,/^kinn-(run|wk)-[A-Za-z0-9]{6,}$/,/^kinn-workout-[A-Za-z0-9]{6,}-\d{4}-\d{2}-\d{2}$/,/^kinn-del-pending-[A-Za-z0-9]{6,}$/]; // swarm (fix-sec): an unfinished account deletion's note survives Log out
// all=true (account deletion): only device settings and the retry marks stay; the old log and run backups go too.
const keepLs=(k,all)=>all?(k!=='kinn-tracker-v1'&&KEEP_LS.includes(k))||KEEP_LS_RE[0].test(k):KEEP_LS.includes(k)||KEEP_LS_RE.some(r=>r.test(k));
// v4.4.0 (security review): Firestore's offline copy (chats, food, weight, friends' posts) can survive sign-out when another
// tab still had it open. Sign-out leaves kinn-wipe-pending; the next start deletes the database before Firestore opens it
// (the browser runs a pending delete before any later open of the same database).
function dropFsCache(pid,st,idb){
  st=st||(typeof localStorage!=='undefined'?localStorage:null); idb=idb||(typeof indexedDB!=='undefined'?indexedDB:null);
  if(!st||!idb||!pid||st.getItem('kinn-wipe-pending')!=='1') return false;
  try{const r=idb.deleteDatabase('firestore/[DEFAULT]/'+pid+'/main');r.onsuccess=()=>{try{st.removeItem('kinn-wipe-pending');}catch(e){}};}catch(e){return false;}
  return true;
}
function wipeLocal(st,all){
  if(!st) keepWipe(); // v6.1.0: lists kept to save reads
  st=st||(typeof localStorage!=='undefined'?localStorage:null); if(!st) return;
  try{const ks=[];for(let i=0;i<st.length;i++){const k=st.key(i);if(k&&k.startsWith('kinn-')&&!keepLs(k,all))ks.push(k);}ks.forEach(k=>st.removeItem(k));}catch(e){}
  try{sessionStorage.removeItem('kinn-add');}catch(e){}
}
async function deleteAccount(pw,onStep){
  const step=i=>{try{onStep&&onStep(i);}catch(e){}};
  // QA swarm D-01: only a wrong password says so; anything else says what happened.
  try{ await fb.reauth(pw); }catch(e){ const c=(e&&e.code)||'', wrong=/wrong-password|invalid-credential|invalid-login-credentials/.test(c);
    return {wrongPassword:wrong,err:wrong?'That password isn’t right.':c.includes('network')?'No internet. Try again when you’re back online.':c.includes('too-many')?'Too many tries. Wait a few minutes and try again.':'Couldn’t check your password ('+(c||'error')+'). Try again.'}; }
  const uid=U.uid, dob=(S&&(S.pendingDob||(S.profile&&S.profile.dob)))||ls.get('kinn-dob-'+uid)||null; // review: the phone copy as a last resort
  // Mark the delete as started, so a run that stops half-way can be finished the next time the app opens (F1-10).
  // D-01: the marker must land first; without it nothing is deleted.
  delStarting=true; // set before the write: Firestore echoes it to the watcher at once
  const marked=await Promise.race([fb.set(`users/${uid}`,{deleting:true},true).then(()=>true,()=>false),new Promise(r=>setTimeout(()=>r(false),6000))]);
  // Review: once an earlier run deleted the record (only the sign-in was left), the phone note lets a retry go on without a new marker.
  if(!marked&&ls.get('kinn-del-pending-'+uid)!=='1'){ delStarting=false; return {err:'Couldn’t start deleting your account. Nothing was deleted. Check your connection and try again.'}; }
  // From here on nothing else can be saved.
  deleting=true; delStarting=false; cancelTimers(); step(0);
  // D-01: every failed step is counted. users/{uid} and the sign-in go only when the count is 0, and they go last.
  let fails=0;
  const miss=e=>{const c=String((e&&e.code)||'');if(c.includes('not-found'))return;fails++;console.warn('delete step',c||e);};
  const tryDo=async f=>{try{await f();}catch(e){miss(e);}};
  const kept=()=>({err:'Not everything could be deleted ('+fails+(fails===1?' step':' steps')+' failed). Your account and sign-in are kept so nothing is left behind. Open KinnFit again to finish, or email us.',failed:fails});
  try{
    stopListeners();
    await disablePush(true,true);
    await tryDo(()=>fb.del('newcomers/'+uid)); // v5.1.0: the "joined" notice
    await tryDo(()=>fb.del('findme/'+uid)); // v5.2.0: People you may know
    if((await clearShare(uid))===false) fails++; // D-02: the couple copy (clearShare says false when it failed)
    await tryDo(async()=>{if((await P2.unpublishAllDiscover(uid))===false) throw new Error('discover copies left');}); // v4.5.0: Discover copies go with the account
    await tryDo(async()=>{const ivs=await fb.list('invites',{where:[['by','==',uid]],limit:50}); if(ivs.length) await fb.batch(ivs.map(d=>({op:'delete',path:'invites/'+d.id})));}); // v4.0.0-alpha.5: my invite links go with the account
    await tryDo(async()=>{const rts=await fb.list(`users/${uid}/routes`,{}); for(let i=0;i<rts.length;i+=400) await fb.batch(rts.slice(i,i+400).map(d=>({op:'delete',path:`users/${uid}/routes/${d.id}`})));}); // v4.0.0-alpha.4: private run routes go with the account
    step(1);
    await tryDo(async()=>{const chats=await fb.list('chats',{where:[['members','array-contains',uid]]});
    for(const c of chats){
      // Take yourself off every plan, and cancel the plans you made.
      await tryDo(async()=>{const ps=await fb.list(`chats/${c.id}/plans`,{where:[['going','array-contains',uid]]});
        for(const p of ps){ if(p.by===uid) await tryDo(()=>fb.del(`chats/${c.id}/plans/${p.id}`)); else await tryDo(()=>fb.update(`chats/${c.id}/plans/${p.id}`,{going:fb.arrDel(uid)})); }});
      await tryDo(async()=>{const mine=await fb.list(`chats/${c.id}/plans`,{where:[['by','==',uid]]});for(const p of mine) await tryDo(()=>fb.del(`chats/${c.id}/plans/${p.id}`));});
      // Delete your own messages while you can still read this chat (PR-02).
      await tryDo(async()=>{const ms=await fb.list(`chats/${c.id}/messages`,{where:[['from','==',uid]]});for(let i=0;i<ms.length;i+=400)await fb.batch(ms.slice(i,i+400).map(m=>({op:'delete',path:`chats/${c.id}/messages/${m.id}`})));});
      await tryDo(async()=>{
        if(c.type==='group'&&(c.admins||[]).length===1&&c.admins[0]===uid){const next=c.members.find(m=>m!==uid);if(next) await fb.update('chats/'+c.id,{admins:fb.arrAdd(next)});}
        if(c.lastBy===uid) await tryDo(()=>fb.update('chats/'+c.id,{lastText:'',lastAt:fb.now(),lastBy:uid}));
        await fb.update('chats/'+c.id,{members:fb.arrDel(uid),admins:fb.arrDel(uid)});
      });
    }});
    step(2);
    await tryDo(async()=>{const fr=await fb.list('friends',{where:[['members','array-contains',uid]]});
    // Review fix: remove my entry from each friend's close-friends list (the rules let me delete public/{friend}/close/{me}). Done before the friendships go.
    for(const f of fr){const o=(f.members||[]).find(m=>m!==uid); if(o) await tryDo(()=>fb.del(`public/${o}/close/${uid}`));}
    const rin=await fb.list('requests',{where:[['to','==',uid]]}), rout=await fb.list('requests',{where:[['from','==',uid]]});
    const ops=fr.map(f=>({op:'delete',path:'friends/'+f.id})).concat(rin.concat(rout).map(r=>({op:'delete',path:'requests/'+r.id})));
    for(let i=0;i<ops.length;i+=400) await fb.batch(ops.slice(i,i+400));});
    step(3);
    // D-01: the post helper keeps going past a failed comment, so the posts are listed again afterwards; any left is a failure.
    await tryDo(async()=>{const evs=await fb.list(`public/${uid}/events`,{});for(const e of evs)await tryDo(()=>delEventWithComments(`public/${uid}/events/${e.id}`));
      if(evs.length&&(await fb.list(`public/${uid}/events`,{})).length) throw new Error('posts left');});
    await tryDo(async()=>{await P2.deleteAllClose(uid); if((await fb.list(`public/${uid}/close`,{})).length) throw new Error('close list left');});
    // QA swarm D-10: a comment and its post counter go together, with the comment id (ncid) the rules check. If the post is gone or
    // the counter write is refused, the comment itself is still deleted.
    for(const cp of (S.myCmts||[])){const ep=cp.split('/comments/')[0], cid=cp.split('/comments/')[1];
      if(ep.startsWith('public/'+uid+'/')){await tryDo(()=>fb.del(cp));continue;}
      try{await fb.batch([{op:'delete',path:cp},{op:'update',path:ep,data:{nc:fb.inc(-1),ncid:cid}}]);}catch(e){await tryDo(()=>fb.del(cp));}}
    step(4);
    // Clubs: delete the ones you host, leave the ones you joined, and withdraw your requests (new-shape Clubs first, then any old-shape ones).
    await tryDo(()=>P5.purgeMine());
    await tryDo(()=>P5.purgeKClubs());
    await tryDo(async()=>{await P2.cleanCity(true); if((S.cposts||[]).length) throw new Error('community posts left');}); // v2 E6: my Discover copies
    await tryDo(()=>P6.purgeMine()); // v4.0.0-alpha.7: leave or end challenges, remove my scores and slots
    await tryDo(async()=>{const hs=await fb.list('huddles',{where:[['going','array-contains',uid]],limit:50}); // v5.0.5: the rules allow 50
      for(const h of hs){
        // Club chat: the host clears the whole chat; others delete their own messages (PR-02).
        await tryDo(async()=>{const ms=await fb.list(`huddles/${h.id}/messages`,h.by===uid?{}:{where:[['from','==',uid]]});for(const m of ms)await tryDo(()=>fb.del(`huddles/${h.id}/messages/${m.id}`));});
        if(h.by===uid){ await tryDo(async()=>{const as=await fb.list(`huddles/${h.id}/asks`,{limit:50});for(const a of as)await tryDo(()=>fb.del(`huddles/${h.id}/asks/${a.id}`));}); await tryDo(()=>fb.del('huddles/'+h.id)); }
        else await tryDo(()=>fb.update('huddles/'+h.id,{going:fb.arrDel(uid),['names.'+uid]:fb.delField()})); }});
    for(const hid of (S.hAsks||[])) await tryDo(()=>fb.del(`huddles/${hid}/asks/${uid}`));
    await stopNearbyDoc();
    await tryDo(()=>fb.del('nearby/'+uid));
    await tryDo(async()=>{const ns=await fb.list(`notifs/${uid}/items`,{});for(let i=0;i<ns.length;i+=400)await fb.batch(ns.slice(i,i+400).map(n=>({op:'delete',path:`notifs/${uid}/items/${n.id}`})));});
    // Things I wrote in other people's space (notices, story views). One already removed by its owner is refused or missing: not a failure.
    // QA swarm D-34: the whole list: the stored doc (read fresh), this phone's copy and the old users-doc field. Then the list doc itself.
    let sentDoc=null; await tryDo(async()=>{sentDoc=await fb.get(`users/${uid}/private/sent`);});
    const sent=[...new Set((S.sentN||[]).concat(S.sentP||[],(sentDoc&&Array.isArray(sentDoc.paths))?sentDoc.paths:[]))];
    for(const sp of sent){try{await fb.del(sp);}catch(e){const c=String((e&&e.code)||'');if(!/not-found|permission-denied/.test(c))miss(e);}}
    await tryDo(()=>fb.del(`users/${uid}/private/sent`));
    await tryDo(async()=>{const ps=await fb.list('partners',{where:[['members','array-contains',uid]]});for(const pp of ps)await fb.del('partners/'+pp.id);});
    await tryDo(async()=>{const fbk=await fb.list('feedback',{where:[['by','==',uid]]});for(const f of fbk)await tryDo(()=>fb.del('feedback/'+f.id));});
    await tryDo(async()=>{const rps=await fb.list('reports',{where:[['by','==',uid]]});for(const r of rps)await tryDo(()=>fb.del('reports/'+r.id));});
    step(5);
    await tryDo(()=>fb.del('stats/'+uid));
    if(social.myCode) await tryDo(()=>fb.del('codes/'+social.myCode));
    if(S.username) await tryDo(()=>fb.del('usernames/'+S.username));
    await tryDo(()=>fb.del('public/'+uid));
    // D-01: the day logs go just before the account record, so a half-finished run still has them to finish from.
    await tryDo(async()=>{const days=await fb.list(`users/${uid}/days`,{});for(let i=0;i<days.length;i+=400) await fb.batch(days.slice(i,i+400).map(d=>({op:'delete',path:`users/${uid}/days/${d.id}`})));});
  }catch(e){miss(e);}
  if(fails){deleting=false;return kept();}
  ls.set('kinn-del-pending-'+uid,'1'); // review: survives a failed marker re-set; the next open goes to the finish screen
  try{ await fb.del('users/'+uid); }catch(e){ deleting=false; fails++; return kept(); }
  try{ await fb.deleteAuthUser(); }
  catch(e){ console.error(e); deleting=false;
    // The record is gone but the sign-in is not: put the marker back so the next open finishes (the rules need the dob on a new record).
    try{ await fb.set(`users/${uid}`,dob?{deleting:true,dob}:{deleting:true},true); }catch(e2){}
    return {err:'Your data was deleted, but your sign-in couldn’t be removed yet. Open KinnFit again to finish, or email us.',failed:1}; }
  ls.del('kinn-was-in'); ls.del('kinn-del-pending-'+uid);
  ls.set('kinn-wipe-pending','1'); wipeLocal(null,true);
  try{ await fb.clearCache(); }catch(e){}
  deleting=false;
  return {ok:true};
}
// v4.0.0-alpha.8: Privacy checkup helpers (ui4/p7.js). noNudge true = friends can't nudge me; the area stays off until chosen again.
// v6.3.0 (TS8, owner): "Let people who aren't friends comment and cheer" (on by default; strOff true = off).
function setStrangers(on){S.strOff=on!==true;saveUser({strOff:S.strOff});lastPub='';publish();render();toast(S.strOff?'Only friends can comment and cheer now.':'People who aren’t friends can comment and cheer again.');}
function setNudge(noNudge){S.noNudge=noNudge===true;saveUser({noNudge:S.noNudge});lastPub='';publish();render();toast(S.noNudge?'Friends won’t see nudge buttons for you.':'Friends can nudge you again.');}
function clearArea(){S.homeArea=null;saveUser({homeArea:null});render();toast('Your workouts no longer count for an area.');}
// The owner marked this account suspended while the app was open: stop everything social and show the suspended screen.
function suspendedNow(d){if(view.suspended||!U)return;SC.closeCam();SC.dropWarm();view.banned=!!(d&&d.ban===true);cancelTimers();stopListeners();closeChat();try{P7.closePages();}catch(e){}view.sheet=null;renderLayer();view.suspended=true;view.suspendedIn=true;view.suspDel=false;view.screen='auth';render();}
// Settings helpers (used by ui4/p1.js)
function setPrivate(on){S.private=on;saveUser({private:on});lastPub='';publish();if(on)P2.unpublishAllDiscover().then(ok=>{if(!ok)toast('Some of your Discover posts are still up. KinnFit removes them next time you’re online.');});render();toast(on?'Private: only your crew can see your achievements and posts.':'Public: anyone on KinnFit can see your achievements and posts.');}
function setBirthday(on){S.shareBday=on;saveUser({shareBday:on});lastPub='';publish();render();toast(on?'Your crew will see your birthday (day and month).':'Your birthday is hidden from your crew.');}
function setTheme(v){S.theme=v;ls.set('kinn-theme',v);saveUser({theme:v});applyTheme();}
// Take a break: an away flag on the private doc and on the public card. Others' apps hide you while it is on.
async function setAway(on){
  const was=S.away; S.away=on;
  try{ await Promise.race([fb.set(`users/${U.uid}`,{away:on},true),new Promise(r=>setTimeout(r,8000))]); } // 8 s: offline, queued
  catch(e){ S.away=was; throw e; } // D-16: refused = the break did not start (or end)
  lastPub=''; publish(); pushStatusSoon(500);
}
function waitPending(ms){return new Promise(res=>{const t0=Date.now();(function chk(){if(pendingWrites<=0||Date.now()-t0>ms)res();else setTimeout(chk,150);})();});}
async function installNow(){if(installEvt){installEvt.prompt();try{await installEvt.userChoice;}catch(err){}installEvt=null;}render();}
function cancelTimers(){clearTimeout(pubTimer);clearTimeout(statT);clearTimeout(readsT);clearInterval(restT);}
function showBlocker(t){let el=document.getElementById('blocker');if(!el){el=document.createElement('div');el.id='blocker';el.className='blocker';el.setAttribute('role','alert');document.body.appendChild(el);}el.innerHTML='<div class="blockcard"><span class="spin" aria-hidden="true"></span><b>'+esc(t)+'</b></div>';}
function hideBlocker(){const el=document.getElementById('blocker');if(el)el.remove();}
async function exportData(){
  if(!U||deleting) return; // not while logging out or deleting
  toast('Collecting your data…');
  const myMsgs=[], myPlans=[];
  const missed=[], nope=w=>{if(!missed.includes(w))missed.push(w);}; // QA swarm D-17: every read that fails is named in the file
  for(const c of social.chats){
    try{const ms=await fb.list(`chats/${c.id}/messages`,{where:[['from','==',U.uid]]});ms.forEach(m=>myMsgs.push({chat:chatTitle(c),text:m.text,at:m.at}));}catch(e){nope('chat messages');}
    try{const ps=await fb.list(`chats/${c.id}/plans`,{where:[['by','==',U.uid]]});ps.forEach(p=>myPlans.push({chat:chatTitle(c),title:p.title,when:p.when}));}catch(e){nope('chat plans');}
  }
  let myHuddles=[];try{myHuddles=await P5.exportEvents();}catch(e){nope('events');} // v5.0.5: the old read was always refused, so events were missing
  let myRoutes=[];try{myRoutes=await fb.list(`users/${U.uid}/routes`,{});}catch(e){nope('run routes');}
  const myComments=[];for(const cp of (S.myCmts||[])){try{const c=await fb.get(cp);if(c)myComments.push({text:c.text,at:c.at});}catch(e){nope('comments');}} // D-17: every comment, not the last 300
  // v4.0.0 (pre-release review): the 4.0 data, read fresh so the file matches what is stored.
  let udoc={};try{udoc=(await fb.get('users/'+U.uid))||{};}catch(e){nope('account record');}
  const myChals=[];try{const cs=await fb.list('challenges',{where:[['members','array-contains',U.uid]]});for(const c of cs){let sc=null;try{sc=await fb.get(`challenges/${c.id}/scores/${U.uid}`);}catch(e){nope('challenge scores');}myChals.push({c,sc});}}catch(e){nope('challenges');} // D-17: every challenge, not 20
  let myPartner=[];try{myPartner=await fb.list('partners',{where:[['members','array-contains',U.uid]]});}catch(e){nope('partner link');}
  let myReports=[];try{myReports=await fb.list('reports',{where:[['by','==',U.uid]]});}catch(e){nope('reports');}

  // Build a human-readable text report.
  const dt=ms=>ms?new Date(ms).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'';
  const dk=k=>{try{return new Date(k+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});}catch(e){return k;}};
  const L=[], H=t=>{L.push('');L.push(t);L.push('─'.repeat(Math.max(4,t.length)));};
  L.push('KinnFit — your data');
  L.push('Downloaded '+new Date().toLocaleString('en-IN',{dateStyle:'full',timeStyle:'short'}));
  L.push('Account: '+U.email);
  if(social.myCode) L.push('Friend code: '+social.myCode);
  if(missed.length){ L.push(''); L.push('Could not read: '+missed.join(', ')+'. This file is missing those. Download again when you’re online.'); } // QA swarm D-17

  const p=S.profile;
  if(p){ H('Profile');
    if(p.name) L.push('Name: '+p.name);
    if(p.dob) L.push('Date of birth: '+p.dob);
    if(p.height) L.push('Height: '+p.height+' cm');
    if(p.weight) L.push('Weight: '+p.weight+' kg');
    const g=(GOALS.find(x=>x[0]===p.goal)||[])[1]; if(g) L.push('Goal: '+g);
    try{const T=targets(); if(T){L.push('Daily calorie target: '+fmt(T.kLo)+'–'+fmt(T.kHi)+' kcal'); if(T.p!=null) L.push('Protein target: '+T.p+' g');}}catch(e){}
  }
  // SP-P5: the rest of what is stored about you: bio and link, who you blocked, stories you saw, run outlines.
  if(S.bio||S.link){ H('Public profile'); if(S.bio) L.push('Bio: '+S.bio); if(S.link) L.push('Link: '+S.link); }
  if((S.blocked||[]).length){ H('Blocked ('+S.blocked.length+')'); S.blocked.forEach(b=>L.push('• '+(((social.pubs||{})[b]||{}).name||'Someone')+' ('+b+')')); }
  const seenSt=[...new Set((S.sentN||[]).concat(S.sentP||[]))].filter(x=>/\/views\/[^/]+$/.test(x)); // QA swarm D-34: both lists
  if(seenSt.length){ H('Stories you viewed ('+seenSt.length+')'); seenSt.forEach(x=>{const o=x.split('/')[1];L.push('• a story by '+(((social.pubs||{})[o]||{}).name||'someone'));}); }
  const withO=(S.acts||[]).filter(a=>a&&(a.o||(a._raw&&a._raw.o))).length; if(withO) L.push('','Run outlines kept with your history: '+withO+' (shown only to you).');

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

  try{const kl=await P5.exportKClubs(); if(kl.length){H('Clubs');kl.forEach(x=>L.push(x));}}catch(e){} // v2 E5
  try{const cl=await P2.exportCity(); if(cl.length){H('Posts public in your city (Discover)');cl.forEach(x=>L.push(x));}}catch(e){} // v2 E6
  if(S.xp&&S.xp.best){H('Level');L.push('XP: '+S.xp.best);} // v2 E4
  if(myHuddles.length){ H('Events ('+myHuddles.length+')'); myHuddles.forEach(h=>{L.push('• '+h.title+'  ['+h.role+(h.status==='off'?', cancelled':'')+']  '+dt(h.when)+(h.place?'  @ '+h.place:''));(h.msgs||[]).forEach(m=>L.push('    You wrote: '+m.text+'   ('+dt(m.at)+')'));}); }

  if((S.wins||[]).length){ H('Achievements'); (S.wins||[]).forEach(w=>{try{const s=winSummary(w); L.push('• '+s.title+(s.stat?'  '+s.stat:''));}catch(e){L.push('• '+(w.title||w.type||'achievement'));}}); }

  const posts=Object.values(social.myEv||{});
  if(posts.length){ H('Your posts'); posts.forEach(e=>L.push('• '+(e.text||'')+'   ('+dt(e.at)+')')); }
  if(myRoutes.length){ H('Run routes, private to you ('+myRoutes.length+')'); myRoutes.forEach(r=>{const pts=unflatRoute(r.path);L.push(dt(r.at)+' '+(r.kind||'')+': '+pts.length+' points (latitude,longitude)');L.push(pts.map(q=>q.lat.toFixed(5)+','+q.lng.toFixed(5)).join(' '));}); }
  if(myComments.length){ H('Comments you wrote ('+myComments.length+')'); myComments.forEach(c=>L.push('• '+c.text+'   ('+dt(c.at)+')')); }
  if(myMsgs.length){ H('Messages you sent ('+myMsgs.length+')'); myMsgs.forEach(m=>L.push('['+m.chat+'] '+m.text+'   ('+dt(m.at)+')')); }
  if(myPlans.length){ H('Plans you made'); myPlans.forEach(x=>L.push('• '+x.title+'  ('+dt(x.when)+')  in '+x.chat)); }
  if((social.friends||[]).length){ H('Friends ('+social.friends.length+')'); social.friends.forEach(id=>L.push('• '+((social.pubs[id]||{}).name||id))); }

  // ---- v4.0.0 sections, in plain words ----
  const yn=v=>v?'on':'off', ts=v=>typeof v==='number'?v:(v&&typeof v.toMillis==='function'?v.toMillis():0), nameOf=id=>(social.pubs[id]||{}).name||id;
  H('Account settings');
  L.push('Username: '+(S.username?'@'+S.username:'not set'));
  L.push('Private account (only your crew sees your posts): '+yn(S.private));
  L.push('Show my birthday to my crew (day and month): '+yn(S.shareBday));
  L.push('Share workouts as posts: '+yn(S.shareFeed));
  L.push('Friends can nudge me: '+yn(!S.noNudge));
  L.push('People who aren’t friends can comment and cheer: '+yn(S.strOff!==true));
  L.push('Take a break: '+yn(S.away));
  L.push('People you blocked: '+(S.blocked||[]).length);
  const hc=Array.isArray(udoc.hcells)?udoc.hcells.slice(0,9):[];
  H('Club areas (saved privately, replaced when you search somewhere new)');
  if(hc.length) hc.forEach(c=>{const m=String(c).match(/^(-?\d+)_(-?\d+)$/); if(m) L.push('• Map square about 28 km wide, near '+((+m[1]+0.5)/4).toFixed(2)+', '+((+m[2]+0.5)/4).toFixed(2)+' (latitude, longitude)');}); else L.push('None saved.');
  if(myChals.length){ H('Challenges ('+myChals.length+')'); myChals.forEach(x=>{const c=x.c; L.push('• '+(c.title||'Challenge')+': goal '+c.target+' '+(c.metric||'')+', '+(c.start||'')+' to '+(c.end||'')+(c.ended?' (ended)':'')+', '+(c.members||[]).length+' people'+(x.sc?'. Your score: '+x.sc.total:'. No score yet.'));}); }
  H('What you share with your partner');
  const pdoc=myPartner[0]; const cats=udoc.shareCats&&typeof udoc.shareCats==='object'?udoc.shareCats:{}; const CL=[['food','Food and calories'],['water','Water'],['sleep','Sleep'],['workouts','Workouts'],['acts','Activities'],['weight','Weight']];
  if(pdoc){ L.push('Partner link: '+(pdoc.status==='active'?'linked':'waiting for an answer')); L.push('Sharing paused: '+(udoc.sharePaused===true?'yes':'no')); CL.forEach(c=>L.push('• '+c[1]+': '+((typeof cats[c[0]]==='boolean'?cats[c[0]]:c[0]!=='weight')?'shared':'not shared'))); }
  else { L.push('You are not linked with a partner. Nothing is shared.'); L.push('Saved choices: '+(CL.filter(c=>typeof cats[c[0]]==='boolean'?cats[c[0]]:c[0]!=='weight').map(c=>c[1]).join(', ')||'none')+(udoc.sharePaused===true?' (paused)':'')); }
  const al=udoc.alerts&&typeof udoc.alerts==='object'?udoc.alerts:{}, muted=al.mutedP&&typeof al.mutedP==='object'?Object.keys(al.mutedP):[];
  H('Alert settings and muted people');
  L.push('Alert groups switched off: '+((al.off||[]).join(', ')||'none'));
  if(al.quiet&&al.quiet.on!==false) L.push('Quiet hours: '+(al.quiet.from||'22:00')+' to '+(al.quiet.to||'07:00')); else L.push('Quiet hours: off');
  if(al.pause) L.push('Alerts paused until: '+dt(al.pause));
  if(al.remT) L.push('Reminders: '+(al.remN==null?2:al.remN)+' a day, at '+al.remT.join(' and '));
  L.push('Muted people: '+muted.length); muted.forEach(id=>L.push('• '+nameOf(id)+' ('+id+')'+(al.mutedP[id]?' until '+dt(al.mutedP[id]):' until you unmute')));
  const cf=(Array.isArray(udoc.closeFriends)?udoc.closeFriends:(S.closeFriends||[]));
  H('Close friends ('+cf.length+')'); if(cf.length) cf.forEach(id=>L.push('• '+nameOf(id))); else L.push('None.');
  if(myReports.length){ H('Reports you sent ('+myReports.length+')'); myReports.slice().sort((a,b)=>ts(a.at)-ts(b.at)).forEach(r=>L.push('• '+(r.reason||'Report')+'  ('+dt(ts(r.at))+')  status: '+({open:'received',reviewing:'in review',actioned:'action taken',dismissed:'no violation found'}[r.status||'open']||'received'))); }
  H('Consent record');
  const cn=udoc.consent&&typeof udoc.consent==='object'?udoc.consent:{};
  L.push('Terms version you accepted: '+(udoc.termsVersion||'unknown'));
  L.push('Accepted on: '+(ts(udoc.termsAcceptedAt)?dt(ts(udoc.termsAcceptedAt)):'unknown'));
  if(cn.version) L.push('Consent version: '+cn.version+(ts(cn.at)?' on '+dt(ts(cn.at)):''));
  if('showBirthday' in cn) L.push('At sign-up: show birthday '+yn(cn.showBirthday)+', public profile '+yn(cn.publicProfile)+', product emails '+yn(cn.productEmail));
  (Array.isArray(udoc.consentHist)?udoc.consentHist:[]).slice(-10).forEach(h=>L.push('• Agreed to '+h.v+' on '+dt(h.at)));

  L.push(''); L.push('— End of your KinnFit data —');
  const text=L.join('\n'), fname='kinnfit-data-'+today()+'.txt';

  // Save it. iPhone blocks the normal download, so use the Share sheet there; fall back to a download, then to opening it.
  try{
    const file=new File([text],fname,{type:'text/plain'});
    if(navigator.canShare && navigator.canShare({files:[file]})){ await navigator.share({files:[file],title:'KinnFit data'}); toast('Saved your data.'+(missed.length?' Some parts couldn’t be read; the file lists them.':'')); return; }
  }catch(e){ if(e&&e.name==='AbortError') return; }
  const blob=new Blob([text],{type:'text/plain'}), url=URL.createObjectURL(blob);
  try{ const a=document.createElement('a'); a.href=url; a.download=fname; document.body.appendChild(a); a.click(); a.remove(); }catch(e){}
  if(isIOS()){ setTimeout(()=>{try{window.open(url,'_blank');}catch(e){}},150); toast('Opened your data — use Share to save it.'); }
  else { toast('Downloaded your data as a text file.'+(missed.length?' Some parts couldn’t be read; the file lists them.':'')); }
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
function postDayActs(){const l=S.acts.filter(a=>a.date===today());if(!l.length)return;const m=l.reduce((x,a)=>x+a.min,0);
  postEvent('act-'+today(),'activity',l.length===1?(ACT_VERB[l[0].kind]||'moved')+' · '+l[0].min+' min':'moved '+m+' min today · '+[...new Set(l.map(a=>a.kind.toLowerCase()))].join(', '));}
const ACT_VERB={Walk:'went for a walk',Run:'went for a run',Cycle:'went cycling',Swim:'went swimming',Hike:'went hiking',Yoga:'did yoga',Sport:'played sport',Dance:'went dancing'};
function postEvent(id,kind,text){
  if(!U||deleting||S.shareFeed===false) return;
  fb.set(`public/${U.uid}/events/${id}`,{kind:kind,text:String(text).slice(0,120),at:fb.now(),aud:P2.defaultAud()},true).catch(()=>{});
  feedAt=0;
}
let feedAt=0;
async function loadFeed(force){ return P2.loadFeed(force); } // v4.0.0-alpha.3: audience-aware loading lives in ui4/p2.js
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
// ---- comments on feed posts (public/<owner>/events/<post>/comments). Only the owner and their friends can read or write. ----
let cmtCache={};
const cmtLim={}; // v6.1.0 (BUG-064): 100 at a time, with Show more comments
async function loadComments(uid,id,more){const ck=uid+'/'+id;if(more)cmtLim[ck]=(cmtLim[ck]||100)+100;const lim=cmtLim[ck]||100;try{const rows=await fb.list(`public/${uid}/events/${id}/comments`,{orderBy:['at','asc'],limit:lim});rows.more=rows.length>=lim;cmtCache[ck]=rows;}catch(e){cmtCache[uid+'/'+id]=null;}if(view.sheet&&(view.sheet.type==='cmts'||view.sheet.type==='k2post'))renderLayer();}
async function deleteComment(uid,id,cid,quiet){
  try{ await fb.batch([{op:'delete',path:`public/${uid}/events/${id}/comments/${cid}`},{op:'update',path:`public/${uid}/events/${id}`,data:{nc:fb.inc(-1),ncid:cid}}]); // D-10: the rules tie every count change to its comment
    if(uid!==U.uid) fb.del(`notifs/${uid}/items/cm_${cid}_${U.uid}`).catch(()=>{}); // take back the notification too
    {const l0=cmtCache[uid+'/'+id]||[], c0=l0.find(c=>c.id===cid), aid=c0&&(c0.rt||c0.re), ans=aid&&(l0.find(c=>c.id===aid)||{}).from; // D-35: and the reply notice to the person answered
     if(ans&&ans!==U.uid&&ans!==uid) fb.del(`notifs/${ans}/items/cm_${cid}_${U.uid}`).catch(()=>{});}
    const key=uid+'/'+id, old=cmtCache[key]||[]; cmtCache[key]=Object.assign(old.filter(c=>c.id!==cid),{more:old.more});
    const ev=(social.feed||[]).find(x=>x.uid===uid&&x.id===id); if(ev) ev.nc=Math.max(0,(ev.nc||1)-1);
    const path=`public/${uid}/events/${id}/comments/${cid}`; if((S.myCmts||[]).includes(path)){S.myCmts=S.myCmts.filter(x=>x!==path);saveUser({myCmts:fb.arrDel(path)});}
    if(!quiet)toast('Comment deleted.'); render(); renderLayer();
  }catch(e){ if(quiet)throw e; toast('Couldn’t delete the comment. Try again.'); }
}
// Deleting one of your posts also deletes its comments.
async function delEventWithComments(path){
  // v6.1.0 (BUG-064): every comment, not only the first 100. Stops when a round clears nothing (or after 30 rounds).
  try{for(let n=0;n<30;n++){const cs=await fb.list(path+'/comments',{limit:100});let ok=0;for(const c of cs)await fb.del(path+'/comments/'+c.id).then(()=>{ok++;}).catch(()=>{});if(cs.length<100||!ok)break;}}catch(e){}
  // v6.2.0: a story's "viewed by" list goes with it.
  if(/\/events\/(win-)?[^/]+$/.test(path)) try{for(let n=0;n<10;n++){const vs=await fb.list(path+'/views',{limit:200});let ok=0;for(const v of vs)await fb.del(path+'/views/'+v.id).then(()=>{ok++;}).catch(()=>{});if(vs.length<200||!ok)break;}}catch(e){}
  return fb.del(path);
}

// ---------------- usage stats (anonymous: days active and counts, for the owner dashboard) ----------------
let statT;
function bumpStat(k){ if(!U) return; S.stats=S.stats||{}; S.stats[k]=(S.stats[k]||0)+1; scheduleStats(); }
function scheduleStats(){clearTimeout(statT);statT=setTimeout(saveStats,2500);}
function saveStats(){
  if(!U||deleting) return; const st=S.stats||{}; const act=new Set(st.active||[]); act.add(today());
  st.active=[...act].filter(d=>d<=today()).sort().slice(-90); /* D-12: never a future day */ st.joined=st.joined||today(); S.stats=st;
  fb.set('stats/'+U.uid,{joined:st.joined,active:st.active,msgs:st.msgs||0,reacts:st.reacts||0,plans:st.plans||0,updatedAt:fb.now()},true).catch(()=>{});
}

// ---------------- plans and group goals ----------------
function planTime(ms){const d=new Date(ms),k=dayKey(d);const day=k===today()?'Today':k===addDays(today(),1)?'Tomorrow':d.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});return day+', '+d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});}
let planUnsub=null, plansAt=0;
async function ensurePubs(ids){const need=ids.filter(id=>id!==U.uid&&!social.pubs[id]);await Promise.all(need.map(async id=>{try{const p=await fb.get('public/'+id);if(p)social.pubs[id]=p;}catch(e){}}));}
function memberName(c,m){if(m===U.uid)return 'You';const real=(social.pubs[m]&&social.pubs[m].name)||(c&&c.type==='dm'&&(c.names||{})[m])||'Member';const nick=c&&c.nicks&&c.nicks[m];return nick?nick+' ('+real+')':real;}
async function refreshAllPlans(force){
  if(!U||(!force&&Date.now()-plansAt<120000)) return; plansAt=Date.now();
  const out=[], since=new Date(Date.now()-3600e3);
  await Promise.all(social.chats.filter(c=>!isHiddenChat(c)).map(async c=>{try{const rows=await fb.list(`chats/${c.id}/plans`,{where:[['when','>=',since]],orderBy:['when','asc'],limit:5});rows.forEach(r=>out.push(Object.assign({chatId:c.id,chatName:chatTitle(c)},r)));}catch(e){}}));
  social.allPlans=out.sort((a,b)=>a.when-b.when); render();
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
  ['friend','social','Add a friend','friends','Add friend'],
  ['react','social','Comment on a friend’s post','home','Open feed'],
  ['msg','social','Send a message','chats','Open chats'],
  ['shout','social','Send a shout-out','friends','Pick a friend'],
  ['story','social','Watch a friend’s story','home','Open stories'],
  ['fav','social','Star a favourite friend','friends','Pick friends'],
  ['plan','explore','Join or make a plan in a group','chats','Open chats'],
  ['nearby','explore','Look through events (on 3 days)','nearby','Find an event'],
  ['alerts','explore','Check notifications (on 3 days)','alerts','Open'],
  ['feedback','explore','Send feedback, an idea or a bug','feedback','Send feedback'],
  ['streak','explore','Reach a 3-day streak','today','Log today']
];
const STARTER_N=3, STARTER_DAYS=21;
function cnt(k){return ((S.flags||{}).c||{})[k]||0;}
// Highest count reached, so deleting an achievement or unfriending doesn't take ticks away.
function keepBest(k,n){const b=cnt('best_'+k);if(n>b&&b<STARTER_N){const v=Math.min(n,STARTER_N);S.flags=S.flags||{};S.flags.c=S.flags.c||{};S.flags.c['best_'+k]=v;setTimeout(()=>saveUser({flags:{c:{['best_'+k]:v}}}),0);}return Math.max(n,b);} // saved after the redraw, so the save can't start another redraw inside this one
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
// Speed 2.2: drawing never saves. After each redraw (outside drawing) the app checks the starter challenge and XP once.
function starterCheck(){const L=starterLive(); if(!L||!L.all||L.ch.done) return; L.ch.done=today();saveUser({challenge:L.ch});postEvent('starter','starter','finished the starter challenge 🎉');setTimeout(()=>{toast('🎉 Starter challenge complete! You’ve used everything KinnFit does.');confetti();},300);}
let afterT=0;
function afterDraw(){ afterT=0; if(view.screen!=='app'||!S.profile) return; try{starterCheck();}catch(e){console.warn('starter',e);} try{P6.syncXp();}catch(e){console.warn('xp',e);} P6.checkBigDay(); }
function starterCard(){
  const L=starterLive(); if(!L) return '';
  if(L.all&&L.ch.done!==today()&&L.ch.done) return '';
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
// v5.9.0: Track › Progress, your last 7 days as six plain numbers, each with how it moved against the 7 days before.
function recapCard(){
  const end=today(), w=weekStats(end), p=weekStats(addDays(end,-7)), wa=avg7(end), wp=avg7(addDays(end,-7));
  const cmp=(a,b)=>!b?'':a===b?'same':fmt(Math.abs(a-b))+(a>b?' more':' less');
  let sl=0,sn=0,wt=0,wn=0;for(let i=0;i<7;i++){const k=addDays(end,-i);if((S.sleep||{})[k]!=null){sl+=S.sleep[k];sn++;}if((S.water||{})[k]){wt+=S.water[k];wn++;}}
  const c=[[fmt(w.mins),'active min',cmp(w.mins,p.mins)],[w.days+' of 7','days logged',cmp(w.days,p.days)],[fmt(w.sets),'gym sets',cmp(w.sets,p.sets)]];
  if(sn) c.push([r1(sl/sn)+' h','sleep','average']);
  if(wn) c.push([r1(wt/wn),'glasses of water','average']);
  if(wa){const d=wp?r1(wa-wp):null;c.push([r1(wa)+' kg','weight',d==null?'average':Math.abs(d)<0.05?'same':Math.abs(d)+(d>0?' up':' down')]);}
  if(w.kcal&&c.length<6) c.push([fmt(w.kcal),'kcal a day','average']);
  return `<section class="kx-sec" aria-label="Last 7 days"><div class="kx-sechead"><h2>Last 7 days</h2><button type="button" class="kx-text is-strong" data-act="sharerecap">Share<span class="sr"> my week</span></button></div>
    <div class="kx-six">${c.map(x=>`<div><b>${x[0]}</b><span>${x[1]}</span>${x[2]?`<small>${x[2]}</small>`:''}</div>`).join('')}</div></section>`;
}
async function shareRecap(){
  const w=weekStats(today()), url=(window.KNative?window.KNative.origin():location.origin)+location.pathname+'?add='+social.myCode;
  const text=`My week on KinnFit: ${fmt(w.mins)} active minutes, ${w.days} of 7 days logged${w.sets?', '+w.sets+' gym sets':''}. Join me with my code ${social.myCode}:`;
  if(navigator.share){try{await navigator.share({title:'My week on KinnFit',text:text,url:url});}catch(e){}}
  else{try{await navigator.clipboard.writeText(text+' '+url);toast('Copied. Paste it anywhere.');}catch(e){toast(text);}}
}

// ---------------- location helpers. People nearby was retired in v3.2; only the delete-account cleanup of an old entry remains.
// Neighbourhood centres for people who'd rather not share GPS (or whose browser blocks it).
const AREAS=[['Koramangala',12.9352,77.6245],['HSR Layout',12.9116,77.6389],['Indiranagar',12.9784,77.6408],['BTM Layout',12.9166,77.6101],['Bellandur',12.9304,77.6784],['Marathahalli',12.9569,77.7011],['Whitefield',12.9698,77.7500],['Electronic City',12.8452,77.6602],['Jayanagar',12.9250,77.5938],['JP Nagar',12.9063,77.5857],['Banashankari',12.9255,77.5468],['MG Road',12.9756,77.6050],['Malleshwaram',13.0035,77.5640],['Hebbal',13.0358,77.5970]];
function getPos(){if(fb.isDemo)return Promise.resolve({latitude:12.9352,longitude:77.6245});return new Promise((res,rej)=>{if(!navigator.geolocation)return rej({code:9});navigator.geolocation.getCurrentPosition(p=>res(p.coords),e=>rej(e),{enableHighAccuracy:false,timeout:12000,maximumAge:600000});});}
// Nearby profiles live in ~1 km squares (near/<square>/people/<you>), so nobody can list the whole city in one go.
const nearPath=(cell,uid)=>`near/${cell}/people/${uid||U.uid}`;
async function stopNearbyDoc(){const m=social.myNearby;const cell=(m&&m.cell)||ls.get('kinn-cell');if(cell){try{await fb.del(nearPath(cell));}catch(e){}}}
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
  social.areas=out.sort((a,b)=>b.w-a.w); renderSoon();
}
// ---------------- Club: host or join a meet-up near you ----------------
// A Club is a public meet-up (run, walk, gym, yoga…) at a public place. Anyone signed in can find Clubs
// in their part of the city; the host picks free or an entry fee (paid to the host directly, never through KinnFit),
// and whether people join instantly or ask first. Your own location is used on your phone only, to work out
// distances; it is never saved. Clubs are grouped in ~27 km squares (huddles.cell) so a search reads only nearby ones.
const HMAXKM=25, HMAXHOST=3;
const firstName=n=>String(n||'').trim().split(/\s+/)[0].slice(0,20)||'Member';
let hud={open:false,page:'list',center:null,min:+((ls.get('kinn-hrange')||'0,10').split(',')[0])||0,max:+((ls.get('kinn-hrange')||'0,10').split(',')[1])||10,when:'week',rows:[],mine:[],loading:false,err:'',asks:{},map:null,pinMap:null,pin:null,loadedAt:0,edit:null,};
function hudDefaultCenter(){
  const saved=ls.get('kinn-hcenter'); if(saved){try{const c=JSON.parse(saved);if(c&&c.lat)return c;}catch(e){}}
  const ar=AREAS.find(a=>a[0]===S.homeArea)||AREAS[0]; return {lat:ar[1],lng:ar[2],label:ar[0],gps:false};
}
async function loadHuddles(force){
  if(!U) return; try{P5.onTab();}catch(e){} return; // Clubs are loaded by ui4/p5x.js (area cells, public summaries)
}
// Hosts see who asked to join their upcoming Clubs.
// Your own Clubs that ended more than a day ago are deleted, so old meet-ups don't pile up.
// The card on Kin home and People.
// ---- Club tab (clubs discovery; distance chosen on a styled map, real GPS distances in the list) ----
function vClub(){
  if(!hud.center) hud.center=hudDefaultCenter();
  if(view.clubSeg==='pods'&&BLR.hasPodsTab()) return clubHead('')+`<div class="k4-body" role="tabpanel">${offlineBanner()}${BLR.podsTabHTML({uid:U&&U.uid,online})}</div>`; // v6 nav: Club › Pods
  return P5.clubsPage(); // v4.0.0-alpha.6: the Clubs tab lives in ui4/p5.js (area-only discovery, My Clubs, hosting)
}
// Real MapLibre map on the Club → Clubs tab (reuses the Huddle map helpers). The map node is kept
// across renders and re-attached into the fresh DOM, so distance/type changes don't reload tiles.
// ----- maps (MapLibre, loaded only when a Club screen opens; free OpenFreeMap tiles restyled in KinnFit colours) -----
let mlP=null;
function loadMapLib(){
  if(window.maplibregl) return Promise.resolve(window.maplibregl); if(mlP) return mlP;
  mlP=new Promise((res,rej)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='maplibre-gl.css';document.head.appendChild(l);
    const s=document.createElement('script');s.src='maplibre-gl-csp.js';s.onload=()=>{try{window.maplibregl.setWorkerUrl('maplibre-gl-csp-worker.js');}catch(e){}res(window.maplibregl);};s.onerror=()=>{mlP=null;rej(new Error('map script'));};document.head.appendChild(s);});
  return mlP;
}
function isDark(){return true;} // The Lap: the app is dark on every phone, so the map is too (it used to follow the phone's setting)
let styleCache={};
async function mapStyle(){
  const dark=isDark(); if(styleCache[dark]) return styleCache[dark];
  const url=CFG.mapStyle||'https://tiles.openfreemap.org/styles/positron';
  if(url==='blank') return styleCache[dark]={version:8,sources:{},layers:[{id:'background',type:'background',paint:{'background-color':dark?'#12110F':'#F3F6FB'}}]};
  const st=await (await fetch(url)).json();
  const P=dark?{bg:'#12110F',water:'#142433',park:'#17211A',build:'#1B1A17',road:'#34322D',minor:'#25241F',casing:'#12110F',text:'#B5B1A8',halo:'#12110F',rail:'#2C2A26',border:'#4A4740'}
              :{bg:'#F3F6FB',water:'#D6DBF6',park:'#E2ECC6',build:'#ECE5D8',road:'#FFFFFF',minor:'#FCFAF5',casing:'#E3DBCC',text:'#6E6A7C',halo:'#F3F6FB',rail:'#DCD4C4',border:'#C8C0DA'};
  // v5.3.1 (audit F9): roads with no ref and places with no rank made MapLibre warn "Expected number, found null".
  // A missing number now fails the comparison quietly, which is what MapLibre did anyway.
  const NUL={'<':1e9,'<=':1e9,'>':-1e9,'>=':-1e9}, quiet=(e,d=0)=>!Array.isArray(e)||d>32?e:(Object.prototype.hasOwnProperty.call(NUL,e[0])&&Array.isArray(e[1])&&e[1][0]==='get')?[e[0],['number',e[1],NUL[e[0]]]].concat(e.slice(2).map(x=>quiet(x,d+1))):e.map(x=>quiet(x,d+1));
  (st.layers||[]).forEach(l=>{const id=l.id||'',p=l.paint=l.paint||{}; if(Array.isArray(l.filter)) l.filter=quiet(l.filter);
    if(l.type==='background') p['background-color']=P.bg;
    else if(l.type==='fill'){ if(/water/.test(id)) p['fill-color']=P.water; else if(/park|grass|wood|forest|green|landcover|pitch|cemetery|golf/.test(id)) p['fill-color']=P.park; else if(/building/.test(id)){p['fill-color']=P.build;delete p['fill-outline-color'];} else p['fill-color']=P.bg; }
    else if(l.type==='line'){ if(/water|river|stream|canal/.test(id)) p['line-color']=P.water; else if(/casing/.test(id)) p['line-color']=P.casing; else if(/rail|transit/.test(id)) p['line-color']=P.rail; else if(/boundary|admin/.test(id)) p['line-color']=P.border; else if(/motorway|trunk|primary|secondary|major/.test(id)) p['line-color']=P.road; else p['line-color']=P.minor; }
    else if(l.type==='symbol'){ l.layout=l.layout||{}; if(/poi/.test(id)) l.layout.visibility='none'; if(l.layout['text-field']){p['text-color']=P.text;p['text-halo-color']=P.halo;p['text-halo-width']=1.2;} }
    else if(l.type==='fill-extrusion'){ l.layout=Object.assign(l.layout||{},{visibility:'none'}); }
  });
  return styleCache[dark]=st;
}
// v5.3.0 (audit F21): when a sheet or dialog closes, focus goes back to the button that opened it (it went to the page body).
(function sheetFocus(){
  const SEL='.sheet,.k-sheet,.kf-sheet,.k-dialog,.kf-menu,.k-menu';let tap=null,opener=null,open=false,queued=false;
  const sig=el=>{if(!el)return '';const a=['data-act','data-k2','data-k3','data-kc','data-id','data-uid','data-tab','data-q'].map(k=>el.hasAttribute(k)?`[${k}="${CSS.escape(el.getAttribute(k))}"]`:'').join('');return a||(el.id?'#'+CSS.escape(el.id):'');};
  document.addEventListener('click',e=>{const b=e.target&&e.target.closest&&e.target.closest('button,a,[role="button"],[tabindex]');if(b&&!b.closest(SEL))tap={el:b,sig:sig(b)};},true);
  const check=()=>{queued=false;const now=!!document.querySelector(SEL);if(now&&!open){opener=tap;}else if(!now&&open&&opener){const o=opener;opener=null;setTimeout(()=>{const ae=document.activeElement;if(ae&&ae!==document.body&&ae.isConnected)return;let el=o.el&&o.el.isConnected?o.el:null;if(!el&&o.sig){try{el=document.querySelector(o.sig);}catch(e){el=null;}}if(el&&el.focus)el.focus({preventScroll:true});},0);}open=now;};
  try{new MutationObserver(()=>{if(!queued){queued=true;queueMicrotask(check);}}).observe(document.body,{childList:true,subtree:true});}catch(e){}
})();
// v5.3.0 (audit F9): leaving the map cancels its tile downloads; that cancel is expected, not an error.
window.addEventListener('unhandledrejection',e=>{const r=e&&e.reason;if(r&&r.name==='AbortError')e.preventDefault();});
// v6.3.0 (L3, owner): error reporting. At most 5 different errors per app session go to errs/ (only the owner reads them:
// Owner dashboard > App errors). Nothing about the person: no uid, no email, no links or page address (SF.cleanErr).
const errOk=SF.errGate(5);
function reportErr(msg,file,line){ try{ if(!U||!online) return; const d=SF.cleanErr(msg,file,line,VERSION); if(!d||!errOk(d.m+'|'+(d.src||''))) return; fb.add('errs',Object.assign(d,{at:fb.now()})).catch(()=>{}); }catch(e){ /* never throw from the reporter */ } }
window.addEventListener('error',e=>{ if(e&&e.message) reportErr(e.message,e.filename,e.lineno); });
window.addEventListener('unhandledrejection',e=>{ const r=e&&e.reason; if(!r||r.name==='AbortError') return; reportErr(r.message||String(r),r.fileName||'',r.lineNumber||0); });
async function makeMap(container,center,zoom){
  const ml=await loadMapLib(); const style=await mapStyle();
  return new ml.Map({container,style,center:[center.lng,center.lat],zoom:zoom||11.5,attributionControl:{compact:true},pixelRatio:Math.min(2,window.devicePixelRatio||1),fadeDuration:150,dragRotate:false,pitchWithRotate:false,touchPitch:false,cooperativeGestures:false});
}
// v5.8.0: fetch the map library and style ahead of time, so the map opens at once.
const warmMap=()=>Promise.all([loadMapLib(),mapStyle()]);
// Open a huddle from an invite notification — fetch it if it isn't in the loaded set.
// Client-side nudge ~2 hours before a huddle you've joined (once per huddle, per device).
// ----- host form -----
// ----- joining, leaving, approving -----
function busyStart(k){if(busy.has(k))return false;busy.add(k);return true;}
function busyEnd(k){busy.delete(k);}

// ---------------- owner dashboard ----------------
function isAdminUser(){return !!U&&(CFG.admins||[]).map(x=>String(x).toLowerCase()).includes(String(U.email||'').toLowerCase());}
// Where the reported thing lives (TS-17). Report fields come from the reporter, so only known shapes are accepted,
// and the owner sees the real stored text (not the reporter's copy) before removing anything.
async function loadAdmin(){
  const safe=p=>p.catch(e=>({err:(e&&e.code)||'error'}));
  const [st,fbk,rep,errs]=await Promise.all([safe(fb.list('stats',{limit:200})),safe(fb.list('feedback',{orderBy:['at','desc'],limit:50})),safe(P7.readQueue()),safe(fb.list('errs',{orderBy:['at','desc'],limit:20}))]);
  social.admin={st,fbk,rep,errs,at:Date.now(),stMore:Array.isArray(st)&&st.length===200}; render();
}
// D-38: members' stats 200 at a time (by document id), so the dashboard does not read every member on each visit.
async function moreAdminStats(){
  const A=social.admin; if(!A||!Array.isArray(A.st)||!A.stMore||A.stBusy) return; A.stBusy=true;
  try{ const last=A.st[A.st.length-1], l=await fb.list('stats',{idFrom:last.id+'\u0000',limit:200}); const seen=new Set(A.st.map(r=>r.id)); A.st=A.st.concat(l.filter(r=>!seen.has(r.id))); A.stMore=l.length===200; }
  catch(e){ A.stErr='Couldn’t load more members. Try again.'; }
  A.stBusy=false; render();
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
  // v6.3.0 (L3, owner): the latest 20 app errors (20 reads when this page opens). No person is attached to them.
  const ers=A.errs||[], errList=ers.err?`<span class="small-note">Couldn’t load app errors (${esc(ers.err)}).</span>`:ers.length?`<div class="list">${ers.map(x=>`<div class="item" style="align-items:flex-start"><div class="grow"><b style="font-size:13.5px">${esc(x.m||'')}</b><div class="meta">${esc([x.src,x.v,x.at?new Date(x.at).toLocaleString('en-IN'):''].filter(Boolean).join(' · '))}</div></div></div>`).join('')}</div>`:'<span class="small-note">No app errors reported.</span>';
  const repList=A.rep.err?`<span class="small-note">Couldn’t load reports (${esc(A.rep.err)}).</span>`:P7.ownerSummary(A.rep); // v4.0.0-alpha.8: the queue, review and suspension are in ui4/p7o.js
  return header('Owner dashboard','Only you can see this page.')+`
  <div class="grid3 tiles">${tiles.map(x=>`<div class="card tile"><span class="label">${x[0]}</span><span class="num tilev">${x[1]}</span></div>`).join('')}</div>
  <section class="card"><h2 style="font-size:17px">Members who opened KinnFit each day</h2>${chartSvg}</section>
  <section class="card"><div class="row between"><h2 style="font-size:17px">Feedback</h2><button class="linkbtn" style="font-size:12.5px" data-act="adminrefresh">Refresh</button></div>${fbList}</section>
  <section class="card"><h2 style="font-size:17px">App errors (latest 20)</h2>${errList}</section>
  <section class="card"><h2 style="font-size:17px">Safety reports</h2>${repList}<button class="chip" data-act="admpurge" style="margin-top:8px">Delete reports older than 12 months</button><span class="small-note">The queue shows child-safety reports first, the stored content, and tells the reporter what you decided. To suspend someone, tap Mark as suspended on the report, then disable the account in the Firebase console.</span></section>
  ${A.stMore||A.stErr?`<p class="small-note">These numbers cover the first ${fmt(st.length)} members.${A.stErr?' '+esc(A.stErr):''}</p>${A.stMore?`<button class="chip" data-act="adminstatsmore"${A.stBusy?' disabled aria-busy="true"':''}>Load 200 more members</button>`:''}`:''}
  <p class="small-note">Numbers count members who have opened KinnFit since it started counting. “Came back next day” means they opened KinnFit the day after joining. Week 2 means they opened it 6–8 days after joining.</p>`;
}

// ---------------- faster food ----------------
function slotForNow(){const h=new Date().getHours();return h<11?'Breakfast':h<16?'Lunch':h<19?'Snack':'Dinner';}
let undoFn=null;
function toastAction(msg,label,fn){undoFn=fn;const el=$('#toast');el.innerHTML=toastActionHTML(msg,label,'undo');clearTimeout(toastT);const arm=ms=>{clearTimeout(toastT);toastT=setTimeout(closeToast,ms);};arm(TOAST_ACTION_MS);
  const btn=el.querySelector('button');if(btn)btn.addEventListener('focus',()=>{if(btn.matches(':focus-visible'))arm(TOAST_FOCUS_MS);});}
// v5.8.1 (owner): Undo goes after 2 seconds, or as soon as you touch anywhere else. Callers can't make it stay longer.
function closeToast(){undoFn=null;toast('');}
dismissOnTouch(document,()=>!!document.querySelector('#toast > *'),closeToast);

// ---------------- workouts and rest timer ----------------
let restT=null, restEnd=0;

// ---------------- activity calendar ----------------
function movedOn(k){return S.sessions.some(s=>s.date===k&&s.sets.length)||S.acts.some(a=>a.date===k);}
function calendarCard(){
  const off=view.calOff||0, base=new Date(); base.setDate(1); base.setMonth(base.getMonth()+off);
  const y=base.getFullYear(), m=base.getMonth(), days=new Date(y,m+1,0).getDate(), first=(new Date(y,m,1).getDay()+6)%7, t=today();
  let cells='', active=0, moved=0;
  for(let i=0;i<first;i++) cells+='<span></span>';
  for(let d=1;d<=days;d++){
    const k=dayKey(new Date(y,m,d)), mv=movedOn(k), lg=activeOn(k), fut=k>t;
    if(lg) active++; if(mv) moved++;
    cells+=`<span class="kx-day${mv?' is-moved':lg?' is-logged':''}${k===t?' is-today':''}${fut?' is-future':''}"${k===t?' aria-current="date"':''}>${d}${mv?'<span class="sr"> moved</span>':lg?'<span class="sr"> logged</span>':''}</span>`;
  }
  const name=['January','February','March','April','May','June','July','August','September','October','November','December'][m]+(y===new Date().getFullYear()?'':' '+y);
  return `<section class="kx-sec" aria-label="Activity calendar"><div class="kx-sechead kx-calhead"><h2>${name}</h2><span class="kx-calnav"><button type="button" class="kf-iconbtn kf-press" data-act="calprev" aria-label="Previous month">${K_ICON('back',20)}</button><button type="button" class="kf-iconbtn kf-press" data-act="calnext" aria-label="Next month"${off>=0?' disabled':''}>${K_ICON('chevron',20)}</button></span></div>
    <p class="kx-note">${moved} ${moved===1?'day':'days'} moved, ${active} ${active===1?'day':'days'} logged</p>
    <div class="kx-cal">${['M','T','W','T','F','S','S'].map(d=>`<small aria-hidden="true">${d}</small>`).join('')}${cells}</div>
    <p class="kx-note kx-legend" aria-hidden="true"><i class="is-moved"></i>Moved<i class="is-logged"></i>Logged food or weight</p></section>`;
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
      <div class="row" style="gap:6px"><button class="stepbtn" data-act="sleep" data-d="-0.5" aria-label="Half an hour less">−</button><button class="stepbtn wide" data-act="sleep" data-d="0.5" aria-label="Half an hour more">${sl!=null?'+ ½ hour':'Log 7 h'}</button></div>${sl!=null?'<button class="linkbtn" data-act="k3" data-k3="log" data-q="sleep" style="align-self:flex-start;min-height:44px">Edit or clear sleep</button>':''}</div>
  </div></section>`;
}

// ---------------- avatars ----------------
const AV_EMOJI=['🦊','🐯','🐼','🐨','🦁','🐸','🐵','🦄','🐙','🐧','🦉','🐝','🐢','🐳','🌵','🌻','🔥','⚡','🌊','🌙','⭐','🍀','🏃','🚴'];
const AV_COLORS=['#CDF56A','#FFC6B4','#DCD6FF','#FFD66B','#9EE6D0','#FFB3D9','#B8E1FF','#E9E5DC'];
function parseAv(s){if(!s)return null;const [e,c]=String(s).split('|');return AV_EMOJI.includes(e)&&AV_COLORS.includes(c)?{e:e,c:c}:null;}
function avatarOf(uid){
  if(U&&uid===U.uid) return S.avatar&&AV_EMOJI.includes(S.avatar.e)?S.avatar:null;
  const p=social.pubs[uid]; if(p&&p.avatar) return parseAv(p.avatar);
  return null;
}
function avString(){return S.avatar?S.avatar.e+'|'+S.avatar.c:'';}

// ---------------- install guide ----------------
let installEvt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(view.screen==='app')render();});
// Store apps: inside the Android/iOS app (src/native.js) there is no home-screen install, service worker or web push.
const NATIVE=()=>!!(window.KNative&&window.KNative.on);
const isStandalone=()=>NATIVE()||window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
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
function winSummary(w){
  const t=w.type;
  if(t==='gym'){const ex=exOf(w.ex)||{name:w.exName||'Lift'};const load=w.kg?w.kg+' kg':'Bodyweight';return {title:ex.name+' PR',stat:load+' × '+w.reps,sub:w.kg&&w.reps<=12?'≈ '+Math.round(e1rm(w.kg,w.reps))+' kg one-rep max':'',text:'hit a new '+ex.name.toLowerCase()+' PR: '+load.toLowerCase()+' × '+w.reps};}
  if(t==='other') return {title:w.title,stat:'',sub:'',text:'did it: '+w.title};
  const unit=t==='swim'?'m':'km', d=w.dist, sec=w.sec, dstr=(t==='swim'?fmt(d):r1(d))+' '+unit;
  let pace=''; if(sec&&d){pace=t==='swim'?fmtTime(sec/(d/100))+' per 100 m':t==='cycle'?r1(d/(sec/3600))+' km/h':fmtTime(sec/d)+' per km';}
  const noun={run:'run',swim:'swim',cycle:'ride',walk:'walk'}[t], verb={run:'ran',swim:'swam',cycle:'cycled',walk:'walked'}[t];
  return {title:dstr+' '+noun,stat:sec?fmtTime(sec):dstr,sub:pace,text:verb+' '+dstr+(sec?' in '+fmtTime(sec):'')+(pace?' · '+pace:'')};
}
// v5.0.2 (owner): a new post or story with a photo opens the full-screen editor: the photo, small glass buttons down the right
// side, the words and Share at the bottom. No borders, no long form. Editing a saved achievement keeps the sheet below.
const isStoryEditor=s=>!!(s&&s.type==='achieve'&&!s.editId&&typeof s.photo==='string'&&s.photo.slice(0,11)==='data:image/');
function photoEditor(s){
  const story=!!s.story, t=s.wtype||'', showAch=s.showAch||!!t, aud=P2.chosenAud(s), city=P2.postCity(s);
  const rb=(act,ic,label,o={})=>`<span class="ed-ritem"><button type="button" class="ed-rbtn${o.on?' is-on':''}" ${act} aria-label="${esc(o.aria||label)}"${o.on!=null?` aria-pressed="${!!o.on}"`:''}>${o.txt||K_ICON(ic,20)}</button><small aria-hidden="true">${esc(label)}</small></span>`;
  const rail=`<div class="ed-rail">${story?rb('data-act="edtext"','','Text',{txt:'<b>Aa</b>',aria:'Write on your story'}):''}
    ${rb(showAch?'data-act="winachoff"':'data-act="winachon"','trophy','Win',{on:showAch,aria:showAch?'Remove the achievement':'Add an achievement'})}
    ${story?'':rb('data-act="k2" data-k2="edaud"',P2.audIcon(aud),P2.audLabel(aud).split(' ')[0],{aria:'Who sees this: '+P2.audLabel(aud)+'. Tap to change'})}
    ${rb('data-act="k2" data-k2="nums"','hash','Numbers',{on:s.showNums!==false,aria:'Show numbers on the post'})}
    ${city.can?rb('data-act="k2" data-k2="edcity"','pin',city.on?city.name:'City off',{on:city.on,aria:city.on?'Your city, '+city.name+', shows on this post. Tap to hide it':'Your city is hidden on this post. Tap to show it'}):''}
    ${rb('data-act="storyretake"','camera','Retake')}</div>`;
  const exs=myGym().concat(EXERCISES.filter(e=>!myGym().includes(e))).concat((S.customEx||[]).filter(e=>!myGym().includes(e))), cardio=['run','swim','cycle','walk'].includes(t);
  const ach=showAch?`<div class="ed-ach"><div class="chips" role="group" aria-label="Achievement type">${WIN_TYPES.map(x=>`<button type="button" class="chip" data-act="wintype" data-v="${x[0]}" aria-pressed="${t===x[0]}">${winIcon(x[0])} ${x[1]}</button>`).join('')}</div>
      ${cardio?`<div class="grid2"><div><label class="label" for="wdist">Distance (${t==='swim'?'m':'km'})</label><input class="input" id="wdist" inputmode="decimal" placeholder="${t==='swim'?'1000':'5'}" value="${esc(s.dist||'')}"></div><div><label class="label" for="wtime">Time (optional)</label><input class="input" id="wtime" inputmode="numeric" placeholder="27:30" value="${esc(s.time||'')}"></div></div>`:''}
      ${t==='gym'?`<label class="label" for="wex">Exercise</label><select class="input" id="wex">${exs.map(e=>`<option value="${esc(e.id)}" ${s.ex===e.id?'selected':''}>${esc(e.name)}</option>`).join('')}</select><div class="grid2"><div><label class="label" for="wkg">Weight (kg)</label><input class="input" id="wkg" inputmode="decimal" value="${s.kg!=null?esc(s.kg):''}"></div><div><label class="label" for="wreps">Reps</label><input class="input" id="wreps" inputmode="numeric" value="${s.reps!=null?esc(s.reps):''}"></div></div>`:''}
      ${t==='other'?`<label class="label" for="wtitle">What did you do?</label><input class="input" id="wtitle" maxlength="80" placeholder="First 10 pull-ups, finished a trek…" value="${esc(s.title||'')}">`:''}</div>`:'';
  const share=story
    ?`<div class="ed-share"><button type="submit" class="ed-pill" data-aud="crew"${!online?' disabled':''}>${av(U.uid,myName(),30)}<span>Your story</span></button><button type="button" class="ed-pill" data-act="k2" data-k2="edclose"${!online?' disabled':''}>${K_ICON('star',18)}<span>Close friends</span></button><button type="submit" class="ed-go" aria-label="Share to your story"${!online?' disabled':''}>${K_ICON('arrow-right',22)}</button></div>`
    :`<button type="submit" class="ed-post"${!online?' disabled':''}>Post to ${esc(P2.audLabel(aud))}</button>`;
  return `<img class="storyed-bg${story?'':' is-square'}" src="${pic(s.photo)}" alt="Your ${story?'story':'post'} photo">
    <h2 class="k-sr">${story?'Share to your story':'New post'}</h2>
    <button type="button" class="ed-close" data-act="closesheet" aria-label="Close">${K_ICON('close',22)}</button>${rail}
    <form id="winform" class="ed-form${story?' is-story':' is-post'}">${ach}
      ${story?'':`<div class="ed-capwrap">${av(U.uid,myName(),34)}`}<label class="k-sr" for="wnote">Say something (optional)</label><textarea class="ed-cap" id="wnote" maxlength="80" rows="${story?1:2}" placeholder="${story?'Add words':'Say something about it'}">${esc(s.note||'')}</textarea>${story?'':'</div>'}
      <p class="formmsg" id="winerr" role="alert">${s.msg?esc(s.msg):''}</p>
      ${share}${story?'':'<button type="button" class="ed-saveonly" data-act="winsaveonly">Save without posting</button>'}</form>${postingHTML(s)}`;
}
function achieveSheet(s){
  if(isStoryEditor(s)) return photoEditor(s);
  const t=s.wtype||'', cardio=['run','swim','cycle','walk'].includes(t), hasPhoto=typeof s.photo==='string'&&s.photo.slice(0,11)==='data:image/', showAch=s.showAch||!!t;
  const exs=myGym().concat(EXERCISES.filter(e=>!myGym().includes(e))).concat((S.customEx||[]).filter(e=>!myGym().includes(e)));
  const photoBlock=hasPhoto
    ? `<div class="winphoto"><img class="winphotoimg" src="${pic(s.photo)}" alt="Your story photo"><div class="row" style="gap:8px;margin-top:8px"><button type="button" class="chip kf-press" data-act="winphotocam">${K_ICON('camera',16)}Retake</button><button type="button" class="chip kf-press" data-act="winphoto">${K_ICON('image',16)}Change</button><button type="button" class="chip kf-press" data-act="winphotodel">${K_ICON('close',16)}Remove</button></div></div>`
    : `<div class="kf-npadd"><span class="kf-nplabel" id="kfnpadd">Add (optional)</span><div class="k-chips kch-chips" role="group" aria-labelledby="kfnpadd">${showAch?'':`<button type="button" class="k-chip kf-press" data-act="winachon">${K_ICON('trophy',16)}Achievement</button>`}<button type="button" class="k-chip kf-press" data-act="winphoto">${K_ICON('image',16)}Photo</button><button type="button" class="k-chip kf-press" data-act="winphotocam">${K_ICON('camera',16)}Camera</button></div></div>`;
  const sed=isStoryEditor(s);
  // v5.0 Monochrome (Figma 5.10): × / New post / Post on top, your photo beside the words, then Add (optional) and Who sees this.
  const mono=!sed&&!s.editId;
  const head=mono?`<div class="kf-nphead"><button type="button" class="kf-iconbtn kf-press" data-act="closesheet" aria-label="Close">${K_ICON('close',24)}</button><h2>New post</h2><button type="submit" form="winform" class="kf-nppost kf-press"${!online?' disabled':''}>Post</button></div>`:`<h2${sed?' class="k-sr"':''}>${s.editId?'Edit achievement':'Share a win'}</h2>`;
  const note=mono?`<div class="kf-npnote">${av(U.uid,myName(),40)}<label class="k-sr" for="wnote">Say something (optional)</label><textarea class="input" id="wnote" maxlength="80" rows="2" placeholder="Say something about it">${esc(s.note||'')}</textarea></div>`:`<label class="label" for="wnote">Say something (optional)</label><input class="input" id="wnote" maxlength="80" placeholder="Sunday long run with the crew" value="${esc(s.note||'')}">`;
  return `${sed?photoBlock:''}${head}
    <form id="winform" class="stack${mono?' kf-npform':''}">
    ${mono?note:''}${sed?'':photoBlock}
    ${s.editId||hasPhoto||showAch?'':'<p class="small-note kf-nphint" style="margin:0">Write something, or add a photo or an achievement.</p>'}${mono?'':note}
    ${showAch?`<div class="card" style="gap:10px;margin:2px 0"><div class="row between"><span class="label" style="margin:0">Achievement</span><button type="button" class="linkbtn" data-act="winachoff" style="font-size:12.5px">Remove</button></div>
      <div class="chips" role="group" aria-label="Type">${WIN_TYPES.map(x=>`<button type="button" class="chip" data-act="wintype" data-v="${x[0]}" aria-pressed="${t===x[0]}">${winIcon(x[0])} ${x[1]}</button>`).join('')}</div>
      ${cardio?`<div class="grid2"><div><label class="label" for="wdist">Distance (${t==='swim'?'m':'km'})</label><input class="input" id="wdist" inputmode="decimal" placeholder="${t==='swim'?'1000':'5'}" value="${esc(s.dist||'')}"></div><div><label class="label" for="wtime">Time (optional)</label><input class="input" id="wtime" inputmode="numeric" placeholder="27:30" value="${esc(s.time||'')}"></div></div>`:''}
      ${t==='gym'?`<label class="label" for="wex">Exercise</label><select class="input" id="wex">${exs.map(e=>`<option value="${esc(e.id)}" ${s.ex===e.id?'selected':''}>${esc(e.name)}</option>`).join('')}</select><div class="grid2"><div><label class="label" for="wkg">Weight (kg)</label><input class="input" id="wkg" inputmode="decimal" value="${s.kg!=null?esc(s.kg):''}"></div><div><label class="label" for="wreps">Reps</label><input class="input" id="wreps" inputmode="numeric" value="${s.reps!=null?esc(s.reps):''}"></div></div>`:''}
      ${t==='other'?`<label class="label" for="wtitle">What did you do?</label><input class="input" id="wtitle" maxlength="80" placeholder="First 10 pull-ups, finished a trek…" value="${esc(s.title||'')}">`:''}
      ${!t?`<span class="small-note">Pick a type above to add your stats.</span>`:''}</div>`
     :mono?'':`<button type="button" class="cta ghost small" data-act="winachon" style="justify-content:center">${gi('trophy')} Add an achievement${hasPhoto?' (optional)':''}</button>`}
    ${s.editId?'':P2.composeExtras(s)}
    <p class="formmsg" id="winerr" role="alert">${s.msg?esc(s.msg):''}</p>
    ${mono?'':`<button class="cta" type="submit"${!online&&!s.editId?' disabled':''}>${s.editId?'Save changes':'Post to '+P2.audLabel(P2.chosenAud(s))} ${ICON.arrow}</button>`}${s.editId?'':`<button type="button" class="${mono?'kf-btn-text kf-npsave kf-press':'cta ghost'}" data-act="winsaveonly">Save without posting</button>`}</form>${postingHTML(s)}`;
}
// Story-first: open the camera/gallery straight away, then show the compose sheet with the photo.
// v4.0.0-alpha.3: the camera and photos never open by themselves; the person taps Camera or Gallery.
function openStoryCompose(){ view.sheet={type:'achieve'}; view.confirm=null; renderLayer(); }
// v4.2 (owner): the story + opens the camera straight away (ui4/storycam.js); the photo then opens the full-screen glass editor.
// v5.0.2 (owner): Create > Post opens the camera too, with a Post / Story switch. A post photo is square, a story fills the phone.
function openPostCam(mode){ view.sheet=null; view.confirm=null; renderLayer(); SC.openCam({mode,pick:pickImage,onWrite:()=>{view.sheet={type:'achieve'};view.confirm=null;renderLayer();},onFile:(f,m)=>{const story=m!=='post';shrinkImage(f,{hq:true,full:true,ratio:story?STORY_RATIO:POST_RATIO}).then(d=>{view.sheet={type:'achieve',photo:d,story};view.confirm=null;renderLayer();}).catch(er=>toast(er.message||'Could not add that photo.'));toast('Preparing your photo…'); /* v6.2.0 (BUG-076): the camera closes at once and a big photo takes a moment */}}); }
function openStoryCam(){ openPostCam('story'); }
// v6.2.0 (owner): after Post the composer shows "Posting…" until the server has really saved it (no time limit that says
// "failed" while it may still land). Cancel asks once, then really stops it: ui6/post.js deletes the saved or queued copy.
// The times of each step are kept in window.__kfPost for the robots and the overnight report.
let postTick=null;
function startPosting(s,id,evd){const run=POST.newRun(id,Date.now());run.kb=POST.photoKB(evd&&evd.photo);s.run=run;s.posting=true;s.msg='';renderLayer();try{const c=document.querySelector('.kf-posting [data-act=postcancel]');if(c)c.focus({preventScroll:true});}catch(e){}
  clearInterval(postTick);postTick=setInterval(()=>{const l=$('#kfpostline');if(!view.sheet||view.sheet.run!==run){clearInterval(postTick);return;}const t=POST.stageText(run,Date.now(),online,!!view.sheet.story);if(l&&l.textContent!==t)l.textContent=t;},1000);return run;}
function stopPosting(s){clearInterval(postTick);const run=s&&s.run;if(run){POST.mark(run,'saved',Date.now());try{(window.__kfPost=window.__kfPost||[]).push({id:run.id,kb:run.kb,ms:run.marks.saved});}catch(e){}}if(s){s.posting=false;}}
function postFailed(s,r){if(r&&r.cancelled)return;if(view.sheet!==s)return;clearInterval(postTick);s.posting=false;s.run=null;s.msg=(r&&r.msg)||'Couldn’t post. Your text is kept. Try again.';renderLayer();}
let askingStop=false;
async function askCancelPost(){const s=view.sheet;if(!s||!s.posting||askingStop)return; askingStop=true; let ok=false;
  try{ ok=await confirmDialog({title:'Stop posting?',body:'Your post will not be shared.',confirmLabel:'Stop and discard',cancelLabel:'Keep posting',danger:true}); }finally{ askingStop=false; }
  if(!ok)return; const run=s.run;
  // It finished while the question was open: take it down again, the same as Undo (an achievement stays saved, and says so).
  if(run&&run.done){ P2.undoPost(run.id,!!run.ach); return; }
  // A post still being saved has no comments or views yet: the delete is queued at once, right behind the save, so it holds
  // even if the app is closed straight after.
  if(view.sheet!==s||!s.posting)return; POST.cancel(run,p=>fb.del(p)); clearInterval(postTick); busy.delete('win'); view.sheet=null; renderLayer(); toast('Post discarded. Nothing was shared.');}
function postingHTML(s){return s&&s.posting?`<div class="kf-posting" role="status" aria-live="polite"><span class="kf-postspin" aria-hidden="true"></span><b>${s.story?'Adding to your story…':'Posting…'}</b><small id="kfpostline">${esc(POST.stageText(s.run,Date.now(),online,!!s.story))}</small><button type="button" class="kf-btn-text kf-press" data-act="postcancel">Cancel</button></div>`:'';}
// After a post: go to where it now is (Kin top, or your profile for "Only me").
// SP-E2: after posting, keyboard and screen-reader focus goes to the new post (Kin) or the page (profile), not lost at the top.
function landOn(t){if(pageOpen()){render();return;}view.tab=t==='me'?'me':'home';view.confirm=null;try{normTab();onTabEnter();}catch(e){}render();window.scrollTo(0,0);setTimeout(()=>{if(view.sheet)return;const a=(view.tab==='home'&&document.querySelector('.k-feed article.k-post'))||$('#app');if(!a)return;if(!a.hasAttribute('tabindex'))a.setAttribute('tabindex','-1');try{a.focus({preventScroll:true});}catch(e){}},80);}
function readWinForm(){
  const s=view.sheet, g=id=>{const el=$('#'+id);return el?el.value:undefined;};
  ['dist','time','kg','reps','title','note'].forEach(k=>{const v=g('w'+k);if(v!==undefined)s[k]=v;});
  const ex=g('wex'); if(ex!==undefined) s.ex=ex; const p=$('#wpost'); if(p) s.post=p.checked;
}
async function winImage(w){
  const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),sm=winSummary(w),ink='#16161D';
  try{await document.fonts.load('800 80px "Bricolage Grotesque"');await document.fonts.load('600 40px Figtree');}catch(e){}
  const F=(wt,px)=>`${wt} ${px}px ${wt>=700?'"Bricolage Grotesque"':'Figtree'}, system-ui, sans-serif`;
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
  const text=sm.title+(sm.stat?' · '+sm.stat:'')+' on KinnFit. Join me with code '+social.myCode+': '+(window.KNative?window.KNative.origin():location.origin)+location.pathname+'?add='+social.myCode;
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
const RUN_MET={walk:3.8,run:9.8,cycle:7.5,skip:12.3}; // approx METs for calorie estimate
function bodyKg(){ try{const w=S.weights[today()]||(S.profile&&S.profile.weight); return (w>0&&w<400)?w:70;}catch(e){return 70;} }
function kcalFor(kind,sec,distM){ if(!sec||sec<3) return 0; let met=RUN_MET[kind]||6; if(distM&&sec){const kmh=(distM/1000)/(sec/3600); if(kind==='run')met=kmh<8?8.3:kmh<11?10:kmh<13?11.8:14; else if(kind==='walk')met=kmh<4?3:kmh<5.5?3.8:5; else if(kind==='cycle')met=kmh<16?6:kmh<20?8:10;} return Math.round(met*bodyKg()*(sec/3600)); }
function kcalStr(k){return (k||0)+' kcal';}
let run=null; // {kind,status,pts,dist,startedAt,endedAt,pausedAt,pausedAcc,watchId,timer,map,gpsReady,bestAcc,detail}
function kmStr(m){m=m||0; if(m<950) return Math.round(m)+' m'; return (m/1000).toFixed(2)+' km';}
function durStr(sec){sec=Math.max(0,Math.round(sec||0));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;const p=n=>String(n).padStart(2,'0');return h?h+':'+p(m)+':'+p(s):m+':'+p(s);}
function speedStr(sec,m){ if(!m||!sec||sec<2) return '0.0'; const kmh=(m/1000)/(sec/3600); return (kmh<10?kmh.toFixed(1):Math.round(kmh)+''); }
function runKind(k){return RUN_KINDS.find(x=>x[0]===k)||RUN_KINDS[0];}
function runList(){return (S.acts||[]).filter(a=>a&&a._raw&&a._raw.dist!=null).map(a=>a._raw).sort((x,y)=>(y.at||0)-(x.at||0));}
function lastRun(){return runList()[0]||null;}

function runLauncher(){
  const r=lastRun();
  return `<button class="card runstart" data-act="startrun" aria-label="Track me">
    <span class="runstart-ic" aria-hidden="true">${gi('run')}</span>
    <span class="grow" style="min-width:0"><span class="runstart-t">Track me</span><span class="runstart-s">${r?'Last: '+esc(runKind(r.kind)[2])+' · '+(r.kind==='skip'?durStr(r.dur)+' · '+kcalStr(r.kcal||kcalFor('skip',r.dur)):kmStr(r.dist)+' · '+speedStr(r.dur,r.dist)+' km/h'):'Walk, run, cycle or skip — tracked with GPS or a timer'}</span></span>
    <span class="runstart-go" aria-hidden="true">${ICON.arrow}</span></button>`;
}

// When a tracked activity clears one or more challenge levels, celebrate and post it to the wall.

// ---------- photo watermark (pinch to resize, drag anywhere) ----------
let wm=null, wmPts=new Map(), wmMode=null, wmStart=null;

// ================= Exercise timer (stopwatch + countdown) =================
let tmr=null, tmrIv=null;
function tmrElapsed(){ if(!tmr) return 0; return tmr.running? tmr.acc+(Date.now()-tmr.startedAt)/1000 : tmr.acc; }
function tmrRemain(){ return Math.max(0,(tmr.target||0)-tmrElapsed()); }
function tmrDisp(){ return tmr.mode==='down'?tmrRemain():tmrElapsed(); }
// The ring: a countdown empties, a stopwatch goes round once a minute.
function tmrPart(){ return tmr.mode==='down'?(tmr.target?tmrRemain()/tmr.target:0):Math.min(.999,tmrElapsed()%60/60); }
function tmrFmt(sec){ sec=Math.max(0,Math.round(sec)); const m=Math.floor(sec/60),x=sec%60; return m+':'+String(x).padStart(2,'0'); }
function openTimer(){ stopTmr(); tmr={mode:'up',running:false,acc:0,startedAt:0,target:60}; view.sheet={type:'timer'}; renderLayer(); }
function startTmrIv(){ stopTmrIv(); tmrIv=setInterval(()=>{ const el=document.getElementById('tmrtime'); if(el) el.textContent=tmrFmt(tmrDisp()); LAP.setRing(document.getElementById('tmrring'),tmrPart()); if(tmr&&tmr.mode==='down'&&tmr.running&&tmrRemain()<=0){ tmr.running=false; tmr.acc=tmr.target; stopTmrIv(); tmrBeep(); if(view.sheet&&view.sheet.type==='timer') renderLayer(); } },200); }
function stopTmrIv(){ if(tmrIv){clearInterval(tmrIv);tmrIv=null;} }
function stopTmr(){ stopTmrIv(); if(tmr){tmr.running=false;} }
function tmrBeep(){ try{navigator.vibrate&&navigator.vibrate([200,100,200]);}catch(e){} try{const a=new (window.AudioContext||window.webkitAudioContext)();const o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.type='sine';o.frequency.value=880;g.gain.setValueAtTime(0.001,a.currentTime);g.gain.exponentialRampToValueAtTime(0.4,a.currentTime+0.02);g.gain.exponentialRampToValueAtTime(0.001,a.currentTime+0.6);o.start();o.stop(a.currentTime+0.62);o.onended=()=>{try{a.close();}catch(e){}};}catch(e){} toast('Time’s up ⏱'); } // each beep's audio is closed when it ends
function timerSheet(){
  const fresh=tmrElapsed()===0&&!tmr.running;
  return `<h2>${gi('timer')} Exercise timer</h2>
    <div class="seg" role="tablist" aria-label="Timer mode" style="grid-template-columns:1fr 1fr">${[['up','Stopwatch'],['down','Countdown']].map(m=>`<button role="tab" aria-selected="${tmr.mode===m[0]}" data-act="tmrmode" data-m="${m[0]}">${m[1]}</button>`).join('')}</div>
    <div class="lap-center" id="tmrring">${LAP.ringHTML(212,tmrPart(),{w:10,tone:'sage',cls:tmr.running?'is-live':'',in:`<div class="tmrbig${tmr.mode==='down'&&!tmr.running&&tmrRemain()<=0&&!fresh?' done':''}" id="tmrtime">${tmrFmt(tmrDisp())}</div>`})}</div>
    ${tmr.mode==='down'&&fresh?`<div class="chips" style="justify-content:center">${[20,30,45,60,90,120,180,300].map(x=>`<button class="chip${tmr.target===x?' on':''}" data-act="tmrset" data-s="${x}">${tmrFmt(x)}</button>`).join('')}</div>`:''}
    <div class="row" style="gap:10px"><button class="cta" data-act="tmrtoggle" style="flex:1;justify-content:center">${tmr.running?'Pause':(tmrElapsed()>0&&!(tmr.mode==='down'&&tmrRemain()<=0)?'Resume':'Start')}</button><button class="cta ghost" data-act="tmrreset" style="flex:1;justify-content:center">Reset</button></div>
    <span class="small-note" style="text-align:center">Keep the screen on — the timer runs while this stays open.</span>`;
}

// ================= Warm-up & cool-down guides =================
// [name, emoji, phase(warm|cool), groups[], seconds, steps[]]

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
function lastWorkoutDay(){return rmemo('lwd',lastWorkoutDayNow);}
function lastWorkoutDayNow(){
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
    return `<section class="card bgcard"><div class="row between"><h2 style="font-size:17px">${gi('cake')} Birthday goal</h2><span class="label num">${plural(left,'day')} to go</span></div>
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
  S.bgoal=g; saveUser({bgoal:g}); view.sheet=null; renderLayer(); render(); toast('🎂 Birthday goal set. '+plural(daysUntil(due),'day')+' to go!');
}
// Birthdays now surface in Notifications on the day only (no dedicated home section).
function bdaysToday(){ const p=S.profile; const self=!!(p&&p.dob&&isBday(p.dob.slice(5))); const friends=friendRows().filter(x=>x.p&&x.p.bday&&isBday(x.p.bday)); return {self,friends}; }
function bdayUnread(){ const b=bdaysToday(); let n=b.friends.filter(x=>!ls.get('kinn-wish-'+x.id+'-'+today())).length; if(b.self&&!ls.get('kinn-bdayseen-'+today())) n++; return n; }
function bdayAlertCard(){ const b=bdaysToday(); if(!b.self&&!b.friends.length) return '';
  const rows=(b.self?`<div class="item"><span class="av" style="width:42px;height:42px;background:var(--nav-on);color:var(--accent);font-size:20px">${gi('cake')}</span><div class="grow" style="min-width:0"><div class="name">Happy birthday, ${esc(myName().split(' ')[0])}!</div><div class="meta">You’re ${ageOn(S.profile.dob)} today 🎉</div></div></div>`:'')+
    b.friends.map(x=>{const nm=esc(String(x.p.name).split(' ')[0]),wished=ls.get('kinn-wish-'+x.id+'-'+today());return `<div class="item">${av(x.id,x.p.name,42)}<div class="grow" style="min-width:0"><div class="name">${nm}’s birthday today</div><div class="meta">Send ${nm} a wish</div></div>${wished?'<span class="small-note">Wished 💌</span>':`<button class="chip" data-act="bdaywish" data-uid="${esc(x.id)}">Wish</button>`}</div>`;}).join('');
  return `<section class="card"><h2 style="font-size:15px;color:var(--muted)">Birthdays today</h2><div class="list">${rows}</div></section>`;
}

// ---------------- social-first home ----------------
function friendRows(){return social.friends.filter(id=>!S.blocked.includes(id)&&!(social.pubs[id]&&social.pubs[id].away===true)).map(id=>({id,p:social.pubs[id]||{name:'…'}})).sort((a,b)=>(statusOf(b.p).on-statusOf(a.p).on)||(((b.p.lastActive||'')>(a.p.lastActive||''))?1:-1));}
// v4.0.0-alpha.3: Home is built in ui4/p2.js (header, stories, Today hero, crew, one feed with audiences). These two are its banners.
function vHome(){ return P2.homeHTML(); }
function homeBanners(){ return P7.rulesBanner()+P3.banners()+P4.banners()+P6.banners()+(importOffer?`<div class="k-banner">${K_ICON('info',20)}<span class="k-banner-main"><span>Logs from the earlier version are saved on this phone.</span><span class="k-banner-actions"><button class="k-btn k-btn--primary k-btn--small is-auto" data-act="import">Bring them over</button></span></span></div>`:'')+pushCard()+installBanner(); }
function trackHead(){
  const d=new Date(), dn=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  void dn; // v5.0 (Figma 8.1): your photo, Track, then the calendar (history) and the bell
  return tabHead('Track','')+offlineBanner()+K.trackSegHTML(view.trackSeg||'today');
}
function normTab(){
  const t=view.tab;
  if(t==='today'||t==='progress'){view.trackSeg=t;view.tab='track';}
  else if(t==='friends'){view.tab='chats';P4.openCrew();} // v5.4 (owner): Crew moved from Club to Chats
  else if(t==='clubs'){view.tab='people';view.clubSeg='clubs';}
  else if(t==='pods'){view.tab='people';view.clubSeg=BLR.hasPodsTab()?'pods':'clubs';} // v6 nav
  else if(t==='kin'){view.tab=view.kinSeg==='chats'?'chats':view.kinSeg==='feed'?'home':'friends';normTab();}
  NAV.rememberClubSeg(view,ls); // v6 nav: Club opens on the last segment you used
}
// Speed 5.1: entering a tab uses the loaders' own short caches (30 s); a forced reload is kept for your own post or
// delete, a notification you open, and pull-to-refresh.
function onTabEnter(){
  if(view.tab==='home'){loadFeed(false);refreshAllPlans(false);refreshPubs(false);loadHuddles(false);}
  else if(view.tab==='chats'&&P4.crewOpen()){refreshPubs(false);loadAreas(false);}
  else if(view.tab==='people'){if(!hud.center)hud.center=hudDefaultCenter();hud.when='all';loadHuddles(true);}
  else if(view.tab==='friends'){refreshPubs(false);loadAreas(false);}
  else if(view.tab==='admin') loadAdmin();
  else if(view.tab==='alerts'){bumpC('alerts',true);} /* v4.0.0-alpha.7 (F11): opening Alerts marks nothing read; only the alerts you open, or Mark all read */
  else if(view.tab==='couple') loadPartner(false);
  else if(view.tab==='me'||(view.tab==='track'&&view.trackSeg==='progress')) loadMyEvents(false);
}

// ---------------- my posts: reactions and views ----------------
let myEvAt=0;
async function loadMyEvents(force){
  if(!U||(!force&&Date.now()-myEvAt<30000)) return; myEvAt=Date.now();
  try{const rows=await fb.list(`public/${U.uid}/events`,{orderBy:['at','desc'],limit:60});social.myEv={};rows.forEach(r=>social.myEv[r.id]=r);P2.healAud(rows);
    // Achievement photos now stay forever on your profile (until you delete the achievement).
    // The Kin stories row still only shows them for 24h; that's handled by storyGroups, not by dropping the photo.
    renderSoon();}catch(e){}
}
function rxKeys(){const out=[];Object.values(social.myEv||{}).forEach(ev=>{const rx=ev.reactions||{};Object.keys(rx).forEach(u=>{if(u!==U.uid&&rx[u])out.push(ev.id+'|'+u+'|'+rx[u]);});});return out;}
// ---------------- 24-hour stories (achievements) ----------------
function storyWhen(ms){const d=new Date(ms),k=dayKey(d),rel=k===today()?'Today':k===addDays(today(),-1)?'Yesterday':'';return (rel||d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear())+', '+d.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});} // v5.3.2: the day once, not twice
let storyState=null, storyT=null;

// ---------------- notifications ----------------
function sendNotifStrict(to,id,data){return sendNotif(to,id,data,true);}
// Paths of small documents you leave under other people's things (notices, story views, comment stamps). Account deletion deletes them all.
function rememberSent(path){ if(!U||!S) return; const l=S.sentP||(S.sentP=[]); if(l.includes(path)||(S.sentN||[]).includes(path)) return; l.push(path);
  // QA swarm D-34: the erasure list lives in users/{uid}/private/sent as {paths, at} (the fix-sys rule), whole (never cut).
  // A path whose write failed stays queued and goes again with the next one; nothing is written to the users doc any more.
  const q=S.sentQ||(S.sentQ=[]); q.push(path); const sent=q.slice();
  fb.set(`users/${U.uid}/private/sent`,{paths:fb.arrAdd(...sent),at:fb.now()},true).then(()=>{S.sentQ=(S.sentQ||[]).filter(x=>!sent.includes(x));},e=>console.warn('sent list',e)); }
function sendNotif(to,id,data,strict){
  if(!U||deleting||!to||to===U.uid) return strict?Promise.reject(new Error('blocked')):Promise.resolve();
  const path=`notifs/${to}/items/${id}`; rememberSent(path);
  const w=fb.set(path,Object.assign({from:U.uid,fromName:myName(),at:fb.now()},data)), pn=NP.pushFor(to,data); if(pn) w.then(()=>pushSend(pn)).catch(()=>{}); // v5.1.0
  return strict?w:w.catch(()=>{});
}
function unreadNotifs(){return P6.alertCount()+social.reqIn.length+bdayUnread()+NP.unseen();} // v4.0.0-alpha.7: per-alert read state, mutes and challenge invites (ui4/alerts.js)
// v4.0.0-alpha.7: the Alerts inbox moved to ui4/p6a.js (P6.alertsPage).

// ---------------- favourite friends ----------------

// ---------------- couples ----------------
// v4.0.0-alpha.7 (F10): six per-category switches (ui4/couples.js), a pause flag, the couple card on You and the screens in ui4/p6c.js.
// LC-06 stays: partners read only share/<uid>, never the private profile or raw day logs. The rules refuse a shared day with a category that is off or paused.
let partnerUnsubs=[];
function watchPartner(){
  partnerUnsubs.forEach(f=>{try{f();}catch(e){}});partnerUnsubs=[];
  partnerUnsubs.push(fb.watch('partners',{where:[['members','array-contains',U.uid]]},rows=>{
    const act=rows.find(r=>r.status==='active'), inc=rows.find(r=>r.status==='pending'&&r.from!==U.uid), out=rows.find(r=>r.status==='pending'&&r.from===U.uid);
    social.partner=act?act.members.find(m=>m!==U.uid):null; social.partnerDoc=act||null; social.partnerReq=inc||null; social.partnerOut=out||null;
    if(social.partner){loadPartner();syncShareOnce();} render();
  },()=>{}));
}
// What the partner may see: only the categories switched on. Never routes, birthday or body details.
function shareDay(k){
  const ss=(S.sessions||[]).find(s=>s.date===k);
  return P6.shareDayDoc({food:(S.food||{})[k]||[],water:(S.water||{})[k],sleep:(S.sleep||{})[k],sets:ss&&ss.sets?ss.sets:[],acts:(S.acts||[]).filter(a=>a.date===k),weight:(S.weights||{})[k]});
}
function shareMeta(days){
  let T=null; try{if(S.profile){const t=targets();T={kLo:Math.round(t.kLo),kHi:Math.round(t.kHi),p:Math.round(t.p)};}}catch(e){}
  const used=new Set(); days.forEach(k=>((S.food||{})[k]||[]).forEach(e=>used.add(e.food)));
  return {T:T,cats:P6.myCats(),paused:S.sharePaused===true,custom:(S.custom||[]).filter(c=>used.has(c.id)).slice(0,40),at:fb.now()};
}
let shareT=null, shareQ=new Set(), shareFullDone=false;
function shareSoon(k){if(!U||!social.partner||deleting||S.sharePaused===true)return;shareQ.add(k);clearTimeout(shareT);shareT=setTimeout(flushShare,4000);}
async function flushShare(full){
  if(!U||!social.partner||deleting||S.sharePaused===true)return;
  const days=full?Array.from({length:8},(_,i)=>addDays(today(),-i)):[...shareQ]; shareQ.clear();
  try{await fb.batch([{op:'set',path:`share/${U.uid}`,data:shareMeta(days)}].concat(days.map(k=>({op:'set',path:`share/${U.uid}/days/${k}`,data:shareDay(k)}))));}catch(e){}
}
function syncShareOnce(){
  if(!U||!social.partner) return;
  try{const pk=JSON.parse(ls.get('kinn-share-purge-'+U.uid)||'null');if(pk&&pk.length)shareApply(pk,false);}catch(e){} // a clear that did not finish last time
  if(shareFullDone) return; shareFullDone=true;flushShare(true);
}
async function clearShare(uid){let ok=true;try{const ds=await fb.list(`share/${uid}/days`,{});for(let i=0;i<ds.length;i+=400)await fb.batch(ds.slice(i,i+400).map(d=>({op:'delete',path:`share/${uid}/days/${d.id}`})));await fb.del('share/'+uid);}catch(e){ok=false;console.warn('clearShare',e);}shareFullDone=false;return ok;} // QA swarm D-02: true only when the copy is gone
// Change what is shared: write the new switches and clear the categories that went off (or everything, when paused) from the days already written, so the
// partner's copy is gone, not just hidden. If it fails it is remembered and retried at the next sync.
async function shareApply(purgeKeys,resync){
  if(!U||!social.partner||deleting) return false;
  // QA swarm D-02: the retry note on this phone is merged, never overwritten, and a success removes only the keys it cleared.
  const LK='kinn-share-purge-'+U.uid, pend=()=>{try{const x=JSON.parse(ls.get(LK)||'null');return Array.isArray(x)?x:[];}catch(e){return [];}};
  try{
    const rows=purgeKeys.length?(await fb.list(`share/${U.uid}/days`,{})).filter(d=>purgeKeys.some(k=>d[k]!==undefined)):[];
    const data={};purgeKeys.forEach(k=>{data[k]=fb.delField();});
    const ops=rows.map(d=>({op:'update',path:`share/${U.uid}/days/${d.id}`,data:data}));
    await fb.batch([{op:'set',path:`share/${U.uid}`,data:shareMeta(Array.from({length:8},(_,i)=>addDays(today(),-i)))}].concat(ops.slice(0,399)));
    for(let i=399;i<ops.length;i+=400) await fb.batch(ops.slice(i,i+400));
    const left=pend().filter(k=>!purgeKeys.includes(k)); if(left.length) ls.set(LK,JSON.stringify(left)); else ls.del(LK);
  }catch(e){ if(purgeKeys.length) ls.set(LK,JSON.stringify([...new Set(pend().concat(purgeKeys))])); toast('Couldn’t update what you share. It will try again.'); return false; }
  if(resync){shareFullDone=false;syncShareOnce();}
  return true;
}
let partnerAt=0;
async function loadPartner(force){
  const pid=social.partner; if(!pid||(!force&&Date.now()-partnerAt<30000)) return; partnerAt=Date.now();
  try{
    const u=await fb.get('share/'+pid), rows=await fb.list(`share/${pid}/days`,{idFrom:addDays(today(),-30)});
    const P={profile:null, T:(u&&u.T)||null, food:{}, weights:{}, sessions:[], acts:[], water:{}, sleep:{}, custom:(u&&u.custom)||[]};
    rows.forEach(r=>{const k=r.id;if(r.food&&r.food.length)P.food[k]=r.food;if(r.weight!=null)P.weights[k]=r.weight;if(r.sets&&r.sets.length)P.sessions.push({date:k,sets:r.sets});(r.acts||[]).forEach(a=>P.acts.push({date:k,kind:a.kind,min:a.min}));if(r.water)P.water[k]=Number(r.water)||0;if(r.sleep!=null)P.sleep[k]=Number(r.sleep)||0;});
    P.sessions.sort((a,b)=>a.date<b.date?-1:1); Object.assign(P,P6.partnerExtras(u,rows)); social.partnerData=P; social.partnerErr=null;
  }catch(e){social.partnerErr=(e&&e.code)||'error';}
  renderSoon();
}
// v4.3.0 (review): someone else's data is read with every per-redraw cache switched off (rmemo, actDays), so the partner
// column can never show your own numbers; your caches are untouched and come back after.
function withData(D,fn){const keep=S,ir=inRender,ai=actIdx;S=Object.assign({},keep,D,{blocked:keep.blocked});inRender=0;actIdx=null;try{return fn();}finally{S=keep;inRender=ir;actIdx=ai;}}
function daySummary(){
  const T=S.profile?targets():null, d=dayTotals(today()), sess=S.sessions.find(s=>s.date===today());
  return {T:T, kcal:d.kcal, p:d.p, sets:sess?sess.sets.length:0, mins:weekMinutes(), water:(S.water||{})[today()]||0, sleep:(S.sleep||{})[today()], w7:avg7(today()), streak:activity().streak, active:activeOn(today())};
}
function coupleSummaries(){const me=daySummary(), them=withData(social.partnerData,daySummary); if(!them.T&&social.partnerData.T) them.T=social.partnerData.T; return {me,them};}
async function requestPartner(uid,cats){
  if(social.partner){toast('You’re already linked with a partner. Unlink first.');return;}
  const id=pairId(U.uid,uid);
  if(social.partnerReq&&social.partnerReq.from===uid){await acceptPartner(social.partnerReq);return;}
  const doc={members:[U.uid,uid].sort(),status:'pending',from:U.uid,at:fb.now()}; if(cats) doc.fcats=cats;
  try{await fb.set('partners/'+id,doc);sendNotif(uid,'partner_'+U.uid,{kind:'partner',text:''});toast('Partner request sent. They need to accept.');}
  catch(e){
    // They may have asked you at the same moment: accept theirs.
    try{const d=await fb.get('partners/'+id);if(d&&d.status==='pending'&&d.from===uid){await acceptPartner(Object.assign({id:id},d));return;}if(d&&d.status==='active'){toast('You’re already linked.');return;}}catch(e2){}
    toast('Couldn’t send the request. They may already have one from you.');}
}
async function acceptPartner(r){
  try{await fb.update('partners/'+r.id,{status:'active',at:fb.now()});sendNotif(r.from,'partnered_'+U.uid,{kind:'partnered',text:''});toast('You’re linked. Your couple card is on You.');return true;}
  catch(e){toast('Couldn’t accept. Try again.');return false;}
}
// ---------------- render ----------------
function captureInputs(root){const st={};root.querySelectorAll('input[id],textarea[id],select[id]').forEach(el=>{if(el.type==='checkbox')st[el.id]={c:el.checked};else st[el.id]={v:el.value};});const a=document.activeElement;return {st, focus:a&&root.contains(a)?a.id:null, sel:a&&a.selectionStart!=null?[a.selectionStart,a.selectionEnd]:null};}
function restoreInputs(root,snap){Object.keys(snap.st).forEach(id=>{const el=root.querySelector('#'+CSS.escape(id));if(!el)return;if('c' in snap.st[id])el.checked=snap.st[id].c;else if(id!=='search')el.value=snap.st[id].v;});if(snap.focus){const el=root.querySelector('#'+CSS.escape(snap.focus));if(el){el.focus();if(snap.sel&&el.setSelectionRange)try{el.setSelectionRange(snap.sel[0],snap.sel[1]);}catch(e){}}}}
function hideSplash(){const sp=document.getElementById('splash');if(!sp||sp.dataset.out)return;sp.dataset.out='1';try{ls.set('kinn-opens',String((+(ls.get('kinn-opens')||0))+1));}catch(e){}const wait=Math.max(0,800-performance.now());/* The Lap: 800 ms, then the logo flies to its place, or a 200 ms fade where there is none */setTimeout(()=>{if(LAP.landSplash(sp))return;sp.classList.add('out');setTimeout(()=>sp.remove(),220);},wait);}
// Back button / swipe-back: close the open layer instead of dropping out of the app; press back twice to leave.
let backOn=false, backArmed=false, backT=null;
function armBack(){try{history.pushState({k:'kinn'},'');}catch(e){}}
// D-18: one way to close the top layer, used by Back, Esc and the X/Cancel buttons. A confirm box goes before its sheet (not
// for X, which closes both); the first-run targets sheet refuses (nothing to go back to); a dirty new post asks before it
// is thrown away; a running timer stops. Returns true when Back was used up.
async function closeTopLayer(via){
  if(via!=='x'&&view.confirm){view.confirm=null;renderLayer();render();return true;}
  if(via!=='x'&&(view.hmenu||view.fmenu)){view.hmenu=false;view.fmenu=false;renderLayer();return true;}
  const s=view.sheet; if(!s){ if(view.confirm||view.fmenu||view.hmenu){view.confirm=null;view.fmenu=false;view.hmenu=false;renderLayer();render();return true;} return false; }
  if(s.posting){askCancelPost();return true;}
  if(s.type==='onboard') return true;
  if(s.type==='achieve'&&!s.editId){ readWinForm(); if(P2.composeDirty(s)&&!(await P2.confirmDiscard())) return true; if(view.sheet!==s) return true; }
  if(s.type==='timer')stopTmr();
  view.sheet=null;view.confirm=null;view.fmenu=false;view.hmenu=false;renderLayer();render();return true;
}
function onPopBack(){
  if(deleting){armBack();return;} // D-01: Back stays guarded while the account is being deleted
  if(view.sheet&&view.sheet.posting){armBack();askCancelPost();return;}
  if(LAP.closeParty()){armBack();return;} // SP-G4: Back closes the streak celebration
  if(SC.camOpen()){SC.closeCam(false);armBack();return;} // v6.2.0 (BUG-074): Back turns the camera off (playbook 17)
  if(P2.storyOpen()&&!view.sheet&&!view.confirm){P2.closeStory();armBack();return;} // and closes an open story // v6.2.0: Back while posting asks, and Stop really stops it
  if(NAV.stopScan()){armBack();return;} // v6.1.0 (BUG-060): Back closes the code scanner and turns the camera off
  // v4.2.4: a post open on top of a full-screen page closes first, the same as Esc.
  if($('#layer').classList.contains('over-k3')&&(view.confirm||view.sheet||view.fmenu||view.hmenu)){armBack();closeTopLayer();return;}
  if(P4.isOpen()){P4.back();armBack();return;}
  if(P3.isOpen()){P3.back();armBack();return;}
  if(view.confirm||view.sheet||view.fmenu||view.hmenu){armBack();closeTopLayer();return;}
  if(view.tab&&view.tab!=='home'){view.tab='home';view.confirm=null;try{normTab();onTabEnter();}catch(e){}render();window.scrollTo(0,0);armBack();return;}
  if(backArmed&&window.KNative&&window.KNative.exit()) return; // Android app: the second Back press closes it
  if(backArmed){backArmed=false;backOn=false;window.removeEventListener('popstate',onPopBack);history.back();return;}
  backArmed=true;armBack();toast('Press back again to leave KinnFit');clearTimeout(backT);backT=setTimeout(()=>{backArmed=false;},2000);
}
function enableBackGuard(){if(backOn)return;backOn=true;armBack();window.addEventListener('popstate',onPopBack);}
// v4.2.1 speed: skip a redraw when the screen would come out exactly the same. Rebuilding meant re-reading every photo
// (about 1 MB of text on Kin) on every tap and every background update. The check also makes sure nothing else replaced
// the screen in between (same first element and the same number of elements), otherwise it draws as before.
// Any change made to the screen outside a redraw (a button disabled while saving, a timer, an opened menu) marks it dirty,
// so the next redraw rebuilds it exactly as before.
function setHTML(el,html){
  if(!el.__mo&&typeof MutationObserver==='function'){ el.__mo=new MutationObserver(()=>{el.__dirty=true;}); el.__mo.observe(el,{subtree:true,childList:true,attributes:true,characterData:true}); }
  if(el.__mo&&el.__mo.takeRecords().length) el.__dirty=true;
  if(!el.__dirty&&el.__html===html&&el.firstElementChild===el.__first&&el.childElementCount===el.__count) return false;
  // v4.2.3 (flicker): after the first draw the screen is updated in place, so unchanged photos are not drawn again.
  if(el.__html==null||!el.firstChild) el.innerHTML=html; else { try{ morph(el,html); }catch(e){ console.warn('morph',e); el.innerHTML=html; } }
  el.__html=html; el.__first=el.firstElementChild; el.__count=el.childElementCount; el.__dirty=false; return true;
}
// Changes the redraw itself makes after drawing (saved field text, the map, focus marks) are part of the redraw, not outside edits.
function settleHTML(el){ if(el&&el.__mo){ el.__mo.takeRecords(); el.__dirty=false; } }
// Speed 1.7: while a full-screen page (Food, Gym, Run, Chats) covers the main screen, the main screen is not rebuilt;
// it is redrawn once when the page closes. The Chats page still gets its own update check (P4.onRender).
let pendingMain=false, soon=0, soonLayer=0;
function render(){ inRender++; actIdx=null; try{ renderNow(); } finally { inRender--; actIdx=null; } }
// v5.3.0 (audit F22): switching tab cross-fades the content for 150 ms (opacity only, none under reduced motion).
let fadedTab='';
function tabFade(){const t=view.screen==='app'?view.tab+'/'+(view.clubSeg||'')+'/'+(view.trackSeg||''):'';if(t===fadedTab)return;const was=fadedTab;fadedTab=t;if(!was||!t)return;try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const ap=document.getElementById('app');if(ap&&ap.animate)ap.animate([{opacity:.4},{opacity:1}],{duration:150,easing:'cubic-bezier(0,0,.2,1)'});}catch(e){}}
// v5.2.2: always redraw on close. The loggers save without asking for a redraw, so Track could still say "Nothing logged".
onPageClose(()=>{ pendingMain=false; render(); });
// Speed 1.4: data that arrives from the database (listeners, loaders) asks for one redraw in the next frame, so several
// arrivals together cost one redraw. Taps still call render() straight away (the code after them reads the screen).
function renderSoon(){ if(soon) return; soon=requestAnimationFrame(()=>{ soon=0; render(); }); }
function renderLayerSoon(){ if(soonLayer) return; soonLayer=requestAnimationFrame(()=>{ soonLayer=0; renderLayer(); }); }
function renderNow(){
  rgen++; // a new redraw: the per-redraw caches (rmemo) start empty
  if(view.screen==='app'&&pageOpen()){ pendingMain=true; try{P4.onRender();}catch(e){console.warn('p4',e);} if(!afterT) afterT=setTimeout(afterDraw,0); return; }
  pendingMain=false;
  applyTheme(); normTab(); queueMicrotask(tabFade); // v5.3.0 (audit F22): after this redraw, fade the content if the tab changed
  const app=$('#app'), snap=captureInputs(app), tabs=$('#tabs');
  if(view.screen==='app'){
    if(S.profile) enableBackGuard();
    // Full-screen gates come first: updated terms, the break prompt, then first-time setup.
    const gate=view.reconsent?P1.reconsentHTML():view.breakPrompt?P1.breakPromptHTML():view.setup?P1.setupHTML():null;
    const html=gate!=null?gate:!S.profile?header('Welcome!','Set up your profile to get your daily targets.')+`<button class="cta" data-act="sheet" data-sheet="onboardagain">Set up my profile ${ICON.arrow}</button>`:view.tab==='home'?vHome():view.tab==='track'?(view.trackSeg==='progress'?vProgress():vToday()):view.tab==='people'?vClub():view.tab==='friends'?vFriends():view.tab==='chats'?P4.crewPage('chats'):view.tab==='admin'?vAdmin():view.tab==='alerts'?P6.alertsPage():view.tab==='couple'?P6.couplePage():view.tab==='notfound'?ST.notFound(view.nfWhat):vMe();
    const bn=(!online&&view.tab!=='home'?ST.offlineBanner():'')+(view.updateReady&&!view.updateLater&&!liveFlow()?ST.updateBanner():'');
    setHTML(app,bn&&gate==null?bn+html:html);
    tabs.parentElement.hidden=gate!=null;
    setHTML(tabs,K.tabBarHTML(view,{club:0})); // v5.5: the Chats badge (messages + friend requests) is on the top-left Chats icon
    try{P4.onRender();setTimeout(P4.maybeLanding,0);}catch(e){console.warn('p4',e);}
    try{P5.onRender();}catch(e){console.warn('p5',e);}
  } else {
    tabs.parentElement.hidden=true;
    setHTML(app,view.screen==='auth'?(view.suspended||view.finishDelete?P1.authHTML():view.loggedOut?ST.loggedOut():view.tooMany?ST.tooManyAttempts():P1.wantWelcome()?P1.welcomeHTML():P1.authHTML()):view.screen==='verify'?vVerify():view.screen==='offline'?ST.offlineFirstOpen():view.screen==='setup'?vSetup():view.screen==='error'?ST.errorScreen(view.errCode):skelHome()); // v6 start: START-01 also shows after Back and for invite links (P1.wantWelcome)
  }
  if(view.screen!=='loading') hideSplash();
  restoreInputs(app,snap);
  P1.afterRender();
  try{app.dataset.tab=view.screen==='app'?(view.tab==='people'?('club-'+(view.clubSeg==='pods'?'pods':'clubs')):view.tab):'';}catch(e){}
  settleHTML(app); settleHTML(tabs);
  if(view.screen==='app') setTimeout(watchSeen,60);
  if(view.screen==='app'&&!afterT) afterT=setTimeout(afterDraw,0);
}

// ---------------- forms ----------------
// Speed 1.2: sheets are updated in place, so a form can survive a redraw. Each listener is added once per element
// (a property on the element, which morph leaves alone), never again on the next redraw.
function bindLayerForms(){
  if(view.sheet&&view.sheet.type==='avcrop'){ initCrop(); }
  const wf=$('#winform'); if(wf&&!wf._kb){wf._kb=1;wf.addEventListener('submit',async e=>{e.preventDefault();readWinForm();const s=view.sheet,t=s.wtype||'',err=$('#winerr');
    const hasPhoto=typeof s.photo==='string'&&s.photo.slice(0,11)==='data:image/', note=(s.note||'').trim().slice(0,80), ach=s.showAch&&t;
    // v5.0.1 (Figma 4.4): the photo is optional; words alone make a post. A story still needs a photo.
    if(!hasPhoto&&!ach&&!note){ err.textContent='Write something, or add a photo or an achievement.'; return; }
    if(!hasPhoto&&!ach&&s.story&&s.post!==false){ err.textContent='A story needs a photo. Turn off Story to post words only.'; return; }
    // The caption keeps its text when a word is filtered (inline message, nothing is cleared).
    if(note&&hasBadWords(note)){ err.textContent=BAD_MSG; const wn=$('#wnote'); if(wn){wn.setAttribute('aria-invalid','true');wn.focus();} return; }
    if(busy.has('win')||s.posting)return; busy.add('win'); setTimeout(()=>busy.delete('win'),14000);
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
      const ev=(social.myEv||{})['win-'+w.id];
      // Numbers stay hidden on a post that was shared without them.
      const nums=ev?!!(ev.win&&(ev.win.dist!=null||ev.win.kg!=null)):s.showNums!==false;
      const pe=P2.winEvent(w,{nums,aud:ev?ev.aud:P2.chosenAud(s),photo:hasPhoto?s.photo:null});
      const upd={win:pe.win,text:pe.text}; upd.photo=hasPhoto?s.photo:fb.delField();
      if(ev){fb.update(`public/${U.uid}/events/win-${w.id}`,upd).catch(()=>{});}
      else if(s.post!==false){fb.set(`public/${U.uid}/events/win-${w.id}`,Object.assign({at:fb.now()},pe),true).catch(()=>{});}
      busy.delete('win');view.sheet=null;renderLayer();render();toast('Achievement updated.');setTimeout(()=>{loadFeed(true);loadMyEvents(true);},600);
      return;
    }
    if(ach){
      const w={id:s.wid||(s.wid='w'+Date.now()),type:t,date:today(),note:note};
      if(['run','swim','cycle','walk'].includes(t)){const d=parseFloat(String(s.dist||'').replace(',','.'));if(!(d>0&&d<(t==='swim'?20000:500))){err.textContent='Enter the distance, like '+(t==='swim'?'1000 m.':'5 km.');busy.delete('win');return;}
        const sec=parseTime(s.time);if(s.time&&!sec){err.textContent='Enter the time like 27:30.';busy.delete('win');return;}w.dist=d;w.sec=sec||0;}
      else if(t==='gym'){const kg=num(s.kg),rp=parseInt(s.reps,10);if(!(kg>=0&&kg<600)||!(rp>0&&rp<=50)){err.textContent='Enter the weight (0 for bodyweight) and reps between 1 and 50.';busy.delete('win');return;}w.ex=s.ex||(myGym()[0]||EXERCISES[0]).id;w.kg=kg;w.reps=rp;}
      else {const ti=(s.title||'').trim().slice(0,80);if(!ti){err.textContent='Say what you did.';busy.delete('win');return;}w.title=ti;}
      // Post first: if it fails the form and text are kept (Retry), and nothing is saved twice.
      const aud=P2.chosenAud(s), posting=s.post!==false;
      let evd=null;
      if(posting){evd=P2.asStory(P2.winEvent(w,{nums:s.showNums!==false,aud,photo:hasPhoto?s.photo:null}),!!s.story);const run=startPosting(s,'win-'+w.id,evd);run.ach=true;const r=await P2.publishEvent('win-'+w.id,evd,{dcity:P2.postCity(s).on?P2.postCity(s).name:'',run}).catch(()=>({ok:false}));if(!r.ok||!POST.settle(run)){postFailed(s,r);if(!run.cancelled)busy.delete('win');return;}stopPosting(s);}
      S.wins=(S.wins||[]).filter(x=>x.id!==w.id).concat([w]);saveUser({wins:fb.arrAdd(w)});
      if(w.sec&&['run','swim','cycle','walk'].includes(t)){const mn=Math.max(1,Math.round(w.sec/60));addAct(today(),{run:'Run',swim:'Swim',cycle:'Cycle',walk:'Walk'}[t],mn,'win-'+w.id);countArea(mn);}
      confetti();busy.delete('win');
      if(posting){if(view.sheet===s){view.sheet=null;renderLayer();}P2.afterPost('win-'+w.id,aud,true,evd,!!(evd&&evd.kind==='story'));landOn(POST.landing({aud}));}
      else{view.sheet={type:'winshare',id:w.id,posted:false};renderLayer();render();}
    } else {
      // photo-only story (optional caption)
      // "Save without posting" on a photo keeps it on your profile with the audience Only me.
      const id=s.wid||(s.wid='p'+Date.now()), saveOnly=s.post===false, aud=saveOnly?'me':P2.chosenAud(s);
      if(saveOnly&&!online){err.textContent=(hasPhoto?'A photo':'A post')+' needs internet to be saved. Add an achievement to save it on this phone.';busy.delete('win');return;}
      const evd=P2.asStory(hasPhoto?P2.photoEvent(note,s.photo,aud):P2.textEvent(note,aud),!!s.story&&!saveOnly&&hasPhoto), run=startPosting(s,'win-'+id,evd);
      const r=await P2.publishEvent('win-'+id,evd,{dcity:P2.postCity(s).on?P2.postCity(s).name:'',run}).catch(()=>({ok:false}));if(!r.ok||!POST.settle(run)){postFailed(s,r);if(!run.cancelled)busy.delete('win');return;}
      stopPosting(s);busy.delete('win');if(view.sheet===s){view.sheet=null;renderLayer();}
      if(saveOnly){render();toast('Saved to your profile. Only you can see it.');setTimeout(()=>{loadMyEvents(true);},600);landOn('me');} else {P2.afterPost('win-'+id,aud,false,evd,!!(evd&&evd.kind==='story'));landOn(POST.landing({aud}));}
    }});}
  // Auto-insert the colon as you type the time: 2730 -> 27:30, 13045 -> 1:30:45.
  const wtm=$('#wtime'); if(wtm&&!wtm._kb){wtm._kb=1;wtm.addEventListener('input',()=>{let d=wtm.value.replace(/\D/g,'').slice(0,6);let out=d;if(d.length>4)out=d.slice(0,d.length-4)+':'+d.slice(-4,-2)+':'+d.slice(-2);else if(d.length>2)out=d.slice(0,d.length-2)+':'+d.slice(-2);wtm.value=out;});}
  const pf=$('#pform'); if(pf&&!pf._kb){pf._kb=1;pf.addEventListener('submit',e=>{e.preventDefault();
    const dob=$('#pdob').value; const p={name:$('#pn').value.trim().slice(0,40),dob:dob,age:dob&&validDay(dob)?ageOn(dob):NaN,sex:$('#ps').value,height:num($('#ph').value),weight:num($('#pw').value),activity:parseInt($('#pact').value,10),goal:$('#pg').value,targetWeight:num($('#ptw').value)||null,pace:(S.profile&&S.profile.goal===$('#pg').value&&S.profile.pace)||null};
    // v6.1.0 (BUG-050, 051): saving a bio or a name is not a weigh-in, and a goal reached since is not an error.
    const was=S.profile, wSame=!!was&&p.weight===num($('#pw').defaultValue), gSame=wSame&&was.goal===p.goal&&(was.targetWeight||null)===p.targetWeight&&was.height===p.height;
    const err=!p.name?'Enter your first name.':!dob||!validDay(dob)?'Enter your date of birth.':!(p.age>=18)?'KinnFit is for people aged 18 and over.':!(p.age<=100)?'Check your date of birth.':!(p.height>=120&&p.height<=230)?'Enter your height, between 120 and 230 cm (4 ft 0 in to 7 ft 6 in). For example 5 ft 9 in or 175 cm.':!(p.weight>=30&&p.weight<=300)?'Enter your weight in kilograms, for example 72.4.':(p.targetWeight&&!(p.targetWeight>=30&&p.targetWeight<=300))?'Enter a target weight in kilograms, or leave it empty.':(!gSame&&p.goal==='lose'&&bmiOf(p.weight,p.height)<18.5)?'Your weight is already at the low end of healthy for your height, so Lose fat isn’t available. Choose Stay where I am or Build muscle.':(!gSame&&p.targetWeight&&p.goal==='lose'&&p.targetWeight<minHealthyKg(p.height))?'That target would be underweight for your height. The lowest healthy target is '+minHealthyKg(p.height)+' kg.':(!gSame&&p.targetWeight&&p.goal==='lose'&&p.targetWeight>=p.weight)?'To lose fat, your target should be below your current weight.':badName(p.name)?(nameHint(p.name)||'Please use your own first name.'):(!gSame&&p.targetWeight&&p.goal==='gain'&&p.targetWeight<=p.weight)?'To build muscle, your target should be above your current weight.':'';
    const lk=$('#plink')?cleanLink($('#plink').value):'';
    if(!err&&lk===null){$('#perr').textContent='Enter a web link that starts with https://, for example https://yoursite.com.';$('#plink').focus();return;}
    if(err){$('#perr').textContent=err;return;}
    const bio=$('#pbio')?cleanBio($('#pbio').value):'';
    if(!err&&bio&&badBio(bio)){$('#perr').textContent='Your bio can’t sound like KinnFit or its team.';return;}
    if($('#pbio')){S.bio=bio;S.link=lk;saveUser({bio:S.bio,link:S.link});}
    const first=!S.profile; S.profile=p; if(first){S.challenge=S.challenge||{start:today(),v:2};postEvent('joined','joined','joined '+APP+' 👋');} if(!wSame) S.weights[today()]=r1(p.weight); view.sheet=null; saveUser({profile:p,challenge:S.challenge||null}); if(!wSame) dayWrite(today(),{weight:r1(p.weight)}); ls.del('kinn-dob-'+U.uid); lastPub=''; publish(); renderLayer(); render(); const ask=first&&pushOK()&&!pushNeedsInstall()&&!pushOn()&&Notification.permission==='default'; if(ask) setTimeout(()=>{if(!view.sheet){view.sheet={type:'pushask'};renderLayer();}},500); else toast(first?'You’re all set. Log your first meal or workout.':'Profile saved.');});}
  const bgf=$('#bgform'); if(bgf&&!bgf._kb){bgf._kb=1;bgf.addEventListener('submit',e=>{e.preventDefault();saveBgoal();});}
  const fbf=$('#fbform'); if(fbf&&!fbf._kb){fbf._kb=1;fbf.addEventListener('submit',async e=>{e.preventDefault();const t=$('#fbtext').value.trim();if(!t)return;
    const fk='kinn-fb-'+today(),fn=+(ls.get(fk)||0);if(fn>=5){toast('Thanks! You’ve sent 5 today. Send more tomorrow.');return;}
    const b=fbf.querySelector('button');if(b.disabled)return;b.disabled=true;ls.set(fk,String(fn+1));
    try{await fb.add('feedback',{by:U.uid,email:$('#fbcontact').checked?U.email:'',type:view.sheet.kind||'Something else',text:t.slice(0,2000),version:VERSION,screen:view.tab,online:navigator.onLine,ua:navigator.userAgent.slice(0,200),at:fb.now()});
      bumpC('feedback');view.sheet=null;renderLayer();toast('Thanks! Your feedback reached the KinnFit team.');}
    catch(err){b.disabled=false;toast('Couldn’t send. Check your connection and try again.');}});}
}

// ---------------- clicks ----------------
async function onActClick(e){
  const b=e.target.closest('[data-act]'); if(!b) return;
  const a=b.dataset.act;
  if(a==='k4'){ if(b.tagName==='A'||b.dataset.k4==='legal') e.preventDefault(); return P1.click(b.dataset.k4,b,e); }
  if(a==='k2'){ return P2.click(b.dataset.k2,b,e); }
  if(a==='kc'){ if(b.closest('.kf-create')&&view.sheet){ view.sheet=null; renderLayer(); } return P4.click(b.dataset.kc,b,e); } // v5.0.1: Event and Community in Create close the sheet first // v4.0.0-alpha.5: Crew and Chats
  if(a==='v6'){ return V6.dispatch(b,e); } // v6: ui6 modules
  if(a==='k3'){ return P3.click(b.dataset.k3,b,e); } // v4.0.0-alpha.4: logging screens (food, workouts, runs) live in ui4/p3*.js
  if(a==='postcancel'||(a==='closesheet'&&view.sheet&&view.sheet.posting)){ if(a==='closesheet'&&b.classList.contains('sheet-back')&&e.target!==b) return; askCancelPost(); return; }
  if(a==='closesheet'){ if(b.classList.contains('sheet-back')&&e.target!==b) return; await closeTopLayer('x'); return; }
  if(a==='authmode'){view.authMode=b.dataset.mode;view.tooMany=false;view.loggedOut=false;view.authMsg='';view.authOk=false;render();return;}
  if(a==='verified'){b.disabled=true;await checkVerified(false);return;}
  if(a==='resend'){try{await fb.resendVerify();view.authMsg='Sent again. It can take a minute to arrive. Check Spam too.';view.authOk=true;}catch(err){view.authMsg=authError(err);view.authOk=false;}render();return;}
  if(a==='signout'){await safeSignOut();return;}
  if(a==='suspexport'){try{social.chats=await fb.list('chats',{where:[['members','array-contains',U.uid]]});}catch(e){} await exportData();return;} // v4.0.0-alpha.8
  if(a==='suspdelete'){view.suspDel=true;view.fd=null;render();return;}
  if(a==='suspdelcancel'){view.suspDel=false;view.fd=null;render();return;}
  if(a==='reload'){if(liveFlow()){toast('Finish your run, workout or message first, then reload.');return;}location.reload();return;}
  if(a==='tab'){if(b.closest('.kf-create')){view.sheet=null;renderLayer();}const v6from=K.activeTabId(view); if(b.dataset.tab==='chats'&&view.tab==='chats'&&P4.crewOpen()){P4.closeCrew();render();window.scrollTo(0,0);return;} /* v5.4: the Chats tab goes back to your chats */ if(NAV.tabTap(b,view,v6from,pageOpen())) return; /* v6 nav: the active tab scrolls to top */ if(b.dataset.tab==='alerts'&&view.tab!=='alerts') view.alertsFrom=view.tab; view.tab=b.dataset.tab;view.confirm=null;view.clubDistOpen=false;normTab();onTabEnter();render();NAV.restoreScroll(v6from,K.activeTabId(view)); /* v6 nav: each tab keeps its scroll (was scrollTo 0,0) */announce(({home:'Home',people:view.clubSeg==='crew'?'Crew':'Clubs',chats:'Chats',alerts:'Notifications',me:'You',track:'You'})[view.tab]||'');return;}
  if(a==='proftab'){view.profTab=b.dataset.v==='clubs'?'clubs':'posts';if(view.profTab==='clubs')P8.loadMine();render();return;}
  if(a==='youseg'){const v=b.dataset.seg;view.confirm=null;if(v==='profile'){view.tab='me';}else{view.trackSeg=v;view.tab='track';}onTabEnter();render();window.scrollTo(0,0);return;}
  if(a==='skip'){const m=$('#app');if(m){m.focus();m.scrollIntoView();}return;}
  if(a==='updatelater'){view.updateLater=true;render();return;}
  if(a==='updatereload'){applyUpdate();return;}
  if(a==='quick'){view.sheet={type:'quick'};renderLayer();return;}
  if(a==='rmact'){const a2=S.acts.find(x=>x.date===today()&&(x.id||'')===b.dataset.id&&x.kind===b.dataset.kind&&String(x.min)===b.dataset.min);if(!a2)return;rmAct(a2);render();toastAction('Removed '+a2.kind.toLowerCase()+' · '+a2.min+' min.','Undo',()=>{addAct(a2.date,a2.kind,a2.min,a2.id);render();});return;}
  if(a==='nonudge'){S.noNudge=S.noNudge!==true;saveUser({noNudge:S.noNudge});lastPub='';publish();render();toast(S.noNudge?'Friends won’t see nudge buttons for you.':'Friends can nudge you again.');return;}
  if(a==='unblock'){const id=b.dataset.uid;S.blocked=(S.blocked||[]).filter(x=>x!==id);saveUser({blocked:fb.arrDel(id)});renderLayer();render();toast('Unblocked.');return;}
  if(a==='homearea'){const v=b.dataset.v||null;S.homeArea=v;saveUser({homeArea:v});view.sheet=null;renderLayer();loadAreas(true);render();toast(v?'Your workouts now count for '+v+'.':'Your workouts no longer count for an area.');return;}
  if(a==='starterend'){if(S.challenge){S.challenge.endSeen=true;S.challenge.hidden=true;saveUser({challenge:S.challenge});}render();return;}
  if(a==='sheet'&&b.dataset.sheet==='blocked'){P4.openBlocked();return;}
  if(a==='sheet'&&b.dataset.sheet==='newchat'){P4.openNewMessage();return;}
  if(a==='sheet'&&b.dataset.sheet==='newgroup'){P4.openNewGroup();return;}
  if(a==='sheet'&&b.dataset.sheet==='birthdays'){P4.openBirthdays();return;}
  if(a==='sheet'&&b.dataset.sheet==='onboardagain'){P1.startSetup();render();return;}
  if(a==='sheet'&&b.dataset.sheet==='achieve'){openStoryCompose();return;}
  if(a==='sheet'){const t=b.dataset.sheet;view.confirm=null;view.sheet=t==='settings'?{type:'settings4',sec:'home',st:{},stack:[]}:t==='activity'?{type:'activity',kind:'Walk',min:30}:t==='profile'?{type:'profile',draft:Object.assign({},S.profile)}:t==='feedback'?{type:'feedback',kind:'Idea'}:{type:t};renderLayer();return;}
  if(a==='fbtype'){const txt=$('#fbtext')?$('#fbtext').value:'';view.sheet.kind=b.dataset.v;renderLayer();$('#fbtext').value=txt;return;}
  if(a==='akind'){view.sheet.kind=b.dataset.kind;renderLayer();return;}
  if(a==='amin'){view.sheet.min=Math.max(5,Math.min(240,view.sheet.min+parseInt(b.dataset.d,10)));renderLayer();return;}
  if(a==='addact'){const sh=view.sheet;if(!sh||sh.type!=='activity')return;const m=sh.min,k=sh.kind;view.sheet=null;addAct(today(),k,m);postDayActs();countArea(m);renderLayer();render();toast(k+' added: '+m+' minutes.');return;}
  if(a==='theme'){S.theme=b.dataset.themeV;ls.set('kinn-theme',S.theme);saveUser({theme:S.theme});render();return;}
  if(a==='export'){once('export',exportData);return;}
  if(a==='import'){importOld();return;}
  // kin
  if(a==='startrun'){P3.openRun();return;}
  if(a==='cbkdismiss'){ls.set('kinn-cbk-'+today(),'1');render();return;}
  if(a==='opentimer'){openTimer();return;}
  if(a==='openchallenges'){view.sheet={type:'challenges'};renderLayer();return;}
  if(a==='tmrmode'){if(tmr){tmr.mode=b.dataset.m;tmr.running=false;tmr.acc=0;stopTmrIv();renderLayer();}return;}
  if(a==='tmrset'){if(tmr){tmr.target=+b.dataset.s;renderLayer();}return;}
  if(a==='tmrtoggle'){if(tmr){if(tmr.running){tmr.acc=tmrElapsed();tmr.running=false;stopTmrIv();}else{if(tmr.mode==='down'&&tmrRemain()<=0)tmr.acc=0;tmr.startedAt=Date.now();tmr.running=true;startTmrIv();}renderLayer();}return;}
  if(a==='tmrreset'){if(tmr){tmr.running=false;tmr.acc=0;stopTmrIv();renderLayer();}return;}
  if(a==='notifopen'){const n=(social.notifs||[]).find(x=>x.id===b.dataset.id);if(!n)return;if(P6.openNotice(n)){render();return;}
    if(n.kind==='reaction'&&n.ref){loadMyEvents(true);view.sheet={type:'reactors',uid:U.uid,id:n.ref};renderLayer();}
    else if(n.kind==='comment'&&n.ref){const rs=String(n.ref).split('/'),rid=rs.length===2?rs[1]:n.ref; /* D-35: a reply notice carries '<owner>/<post>' */ const own=(social.myEv||{})[rid]||(social.feed||[]).find(x=>x.uid===U.uid&&x.id===rid);const ouid=rs.length===2?rs[0]:own?U.uid:((social.feed||[]).find(x=>x.id===rid)||{}).uid||U.uid;view.sheet={type:'k2post',uid:ouid,id:rid};renderLayer();loadComments(ouid,rid);}
    else if(n.kind==='plan'){const cid=n.ref&&n.ref.startsWith('chat:')?n.ref.slice(5):null;if(cid&&social.chats.find(c=>c.id===cid))openChat(cid);else{view.tab='chats';render();}}
    else if(n.kind==='partnered'){view.tab='couple';onTabEnter();render();}
    else if(n.kind==='partner'){if(social.partnerReq){window.scrollTo(0,0);const el=document.querySelector('.couplecard');if(el){el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600);}}else toast('That request was already answered.');}
    else if(n.kind==='hudinvite'){const hid=n.ref&&n.ref.indexOf('hud:')===0?n.ref.slice(4):null;if(hid)openHudById(hid);else toast('That club isn’t available anymore.');}
    else {P4.openFriend(n.from);}return;}
  if(a==='shout'){if(S.blocked.includes(b.dataset.uid)){toast('You’ve blocked this person.');return;}view.sheet={type:'shout',uid:b.dataset.uid,text:''};renderLayer();return;}
  if(a==='winsaveonly'){readWinForm();if(view.sheet&&view.sheet.type==='achieve'){view.sheet.post=false;const f=$('#winform');if(f&&f.requestSubmit)f.requestSubmit();}return;}
  if(a==='reactors'){if(b.dataset.clearrx||b.dataset.uid===U.uid){ls.set('kinn-rx-'+U.uid,JSON.stringify(rxKeys().slice(-500)));}view.sheet={type:'reactors',uid:b.dataset.uid,id:b.dataset.id};renderLayer();render();return;}
  if(a==='wintype'){readWinForm();view.sheet.wtype=b.dataset.v;view.sheet.showAch=true;renderLayer();return;}
  if(a==='edtext'){const n=$('#wnote');if(n){n.focus();}return;}
  if(a==='winachon'){readWinForm();view.sheet.showAch=true;if(!view.sheet.wtype)view.sheet.wtype='run';renderLayer();return;}
  if(a==='winachoff'){readWinForm();view.sheet.showAch=false;view.sheet.wtype='';renderLayer();return;}
  if(a==='storyretake'){readWinForm();const st=!!(view.sheet&&view.sheet.story);view.sheet=null;renderLayer();openPostCam(st?'story':'post');return;}
  if(a==='winphoto'||a==='winphotocam'){readWinForm();pickImage(f=>{shrinkImage(f,{hq:true,full:true,ratio:view.sheet&&view.sheet.story?STORY_RATIO:POST_RATIO}).then(d=>{if(view.sheet&&view.sheet.type==='achieve'){view.sheet.photo=d;renderLayer();}}).catch(er=>toast(er.message||'Could not add that photo.'));},{camera:a==='winphotocam'});return;}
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
  if(a==='privacy'){S.private=S.private!==true;saveUser({private:S.private});lastPub='';publish();if(S.private)P2.unpublishAllDiscover().then(ok=>{if(!ok)toast('Some of your Discover posts are still up. KinnFit removes them next time you’re online.');});renderLayer();render();toast(S.private?'Private — only your crew can see your achievements and posts.':'Public — anyone on KinnFit can see your achievements and posts.');return;}
  if(a==='setopen'){if(view.sheet&&view.sheet.type==='settings'){view.sheet.sec=b.dataset.sec;renderLayer();}return;}
  if(a==='setback'){if(view.sheet&&view.sheet.type==='settings'){view.sheet={type:'settings4',sec:'home',st:{},stack:[]};renderLayer();}return;}
  if(a==='shareuser'){const handle='@'+(S.username||''),url=(window.KNative?window.KNative.origin():location.origin)+location.pathname,text='Add me on KinnFit: '+handle;try{if(navigator.share){await navigator.share({text:text+' '+url});}else{await navigator.clipboard.writeText(text+' '+url);toast('Copied. Paste it in a message.');}}catch(e){if(!(e&&e.name==='AbortError'))toast('Your username is '+handle+'. Share it with a friend.');}return;}
  if(a==='pace'){S.profile.pace=b.dataset.v;saveUser({profile:{pace:S.profile.pace}});render();const T=targets();toast('Plan updated: '+fmt(T.kLo)+'–'+fmt(T.kHi)+' kcal a day.');return;}
  if(a==='undo'){const f=undoFn;undoFn=null;toast('');if(f)f();return;}
  if(a==='calprev'){view.calOff=(view.calOff||0)-1;render();return;}
  if(a==='calnext'){view.calOff=Math.min(0,(view.calOff||0)+1);render();return;}
  if(a==='water'){const k=today(),d=parseInt(b.dataset.d,10);S.water=S.water||{};const cur=S.water[k]||0;if((d<0&&cur<=0)||(d>0&&cur>=20))return;S.water[k]=cur+d;dayWrite(k,{water:fb.inc(d)});render();if(S.water[k]===8&&b.dataset.d==='1'){toast('💧 8 glasses. Nicely done.');}return;}
  if(a==='sleep'){const k=today();S.sleep=S.sleep||{};const cur=S.sleep[k];const d=parseFloat(b.dataset.d);S.sleep[k]=cur==null?(d>0?7:6.5):Math.max(0,Math.min(14,cur+d));dayWrite(k,{sleep:S.sleep[k]});render();return;}
  if(a==='avphoto'){ pickImage(f=>openCropper(f)); return; }
  if(a==='avcropsave'){ const data=cropResult(); if(!data){ toast('That image is too large even after shrinking. Try another one.'); return; } const was=S.photo; S.photo=data; const ok=await saveUser({photo:data}); if(!ok){ S.photo=was; render(); toast('Couldn’t save your photo. Check your connection and try again.'); return; } lastPub=''; publish(); cropImg=null; cropSt=null; view.sheet=null; renderLayer(); render(); toast('Photo updated.'); return; }
  if(a==='avphotodel'){ S.photo=null; saveUser({photo:fb.delField()}); lastPub=''; publish(); renderLayer(); render(); return; }
  if(a==='avpick'){const s=view.sheet;s.cur=Object.assign({},s.cur);if(b.dataset.e)s.cur.e=b.dataset.e;if(b.dataset.c)s.cur.c=b.dataset.c;renderLayer();return;}
  if(a==='avsave'){S.avatar=view.sheet.cur;saveUser({avatar:S.avatar});lastPub='';publish();view.sheet=null;renderLayer();render();toast('Avatar saved.');return;}
  if(a==='avclear'){S.avatar=null;saveUser({avatar:null});lastPub='';publish();view.sheet=null;renderLayer();render();return;}
  if(a==='installnow'){if(installEvt){installEvt.prompt();try{await installEvt.userChoice;}catch(err){}installEvt=null;}view.sheet=null;renderLayer();render();return;}
  if(a==='push'){ if(pushOn()) await disablePush(); else await enablePush(); return; }
  if(a==='pushyes'){view.sheet=null;renderLayer();await enablePush();return;}
  if(a==='pushdismiss'){ls.set('kinn-push-dismiss','1');render();toast('Got it. You can turn notifications on in Profile → Settings.');return;}
  if(a==='remn'){S.remN=+b.dataset.n===1?1:2;saveUser({remN:S.remN});render();pushStatus(true);return;}
  if(a==='pushkind'){const k=b.dataset.k,off=new Set(S.pushOff||[]);off.has(k)?off.delete(k):off.add(k);S.pushOff=[...off];saveUser({pushOff:S.pushOff});render();
    pushSubscribe().catch(()=>toast('Couldn’t save that. Check your connection and try again.'));return;}
  if(a==='installdismiss'){ls.set('kinn-install-dismiss','1');render();toast('Got it. You can find this in Profile → Settings.');return;}
  if(a==='sharefeed'){S.shareFeed=S.shareFeed===false;saveUser({shareFeed:S.shareFeed});render();toast(S.shareFeed?'Friends will see your workouts in their feed.':'Your workouts are hidden from the feed.');return;}
  if(a==='starter'){const go=b.dataset.go;
    if(go==='activity'){view.sheet={type:'activity',kind:'Walk',min:30};renderLayer();return;}
    if(go==='achieve'){view.sheet={type:'achieve',wtype:'run'};renderLayer();return;}
    if(go==='feedback'){view.sheet={type:'feedback',kind:'Idea'};renderLayer();return;}
    if(go==='nearby'){view.tab='clubs';normTab();onTabEnter();render();window.scrollTo(0,0);return;}
    view.tab=go;normTab();onTabEnter();render();window.scrollTo(0,0);
    // "Log water or sleep" lands on Today: bring the water card into view so the tap visibly does something.
    if(go==='today'){const w=document.querySelector('[aria-label="Water and sleep"]');if(w){w.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});w.classList.add('flash');setTimeout(()=>w.classList.remove('flash'),1200);}}
    return;}
  if(a==='stseg'){view.stSeg=b.dataset.seg;render();return;}
  if(a==='bgtype'){view.sheet.gtype=b.dataset.v;renderLayer();return;}
  if(a==='bgdone'){if(S.bgoal){S.bgoal.done=true;saveUser({bgoal:S.bgoal});renderLayer();render();toast('🎉 Goal reached. Proud of you!');confetti();}return;}
  if(a==='sharebday'){S.shareBday=S.shareBday!==true;saveUser({shareBday:S.shareBday});lastPub='';publish();render();toast(S.shareBday?'Friends will see your birthday (day and month).':'Your birthday is hidden from friends.');return;}
  if(a==='bdaywish'){const id=b.dataset.uid,nm=String((social.pubs[id]||{}).name||'').split(' ')[0];view.sheet={type:'shout',uid:id,text:'🎂 Happy birthday'+(nm?', '+nm:'')+'! Have an amazing year',bday:true};renderLayer();return;}
  if(a==='sharerecap'){shareRecap();return;}
  if(a==='adminrefresh'){social.admin=null;loadAdmin();return;}
  if(a==='adminstatsmore'){moreAdminStats();return;} // D-38
  if(a==='admpurge'){try{const cut=new Date(Date.now()-365*864e5);const old=await fb.list('reports',{where:[['at','<',cut]],limit:200});
    // QA swarm D-07: only closed reports (actioned or dismissed) go; open, in-review and child-safety reports are kept. Ask first, with the count.
    const del=old.filter(r=>(r.status==='actioned'||r.status==='dismissed')&&!SF.isChildSafety(r.reason));
    if(!del.length){toast(old.length?'No closed reports older than 12 months. Open and child-safety reports are kept.':'No reports older than 12 months.');return;}
    const ok=await confirmDialog({title:'Delete old reports?',body:'Delete '+del.length+' reports older than 12 months? This cannot be undone. Open and child-safety reports are kept.',confirmLabel:'Delete '+del.length,cancelLabel:'Keep them',danger:true});
    if(!ok)return;
    let n=0,bad=0;for(const r of del){try{await fb.del('reports/'+r.id);n++;}catch(e){bad++;}}
    toast('Deleted '+n+' old '+(n===1?'report':'reports')+'.'+(bad?' '+bad+' couldn’t be deleted.':''));social.admin=null;loadAdmin();}catch(err){toast('Couldn’t delete old reports ('+((err&&err.code)||'error')+').');}return;}
  if(a==='accept'){const u=b.dataset.uid;once('acc'+u,()=>acceptReq(u));return;}
  if(a==='decline'){try{await fb.del(`requests/${b.dataset.uid}_${U.uid}`);toast('Request declined.');}catch(err){}return;}
  if(a==='friend'){P4.openFriend(b.dataset.uid);return;}
  // TS-01: report comments, posts/stories and friend profiles too.
}
// v4.3.1: a tap whose work is still running after a moment shows it is busy (ui4/core/tap.js).
TAP.initTap(document,window); LAP.install();
// v4.5.0 (owner): the app stays upright even with auto-rotate on. Installed apps on Android can be locked; elsewhere the
// lock is refused and style.css shows a "turn your phone upright" card when the phone is sideways.
try{if(isStandalone()&&screen.orientation&&screen.orientation.lock)screen.orientation.lock('portrait').catch(()=>{});}catch(e){}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act]'); const p=onActClick(e); if(b) TAP.trackBusy(b,p);});

// ---------------- start ----------------
window.addEventListener('online',()=>{online=true;try{P3.onNet();}catch(e){}if(view.screen==='offline'){loadAll();return;}if(view.screen==='app')P2.wakeFeed();render();});
// v3.2.4: if the app stays open past midnight (or comes back from the background on a new day), move the screen to the new day.
let shownDay=today();
function checkNewDay(){if(today()===shownDay)return;shownDay=today();if(view.screen==='app'&&U){render();onTabEnter();}}
setInterval(checkNewDay,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkNewDay();pushStatusSoon(3000);if(view.screen==='app')P2.wakeFeed();}}); // v4.5.2: coming back to the app freshens the feed
window.addEventListener('focus',checkNewDay);
document.addEventListener('input',e=>{P1.input(e);P2.input(e);});
document.addEventListener('change',e=>P1.input(e));
try{watchKeyboard(window);}catch(e){} // v4.2.5: text boxes sit on the iPhone keyboard
try{wireHeight(document,localStorage);}catch(e){} // v4.2.7: height in feet and inches
document.addEventListener('submit',e=>{const k=e.target.closest&&e.target.closest('[data-k4form]');if(k)P1.submit(k.dataset.k4form,k,e);});
document.addEventListener('submit',e=>{const k=e.target.closest&&e.target.closest('[data-k2form]');if(k)P2.submit(k.dataset.k2form,k,e);});
// v4.2 (owner decision, 4 Dec 2026, ADR 0003): pinch zoom is off on every page. iPhone Safari ignores user-scalable=no, so the
// page-level pinch is cancelled here too. The map, photo crop and other canvases still get their own two-finger gestures.
const ZOOM_OK='.maplibregl-map,canvas,#cropcv,[data-pinch]';
['gesturestart','gesturechange'].forEach(t=>document.addEventListener(t,e=>{if(!(e.target.closest&&e.target.closest(ZOOM_OK)))e.preventDefault();},{passive:false}));
// The reaction picker (one emoji button) closes when you tap anywhere else or press Esc.
document.addEventListener('click',e=>{document.querySelectorAll('.k-reactpick[open]').forEach(d=>{if(!d.contains(e.target)||e.target.closest('.k-react'))d.open=false;});});
try{wirePinch(document);}catch(e){} // v6.4.2: pinch to zoom on post and story photos only
brokenPhotos(document); guardPhotos(document); // v4.2.9: no save menu, right-click save or dragging on photos
// D-24: Tab wraps inside the open sheet, or the story viewer, instead of walking out to the page behind.
document.addEventListener('keydown',e=>{if(e.key!=='Tab'||e.defaultPrevented)return;const r=document.querySelector('#layer .sheet')||document.querySelector('.k-sv');if(!r)return;const items=[...r.querySelectorAll(FOCUSABLE)].filter(x=>!x.closest('[inert],[hidden]'));const n=tabWrap(items,document.activeElement,e.shiftKey);if(n){e.preventDefault();try{n.focus();}catch(er){}}});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const d=document.querySelector('.k-reactpick[open]');if(d){d.open=false;const s=d.querySelector('summary');if(s)s.focus();e.stopPropagation();}},true);
document.addEventListener('touchmove',e=>{if(e.touches.length>1&&!(e.target.closest&&e.target.closest(ZOOM_OK)))e.preventDefault();},{passive:false});
{let sx=null;document.addEventListener('touchstart',e=>{sx=e.target.closest('#welcome')?e.touches[0].clientX:null;},{passive:true});
 document.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)<50)return;const i=view.welcome||0;view.welcome=dx<0?Math.min(2,i+1):Math.max(0,i-1);render();},{passive:true});}
window.addEventListener('offline',()=>{online=false;try{P3.onNet();}catch(e){}render();});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&view.hmenu){view.hmenu=false;renderLayer();return;}if(e.key==='Escape'&&view.fmenu){view.fmenu=false;renderLayer();const mb=document.querySelector('.morebtn');if(mb)mb.focus();return;}if(e.key==='Escape'&&view.sheet&&view.sheet.posting){askCancelPost();return;}if(e.key==='Escape'){if(view.sheet&&view.sheet.type==='settings4'){P1.click('back',document.body,e);return;}if(view.sheet||view.confirm)closeTopLayer();}}); // D-18
// ---------------- phone notifications (web push through the kinnfit-push worker) ----------------
// The worker checks each item in the database with the sender's own login, then pings the other person's phone.
const PUSH_URL=String(CFG.pushUrl||'').replace(/\/$/,''), PUSH_KEY=CFG.pushKey||'';
const PUSH_KINDS=[['msg','Messages'],['cmt','Comments and replies'],['req','Friend requests'],['hud','Clubs'],['rem','Health reminders']];
let pushBusy=false;
const pushReady=()=>!!(PUSH_URL&&PUSH_KEY&&(!fb.isMock||CFG.pushTest));
const pushOK=()=>pushReady()&&!NATIVE()&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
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
  const res=await pushCall('/sub',{sub:sub.toJSON(),off:S.pushOff||[],alerts:P6.pushPayload()}); // v4.0.0-alpha.7: mutes, quiet hours and pause (docs/worker-alerts-patch.md); an older Worker ignores the extra field
  ls.set('kinn-push',U.uid); ls.set('kinn-push-sync',today());
  if(res&&res.full) setTimeout(()=>toast('Notifications work on 5 phones or browsers. The one you added first is now off.'),2500); // v6.1.0 (BUG-069)
  pushStatus(true);
}
async function enablePush(){
  if(NATIVE()){toast('Notifications aren’t ready in the app yet. You’ll still see everything when you open KinnFit.');return;} // store apps: native push (FCM) is planned, docs/STORE-LAUNCH.md
  if(pushNeedsInstall()){view.sheet={type:'install'};renderLayer();toast('On iPhone, add KinnFit to your home screen first. Then open it from the icon and turn notifications on.');return;}
  if(!pushOK()){toast('This browser can’t show notifications. Try Chrome on Android, or Safari on iPhone after adding KinnFit to your home screen.');return;}
  if(pushBusy) return; pushBusy=true; render();
  try{
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){toast(perm==='denied'?'Notifications are blocked for KinnFit. Allow them in your phone or browser settings, then try again.':'Notifications are still off.');return;}
    await pushSubscribe(); ls.set('kinn-push-dismiss','1');
    toast('🔔 Notifications are on. Pings for friends, plus up to 2 gentle reminders a day.');
  }catch(e){console.warn(e);toast(e&&e.message==='push 429'?'Notifications are busy. Try again tomorrow.':'Couldn’t turn on notifications. Check your connection and try again.');} // D-09: the Worker allows 3 new phones a day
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
  if(!pushReady()||!pushOn()||!U||!S.profile||!S.olderDone||deleting) return; // D-30: the streak needs the older days first
  try{
    const k=today(), meals=[...new Set((S.food[k]||[]).map(f=>f.slot).filter(Boolean))], off=S.pushOff||[];
    const wd=lastWorkoutDay();
    const ac=activity(), body={day:k,meals,water:S.water[k]||0,moved:movedOn(k),streak:ac.streak,la:ac.lastActive||'',name:firstName(myName()),p:targets().p,tz:-new Date().getTimezoneOffset(),lim:P6.remLimit(off.includes('rem')||S.away===true),woAt:wd?Date.parse(wd+'T12:00:00'):0,alerts:P6.pushPayload()};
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
// v4.0.0-alpha.7 (F11-03): where this phone stands, for the Alerts settings card.
function pushInfo(){ if(!pushReady()) return {state:'none'}; if(pushNeedsInstall()) return {state:'install'}; if(!pushOK()) return {state:'unsupported'}; if(window.Notification&&Notification.permission==='denied') return {state:'blocked'}; return {state:pushOn()?'on':'off'}; }
// A changed mute, quiet-hours or type setting is sent to the Worker with the subscription again.
function pushRefresh(){ if(pushOn()) pushSubscribe().catch(()=>{}); }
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
  if(k==='chat'&&ok(p[1])){ view.tab='chats';normTab();render();
    // Wait (up to 4 s) for the chat list on a cold start, so the header shows the right name.
    let n=0; const go=()=>{ if(social.chats.find(c=>c.id===p[1])||++n>20) openChat(p[1]); else setTimeout(go,200); }; go(); }
  else if(k==='post'&&ok(p[1])&&ok(p[2])){ view.tab='home';normTab();render();view.sheet={type:'k2post',uid:p[1],id:p[2]};renderLayer();loadComments(p[1],p[2]); }
  else if(k==='today'){ view.tab='today';normTab();render();window.scrollTo(0,0); }
  else if(k==='inbox'){ view.tab='alerts';normTab();render();window.scrollTo(0,0); } // v5.1.0
  else if(k==='club'&&ok(p[1])){ P5.openKClub(p[1]); }
  else if(k==='people'){ view.tab='friends';normTab();render();window.scrollTo(0,0); }
  else if(k==='hud'&&ok(p[1])){ openHudById(p[1]); }
}
async function openHudById(id){ P5.openClub(id); } // v4.0.0-alpha.6: the Club page lives in ui4/p5.js
if('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.kinnGo) handleGo(e.data.kinnGo);});
try{const go=new URLSearchParams(location.search).get('go');if(go){pendingGo=go;history.replaceState(null,'',location.pathname);}}catch(e){}
try{const inv=new URLSearchParams(location.search).get('inv');if(inv&&/^[A-Za-z0-9_-]{16,40}$/.test(inv)){ls.set('kinn-inv',inv);history.replaceState(null,'',location.pathname);}}catch(e){}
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
  }catch(e){ if(String((e&&e.code)||'').includes('user-disabled')){stopVerifyWatch();view.suspended=true;view.screen='auth';render();} else if(!auto){ view.authMsg=authError(e); view.authOk=false; render(); } }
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
  dropFsCache(CFG.firebase&&CFG.firebase.projectId);
  fb.init(CFG.firebase, CFG.appCheckKey);
  fb.onPending(onSaving);
  fb.onUser(u=>{
    if(!u){try{P3.reset();}catch(e){} try{P4.reset();}catch(e){} try{P5.reset();}catch(e){} try{P6.reset();}catch(e){}if(ls.get('kinn-was-in')){view.loggedOut=true;wipeLocal();ls.set('kinn-wipe-pending','1');} /* signed out in another tab or by the server: wipe here too */stopVerifyWatch();try{P7.reset();}catch(e){} view.suspended=false;view.suspendedIn=false;view.suspDel=false;U=null;S=emptyState();Object.keys(pubAt).forEach(k=>delete pubAt[k]);social={friends:[],pubs:{},pubsAt:0,reqIn:[],reqOut:[],chats:[],msgs:[],myCode:''};lastPub='';view.screen='auth';view.tab='home';render();return;}
    U=u; view.suspended=false; try{v6Preview(location.search,isAdminUser());}catch(e){} // v6: owner-only feature preview
    if(!u.emailVerified){view.screen='verify';view.authMsg='';render();startVerifyWatch();return;}
    loadAll();
  });
}
// Update flow (F15-07): the new service worker waits; the page offers a Reload banner and applies it on tap.
// It is held back during a live run, an active workout or a message being typed.
function liveFlow(){
  // v4.4.0 (audit client 14): runs and workouts live in ui4/p3r.js and p3w.js now; the old variables here were never set.
  if(P3.liveNow()) return true;
  if(run&&(run.status==='live'||run.status==='paused'||run.status==='pre')) return true;
  if(view.workout) return true;
  const m=document.getElementById('msgin'); return !!(m&&m.value&&m.value.trim());
}
let swReg=null, reloading=false;
function markUpdate(){view.updateReady=true;if(view.screen==='app'&&!view.sheet)render();}
function applyUpdate(){
  if(liveFlow()){toast('Finish your run, workout or message first, then reload.');return;}
  const w=swReg&&swReg.waiting; if(!w){location.reload();return;}
  w.postMessage({type:'SKIP_WAITING'});
}
// ---- P2 (v4.0.0-alpha.3): Home, feed, stories, audience. The controller gets what it needs; it never reads app.js internals. ----
P2.init({activeOn,downsizePhoto,renderSoon,fb,ensurePubs,view,ls,busy,announce,toast,toastAction,render,renderLayer,online:()=>online,getU:()=>U,getS:()=>S,getSocial:()=>social,
  av,myName,timeLabel,hasBadWords,BAD_MSG,maskBad,sendNotif,sendNotifStrict,rememberSent,pushSend,bumpC,bumpStat,busyStart,busyEnd,saveUser,
  loadComments,deleteComment,cmtCache:()=>cmtCache,loadMyEvents,readWinForm,rxKeys,storyWhen,WIN_BG,winSummary,winEmoji,exOf,
  winIcon:t=>`<span class="k-sv-gi">${winIcon(t)}</span>`,targets,dayTotals,weekMinutes,activity,statusOf,friendRows,lastDayOf,
  deleteEvent:path=>delEventWithComments(path),sendDMQuiet,
  openCompose:()=>openStoryCompose(),openStoryCam:()=>openStoryCam(),openPostCam:m=>openPostCam(m),
  shareMyLink:async()=>{const code=social.myCode, t='Add me on KinnFit: @'+(S.username||'')+(code?' '+(window.KNative?window.KNative.origin():location.origin)+'/?add='+code:''); // v5.2.2: never fail silently
    if(navigator.share){ try{ await navigator.share({text:t}); return; }catch(e){ if(e&&e.name==='AbortError') return; } }
    try{ await navigator.clipboard.writeText(t); toast('Copied. Paste it in a message.'); }catch(e){ toast('Your username is @'+(S.username||'')+'. Share it so friends can add you.'); } },
  shareWinEvent:id=>{const w=(S.wins||[]).find(x=>'win-'+x.id===id);if(w)shareWin(w);else toast('You can share a picture of your achievements.');},
  openDiscReport:(path,uid,text)=>{P7.openReport({title:'Report post',chat:'discover',msg:path,about:uid,text:String(text||'').slice(0,200)});},
  openCityReport:(path,uid,text)=>{P7.openReport({title:'Report post',chat:'city',msg:path,about:uid,text:String(text||'').slice(0,200)});},
  openReport:(kind,uid,id,text)=>{P7.openReport({title:'Report post',chat:'post',msg:`public/${uid}/events/${id}`,about:uid,text:(personName(uid)+': '+String(text||'(photo or activity)').slice(0,200))});},
  openCommentReport:(uid,id,cid)=>{const c=(cmtCache[uid+'/'+id]||[]).find(x=>x.id===cid);if(!c)return;P7.openReport({title:'Report comment',chat:'comment',msg:`public/${uid}/events/${id}/comments/${c.id}`,about:c.from,text:String(c.text||'')});},
  openBlock:uid=>{P4.click('block',{dataset:{uid}});},
  headerIcons:()=>headIcons(),offlineBanner:()=>offlineBanner(),extraBanners:()=>homeBanners(),nav:NAV,blr:BLR /* v6 nav */});
// ---- P1 (v4.0.0-alpha.3): hand the controller what it needs ----
try{const nx=ls.get('kinn-auth-next');if(nx){view.authMode=nx;ls.del('kinn-auth-next');}}catch(e){}
P1.init({openBlocked:()=>P4.openBlocked(),setStrangers,fb,CFG,VERSION,TERMS_VERSION,view,ls,announce,toast,render,renderLayer,saveUser,dayWrite,dayEdit,signOut,safeSignOut,deleteAccount,exportData,enablePush,pushOn,pushOK,pushNeedsInstall,pushKinds:PUSH_KINDS,isStandalone,isIOS,
  online:()=>online,getU:()=>U,getS:()=>S,getSocial:()=>social,getInstallEvt:()=>installEvt,installNow,targets,bmiOf,minHealthyKg,myName,badName,isAdminUser,
  changeUsername,claimFirstUsername,setPrivate,setBirthday,setTheme,setAway,waitPending,showBlocker,hideBlocker,checkVerified,forcePublish:()=>{lastPub='';publish();},afterConsent:()=>render(),
  supportEmail:()=>CFG.grievanceEmail||CFG.contactEmail||''});
// ---- P3 (v4.0.0-alpha.4): logging. Food, water, sleep, weight, workouts, runs and activities live in ui4/p3*.js. ----
P4.init({tabHead,clubHead,fb,view,ls,toast,toastAction,announce,render,renderLayer,online:()=>online,getU:()=>U,getS:()=>S,getSocial:()=>social,myName,av,statusOf,friendRows,liveStreak,liveWeekMin,timeLabel,hasBadWords,BAD_MSG,maskBad,badName,sendNotif,sendNotifStrict,pushSend,bumpC,bumpStat,saveUser,sendDMQuiet,rid,planTime,colorFor,chatTitle,memberName,readAt,markReadId,ensurePubs,pickImage,shrinkImage,REPORT_REASONS,refreshAllPlans,acceptReq,removeFriend,requestPartner,openDM,
  P2click:(n,b)=>P2.click(n,b),openClub:id=>openHudById(id),partnerAsk:uid=>P6.openRequest(uid),
  myClubs:()=>P5.myClubs(),clubsForBlock:()=>P5.clubsForBlock(),clubLeave:h=>P5.leaveSilently(h),clubRemoveBlocked:(h,u)=>P5.removeBlocked(h,u),kcDropBlocked:u=>P8.dropBlocked(u),clubLeft:id=>{}});
P5.init({isAdminUser,tabHead,clubHead,fb,view,toast,pickImage,shrinkImage,toastAction,announce,render,online:()=>online,getU:()=>U,getS:()=>S,getSocial:()=>social,myName,planTime,rid,sendNotif,sendNotifStrict,saveUser,pushSend,hasBadWords,badName,maskBad,BAD_MSG,ensurePubs,friendRows,bumpC,makeMap,warmMap,isDark,getPos,
  clubLeftHook:()=>{}});
// ---- P6 (v4.0.0-alpha.7): progress, challenges, couples and alerts live in ui4/p6*.js. ----
P6.init({fb,view,ls,toast,toastAction,announce,render,renderLayer,online:()=>online,getU:()=>U,getS:()=>S,getSocial:()=>social,myName,av,statusOf,friendRows,sendNotif,sendNotifStrict,saveUser,ensurePubs,hasBadWords,maskBad,BAD_MSG,personName,
  dayTotals,activeOn,movedOn,targets,exOf,loadDaysRange,loadPartner,shareApply,clearShare,coupleSummaries,requestPartner,acceptPartner,bdayCard:bdayAlertCard,pushInfo,pushRefresh,
  openClub:id=>openHudById(id),openKClub:id=>P5.openKClub(id),openQuick:q=>P3.click('log',{dataset:{q}},null),retryNotifs:()=>watchNotifs(),moreNotifs:()=>{notifLimit=Math.min(500,notifLimit+100);watchNotifs();}});
// ---- P7 (v4.0.0-alpha.8): safety centre, report status, privacy checkup, owner queue and suspension live in ui4/p7*.js and ui4/safety.js. ----
P7.init({fb,view,ls,toast,toastAction,announce,render,renderLayer,online:()=>online,getU:()=>U,getS:()=>S,getSocial:()=>social,VERSION,pushOn,setPrivate,setBirthday,setNudge,clearArea,suspendedNow,
  supportEmail:()=>CFG.grievanceEmail||CFG.contactEmail||''});
V6.init({fb,view,ls,toast,toastAction,announce,render,renderLayer,online:()=>online,getU:()=>U,getS:()=>S,getSocial:()=>social,myName,av,friendRows,timeLabel,hasBadWords,maskBad,badName,BAD_MSG,sendNotif,pushSend,saveUser,dayWrite,dayEdit,rid,planTime,ensurePubs,pickImage,shrinkImage,bumpC,openDM,openHudById,isAdminUser,makeMap,toastActionHTML}); // v6
P3.init({fb,view,ls,toast,toastAction,announce,render,renderLayer,armBack,online:()=>online,getU:()=>U,getS:()=>S,pending:()=>pendingWrites,
  dayWrite,dayEdit,saveUser,foods:()=>FOODS,foodOf,targets,exercises:()=>EXERCISES.concat(S.customEx||[]),exOf,exHistory,nextFor,setText,EQUIP,EX_GROUPS,DEFAULT_GYM,
  countArea,confetti,activity,hasBadWords,BAD_MSG,chLevel,openCompose:()=>openStoryCompose()});
if('serviceWorker' in navigator && !fb.isMock && !NATIVE()){ // the app shell ships its own files; a service worker would only serve stale copies
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloading||!view.updateReady)return;if(liveFlow())return; /* the Reload banner stays up for after the run */reloading=true;location.reload();}); // another tab tapped Reload: a run or workout here is not cut off
  window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').then(reg=>{
    swReg=reg;
    const watch=w=>w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)markUpdate();});
    if(reg.waiting&&navigator.serviceWorker.controller) markUpdate();
    reg.addEventListener('updatefound',()=>watch(reg.installing));
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{});});
  }).catch(()=>{});});
}
