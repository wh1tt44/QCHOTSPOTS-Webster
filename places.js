/* ============================================================
   QCHotspots shared data. Both directory.html and business.html load this.
   To add a business: add one object to the array. No new page needed.
   - Image URLs are stored WITHOUT the ?w=... part; each page adds the size.
   - vibe = single value used by the filter pills on the directory.
   - vibes = extra tags shown only on the business page.
   - All addresses, hours and reviews below are placeholders. Replace them.
   ============================================================ */
(() => {
  const wk = (weekday, thu, fri, sat, sun) => [
    { day: "Monday", hours: weekday },
    { day: "Tuesday", hours: weekday },
    { day: "Wednesday", hours: weekday },
    { day: "Thursday", hours: thu },
    { day: "Friday", hours: fri },
    { day: "Saturday", hours: sat },
    { day: "Sunday", hours: sun },
  ];
  const U = "https://images.unsplash.com/";

  window.PLACES = [
    {
      id: "roam-pour", name: "Roam & Pour", city: "Davenport", neighborhood: "Downtown Davenport",
      category: "Coffee", vibe: "This Weekend", vibes: ["Laptop friendly", "Patio"],
      isFeatured: true, hasWalkthroughVideo: true, walkthroughVideoUrl: "",
      description: "Small-batch espresso and a slow-morning patio by the river. We bake the scones every dawn.",
      image: U + "photo-1509042239860-f550ce710b93",
      gallery: [U + "photo-1495474472287-4d71bcdd2085", U + "photo-1442512595331-e89e73853f31"],
      address: "123 River Dr, Davenport, IA 52801",
      hours: wk("7 AM – 6 PM", "7 AM – 8 PM", "7 AM – 9 PM", "8 AM – 9 PM", "8 AM – 4 PM"),
      highlights: ["House-roasted beans", "Riverside patio", "Dog friendly", "Free Wi-Fi"],
      specials: ["Weekday 2–4 PM: any latte $1 off", "Saturday: live acoustic set at 6 PM"],
      links: { website: "https://example.com", instagram: "https://instagram.com/", facebook: "", menu: "https://example.com/menu" },
      reviews: [
        { id: "r1", author: "Jess M.", rating: 5, date: "2026-11-02", text: "Best oat latte in the Quad Cities. The patio at sunset is unreal.", vibe: "Chill, great for dates" },
        { id: "r2", author: "Marcus T.", rating: 4, date: "2026-10-18", text: "Got a lot of work done here. Gets busy Saturday mornings.", vibe: "Quiet on weekdays" },
        { id: "r3", author: "Priya S.", rating: 5, date: "2026-09-27", text: "The scones sell out fast, so go early. Staff remembered my order the second visit.", vibe: "Friendly, cozy" },
      ],
    },
    {
      id: "bass-street-tacos", name: "Bass St. Street Tacos", city: "Moline", neighborhood: "",
      category: "Food & Drinks", vibe: "Tonight", vibes: ["Family run", "Casual"],
      isFeatured: true, hasWalkthroughVideo: true, walkthroughVideoUrl: "",
      description: "Family-run taco window with handmade tortillas, al pastor off the spit and a salsa bar you can’t skip.",
      image: U + "photo-1565299585323-38d6b0865b47",
      gallery: [],
      address: "456 Bass St, Moline, IL 61265",
      hours: wk("11 AM – 9 PM", "11 AM – 9 PM", "11 AM – 11 PM", "11 AM – 11 PM", "12 PM – 7 PM"),
      highlights: ["Handmade tortillas", "Al pastor", "Salsa bar"],
      specials: ["Tuesday: $2 tacos"],
      links: { website: "", instagram: "https://instagram.com/", facebook: "", menu: "" },
      reviews: [],
    },
    {
      id: "district-vinyl-lounge", name: "District Vinyl Lounge", city: "Rock Island", neighborhood: "",
      category: "Nightlife", vibe: "This Weekend", vibes: ["Low light", "Cocktails"],
      isFeatured: true, hasWalkthroughVideo: false, walkthroughVideoUrl: "",
      description: "Listening-room bar spinning vinyl all night. Craft cocktails, low light, no TVs.",
      image: U + "photo-1514525253161-7a46d19cd819",
      gallery: [],
      address: "789 2nd Ave, Rock Island, IL 61201",
      hours: wk("Closed", "5 PM – 11 PM", "5 PM – 1 AM", "5 PM – 1 AM", "4 PM – 10 PM"),
      highlights: ["Vinyl-only sound", "Craft cocktails", "No TVs"],
      specials: ["Friday: guest DJ"],
      links: { website: "", instagram: "https://instagram.com/", facebook: "", menu: "" },
      reviews: [],
    },
    {
      id: "riverbend-roasters", name: "Riverbend Roasters", city: "Bettendorf", neighborhood: "",
      category: "Coffee", vibe: "Tonight", vibes: ["Laptop friendly"],
      isFeatured: false, hasWalkthroughVideo: true, walkthroughVideoUrl: "",
      description: "Local roaster with a quiet back room for laptops and a pour-over menu that changes weekly.",
      image: U + "photo-1495474472287-4d71bcdd2085",
      gallery: [],
      address: "321 State St, Bettendorf, IA 52722",
      hours: wk("6:30 AM – 5 PM", "6:30 AM – 5 PM", "6:30 AM – 6 PM", "7 AM – 6 PM", "7 AM – 3 PM"),
      highlights: ["Weekly pour-over menu", "Quiet back room"],
      specials: [],
      links: { website: "", instagram: "", facebook: "", menu: "" },
      reviews: [],
    },
    {
      id: "village-tap-arcade", name: "Village Tap & Arcade", city: "Davenport", neighborhood: "",
      category: "Nightlife", vibe: "This Weekend", vibes: ["Games", "Craft beer"],
      isFeatured: false, hasWalkthroughVideo: false, walkthroughVideoUrl: "",
      description: "Twenty taps, forty cabinets and a pinball league every Thursday. Bring quarters or don’t.",
      image: U + "photo-1572116469696-31de0f17cc34",
      gallery: [],
      address: "654 Main St, Davenport, IA 52801",
      hours: wk("4 PM – 11 PM", "4 PM – 12 AM", "2 PM – 1 AM", "12 PM – 1 AM", "12 PM – 10 PM"),
      highlights: ["20 taps", "40 cabinets", "Thursday pinball league"],
      specials: ["Thursday: pinball league night"],
      links: { website: "", instagram: "", facebook: "", menu: "" },
      reviews: [],
    },
    {
      id: "quad-noodle-bar", name: "Quad Noodle & Dumpling", city: "East Moline", neighborhood: "",
      category: "Food & Drinks", vibe: "Tonight", vibes: ["Quick bite"],
      isFeatured: false, hasWalkthroughVideo: false, walkthroughVideoUrl: "",
      description: "Hand-pulled noodles and pan-fried dumplings, made in front of you. Fast and filling.",
      image: U + "photo-1555126634-323283e090fa",
      gallery: [],
      address: "987 15th St, East Moline, IL 61244",
      hours: wk("11 AM – 9 PM", "11 AM – 9 PM", "11 AM – 10 PM", "11 AM – 10 PM", "Closed"),
      highlights: ["Hand-pulled noodles", "Pan-fried dumplings"],
      specials: [],
      links: { website: "", instagram: "", facebook: "", menu: "" },
      reviews: [],
    },
  ];
})();

/* Owner-approved listings (saved by owner.html) are merged in here.
   Demo only: they live in this browser. Replace with a server fetch. */
try {
  const approved = JSON.parse(localStorage.getItem("qch:approved") || "[]");
  if (Array.isArray(approved)) approved.forEach((p) => {
    if (p && p.id && !window.PLACES.some((x) => x.id === p.id)) window.PLACES.push(p);
  });
} catch (e) { /* storage unavailable */ }
