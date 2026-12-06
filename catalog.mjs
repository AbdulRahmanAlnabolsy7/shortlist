// Fictional product cards, explicitly synthetic reviews, and a small controlled theme vocabulary.
export const themes = {
  comfort: "Comfort",
  battery: "Battery life",
  cancellation: "Noise cancellation",
  calls: "Microphone",
  portability: "Portability",
  controls: "Controls"
};

const review = (product, n, title, quote, positive, negative) => ({
  id: `${product}-r${n}`, title, quote, positive, negative
});

export const catalog = [
  {
    id: "drift", name: "Drift Air", badge: "LIGHTWEIGHT", tagline: "For commutes and long listening sessions.",
    price: 79, battery: 34, mass: 205, anc: false, color: "moss",
    reviews: [
      review("drift", 1, "Two-hour commute", "The headband stayed comfortable on my commute, and the headphones barely took up space in my bag.", ["comfort", "portability"], []),
      review("drift", 2, "Across the workweek", "One charge got me through several days. My voice sounded thin on busy-street calls.", ["battery"], ["calls"]),
      review("drift", 3, "Around the house", "The ear pads felt light after a whole album. I kept hitting the wrong button when changing tracks.", ["comfort"], ["controls"])
    ]
  },
  {
    id: "halo", name: "Halo Quiet", badge: "NOISE CANCELING", tagline: "A quieter soundtrack to busy days.",
    price: 129, battery: 28, mass: 256, anc: true, color: "blue",
    reviews: [
      review("halo", 1, "On the subway", "The noise canceling took the edge off the train rumble. The headset did feel bulky in a small bag.", ["cancellation"], ["portability"]),
      review("halo", 2, "Open-office listening", "The headset made office chatter less distracting. The ear pads felt warm after an hour.", ["cancellation"], ["comfort"]),
      review("halo", 3, "Back-to-back meetings", "My colleagues heard me clearly. I had to charge it earlier than I expected with cancellation on.", ["calls"], ["battery"])
    ]
  },
  {
    id: "orbit", name: "Orbit Studio", badge: "LONG BATTERY", tagline: "Built for long days away from a charger.",
    price: 149, battery: 52, mass: 287, anc: true, color: "clay",
    reviews: [
      review("orbit", 1, "Weekend travel", "I got through the whole weekend on one charge. The carrying case took up much of my backpack.", ["battery"], ["portability"]),
      review("orbit", 2, "Full day of listening", "A long video call and hours of music barely made a dent in the battery, but I noticed the weight by evening.", ["battery"], ["comfort"]),
      review("orbit", 3, "Working from home", "The physical buttons were easy to find, and my voice was clear on calls. The noise canceling barely changed how loud typing sounded.", ["controls", "calls"], ["cancellation"])
    ]
  },
  {
    id: "pixel", name: "Pixel Loop", badge: "COMPACT", tagline: "A compact option for an everyday bag.",
    price: 99, battery: 30, mass: 195, anc: false, color: "lilac",
    reviews: [
      review("pixel", 1, "Daily errands", "They folded small enough to fit in my tote, and the buttons were easy to find.", ["portability", "controls"], []),
      review("pixel", 2, "Walking around town", "They were easy to carry, but callers complained about the wind.", ["portability"], ["calls"]),
      review("pixel", 3, "At home", "A quiet indoor call sounded clear. The headband started pressing against my glasses after a while.", ["calls"], ["comfort"])
    ]
  }
];
