// The words of the two scenes of the long ending. They are put in just before the last scene, so the show's
// own word file stays as it is. Both scenes look back on the journey and carry no projects of their own.
(function () {
  var list = SHOW.content.scenes;
  var at = list.length;
  for (var i = 0; i < list.length; i++) if (list[i].id === 'wall') at = i;
  list.splice(at, 0,
    { id: 'orbit', title: 'The planets', rail: 'The planets', step: 'The planets', kind: '',
      say: 'Seen from far away, all nine kinds of work are one small system, and the row has passed every one.',
      work: 'Nine kinds of work and 26 projects, seen as one system.',
      screens: [
        'Nine planets circle the data, one for each kind of work.',
        'The row falls in like a comet and swings past a planet.',
        'Every planet has one moon for each project of its kind.',
        'From above: nine orbits, 26 moons, and the one path the row took.'],
      labels: [
        { anchor: 'star', text: 'the data', from: 0.13, to: 0.26 },
        { anchor: 'planet', text: 'one kind of work', from: 0.28, to: 0.46 },
        { anchor: 'moons', text: 'one moon for each project', from: 0.48, to: 0.66 },
        { anchor: 'path', text: 'the way the row took', from: 0.68, to: 0.8 }] },
    { id: 'loom', title: 'The thread', rail: 'The thread', step: 'The thread', kind: '',
      say: 'The row is a thread now, and what it passed is woven into one cloth, row by row.',
      work: 'Every result is made row by row, and every row can be followed back.',
      screens: [
        'Loose threads hang from a loom, one for each column.',
        'The shuttle carries the row across, and a clean table grows.',
        'A day of demand and a chart appear in the weave.',
        'The finished cloth hangs over the square; its grid is the plan of a city.'],
      labels: [
        { anchor: 'threads', text: 'one thread for each column', from: 0.13, to: 0.26 },
        { anchor: 'shuttle', text: 'one pass, one row', from: 0.28, to: 0.46 },
        { anchor: 'cloth', text: 'woven from example data', from: 0.48, to: 0.66 },
        { anchor: 'edge', text: 'the same thread in every row', from: 0.68, to: 0.8 }] }
  );
})();
