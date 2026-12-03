/* The five neighbourhood promises share people, places and tangible outcomes. */
window.WonderStories = Object.freeze([
  {
    place: 'Applause Alley', title: 'A gig for everyone', beneficiary: 'Sister June',
    promise: 'Open the free gig.', obstruction: 'An inspector demands an applause permit.',
    opening: 'Sister June has a band and a stage. An inspector wants a permit for every clap.',
    outcome: 'Sister June played a free gig.', unit: 'seat', units: 'seats', goal: 24,
    hit: 'Another row can hear June.', leak: 'An inspector ropes off a row.', misfire: 'The band misses a beat.',
    returning: 'Sister June and her band'
  },
  {
    place: 'Marigold Yard', title: 'The shared garden', beneficiary: 'Bea',
    promise: 'Plant the shared garden.', obstruction: 'The seed inspector seals the beds.',
    opening: 'June brings seeds from the gig. Bea has the beds ready, but every seed needs a form.',
    outcome: 'Bea and June planted the shared garden.', unit: 'garden bed', units: 'garden beds', goal: 6,
    hit: 'Bea opens a bed for planting.', leak: 'A bed goes behind tape.', misfire: 'Bea sets down her trowel.',
    returning: 'June brings seeds from the gig.'
  },
  {
    place: 'Ladle Lane', title: 'Lunch is on us', beneficiary: 'Sol',
    promise: 'Serve the street lunch.', obstruction: 'The Ladle Office caps soup portions.',
    opening: 'Bea brings the harvest to Sol. The Ladle Office insists on one spoonful per person.',
    outcome: 'Sol cooked a free street lunch.', unit: 'meal', units: 'meals', goal: 30,
    hit: 'Sol fills more bowls.', leak: 'A serving hatch gets taped shut.', misfire: 'A soup volunteer stops serving.',
    returning: 'Bea brings vegetables from the garden.'
  },
  {
    place: 'Lantern Crossing', title: 'A route for everyone', beneficiary: 'Kit',
    promise: 'Open the step-free route.', obstruction: 'A tape clerk blocks the level crossing.',
    opening: 'Sol feeds the procession. Kit, the green-vested steward, marks a step-free route with a clipboard.',
    outcome: 'Kit opened a step-free procession route.', unit: 'crossing', units: 'crossings', goal: 4,
    hit: 'Kit opens the way.', leak: 'A clerk tapes off the crossing.', misfire: 'Kit pauses the procession.',
    returning: 'Sol brings lunch for the stewards.'
  },
  {
    place: 'Wonder Square', title: 'One big street party', beneficiary: 'The neighbourhood',
    promise: 'Open the neighbourhood festival.', obstruction: 'The ministry tapes up the festival stalls.',
    opening: 'June brings the music, Bea the flowers, Sol the food and Kit a route everyone can use.',
    outcome: 'The neighbours opened their festival together.', unit: 'festival stall', units: 'festival stalls', goal: 8,
    hit: 'Another festival stall opens.', leak: 'A stall disappears behind tape.', misfire: 'A festival helper stops to regroup.',
    returning: 'June, Bea, Sol and Kit return together.'
  }
].map(Object.freeze));
