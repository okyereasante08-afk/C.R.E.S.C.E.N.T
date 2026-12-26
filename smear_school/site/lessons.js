// The teaching text for each lesson. Drafted with Gemini from a brief, then checked against the site and corrected.
// words: [word, meaning, where it is on the screen]. example: p = paragraph, u = bullet, o = inner bullet, n = numbered step.
// todo: the activity, step by step. qs: o = [answer, is it right, why].
const LESSONS = {
 "idea": {
  "goal": "You will be able to explain in your own words how a computer turns a photo into numbers and uses a simple recipe of weights to decide if a blood smear shows sickled cells.",
  "plan": [
   "Everyday recipes and how we make choices (2 minutes)",
   "Examples, labels, and measurements (3 minutes)",
   "The rule, weights, bias, and score (3 minutes)",
   "Worked example with real numbers (2 minutes)",
   "Hands-on practice with the sliders (5 minutes)",
   "Turning a real photo into pixels (3 minutes)",
   "Three big words: AI, machine learning, and deep learning (2 minutes)",
   "Check questions (3 minutes)"
  ],
  "intro": ["Imagine you are buying mangoes at the market. You do not cut every mango open to see if it is ripe. Instead, you look at two clues: how bright the skin is, and how soft it feels. In your head, you give more importance to softness than to colour. If the total feels high enough, you put the mango in your bag.", "Computers can make choices in the same way. In this lesson, you will build a tiny decision-maker for blood photos. You will learn how a computer sees a picture as numbers, and how adjusting a few dials changes its mind."],
  "words": [
   ["Sickled", "A banana or crescent shape, instead of a normal round shape. Healthy red blood cells are round, while sickled cells are bent or stretched.", "On the screen, red circles stand for photos that show sickled cells, and blue squares stand for photos where none are seen."],
   ["Example", "One single item you study to learn a pattern, like one mango at the market.", "Here, it is one practice blood smear. On the screen, each dot in the chart is one example (there are 60 made-up dots for practice)."],
   ["Label", "The correct answer written on a sticker, like “ripe” or “not ripe” on a piece of fruit. It is the true answer for one example.", "On the screen, the colour and shape of each dot show its label: red circle for “sickled” and blue square for “none seen”."],
   ["Feature", "One clue you measure about an item, like a mango’s softness. It is a single number that describes an example.", "On the screen, each dot has two features: how stretched the cells look (left to right) and how crowded they are (bottom to top)."],
   ["Weight", "How much a clue matters to you, like giving softness twice as much say as colour when picking fruit. It is a number that multiplies a feature to make it count more, less, or even in the opposite direction.", "On the screen, the first two sliders (“Weight for cell stretch” and “Weight for crowding”) are the weights."],
   ["Bias", "Your starting mood before looking at any clues, like walking into the market already hoping to buy a mango. It is a starting number added to the total that leans the choice toward “yes” or “no”.", "On the screen, it is the third slider, labelled “Bias, the starting lean”."],
   ["Score", "The final points total in a game after adding up everything. It is the single number left after multiplying each feature by its weight and adding the bias.", "On the screen, the site calculates this number behind the scenes for every dot; any score above 0 means “sickled”."],
   ["Rule", "A step-by-step recipe, like “add two eggs, stir, and bake until brown.” It is the fixed calculation that turns features into a score and then into an answer.", "On the screen, the black line shows the exact border of this rule: everywhere the score is 0."],
   ["Model", "A full decision-making machine made from a rule plus a specific set of weights and a bias. When you change the slider numbers, you get a new model.", "On the screen, the whole “Be the model” panel, the dots, the sliders, and the moving black line, shows your model in action."],
   ["Training", "Practising at a sport and adjusting your swing until you hit the ball more often. It is the process of finding the best weights and bias so the model gets the most examples right.", "On the screen, you are doing the training by hand when you drag the sliders to beat 17 out of 60."],
   ["Pixel", "One tiny square tile in a mosaic picture. It is one dot of colour or brightness in a digital photo.", "On the screen, tapping the real smear photo reveals an 8-by-8 grid of 64 pixels in the green panel, each shown as a number from 0 (black) to 255 (white)."],
   ["Artificial intelligence", "Any computer program that mimics something clever people do, like playing chess using hand-written instructions. It is the biggest umbrella term for smart computer behaviour.", "On the screen, it is the largest outer box in the “Three words people mix up” panel."],
   ["Machine learning", "Learning to cook by tasting dishes and tweaking the spices, instead of reading a fixed recipe from a book. It is the part of artificial intelligence where the computer finds the weights from examples by itself, instead of a person typing them in.", "On the screen, it is the middle box sitting inside artificial intelligence."],
   ["Deep learning", "A giant assembly line of tiny workers, where the first group spots simple lines, the next spots shapes, and the last spots whole objects. It is a type of machine learning that stacks many rounds of weights on top of each other to read complex things like photos.", "On the screen, it is the smallest inner box sitting inside machine learning."]
  ],
  "example": [
   ["p", "Try the rule on one pretend dot before you touch the sliders. On the chart, 0 is the middle, so features can be above or below 0. This dot has two features:"],
   ["u", "Cell stretch = 2"],
   ["u", "Crowding = 1"],
   ["p", "Suppose the sliders are set like this:"],
   ["u", "Weight for cell stretch = -1"],
   ["u", "Weight for crowding = 2"],
   ["u", "Bias = 1"],
   ["p", "Follow the rule:"],
   ["n", "Multiply stretch by its weight: 2 × (-1) = -2"],
   ["n", "Multiply crowding by its weight: 1 × 2 = 2"],
   ["n", "Add both results and the bias: -2 + 2 + 1 = 1"],
   ["p", "The score is 1. Because 1 is above 0, the model calls this dot sickled."],
   ["p", "Now move all three sliders: stretch weight 3, crowding weight -1, bias -1."],
   ["n", "2 × 3 = 6"],
   ["n", "1 × (-1) = -1"],
   ["n", "6 + (-1) + (-1) = 4"],
   ["p", "The score rises to 4. The answer is still sickled, and the model is more confident."]
  ],
  "qs": [
   {
    "q": "In the rule score = (stretch weight × stretch) + (crowding weight × crowding) + bias, what happens if you make the bias much bigger (for example, +5) while leaving the weights alone?",
    "o": [
     ["The model guesses “sickled” more often, even for dots with low stretch.", true, "Adding a big positive starting number pushes more scores above 0, so the model leans strongly toward “sickled”."],
     ["The model ignores the stretch feature completely.", false, "To ignore stretch, you would have to set the stretch weight to 0. Changing the bias does not change how stretch is multiplied."],
     ["The dots on the chart move to the right.", false, "The dots are the examples and their measured features. Moving sliders only moves the model’s black line, never the data."]
    ]
   },
   {
    "q": "You tap an empty, light gap on the blood smear photo and see numbers around 225 in the pixel viewer. Why are the numbers so high?",
    "o": [
     ["The computer has decided that this spot shows a healthy cell.", false, "These numbers come before any decision. They only say how bright the photo is there."],
     ["The pixel scale measures brightness, where 255 is pure white and 0 is black.", true, "Bright light passing through the empty glass gives high brightness numbers, nearer to 255. Dark cells block light and give lower numbers."],
     ["The model is giving the empty space a high score.", false, "Those numbers are raw input pixels from the photo, not the model’s final score."]
    ]
   },
   {
    "q": "Which sentence correctly describes the relationship between deep learning, machine learning, and artificial intelligence?",
    "o": [
     ["Artificial intelligence is a tiny part of deep learning.", false, "That is backwards. Deep learning is the smallest inner box."],
     ["Machine learning and deep learning are completely separate things that do not overlap.", false, "Deep learning sits inside machine learning; it is a specific kind of machine learning that stacks many layers of weights."],
     ["Deep learning is a type of machine learning, and machine learning is a type of artificial intelligence.", true, "Each box fits neatly inside the bigger one, from the widest idea (AI) to the most specific (deep learning)."]
    ]
   }
  ],
  "recap": "A model is a rule made of weights and a bias that turns number clues into a score. When a computer looks at a photo, it only sees a grid of brightness numbers called pixels. Machine learning is how the computer finds good weights from examples, and deep learning stacks many rounds of those weights to read complex photos.",
  "min": 23,
  "todo": [
   {
    "h": "Look at the dots",
    "do": "Look at the chart without moving anything yet.",
    "notice": "There are 60 made-up dots: red circles (sickled) and blue squares (none seen). A black line cuts across the chart, and the counter shows how many of the 60 are right. At the starting settings it is 17.",
    "meaning": "The black line is the model’s border where the score is exactly 0. Everything on one side is guessed as sickled. At the starting settings it guesses poorly."
   },
   {
    "h": "Move the sliders",
    "do": "Drag the “Weight for cell stretch” slider to the right (toward positive numbers). Then slowly adjust “Weight for crowding” and “Bias, the starting lean” until the black line separates most of the red circles from the blue squares.",
    "notice": "As you drag, the black line tilts and slides, and the count of correct dots climbs from 17 toward 56 of 60.",
    "meaning": "You are doing training by hand. Every slider position is a different model trying to match the labels of the 60 examples."
   },
   {
    "h": "Tap the smear",
    "do": "Tap on top of a blood cell in the photo. Then tap on an empty light gap beside it.",
    "notice": "The 64 numbers in the “What the pixels say there” panel are lower on the cell and higher in the gap. The difference can be small, for example about 195 on a pale cell and 225 in the gap.",
    "meaning": "A computer never “sees” a cell the way your eyes do. It only receives a giant grid of brightness numbers, pixels, and works out its answer from them. Our real photos are 448 by 448 pixels with three colours each, which is about 600,000 numbers going in."
   },
   {
    "h": "Compare the three boxes",
    "do": "Read the three nested boxes from the outside in.",
    "notice": "Artificial intelligence holds machine learning, and machine learning holds deep learning.",
    "meaning": "All deep learning is machine learning, and all machine learning is artificial intelligence. Our real blood-photo reader later in this course uses deep learning."
   }
  ]
 },
 "learn": {
  "goal": "You will be able to explain how a computer checks how wrong its model is and slowly adjusts its own weights to make fewer mistakes.",
  "plan": [
   "Moving from hand-tuning to letting the computer learn (2 minutes)",
   "Random start and measuring mistakes with loss (3 minutes)",
   "Worked example: reading the loss table (2 minutes)",
   "Taking small steps with gradient descent (3 minutes)",
   "Choosing a good step size (learning rate) (5 minutes)",
   "Hands-on practice with the buttons and slider (3 minutes)",
   "Check questions (3 minutes)"
  ],
  "intro": ["Imagine you are blindfolded on a grassy hillside and want to reach the lowest valley. You cannot see the whole hill. Instead, you feel the slope right under your shoes. You take a small step downhill, feel the slope again, and take another step.", "If your steps are tiny, it takes forever to reach the bottom. If your steps are giant leaps, you might jump right over the valley and land higher up on the other side. In this lesson, you will watch a computer walk downhill like this to find good weights for our Lesson 1 dot chart all by itself."],
  "words": [
   ["Random start", "Picking a blind guess to begin with, like spinning a dial without looking. It is giving the model scrambled, arbitrary weights and a bias before training begins.", "On the screen, you get a fresh one whenever you press the “New random start” button."],
   ["Loss", "A penalty score in a game where 0 means no mistakes and bigger numbers mean bigger blunders. It is a single number that measures how wrong the model currently is across all examples.", "On the screen, it is shown in the “Loss after each step” chart and the “What loss means” table."],
   ["Step", "One single turn of checking the slope and nudging the weights. It is one round where the model measures its loss and shifts its weights slightly to make the loss smaller.", "On the screen, pressing “One step” runs one single turn, and “Run 60 steps” runs 60 turns in a row."],
   ["Gradient descent", "Walking down a foggy hill by taking repeated small steps in whichever direction slopes downward. It is the training loop that repeatedly nudges every weight and bias to shrink the loss.", "On the screen, you watch gradient descent happen as the black line from Lesson 1 moves by itself across the 60 dots."],
   ["Learning rate (step size)", "How wide each step is when walking downhill. It is a setting that controls how big a nudge the weights get on each step.", "On the screen, it is the “Step size” slider in the “Learning rate” panel, running from 0.01 to about 316."]
  ],
  "example": [
   ["p", "Remember the model from Lesson 1? Instead of only saying “sickled” or “none seen,” it can tell you how confident it feels as a percentage. A score of 0 becomes 50%, and the higher the score, the closer it gets to 100%. The loss punishes being confidently wrong much harder than being unsure."],
   ["p", "Suppose the true label of a dot is sickled. Look at the three rows from the screen’s table:"],
   ["n", "If the model says 90% sickled, it is mostly right. The loss is tiny: 0.11."],
   ["n", "If the model says 50% sickled, it is basically flipping a coin. The loss is medium: 0.69."],
   ["n", "If the model says 1% sickled, it is almost completely sure the dot is not sickled, yet the truth is sickled. It is confidently wrong, so the loss shoots up to 4.61."],
   ["p", "During training, the computer takes the average of these penalties over all 60 made-up dots. A lower average means the model is getting closer to the truth."]
  ],
  "qs": [
   {
    "q": "Why does the loss jump from 0.69 to 4.61 when a model changes from saying “50% sickled” to “1% sickled” on a truly sickled photo?",
    "o": [
     ["Loss ignores confident answers and only counts unsure ones.", false, "The opposite is true: 50% is unsure and gets a much smaller loss (0.69) than 1% (4.61)."],
     ["Loss punishes being confidently wrong much harder than being unsure.", true, "Saying “1% sickled” when the truth is sickled means the model was very sure of the wrong answer, so it gets a big penalty."],
     ["Because 1% is a smaller number than 50%, so the computer flips the rule.", false, "The rule stays the same. The high loss comes from the big gap between the prediction (1%) and the truth (100% sickled)."]
    ]
   },
   {
    "q": "You press “Run 60 steps” and watch the loss jump wildly up and down without ever settling. What should you try first?",
    "o": [
     ["Drag the Step size slider to a smaller learning rate.", true, "Wild jumping means the steps are overshooting the bottom of the valley. Smaller steps let the model settle down smoothly."],
     ["Drag the Step size slider to a bigger learning rate.", false, "Bigger steps will make the overshooting even worse."],
     ["Keep the slider at the top and press “New random start” ten times.", false, "A different starting point on the hill will still jump around wildly if the steps are too big."]
    ]
   },
   {
    "q": "What does a “random start” do in this lesson?",
    "o": [
     ["It picks 60 brand-new real blood photos.", false, "This lesson still uses the same 60 made-up practice dots from Lesson 1."],
     ["It undoes the last step, so the loss goes back up.", false, "Nothing is undone. A random start throws away all the learning so far and begins again somewhere new."],
     ["It sets the model’s weights and bias to new unlearned numbers before training starts.", true, "Gradient descent needs somewhere on the hillside to start, so it begins with scrambled weights and works its way downhill from there."]
    ]
   }
  ],
  "recap": "A model starts with random weights and measures how wrong it is using a single penalty number called loss. Using gradient descent, it repeatedly takes a small step in the direction that lowers the loss. The learning rate controls how big each step is: too small is painfully slow, and too big overshoots the bottom.",
  "min": 21,
  "todo": [
   {
    "h": "Take one step",
    "do": "Press the “One step” button three or four times.",
    "notice": "After each press, the black line from Lesson 1 shifts slightly by itself, and the line on the “Loss after each step” chart gets one step longer.",
    "meaning": "You are no longer moving the sliders by hand. The computer checked its loss, figured out which direction lowers it, and took one small step of gradient descent."
   },
   {
    "h": "Watch the loss fall",
    "do": "Press “Run 60 steps” and watch the chart redraw.",
    "notice": "The loss line should curve downward and flatten out as the black line settles between the red circles and blue squares.",
    "meaning": "A falling loss line means the model is making smaller or fewer mistakes with every step."
   },
   {
    "h": "Try a tiny step size",
    "do": "Drag the “Step size” slider all the way to the left (0.01). The page goes back to the same starting line, so that the comparison is fair. Then press “Run 60 steps”.",
    "notice": "The black line barely budges, and the loss drops very slowly.",
    "meaning": "When the learning rate is too small, the steps are so tiny that 60 steps is not enough to reach the bottom of the hill."
   },
   {
    "h": "Try a huge step size",
    "do": "Drag the “Step size” slider all the way to the right (about 316), then press “Run 60 steps”.",
    "notice": "The black line whips back and forth, and the loss jumps wildly up and down instead of settling.",
    "meaning": "When the learning rate is too big, each step overshoots the low point and lands high up the opposite side of the hill."
   }
  ]
 },
 "eye": {
  "goal": "You will be able to spot sickled cells in real blood photos, explain where labels come from, and understand why label mistakes limit a model.",
  "plan": [
   "Moving from made-up dots to real blood photos (2 minutes)",
   "What blood smears, red blood cells, and sickled cells look like (3 minutes)",
   "Labels, accuracy, and a worked example (2 minutes)",
   "Hands-on practice with the 24 real photos (8 minutes)",
   "Why label mistakes matter (2 minutes)",
   "Check questions (3 minutes)"
  ],
  "intro": ["Imagine you are teaching a friend to sort fresh fruit from bruised fruit at a stall. Before you hand over the basket, you would try sorting a few pieces yourself. That way you see how tricky the borderline ones are.", "In Lessons 1 and 2, we practised with 60 made-up dots. Now you meet the real thing: real microscope photos of blood, from the Sickle Cell Disease Dataset by Florence Tushabe and colleagues in Uganda. Before we train a computer model to read them, try the job with your own eyes. Remember, this website is for learning only and must not be used to diagnose anyone."],
  "words": [
   ["Red blood cell", "Tiny round doughnuts inside your blood that carry oxygen around your body. In these photos, healthy red blood cells look like round discs.", "On the screen, they make up most of the round shapes packed into each photo."],
   ["Sickled cell", "A banana-shaped piece of fruit next to a bunch of round oranges. It is a red blood cell bent or stretched into a crescent, banana, or thin spindle shape.", "On the screen, after you answer a sickled photo, boxes appear around some of these curved or thin cells."],
   ["Blood smear", "Spreading a tiny drop of jam thinly across a piece of toast so you can see every seed. It is a drop of blood spread thinly on a glass slide so a microscope can take a clear photo of it.", "On the screen, each of the 24 photos you look at is one blood smear photo."],
   ["Label", "Remember from Lesson 1 that a label is the correct answer written on a sticker. Here, it is the whole-photo answer attached by the dataset team, either “sickled” or “none seen”.", "On the screen, you do not see the label before you guess; after you tap your answer, the site uses the label to check if you matched it."],
   ["Accuracy", "Getting 8 out of 10 spelling words right on a school quiz. It is the count or percentage of examples where your answer matches the true label.", "On the screen, it is tracked in the “Your score” panel as you work through the photos."]
  ],
  "example": [
   ["p", "Suppose you look at 10 real blood smear photos and try to spot sickled cells."],
   ["u", "On 8 photos, your choice matches the dataset team’s label."],
   ["u", "On 2 photos, your choice does not match."],
   ["p", "Your accuracy is 8 out of 10 (80%)."],
   ["p", "Labels in this project are for whole photos, not single cells. A photo can be labelled sickled even when nearly all of its cells are round."]
  ],
  "qs": [
   {
    "q": "A blood smear photo has 40 round cells and 1 clearly crescent-shaped sickled cell. What should its label be?",
    "o": [
     ["None seen, because most of the cells are round.", false, "You do not take a majority vote of the cells. In this lesson, one clear sickled cell is enough to call the whole photo sickled."],
     ["Sickled cells.", true, "Labels in this dataset are for whole photos, and one clear sickled cell means the photo shows sickled cells."],
     ["Neither; the photo has to be thrown away.", false, "Mixed photos like this are completely normal in real blood smears and are exactly what the model needs to learn from."]
    ]
   },
   {
    "q": "Suppose a few photos in the dataset were accidentally given the wrong label by a tired human. What will the model do when it trains on them?",
    "o": [
     ["It will notice the mistake and fix the label by itself.", false, "A model has no outside medical knowledge. It only knows the labels we give it."],
     ["It will refuse to train until all labels are fixed.", false, "The computer cannot tell a right label from a wrong label; it follows the training loop from Lesson 2 either way."],
     ["It will learn from the wrong labels as if they were right.", true, "The model treats every label as the truth, so mistakes in the labels lower how good the model can ever get."]
    ]
   },
   {
    "q": "Why do the boxes around sickled cells only appear after you click your answer?",
    "o": [
     ["Because if you saw the boxes first, they would give away the label before you practised.", true, "Showing the answer beforehand would stop you from testing your own eye and spoil the comparison in Lesson 8."],
     ["Because the boxes are drawn by your web browser only when you tap a button.", false, "The dataset team already drew those boxes when they created the dataset."],
     ["Because sickled cells only appear after you tap “Sickled cells.”", false, "The photo itself does not change; the boxes are only revealed afterward to show you where to look."]
    ]
   }
  ],
  "recap": "Healthy red blood cells are round, while sickled cells are stretched into crescents, bananas, or thin spindles. A label is the whole-photo answer attached by the dataset team, and one clear sickled cell is enough for a photo to be labelled “sickled.” Because a model copies whatever labels it is given, mistakes included, label quality sets a limit on how accurate the model can be.",
  "min": 20,
  "todo": [
   {
    "h": "Study the photo",
    "do": "Look carefully across the whole photo, including near the edges.",
    "notice": "Healthy red blood cells look round. Look for any cells that are long, thin, curved, or banana-shaped.",
    "meaning": "You are doing the exact job the model will try to do later, turning what is in the picture into a “sickled” or “none seen” decision."
   },
   {
    "h": "Give your answer",
    "do": "Tap either “Sickled cells” or “None seen.”",
    "notice": "If the photo is labelled sickled, boxes appear after you answer to show some of the cells the dataset team marked.",
    "meaning": "Comparing your guess with the boxes trains your own eye, just like training adjusts a model’s weights from Lesson 2."
   },
   {
    "h": "Answer at least 10 photos",
    "do": "Keep going until you have answered at least 10 of the 24 photos (you can tap “Clear and try again” anytime if you want a fresh start).",
    "notice": "Your running accuracy updates after each photo.",
    "meaning": "Lesson 8 will place your score from this lesson right beside the computer model’s score so you can compare them. You and the model see different photos, so it is a rough comparison."
   }
  ]
 },
 "boxes": {
  "goal": "You will be able to spot photos that accidentally give away the answer and explain why leaving them in ruins a model.",
  "plan": [
   "Everyday cheating vs. real learning (2 minutes)",
   "Annotation boxes, shortcuts, and label leakage (3 minutes)",
   "Worked example: the sneaky clue (2 minutes)",
   "Hands-on hunt through the 12 real photos (5 minutes)",
   "Check questions (3 minutes)"
  ],
  "intro": ["Imagine studying for a spelling test where every tricky word is secretly underlined in bright red ink on the practice sheet. You would get a perfect score by looking for red ink, without ever learning how to spell. Then, on the real test with plain white paper, you would be stuck.", "Computers are lazy in the exact same way. Remember from Lesson 2 that a model uses gradient descent to shrink its loss as quickly as it can. If a sneaky clue is sitting inside a photo, the model will grab that easy clue instead of learning to read blood cells."],
  "words": [
   ["Annotation box", "A highlighter circle drawn around an answer in a textbook. It is a black rectangle drawn directly onto a blood smear photo, always sitting around sickled cells.", "On the screen, you are hunting for these black rectangles inside the 12 real photos."],
   ["Shortcut", "Memorising that “the longest answer is usually right” on a multiple-choice quiz instead of reading the question. It is an easy, unreliable trick a model learns to get a low loss without actually solving the real problem.", "On the screen, if boxed photos stay in the dataset, the model learns the shortcut “black rectangle means sickled.”"],
   ["Label leakage", "Accidentally leaving the answer key taped to the back of the exam paper. Remember from Lesson 1 that a label is the true answer attached to an example. Label leakage happens when a clue inside the photo gives away its label before the model does any real work.", "On the screen, the boxed photos you mark and remove stop label leakage from poisoning training."]
  ],
  "example": [
   ["p", "Suppose a model trains on 100 photos where every sickled photo has a black annotation box and no normal photo has a box."],
   ["u", "The model tries a shortcut: “If I see dark straight lines forming a rectangle, say sickled. Otherwise, say none seen.”"],
   ["u", "On those 100 practice photos, it gets all 100 right (100% accuracy, using Lesson 3’s word)."],
   ["u", "Then you show it 10 brand-new photos with no boxes drawn on them at all."],
   ["u", "The model looks for rectangles, finds none, and guesses none seen on almost every photo. Its real-world score crashes, because it never learned what a sickled cell looks like."]
  ],
  "qs": [
   {
    "q": "A model is trained on photos where every sickled photo has a black box drawn around a cell, and it scores 99%. Then it is given a brand-new photo with no boxes. What is likely to happen?",
    "o": [
     ["It still scores 99%.", false, "The model relied on the boxes to get 99%. Without boxes, it loses the only clue it learned to look for."],
     ["It does much worse.", true, "Because of label leakage, the model learned to spot black rectangles instead of sickled cells. On clean photos with no boxes, it fails."],
     ["It draws the boxes itself on the new photo.", false, "Our model only outputs a score for “sickled” or “none seen”. It cannot draw rectangles onto photos."]
    ]
   },
   {
    "q": "Why did the website mix ordinary photos together with the suspicious photos for you to check?",
    "o": [
     ["So you can check the computer program’s work instead of blindly trusting it.", true, "Automated programs make mistakes too, so having a human verify suspicious photos mixed with ordinary ones keeps clean photos from being accidentally thrown away."],
     ["So that the model has some boxed photos to compare with clean ones.", false, "The model should never train on boxed photos. The mix is there to test the program’s choices, not to teach the model."],
     ["Because every one of the 12 has a box, and some are only harder to see.", false, "Ordinary photos really have no box. Mixing them in means you have to look, instead of marking all 12."]
    ]
   },
   {
    "q": "In Lesson 3, you saw boxes appear around sickled cells after you guessed. Why are those Lesson 3 boxes helpful, while the boxes in Lesson 4 photos are harmful?",
    "o": [
     ["Lesson 3 boxes only appear after your guess to teach you; Lesson 4 boxes sit inside the photo while the model is trying to learn.", true, "Seeing an answer after you guess helps you learn. Seeing an answer baked into the picture while training teaches a cheating shortcut."],
     ["Lesson 3 boxes are drawn around normal cells instead of sickled cells.", false, "Both sets of boxes mark sickled cells."],
     ["Lesson 4 boxes are too small for a human to see.", false, "They are visible to both you and the model, which is exactly why the model cheats using them."]
    ]
   }
  ],
  "recap": "Some real blood smear photos have black annotation boxes drawn around sickled cells. If those photos stay in training, the model learns a lazy shortcut called label leakage: spotting rectangles instead of cells. By finding and removing boxed photos, we force the model to learn the real pattern.",
  "min": 15,
  "todo": [
   {
    "h": "Hunt for black rectangles",
    "do": "Look carefully at all 12 real photos, especially near the edges and corners. Tap a photo only if you see a black rectangle drawn on it. Tap it again if you change your mind.",
    "notice": "Photos you tap are marked as boxed. Some of these 12 were flagged as suspicious by a computer program and mixed with ordinary photos, so you are double-checking the program’s work.",
    "meaning": "These are real decisions: they change which photos your own model trains on in Lesson 7. (Do not worry about guessing how many are boxed, just trust your own eye.)"
   },
   {
    "h": "Check your answers",
    "do": "Once you have checked every single one of the 12 photos, press the “I have checked all 12” button.",
    "notice": "The site compares your choices with the program’s list, and the photos you marked are left out of training.",
    "meaning": "By removing photos with annotation boxes, you force the model to look at the actual blood cells instead of cheating with a shortcut."
   }
  ]
 },
 "twins": {
  "goal": "You will be able to spot two photos that show the same patch of a blood slide and choose the safest way to handle duplicates before training a model.",
  "plan": [
   "Why seeing the same photo twice tricks a model (2 minutes)",
   "Slides, duplicates, groups, and contradicting labels (3 minutes)",
   "Note on an everyday word: “choice” vs. Lesson 1’s “rule” (1 minute)",
   "Worked example: a memory test vs. a real test (2 minutes)",
   "Hands-on comparison with the fade slider (6 minutes)",
   "Choosing how to handle duplicates (2 minutes)",
   "Check questions (3 minutes)"
  ],
  "intro": ["Imagine studying for a driving test by looking at ten photos of road signs. On test day, the examiner shows you the exact same ten photos, with the same tree in the background and the same tiny scratch on the pole. You pass by remembering the photos, even if you never learned what the signs actually mean.", "The same trap happens with our real blood photos. Sometimes a person takes two photos of the exact same spot on the glass. If one copy helps teach the model and the other copy tests it, the model can cheat by remembering instead of learning."],
  "words": [
   ["Slide", "A thin strip of glass that holds a drop of blood under the microscope, like a clear glass shelf holding a speck of jam. A blood smear (from Lesson 3) sits on one slide.", "On the screen, each photo shows one small patch of a slide."],
   ["Duplicate", "Two photos of the exact same patch of the same slide, like taking two pictures of the same book page a second apart. Colour and brightness may look different, and one photo may be shifted a little, yet the same cells appear in the same arrangement.", "On the screen, you compare pairs of suspected duplicates side by side and layered on top of each other."],
   ["Group", "A family folder holding all photos that show the same patch of a slide. If three photos show the exact same spot, all three belong to one group.", "On the screen, you check 80 doubtful pairs. The program was already confident about 540 others."],
   ["Contradicting labels", "When two photos of the exact same patch of blood were given opposite stickers (from Lesson 1): one says “sickled” and the other says “none seen.” It is like putting both a “fresh” and a “rotten” sticker on the exact same apple.", "On the screen, the tick box at the bottom lets you leave out groups filed under both labels."]
  ],
  "example": [
   ["p", "Suppose you have 10 photos in total, and 2 of them are duplicates of the exact same patch of a slide."],
   ["u", "If you put Photo A in the study pile and its twin Photo B in the test pile, the model recognises the familiar cell layout and gets an easy point without learning anything new."],
   ["u", "If you keep them together in the same group, both Photo A and Photo B go into the same pile: either both help teach the model, or both stay in the test pile."],
   ["u", "No photo is wasted, and the model can never cheat by seeing its own study photo again on test day."]
  ],
  "qs": [
   {
    "q": "Why are duplicate photos a problem when building a machine learning model?",
    "o": [
     ["They can put the same patch of blood in both the training pile and the test pile.", true, "If one copy teaches the model and its twin tests the model, the model can score well just by recognising a picture it has already seen."],
     ["They make training slower on a phone.", false, "A few extra photos barely change the speed. The real danger is dishonest testing."],
     ["The model will always give both copies the wrong answer.", false, "Copies are often easier for the model, not harder. That is the danger: the score looks better than it should."]
    ]
   },
   {
    "q": "You drag the “Fade between them” slider and a dark speck in the corner stays completely still, while all the blood cells jump to new positions. What should you choose?",
    "o": [
     ["Same place.", false, "That dark speck is likely dust on the lens, not the blood smear itself."],
     ["Different.", true, "When the blood cells jump to different spots, the two photos show different patches of the slide, even if dust on the lens stays lined up."],
     ["Not sure, because part of the picture did line up.", false, "“Not sure” is safe, but here you have clear evidence. The cells moved, and only the cells tell you where the photo was taken."]
    ]
   },
   {
    "q": "You are genuinely uncertain whether two photos show the same patch of a slide. Which button is safest to press?",
    "o": [
     ["Different.", false, "Marking a real duplicate as “Different” allows the twin photos to be split between training and testing later."],
     ["Undo.", false, "Undo only steps back to the previous pair; it does not make a decision for the current pair."],
     ["Not sure.", true, "“Not sure” keeps both photos together in the same group, which prevents them from leaking across the split."]
    ]
   }
  ],
  "recap": "Many real blood photos are duplicates showing the same patch of the same slide taken twice. By fading one photo over the other, you can check whether the blood cells line up (while ignoring dust on the lens) and mark doubtful pairs safely with “Not sure.” Keeping duplicate groups together stops the model from cheating by remembering a photo it has already seen.",
  "min": 19,
  "todo": [
   {
    "h": "Compare two photos side by side",
    "do": "Look at the two photos next to each other. Tap a photo if you want to enlarge it.",
    "notice": "The colour and brightness may look different between the two photos.",
    "meaning": "Ignore colour and brightness. Instead, compare the shapes and positions of the blood cells themselves."
   },
   {
    "h": "Fade one photo over the other",
    "do": "Drag the “Fade between them” slider slowly from left to right and back again.",
    "notice": "The program shifted the second photo to where it thinks it fits. Watch closely as it fades: if the cells stay frozen in place, it is the same spot. If they jump, it is a different spot.",
    "meaning": "Beware of tiny dark specks of dust on the camera lens. Dust stays in the same place on every photo even when the blood cells underneath have moved to a different spot."
   },
   {
    "h": "Make your decision",
    "do": "Choose one of the three buttons: Same place, Different, or Not sure. Use Undo if you want to take back your last choice.",
    "notice": "The counter shows how many of the 80 doubtful pairs are left. You can finish them in several sittings if you like.",
    "meaning": "“Not sure” is a completely safe answer, it keeps the two photos together in one group so they can never leak into separate piles."
   },
   {
    "h": "Choose how to handle duplicates",
    "do": "Leave “Keep them, but together” selected unless you have a strong reason to change it. “Leave out groups filed under both labels” is already ticked, which removes contradicting labels.",
    "notice": "The alternative option, Keep one from each group, throws away the extra photos.",
    "meaning": "Keeping duplicates together keeps all your useful photos while protecting the test from cheating."
   }
  ],
  "note": "In Lesson 1, “rule” meant the calculation the model uses. On this page, you choose how to handle duplicates. That is a decision you make, not part of the model."
 },
 "split": {
  "goal": "You will be able to divide your blood photos into three honest piles (training, validation and test) and explain why keeping duplicate groups together prevents data leakage.",
  "plan": [
   "Why you never study from the final exam (2 minutes)",
   "Training set, validation set, test set, split, and data leakage (3 minutes)",
   "Worked example: counting leaked photos (2 minutes)",
   "Hands-on comparison: shuffling vs. keeping groups together (4 minutes)",
   "Check questions (3 minutes)"
  ],
  "intro": ["Imagine a teacher who gives students the exact final exam paper to revise from the night before. On exam day, everyone gets 100%, yet nobody learned how to solve a brand-new problem.", "To measure a computer model honestly, we divide our real blood photos into three separate piles before training begins. One pile teaches the model, one pile helps us tune its settings, and the third pile stays locked in an envelope until the very end."],
  "words": [
   ["Split", "Dealing a deck of playing cards into separate piles on a table. It is dividing all of your photos into separate, non-overlapping groups so each photo has only one job.", "On the screen, the “Deal the photos” panel lets you choose between two ways to split the dataset."],
   ["Training set", "Your practice workbook with the answers in the back. It is the pile of photos used directly to adjust the model’s weights during training (from Lessons 1 and 2).", "On the screen, these photos are shown as small circles in the training section of the “Where every photo went” panel."],
   ["Validation set", "A mock exam you take halfway through the term to check whether your study plan is working. It is a separate pile of photos used to compare settings, like the learning rate from Lesson 2, without peeking at the final test.", "On the screen, it is the middle pile of small circles."],
   ["Test set", "The sealed final exam paper kept in the teacher’s locked drawer until the course ends. It is a pile of photos kept untouched during training and tuning, used once at the end to get an honest score.", "On the screen, it is the test pile of small circles."],
   ["Data leakage", "A student accidentally seeing a copy of a final exam question inside their practice workbook. It happens when information from the test set sneaks into the training set, such as putting duplicate photos (from Lesson 5) on opposite sides of the split.", "On the screen, the “Leaked test photos” panel counts them, and each one has a red ring in the “Where every photo went” panel."]
  ],
  "example": [
   ["p", "Suppose you have 10 photos to split into a training set (7 photos) and a test set (3 photos), and 2 of those photos are duplicates of the exact same patch of a slide (Photo A and Photo B):"],
   ["u", "Way 1 (Shuffle every photo): You toss all 10 photos into a hat and deal them blindly. Photo A lands in the training set, and its twin Photo B lands in the test set. Now 1 out of 3 test photos has leaked. The model can score well by recognising Photo A."],
   ["u", "Way 2 (Keep duplicates together): You tape Photo A and Photo B into one group (from Lesson 5) before dealing. Both photos go into the training set, or both go into the test set. Now 0 test photos have leaked, so the test score is honest."]
  ],
  "qs": [
   {
    "q": "Which pile of photos should you use to choose the best learning rate (step size from Lesson 2)?",
    "o": [
     ["Training set.", false, "The training set is for adjusting the weights inside the model, not for choosing the settings outside it."],
     ["Validation set.", true, "The validation set acts like a mock exam for comparing settings while keeping the test set untouched."],
     ["Test set.", false, "Peeking at the test set to pick settings ruins its honesty; it must stay sealed until the end."]
    ]
   },
   {
    "q": "What does a red ring around a small circle mean in the “Where every photo went” panel?",
    "o": [
     ["That photo has a black annotation box drawn on it.", false, "Boxed photos were already spotted and removed in Lesson 4."],
     ["That photo was deleted from the dataset.", false, "The circle is still inside one of the three piles; the ring warns you that the split is unfair."],
     ["That photo is a leaked test photo with a duplicate sitting in the training set.", true, "A red ring flags a test photo whose twin ended up in training, causing data leakage."]
    ]
   },
   {
    "q": "Why did “Keep duplicates together” drop the leaked test photo count to zero?",
    "o": [
     ["Because it forced all copies of the same patch of a slide to stay in the same pile.", true, "When a group stays together, a photo and its duplicate can never be split between training and testing."],
     ["Because it deleted all the test photos.", false, "You still have a full test set, and it simply contains different patches of blood than the training set."],
     ["Because it moved the leaked photos into the validation set.", false, "Moving them would only leak into another pile. The duplicates are kept in one pile from the start."]
    ]
   }
  ],
  "recap": "Before training a model, we split our photos into three piles: a training set to teach the weights, a validation set to choose settings, and a test set kept sealed until the end. If we shuffle photos blindly, duplicate photos can land in both training and testing, causing data leakage. Keeping duplicate groups together drops leaks to zero so our test score stays honest.",
  "min": 14,
  "todo": [
   {
    "h": "Start with the obvious way",
    "do": "Choose “Shuffle every photo”.",
    "notice": "Look at the “Leaked test photos” count, many test photos have leaked because their duplicates landed in the training set. In “Where every photo went,” those leaked test photos have a red ring around them.",
    "meaning": "Shuffling every photo blindly treats duplicates as strangers, so copies of the same patch of blood end up on both sides of the split."
   },
   {
    "h": "Switch to the honest way",
    "do": "Choose “Keep duplicates together”.",
    "notice": "The leaked test photo count drops to zero, and all the red rings disappear.",
    "meaning": "By using the groups you built in Lesson 5, every copy of the same patch stays in the same pile. Nothing leaks across the split."
   },
   {
    "h": "Inspect a leak up close",
    "do": "Switch back to “Shuffle every photo” for a moment, and tap one of the small circles with a red ring.",
    "notice": "The “A leak up close” panel shows that test photo right beside its duplicate sitting inside the training set.",
    "meaning": "Seeing the twin photos side by side makes it clear why a shuffled split can give a misleadingly high score. Lesson 7 always uses the honest way, whichever button you leave selected here."
   }
  ]
 },
 "train": {
  "goal": "You will be able to train a real blood-photo model by borrowing a pretrained picture reader, read the two loss lines to spot overfitting, and compare runs using validation AUC.",
  "plan": [
   "Scaling up from 2 made-up clues to 1,280 picture clues (2 minutes)",
   "Group 1 words: how we borrow a picture reader (neural network, layer, picture features, pretrained, transfer learning) (4 minutes)",
   "Worked example: the same sum from Lesson 1, just bigger (2 minutes)",
   "Group 2 words: how training runs and how we score it (epoch, batch, overfitting, weight decay, balanced classes, AUC) (4 minutes)",
   "Hands-on training and the three experiments (6 minutes)",
   "Check questions (3 minutes)"
  ],
  "intro": ["Imagine hiring a chef who has already spent ten years tasting and describing every ingredient in a busy kitchen. You do not need to teach them how to chop an onion from scratch. You only need to teach them one new recipe: how to judge whether a soup is too salty.", "Training a picture model from nothing usually takes a huge number of photos. Instead, we borrow a picture reader that has already studied over a million everyday photos, and we train only its final decision step. That final step is the exact same weight-and-bias recipe you built in Lesson 1, only bigger."],
  "words": [
   ["Neural network", "A team of people passing notes down a line, where each person looks for a slightly bigger clue before passing a summary along. It is a deep learning model (from Lesson 1) built from many connected steps that work together to turn pixels into an answer.", "On the screen, the network working behind the scenes is called MobileNetV2."],
   ["Layer", "One single row of workers in that assembly line. Each layer takes numbers from the layer before it, applies weights, and passes new numbers forward.", "On the screen, you train only one new last layer, placed after MobileNetV2."],
   ["Picture features", "A checklist of 1,280 visual clues, a bit like “curved edges” or “dark spots”, although the network chose them itself and most have no simple name, that describe what is inside a photo. Remember from Lesson 1 that a feature is one clue measured as a number; here, MobileNetV2 creates 1,280 picture features for every blood smear.", "On the screen, you can choose between all 1,280 picture features or average colours only under “What the model may look at.”"],
   ["Pretrained", "A student who already learned to read general books before starting a specialist course. It means a neural network whose weights were already trained on a huge pile of everyday photos before our project started.", "On the screen, MobileNetV2 is pretrained on over a million everyday photos."],
   ["Transfer learning", "Using your bicycle-balancing skills to learn how to ride a scooter faster. It is borrowing a pretrained network’s picture-reading skills and only training a new final layer for our blood-photo question.", "On the screen, every time you press Train, you are doing transfer learning."],
   ["Epoch", "Reading your entire deck of flashcards from the first card to the last card once. It is one full pass over all the training photos (from Lesson 6).", "On the screen, the Epochs setting runs from 5 to 100."],
   ["Batch", "Studying a small handful of 10 flashcards before pausing to check how you did, instead of reading all 100 at once. It is a small group of training photos, 16 here, that the model looks at together before taking one gradient descent step (from Lesson 2).", "It happens automatically behind the scenes when you press Train."],
   ["Overfitting", "Memorising the exact page numbers and typos in your study booklet instead of understanding the topic. It happens when a model fits the training photos too tightly, even their random noise, so it does worse on new photos.", "On the screen, you spot overfitting on the “Loss while it learns” chart when the training loss keeps falling while the validation loss climbs upward."],
   ["Weight decay", "Gently telling a stubborn chef, “use smaller pinches of spice unless you really need more.” It is a tiny pull that keeps weights small so the model prefers simpler patterns over memorising details.", "On the screen, the Weight decay setting goes from off to 0.1."],
   ["Balanced classes", "Giving equal attention to a rare fruit and a common fruit when learning to sort them. Because our real dataset has many more sickled photos (422) than “none seen” photos (147), balancing the classes gives extra importance to the smaller group so the model does not ignore it.", "On the screen, it is the Balance the two classes option."],
   ["AUC", "A simple fairness game: hand the model one truly sickled photo and one truly normal photo, and ask which one gets the higher score. It is the percentage of pairs where the model scores the sickled photo higher (50% is pure guessing, and 100% is perfect).", "On the screen, it appears in the “Validation score” panel and inside the “Your runs” table."]
  ],
  "example": [
   ["p", "Remember the model rule from Lesson 1? score = (stretch weight × stretch) + (crowding weight × crowding) + bias"],
   ["p", "Now compare it with your real model in this lesson:"],
   ["u", "In Lesson 1, you had 2 clues (stretch and crowding) and 2 weights, plus 1 bias."],
   ["u", "In Lesson 7, MobileNetV2 hands your final layer 1,280 picture features."],
   ["u", "Your final layer calculates: score = (weight 1 × feature 1) + (weight 2 × feature 2) + ... + (weight 1,280 × feature 1,280) + bias."],
   ["p", "It is the exact same multiplication-and-addition recipe, using gradient descent from Lesson 2, just with 1,280 weights instead of 2."]
  ],
  "qs": [
   {
    "q": "While training a model for 100 epochs, you see that the training loss keeps falling, but the validation loss has started rising. What is happening?",
    "o": [
     ["Underfitting, the model needs more epochs to learn.", false, "If it were underfitting, both training loss and validation loss would still be high. Falling training loss proves it already learned the training photos well."],
     ["Overfitting, the model is memorising the training photos instead of learning general patterns.", true, "Rising validation loss means the model is getting worse at photos it was not trained on. Stopping earlier or adding weight decay helps fix it."],
     ["The model is finished and perfect.", false, "A rising validation loss is a warning sign, not a sign of perfection."]
    ]
   },
   {
    "q": "In this lesson, you are using transfer learning with MobileNetV2. Which weights change when you press “Train”?",
    "o": [
     ["Only the final layer (1,280 weights plus a bias).", true, "MobileNetV2’s earlier layers stay frozen using what they learned from everyday photos; you only train the last step for our blood photos."],
     ["All weights inside MobileNetV2 from scratch.", false, "Training all weights happens later in the full training run (Lesson 9), not here in your browser."],
     ["No weights change; the model only memorises photo labels.", false, "The final layer genuinely updates its weights using gradient descent on every step."]
    ]
   },
   {
    "q": "A validation AUC of 50% tells you that the model is:",
    "o": [
     ["Right about half the job, so more training will do the rest.", false, "It has not learned half the job. A coin flip would also score 50%, so it may have learned nothing useful yet."],
     ["Doing no better than flipping a coin to guess.", true, "50% means that when given one sickled photo and one normal photo, the model scores the sickled one higher only half the time, pure guessing."],
     ["Good enough, because half marks is a pass.", false, "AUC does not work like a school mark. 50% is what pure guessing gives you."]
    ]
   }
  ],
  "recap": "Transfer learning borrows a pretrained neural network called MobileNetV2 to turn each blood smear photo into 1,280 picture features, so we only have to train the final layer. We watch both training loss and validation loss to catch overfitting early, and we use validation AUC, where 50% is guessing and 100% is perfect, to compare runs while changing one setting at a time.",
  "min": 21,
  "todo": [
   {
    "h": "Train your first model",
    "do": "Leave all the settings at their starting values and press Train.",
    "notice": "Training finishes in a few seconds or less, and two lines appear on the “Loss while it learns” chart.",
    "meaning": "You just ran transfer learning on real blood photos, adjusting 1,280 weights and a bias using the training set from Lesson 6."
   },
   {
    "h": "Read the two loss lines",
    "do": "Look at both the training loss line and the validation loss line (from Lesson 6’s validation set).",
    "notice": "Both lines should drop downward at first. If the validation line bends upward while the training line keeps falling, the model has started memorising the training photos (overfitting).",
    "meaning": "The gap between the two lines tells you whether the model is genuinely learning or only memorising."
   },
   {
    "h": "Check your score",
    "do": "Read the Validation AUC percentage and look at the new row added to the “Your runs” table.",
    "notice": "50% means guessing like a coin flip, and 100% means perfect sorting.",
    "meaning": "Always compare your runs using this validation score, keeping the test set from Lesson 6 sealed until Lesson 8."
   },
   {
    "h": "Try the three experiments",
    "do": "Try each experiment, press Train, and compare the rows in “Your runs”. Put the settings back between experiments.",
    "steps": ["Break it: Push Learning rate all the way to the top (1000) and watch the loss chart jump wildly (just like Lesson 2).", "Overfit it: Set Epochs to 100 and Learning rate to 10. This one needs both changes. Watch training loss keep falling while validation loss climbs.", "Blindfold it: Under “What the model may look at”, switch to average colours only. Check if the model still beats 50% AUC."],
    "notice": "If average colours alone beat 50%, then overall photo colour gives away a sneaky clue (a shortcut, like in Lesson 4).",
    "meaning": "When you are looking for your best model, change one setting at a time so that you know what helped. The last model you train is the one Lesson 8 tests, so finish by training your best settings again."
   }
  ]
 },
 "test": {
  "goal": "You will be able to open the sealed test set once, adjust the decision threshold to balance caught and missed sickled photos, and check whether your score was luck using cross-validation.",
  "plan": [
   "Why the final exam stays sealed until now (2 minutes)",
   "Threshold and the four kinds of answer (3 minutes)",
   "Worked example: moving the threshold on 10 photos (2 minutes)",
   "Sensitivity, specificity, and looking at real mistakes (3 minutes)",
   "Was that luck? Cross-validation and folds (3 minutes)",
   "Hands-on practice with the sealed test and 15 trainings (5 minutes)",
   "Check questions (3 minutes)"
  ],
  "intro": ["Imagine a smoke alarm in a kitchen. If it is super sensitive, it screams every time you burn a piece of toast, annoying, yet you never miss a real fire. If it is barely sensitive, it stays quiet during toast, and might stay quiet during a real fire too.", "In Lesson 7, you trained your real blood-photo model and picked your settings using the validation set. Now it is time to open the sealed test set from Lesson 6 and see how your model handles brand-new photos it has never seen before. Remember: this tool is for learning only and must not be used to diagnose anyone."],
  "words": [
   ["Sealed test", "A locked envelope holding the final exam paper that nobody opens until revision is completely finished. It is the untouched test set (from Lesson 6) used to measure your chosen model honestly once.", "On the screen, you press the Open the test photos button in “The sealed test” panel, which also counts how many times you have opened it."],
   ["Threshold", "The minimum grade required to pass a class, such as 50% or 80%. It is the cut-off percentage where you tell the model to say “sickled.”", "On the screen, it is the slider in the “Four kinds of answer” panel running from 1% to 99%, beside the words “Call it sickled when the model is at least ___ sure.”"],
   ["Caught", "A smoke alarm ringing when there really is a fire. It is a truly sickled photo that the model correctly labels as sickled.", "On the screen, it is one of the four counts in the “Four kinds of answer” panel."],
   ["Missed", "A smoke alarm staying silent during a real fire. It is a truly sickled photo that the model wrongly labels as normal.", "On the screen, it is the second count in the “Four kinds of answer” panel."],
   ["False alarm", "A smoke alarm ringing when you are only making toast. It is a truly normal (“none seen”) photo that the model wrongly labels as sickled.", "On the screen, it is the third count in the “Four kinds of answer” panel. (The fourth count is normal photos correctly cleared.)"],
   ["Sensitivity", "Out of 10 real fires, how many your smoke alarm caught. It is the percentage of truly sickled photos that your model caught.", "On the screen, it is shown in the Sensitivity panel."],
   ["Specificity", "Out of 10 harmless meals, how many times your smoke alarm stayed quiet. It is the percentage of truly normal photos that your model correctly cleared.", "On the screen, it is shown in the Specificity panel."],
   ["Fold", "One fifth of a deck of cards set aside to act as the test exam while the other four fifths teach the model. Each round uses a different fifth as the test.", "On the screen, each dot in the “Was that luck? Take five exams” chart represents one fold."],
   ["Cross-validation", "Taking five different practice exams instead of trusting a single lucky day. It repeats the whole training-and-testing process five times, using a different fold as the test set each time, so you can see how much the score moves around.", "On the screen, pressing Run 15 trainings runs five folds each for three set-ups: duplicates together, shuffled, and colours only."]
  ],
  "example": [
   ["p", "Suppose your model looks at 10 test photos: 5 are truly sickled and 5 are truly normal."],
   ["u", "At a 50% threshold, suppose the model catches 4 sickled photos and misses 1. It also clears 4 normal photos and raises 1 false alarm."],
   ["o", "Sensitivity = 4 out of 5 (80%)"],
   ["o", "Specificity = 4 out of 5 (80%)"],
   ["u", "Now suppose you lower the threshold to 20%. Any photo where the model is even 20% sure gets called “sickled.”"],
   ["o", "Now it catches all 5 sickled photos (0 missed!). Sensitivity rises to 100%."],
   ["o", "Because it says “sickled” more easily, it also raises 3 false alarms and clears only 2 normal photos. Specificity drops to 40%."],
   ["p", "Lowering the threshold catches more sickled photos, at the cost of more false alarms."]
  ],
  "qs": [
   {
    "q": "You lower the threshold from 50% to 20%. What happens to the number of missed sickled photos?",
    "o": [
     ["There are fewer or the same.", true, "Because the model now calls a photo “sickled” much more readily, it catches more sickled photos, so it misses fewer (or the same number if it already caught them all)."],
     ["There are more missed sickled photos.", false, "Raising the threshold makes the model stricter and causes more misses; lowering it does the opposite."],
     ["Nothing changes at all.", false, "Lowering the cut-off changes which photos get called “sickled,” which shifts both missed photos and false alarms."]
    ]
   },
   {
    "q": "Why does the website warn you against repeatedly going back to Lesson 7 to tweak settings after opening the sealed test?",
    "o": [
     ["Because the model remembers the test photos each time you open the test.", false, "Opening the test does not train the model. The problem is you: you start choosing settings that happen to suit those photos."],
     ["Because peeking and tweaking slowly turns the test set into more training, making the final score misleading.", true, "Once you change your model based on test answers, the test is no longer a fair surprise exam."],
     ["Because the test photos change each time, so the scores cannot be compared.", false, "The same photos are used each time. That is why tuning to them is misleading."]
    ]
   },
   {
    "q": "Even after keeping duplicate patches together and running five-fold cross-validation, why should these test scores still be treated as optimistic?",
    "o": [
     ["Because the dataset has no patient IDs and labels are per photo, not per cell.", true, "Without patient IDs, two different photos from the same patient could still sit in both training and testing, making the model’s job slightly easier than meeting a brand-new patient."],
     ["Because we removed the black annotation boxes in Lesson 4.", false, "Removing annotation boxes actually made the score more honest, not optimistic."],
     ["Because five folds is too few to calculate sensitivity.", false, "Five folds gives a good view of variation; the optimism comes from missing patient IDs and whole-photo labels."]
    ]
   }
  ],
  "recap": "We open the sealed test once at the end to measure sensitivity (sickled photos caught), specificity (normal photos cleared), and false alarms as we move the threshold slider. Five-fold cross-validation repeats the exam five times to check how much the score varies by luck. Because the dataset has no patient IDs and labels are per photo rather than per cell, these scores are likely to be optimistic and must never be used for medical diagnosis.",
  "min": 21,
  "todo": [
   {
    "h": "Open the sealed test",
    "do": "Press “Open the test photos” (if the button is missing, go back to Lesson 7 and train a model first).",
    "notice": "The counter records that you opened the test, and the four answer counts appear along with your Lesson 3 score beside the model’s score in You against the model.",
    "meaning": "Open the test only when you are happy with your settings. Going back to Lesson 7 to tweak settings after looking slowly turns the test into more training."
   },
   {
    "h": "Move the threshold slider",
    "do": "Drag the threshold slider slowly to the left (lower percentage), then slowly to the right (higher percentage).",
    "notice": "Dragging left drops the number of missed sickled photos (raising sensitivity), while false alarms go up (lowering specificity). Dragging right does the opposite.",
    "meaning": "For a screening tool, missing a real sickled photo is usually the costlier mistake, so people often choose a lower threshold, even if it brings more false alarms."
   },
   {
    "h": "Study the model’s mistakes",
    "do": "Tap one of the mistake photos shown after opening the test to enlarge it.",
    "notice": "You can see the actual blood smear photo that fooled the model.",
    "meaning": "Numbers never tell you why a model fails, but looking at the photos often does (blurry cells, unusual lighting, or only one tiny sickled cell near the edge)."
   },
   {
    "h": "Check if the score was luck",
    "do": "Press “Run 15 trainings” and wait for the dots to appear.",
    "notice": "Five dots appear for each of three set-ups: duplicates together, shuffled, and colours only.",
    "meaning": "The spread of the dots in a row shows how much the score varies by chance. Then compare the first two rows. If the shuffled row is higher, the extra may be credit for remembering duplicates. If they look alike, leaks did not help this small model much. Remember, as the What these scores cannot prove panel notes, this dataset has no patient IDs (so different photos from the same patient may still sit on both sides) and labels are per photo, not per cell. Treat the scores as likely to be optimistic."
   }
  ]
 },
 "real": {
  "goal": "You will be able to connect every idea you learned to the real training program, make a prediction for the full run, and explain what fine-tuning does differently from your browser training.",
  "plan": [
   "Moving from your browser to the full run (2 minutes)",
   "Code, fine-tuning, augmentation, and prediction (3 minutes)",
   "Worked example: 1,280 weights vs. 2.2 million weights (2 minutes)",
   "Walking through your cleaned list, prediction, and the 7 code pieces (6 minutes)",
   "Check questions (3 minutes)",
   "Glossary of every new word from Lessons 1 to 9 (3 minutes)"
  ],
  "intro": ["Imagine you hired a general photographer to take pictures of birds. In Lesson 7, you kept their camera lens locked and only taught them how to sort the final prints into two piles. Now, imagine letting them adjust the focus, zoom, and colour filters inside the camera itself so it is built specifically for spotting tiny feathers.", "That is the leap from your browser to the real project. Everything you cleaned in Lessons 4 and 5 now can feed into a full training run outside the browser. You already know almost every idea inside the program that runs it."],
  "words": [
   ["Code", "A written recipe for a computer, using exact step-by-step instructions instead of everyday sentences. It is the text file that tells the computer which photos to load, how to train, and how to test.", "On the screen, you can read seven short pieces of Python code from crescent/train.py in the “Read the training code” panel, each paired with a plain English sentence."],
   ["Fine-tuning", "Taking a chef who already knows general cooking and letting them relearn every single spice habit specifically for one regional dish. In Lesson 7, you trained only the last layer (1,280 weights); fine-tuning lets the model adjust all of MobileNetV2’s roughly 2.2 million weights so even the earlier picture-reading layers adapt to blood cells.", "On the screen, this happens in the full run described in the “Start the run” panel."],
   ["Augmentation", "Turning, flipping, or changing the colours of a flashcard so you learn to recognise the word even from a new angle. It is creating slightly changed copies of your training photos during training so the model learns patterns instead of memorising exact pixels (preventing overfitting from Lesson 7).", "On the screen, it is the third short piece of code in the “Read the training code” panel."],
   ["Prediction", "Writing down your guess for the weather before looking out the window. It is the test AUC score (from Lesson 7) that you expect the full run to achieve before it finishes.", "On the screen, you type your guess into the box labelled “My prediction for the full run’s test AUC, in %”."]
  ],
  "example": [
   ["p", "Compare what changed inside MobileNetV2 between Lesson 7 and Lesson 9:"],
   ["u", "Lesson 7 (Browser transfer learning): Only the final decision layer moves. That is 1,280 weights plus 1 bias. It runs in a few seconds right in your browser."],
   ["u", "Lesson 9 (Full fine-tuning): Every layer inside MobileNetV2, from the first edge-spotters to the final decision layer, adjusts together. That is roughly 2.2 million weights. It takes too long for a phone, so it runs outside the browser, using PyTorch."]
  ],
  "qs": [
   {
    "q": "What does fine-tuning do in the full run that your browser training in Lesson 7 did not?",
    "o": [
     ["It uses more test photos to train the model.", false, "The test photos still stay sealed until the final test step."],
     ["It also adjusts the earlier layers inside MobileNetV2 that read the picture (all ~2.2 million weights).", true, "Browser training only adjusted the final layer (1,280 weights). Fine-tuning lets every layer adapt specifically to blood cells."],
     ["It removes the need for labels completely.", false, "The model still needs labels to measure its loss and learn."]
    ]
   },
   {
    "q": "Why does the full training code use augmentation during training?",
    "o": [
     ["To give the model slightly varied versions of training photos so it memorises less and generalises better.", true, "Changes like flips, turns and colour shifts force the model to focus on true cell shapes rather than exact pixel positions."],
     ["To draw black annotation boxes around sickled cells.", false, "We removed black annotation boxes in Lesson 4 because they cause label leakage."],
     ["To add new blood photos from other patients.", false, "Augmentation only changes the photos you already have. It cannot add new patients."]
    ]
   },
   {
    "q": "Why does the page ask you to write down your predicted test AUC before the full run finishes?",
    "o": [
     ["Because the program uses your prediction as a target and stops when it gets there.", false, "The program never sees your prediction. It is only for you to compare afterwards."],
     ["Because comparing your guess with the real result helps you learn whether fine-tuning helped as much as you expected.", true, "Making a clear prediction beforehand stops you from fooling yourself afterward (“I knew it would get that score”)."],
     ["Because the prediction replaces the test score if the run fails.", false, "A guess can never stand in for a measured score."]
    ]
   }
  ],
  "recap": "The full training run takes your cleaned photo list from Lessons 4 and 5 and runs fine-tuning outside the browser, adjusting all ~2.2 million weights inside MobileNetV2 instead of only the last layer. Every piece of Python code in crescent/train.py is just one of the familiar steps you already learned: pretrained weights, five folds, augmentation, loss, gradient descent, validation, and final testing. Writing down your prediction before the run finishes lets you honestly compare what you expected with what really happened.",
  "min": 19,
  "todo": [
   {
    "h": "Review your cleaned photo list",
    "do": "Read how many photos you kept, after your box choices (Lesson 4) and duplicate choices (Lesson 5).",
    "notice": "You can press Copy CSV to take a copy of the list (a CSV is a simple table file). Your decisions save by themselves, so you do not have to.",
    "meaning": "Your own eye decided which photos the full run would train on."
   },
   {
    "h": "Make a prediction and start the run",
    "do": "First make sure you finished the doubtful duplicate pairs in Lesson 5. Then type your best guess into the box “My prediction for the full run’s test AUC, in %”. Finally, start the run with the steps in the “Start the run” panel.",
    "notice": "The full run takes much longer than the training in your browser. A computer with a GPU (a chip that is good at this kind of sum) is faster.",
    "meaning": "Writing down a prediction before seeing the result helps you check your intuition against reality once the score comes back."
   },
   {
    "h": "Read the seven pieces of code slowly",
    "do": "Read the plain sentence beside each of the seven short pieces of Python code from crescent/train.py. You do not need to memorise any programming symbols, read each one as a familiar idea from earlier lessons:",
    "steps": [
     "Load a pretrained network (Lesson 7): Bring in MobileNetV2 with its starting weights already learned from everyday photos.",
     "Five folds (Lesson 8): Split your cleaned duplicate groups into five folds for cross-validation.",
     "Augment (Lesson 9): Slightly tweak training photos so the model cannot easily memorise them.",
     "Loss (Lesson 2): Measure how wrong the model’s predictions are as a single penalty number.",
     "Gradient step (Lesson 2): Nudge all 2.2 million weights slightly downhill to lower the loss.",
     "Validation check (Lesson 6 & 7): Score the model on the validation photos after each epoch, and keep the best weights.",
     "Final test (Lesson 8): Open the held-out test fold to report an honest test AUC."
    ],
    "notice": "Every single piece of code matches one of the ideas you already practised with your own hands.",
    "meaning": "Real machine learning code is not magic. It is the exact same workflow written down for a computer to repeat."
   }
  ]
 }
};
