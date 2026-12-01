// Links to the project stories of the standalone site. Each of these projects has a page of its own, next to the
// show, at projects/<id>/. The link goes to the front of the project's links, so the project's name in a scene
// card, which opens the first link, opens the story, and the index of all projects lists it first.
(function () {
  var stories = [
    'energiewende-monitor', 'anac-appalti-dbt', 'netzlast-prognose', 'qs-baustelle', 'e-rechnung-eingang',
    'pixels-to-islands', 'ml-demos', 'rag-pruefstand', 'support-ticket-analytics', 'sales-performance-dashboard',
    'energie-sql-bench', 'facial-recognition-attendance', 'excel-reporting-automation'
  ];
  var projects = SHOW.content.projects;
  for (var i = 0; i < stories.length; i++) {
    var found = null;
    for (var j = 0; j < projects.length; j++) if (projects[j].id === stories[i]) found = projects[j];
    if (!found) { console.error('content-site.js: no project with the id ' + stories[i]); continue; }
    found.links.unshift({ label: 'Project story', href: 'projects/' + stories[i] + '/' });
  }
})();
