import { areas, population, lines, stops, districts } from './data.js'
import { trips, peakGap } from './service.js'
const tripCount = lines.reduce((sum, line, i) => sum + trips(line, i).length, 0)
export const intervals = [
  ['Alki Point', 15],
  ['Beacon Hill', 10],
  ['Capitol Hill', 4],
  ['Fremont–Ballard', 9],
  ['Green Lake', 7],
  ['James Street', 3],
  ['Phinney Avenue', 8],
  ['South Park', 10],
  ['West Seattle', 30],
  ['Yesler Way', 3],
]
export const sources = {
  hillNotice: [
    'Seattle Daily Times, November 16, 1901, clipping on p. 54',
    'https://seattle.gov/documents/departments/neighborhoods/historicpreservation/landmarks/landmarkspreservationboard/meetingdocuments/cayton-revelshouse_nom_application.pdf#page=54',
  ],
  star: [
    'The Seattle Star, April 12, 1919, p. 7',
    'https://tile.loc.gov/storage-services/service/ndnp/wa/batch_wa_alki_ver01/data/sn87093407/00200290781/1919041201/0574.pdf#page=1',
  ],
  operations: [
    'T. F. Murphine, Seattle Municipal Lines, Electric Railway Journal, Nov–Dec 1919, p. 897',
    'https://archive.org/download/electricrailwayj54mcgrrich/page/897.jpg',
  ],
  accounts: [
    'City comptroller’s accounts in Paul H. Douglas, 1921, table II, p. 470',
    'https://archive.org/download/jstor-1823304/1823304.pdf#page=17',
  ],
  hours: [
    'Seattle operating statistics for 1922, Electric Railway Journal, May 19, 1923, p. 862',
    'https://archive.org/download/electricrailwayj61mcgrrich/page/n241.jpg',
  ],
  firstLast: [
    'Seattle Municipal Railway News, April 22, 1919, transcription by Rob Ketcherside',
    'https://www.zombiezodiac.com/rob/hplb/content/history/seattle_municipal_railway_news_13.html',
  ],
  elevated: [
    'Seattle Municipal Railway News, September 5, 1919, transcription by Rob Ketcherside',
    'https://www.zombiezodiac.com/rob/hplb/content/history/seattle_municipal_railway_news_142.html',
  ],
  firstPike: [
    'Webster & Stevens, Traffic at First and Pike, 1919, MOHAI 6183',
    'https://commons.wikimedia.org/wiki/File:Traffic_at_First_and_Pike,_1919_(MOHAI_6183).jpg',
  ],
  opening: [
    'The Seattle Times, April 1, 1919, p. 10, quoted by HistoryLink',
    'https://www.historylink.org/File/2535',
  ],
  raymer: [
    'Raymer’s Dictionary of Greater Seattle, 1910, p. 110',
    'https://upload.wikimedia.org/wikipedia/commons/1/1e/Raymer%27s_dictionary_of_greater_Seattle._%28IA_raymersdictionar00unse_0%29.pdf#page=114',
  ],
  later: [
    'Mike Bergman on 1930s service, Seattle magazine',
    'https://seattlemag.com/food-and-culture/seattles-streetcar-era/',
  ],
  bulletins: [
    'Municipal railway bulletins, series 5700-03',
    'https://archives.seattle.gov/finding-aids/repositories/2/resources/1025',
  ],

  pse: [
    'Washington State Interurban Railways, station list, p. 1',
    'https://railwaystationlists.co.uk/pdfs/pdfusaiu/washingtonstateinterurbanrlys.pdf#page=1',
  ],
  endolyne: [
    'City of Seattle, Endolyne Station, p. 9',
    'https://www.seattle.gov/documents/departments/neighborhoods/historicpreservation/landmarks/relateddocuments/DesRptKenneySeaviewBldg.pdf#page=9',
  ],
  osm: ['OpenStreetMap contributors, ODbL 1.0', 'https://www.openstreetmap.org/copyright'],
  extract: [
    'Geofabrik Washington extract',
    'https://download.geofabrik.de/north-america/us/washington.html',
  ],
  crossing: [
    'Pacific Northwest Railroad Archive, 8th Avenue South bridge',
    'https://atom.pnrarchive.org/index.php/seattle-municipal-railway-track-seattle-washington-circa-1920-26',
  ],
  peak: [
    'Clay Eals on Mike Bergman’s streetcar history',
    'https://pauldorpat.com/2021/10/21/seattle-now-then-streetcar-and-cable-car-broadway-and-james-1940/',
  ],
  scope: [
    'David B. Williams on electric and cable cars',
    'https://streetsmartnaturalist.substack.com/p/a-streetcar-named-seattle',
  ],
  yesler: ['HistoryLink, Seattle street railways', 'https://www.historylink.org/File/2707'],
  early: [
    'WSU Press, Seattle’s Streetcar Era',
    'https://wsupress.wsu.edu/product/seattles-streetcar-era/',
  ],
  city: ['HistoryLink, municipal purchase', 'https://www.historylink.org/File/2535'],
  track: [
    'January 1920 municipal track plan, MOHAI 15177',
    'https://commons.wikimedia.org/wiki/File:Track_System_of_Seattle_Municipal_Street_Railway_map,_January_1920_(MOHAI_15177).jpg',
  ],
  census: [
    'City of Seattle, census totals',
    'https://www.seattle.gov/Documents/Departments/OPCD/Demographics/DecennialCensus/1900to2000DecennialPopulationOverview.pdf#page=1',
  ],
  density: [
    'Calvin F. Schmid, 1910 density map, reprinted on p. 139',
    'https://files.eric.ed.gov/fulltext/ED437334.pdf#page=138',
  ],
  archive: [
    'Municipal Archives, railway reports',
    'https://archives.seattle.gov/finding-aids/repositories/2/resources/322',
  ],
  news: [
    'Jules James, Eastlake News, summer 2013, pp. 11 to 15',
    'https://static1.squarespace.com/static/5f441d9fbeba2b21e19d8ea0/t/605b9c4c3b1fad4672e9e252/1616616529487/2013SummerV2.pdf#page=12',
  ],
  ballard: [
    'City of Seattle, Ballard Library, p. 5',
    'https://www.seattle.gov/documents/Departments/Neighborhoods/HistoricPreservation/Landmarks/RelatedDocuments/DesRptBallardLibrary.pdf#page=5',
  ],
  phinney: [
    'Seattle Design Commission, Greenwood, p. 17',
    'https://www.seattle.gov/Documents/Departments/OPCD/DesignCommission/GreenwoodPhinneyLandbankedSite/SeattleDesignCommission-2016.12.01GreenwoodPhinneyLandbankedSitePresentation.pdf#page=17',
  ],
  hill: ['HistoryLink, Queen Anne counterbalance', 'https://historylink.org/File/20746'],
  cross: [
    'City of Seattle, Wallingford survey, p. 54',
    'https://www.seattle.gov/documents/Departments/Neighborhoods/HistoricPreservation/HistoricResourcesSurvey/context-wallingford.pdf#page=54',
  ],
  capitol: [
    'City of Seattle, Cooper House, p. 2',
    'https://www.seattle.gov/documents/departments/neighborhoods/historicpreservation/landmarks/relateddocuments/cooper-house-designation.pdf#page=2',
  ],
  pergola: ['HistoryLink, Pioneer Square pergola', 'https://www.historylink.org/File/2944'],
  west: ['HistoryLink, West Seattle Junction', 'https://www.historylink.org/File/8725'],
  beacon: [
    'City of Seattle, Beacon Hill survey, pp. 20 and 31',
    'https://www.seattle.gov/documents/departments/neighborhoods/historicpreservation/historicresourcessurvey/context-beacon-hill.pdf#page=20',
  ],
  south: [
    'City of Seattle, South Park survey, p. 45',
    'https://www.seattle.gov/Documents/Departments/Neighborhoods/HistoricPreservation/HistoricResourcesSurvey/context-south-park.pdf#page=45',
  ],
  rainier: [
    'City of Seattle, Columbia City survey, p. 23',
    'https://seattle.gov/documents/departments/neighborhoods/historicpreservation/historicresourcessurvey/context-columbia-city.pdf#page=23',
  ],
  wreck: ['HistoryLink, Green Lake car 721, January 1920', 'https://www.historylink.org/File/4228'],
}
export const cite = (id) =>
  '<a target="_blank" rel="noopener" href="' + sources[id][1] + '">' + sources[id][0] + ' ↗</a>'
const table = (columns, rows) =>
  '<table><thead><tr>' +
  columns.map((name) => '<th>' + name + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows
    .map((row) => '<tr>' + row.map((value) => '<td>' + value + '</td>').join('') + '</tr>')
    .join('') +
  '</tbody></table>'
const number = (value) => value.toLocaleString('en-US')
export const history = `
<h3 id="peak-summary">Seattle at its peak</h3>
<p>In 1919 Seattle’s streetcars and cable cars carried an estimated <b>133 million trips</b>. That averages about 364,400 trips per day. A daily rider could account for hundreds of trips a year. The published totals leave the treatment of transfers unclear. The peak is a published estimate. The network map and individual line counts are reconstructions.</p>
<p>${cite('peak')} · ${cite('scope')}</p>
<p>Horses pulled Seattle’s first streetcars along Second Avenue in 1884. Cables followed in 1887 and electric traction in 1889. By 1910 the network carried 103 million rides a year. Tracks brought buyers to new subdivisions. In West Seattle, two lines met at California and Alaska in 1907. A business district grew around the transfer point.</p>
<p>${cite('yesler')} · ${cite('early')} · ${cite('west')}</p>
<p>The city took over the main private network in spring 1919. April 1 was its first full day of operation. Debt from the purchase and competition from automobiles strained the railway. By 1928 annual municipal boardings had fallen to 68.8 million. Motor buses and electric trolleybuses replaced the old lines. The last streetcar ran on April 13, 1941.</p>
<p>${cite('city')} · ${cite('news')} · ${cite('yesler')}</p>
<p><a id="download" href="research.csv" download="seattle-1919.csv">Download research data and sources (CSV)</a><br><a id="geo-download" href="network.geojson" download="seattle-1919.geojson">Download reconstructed routes and stops (GeoJSON)</a></p>
<h3 id="geography">Reading the map</h3>
<p>The ${cite('track')} guides this reconstruction of ${lines.length} corridors and ${Object.keys(stops).length} locations. Select a stop to see the modern OpenStreetMap reference point. A historical source may document an intersection or terminus without specifying the exact platform. Letters and colors are map keys.</p>
<p>Streets, water and parks come from ${cite('osm')} via the ${cite('extract')} dated December 18, 2026. The map uses a local projection centered on Seattle. It omits freeways and simplifies smaller features. Shorelines and streets have changed since 1919.</p>
<p>Lines follow present-day street centers as a guide to the historical corridors. Alternating colors indicate shared segments. Alignments between stops are estimates, particularly on former rights of way near Georgetown, the ${cite('crossing')}, Westlake, Endolyne and Leschi. The South Park route follows the ${cite('pse')} along First Avenue South. See the ${cite('endolyne')} for the old southern terminus. Download the coordinates in the research CSV.</p>
<p>The map shows selected routes and passenger stops after the University Bridge opened in July 1919. It includes the separate Rainier Valley railway to Rainier Beach. It omits its extension to Renton, regional interurbans and some local service. The Madison corridor combines electric and cable segments. A continuous colored line can include a change of car.</p>
<p>Alki (A) and Fauntleroy (W, West Seattle) cars shared First Avenue between Washington and Virginia streets. The September railway bulletin describes this route. A 1919 photograph shows the tracks at First and Pike, two blocks west of the Third Avenue stop on this map. The passenger stop at First and Pike is an estimate.</p>
<p>${cite('elevated')} · ${cite('firstPike')}</p>
<p>Queen Anne (Q) follows First Avenue here based on the 1910 guide to West Queen Anne service. Its downtown stops and turnaround are estimates. The photo’s route numbers are separate from this map’s letter codes.</p>
<p>Ballard to University (X) connects at NE 40th based on an Eastlake account of the transfer. The approach along University Way and the short connection from Martin Street to Eastlake Avenue are approximate.</p>
<p>${cite('raymer')} · ${cite('news')}</p>
<p>Choose a stop to see its evidence. A documented location may be a platform, junction or operating stop. For example, the Green Lake car picked up passengers at N 42nd and had to stop for safety at N 39th. Other positions are estimates along documented routes. The transfer symbols group nearby connections.</p>
<p>${cite('wreck')} · ${cite('news')} · ${cite('rainier')}</p>
<h3 id="model">Daily rides by corridor</h3>
<p>The model takes 133 million trips, divides by 365, multiplies by the share shown for each line and rounds to the nearest hundred. The table rounds fractional weights to two decimals. I could locate the ${cite('archive')} but could not verify a complete 1919 breakdown. In 1922 Eastlake carried 9.7 million of 97.5 million boardings. I applied that share to University service as a rough proxy. The 1923 press reported over six million annual trips on the Queen Anne counterbalance alone. That segment covers only part of the Queen Anne corridor.</p>
<p>${cite('news')} · ${cite('hill')}</p>
<p>I assigned 80% of the 1919 daily average to the other 16 corridors. Each included district splits its population weight equally across the letters in the population table. I scaled those sums to fit the 80% pool. Downtown is a common destination, so its weight is excluded. The model uses the 1922 share for University service and excludes Eastlake and the University District from the population pool. The remaining roughly 10% allows for omitted routes. The 80% is an assumption. The published peak does not specify whether it included the private Rainier line. Its share here is illustrative.</p>
${table(
  ['Corridor', 'Est. rides/day', 'Share calculation', 'Route evidence'],
  lines.map((l) => [l.id + ' · ' + l.name, number(l.daily), l.calc, cite(l.ref)]),
)}
<h3 id="population">Population near the peak</h3>
<p>The 1920 census counted 315,312 residents in Seattle. District figures use rough visual weights from Schmid’s 1910 dot map. Each dot stood for 100 residents. I estimated relative concentrations in broad areas, normalized the weights to the 1920 total and rounded to thousands. Dense dots overlap, boundaries are approximate and growth varied. Treat these as low-confidence estimates. Stops in the same area share one estimate.</p>
<p>${cite('census')} · ${cite('density')}</p>
${table(
  ['District', 'Weight', 'Est. residents', 'Lines'],
  Object.entries(areas).map(([k, [name, weight]]) => [
    name,
    weight,
    number(population(k)),
    districts[k] || 'Excluded',
  ]),
)}
<h3 id="service">What the railway recorded</h3>
<p><b>540 streetcars</b> changed hands on April 1, 1919, with about 206 miles of track. The purchase inventory counts cars acquired. It cannot tell us how many ran at rush hour.</p>
<p>Seattle’s superintendent of public utilities reported <b>33,015,082 passengers</b> and <b>4,146,850 car-miles</b> for the first three months of city ownership. That works out to about 362,800 passenger trips a day across 91 days. The report cautions against extrapolating from that quarter. The 133 million annual figure comes from separate histories.</p>
<p>${cite('operations')}</p>
<p>For April through December 1919, the comptroller’s accounts show $4.031 million in passenger revenue. Fares paid cannot identify the number of cars or transfers.</p>
<p>${cite('accounts')}</p>
<h3>First and last cars</h3>
<p>On April 1, <i>The Seattle Times</i> reported that the first car bound for Alki left the North Seattle barn at 4:30 AM. This was a departure from a barn on takeover day. It does not tell us when the first passengers boarded.</p>
<p>${cite('opening')}</p>
<p>On April 12, a nursery advertisement directed riders to take the East Madison car to 40th. This helps locate a line, but gives no interval between cars.</p>
<p>${cite('star')}</p>
<p>The April 22 municipal bulletin lists first and last cars for Division C to Burien. The transcription gives the following clock times without AM or PM. Burien falls outside the 17 corridors shown here.</p>
${table(
  ['Division C', 'First car', 'Last car'],
  [
    ['City end', '5:20', '1:10'],
    ['Outer end', '5:30', '12:35'],
  ],
)}
<p>${cite('firstLast')}</p>
<p>In September the railway announced that Alki and Fauntleroy cars would enter the elevated line at First and Washington. Its list of stations includes Massachusetts, Holgate and Hanford. The Spokane Street transfer moved from First to Whatcom Avenue. South of Washington Street, the map uses modern reference points at King and Spokane streets to approximate the elevated route. The exact passenger stops there remain uncertain.</p>
<p>${cite('elevated')}</p>
<h3>How often did cars run?</h3>
<p>The surviving examples below come from different years. They show why the gaps between animated cars can overstate a passenger’s wait.</p>
<p>In November 1901, the <i>Seattle Daily Times</i> announced that Capitol Hill cars would run every 12 minutes in each direction from 6 AM to 12:30 AM. The 1910 guide lists four minutes for Capitol Hill. Neither schedule establishes service in 1919.</p>
<p>${cite('hillNotice')}</p>
<p>Before municipal ownership, a 1910 guide listed these intervals. Routes with similar names could have different endpoints in 1919.</p>
${table(
  ['1910 service', 'Minutes between cars'],
  intervals.map(([name, minutes]) => [name, minutes]),
)}
<p>The same 1910 guide lists overnight Green Lake departures from town at 2:25 and 3:45 AM, plus a 5:10 AM trip ending at Fremont. The animated trips use a simplified schedule.</p>
<p>${cite('raymer')}</p>
<p>For 1922, the railway reported 15,362,185 car-miles and 1,654,969 car-hours including buses. Subtracting 258,822 bus-miles and 28,463 bus-hours gives about <b>9.3 mph</b> across rail operations. The average covers the whole network and cannot establish an individual trip time.</p>
<p>${cite('hours')}</p>
<p>In the 1930s most lines ran every 10 to 15 minutes off peak, according to historian Mike Bergman. Service changed across these decades. No complete set of 1919 intervals for these corridors was verified.</p>
<p>${cite('later')}</p>
<p><b>Archival leads.</b> Seattle’s catalog lists two 1919 reports, including the comptroller’s report. The catalog descriptions and the bulletin series identify records to consult. They supply no verified departure times here.</p>
<p>${cite('archive')} · ${cite('bulletins')}</p>
<h3 id="simulation">How the animation works</h3>
<p><b>Each moving car represents a sample trip.</b> The 17 lines show ${number(tripCount)} sample trips per day. Their spacing illustrates busy and quiet periods. It cannot tell you how long a Seattle rider waited in 1919.</p>
<p>Trips usually alternate directions. Between 7 and 9 AM and between 4 and 7 PM, the gap in minutes is 32 minus estimated daily rides divided by 2,400, with a minimum of 14. At other times the model uses 32 minutes by day, 47 in the early morning and evening, and hourly overnight on B, U, G, S and W with individually timed trips in the 11 PM hour.</p>
<p>Each line has an assumed end-to-end time. Stops including the two endpoints take up to 40% of that time, capped at 108 seconds apiece. The remaining time follows the mapped distance. The gaps below combine both directions.</p>
${table(
  ['Simulated corridor', 'Trip (min)', 'Peak gap (min)'],
  lines.map((l) => [l.id + ' · ' + l.name, l.minutes, peakGap(l).toFixed(1)]),
)}
<p><a id="trips-download" href="timetable.csv" download="seattle-illustrative-trips.csv">Download the simulated timetable (CSV)</a></p>
<p>Daylight fades in from 5 to 7:30 AM and out from 5:30 to 8 PM. These hours illustrate a single day without modeling a season. Real Time advances one simulated minute per elapsed minute from your selected time.</p>
<h3 id="register">Location register</h3>
<p>The route evidence above and the municipal plan inform every estimated stop. Specific records appear below where available.</p>
${table(
  ['Location', 'Lines', 'Evidence'],
  Object.entries(stops).map(([k, s]) => [
    s.address,
    lines
      .filter((l) => l.path.includes(k))
      .map((l) => l.id)
      .join(' '),
    s.ref ? cite(s.ref) : 'Estimated',
  ]),
)}
`

const locationCount = Object.keys(stops).length
const documented = Object.values(stops).filter((s) => s.ref).length
export const confidence = `
<h3>Documented figures</h3>
<div class="figures"><div><b>540</b>cars acquired<br>April 1919</div><div><b>33.0M</b>passenger trips<br>April to June 1919</div><div><b>315,312</b>city residents<br>1920 census</div></div>
<p class="note">High confidence for the dates shown. The 540 cars were purchased together. The number in service at any moment is unknown.</p>
<h3>Estimates and confidence</h3>
<p class="note">Select a row to see the evidence. Ratings reflect source quality and how closely the records match 1919.</p>
${[
  [
    'Low',
    'Travel times and service frequency',
    'The animation uses sample trips. We verified a few departure times, but no full timetable for all 17 lines.',
    'service',
  ],
  [
    'Medium',
    '133 million annual rides',
    'Published histories agree on the peak. The treatment of transfers is unclear.',
    'peak-summary',
  ],
  [
    'Medium',
    'Routes and ' + documented + ' documented locations',
    'The January 1920 plan and other records support broad routes. The map uses modern streets for exact positions.',
    'geography',
  ],
  [
    'Low',
    locationCount - documented + ' inferred stops',
    'These intersections lie along the routes. We could not verify that cars stopped there.',
    'register',
  ],
  [
    'Low',
    'Neighborhood populations',
    'A 1910 density map guides the split of the 1920 city total among ' +
      Object.keys(areas).length +
      ' districts.',
    'population',
  ],
  [
    'Low',
    'Daily rides by line',
    'University uses a 1922 ridership share. The other lines use population estimates.',
    'model',
  ],
]
  .map(
    ([rating, title, detail, section]) =>
      `<button class="rating" data-section="${section}"><span class="${rating.toLowerCase()}">${rating}</span><span><b>${title}</b>${detail}</span><svg><use href="#chev"/></svg></button>`,
  )
  .join('')}
<h3>Sources for the recorded figures</h3>
<p>${cite('operations')}<br>${cite('census')}</p>
`
