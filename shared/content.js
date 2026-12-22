// All words shown on this page.
export const person = {
  name: 'Hari Charan Perla', short: 'Hari Perla', role: 'Triage Manager, Autonomy, at Rivian', place: 'Palo Alto, CA',
  line: 'I build the pipelines that find the failure before the driver does.',
  email: 'perlaharicharan@gmail.com', linkedin: 'https://www.linkedin.com/in/hari-perla-68561528/', github: 'https://github.com/hariperla',
};

export const y2026 = [
  { t: 'VLM and LLM triage for AEB', n: '90%', k: 'minimum confidence to tag automatically', when: 'May to December', d: 'Wrote the design and helped take it from proof of concept to production. The models read drive-data summaries and images from automatic emergency braking events, then write the label to Polaris.' },
  { p2p: true, t: 'LAVA and LDM ticket triage', n: '98%', k: 'accuracy on auto-filed tickets', when: 'October to December', d: 'Moved LDM ticket classification into scheduled LAVA runs that draw on past tickets and send uncertain cases to a person. In the December dry run it filed 74% on its own.' },
  { p2p: true, t: 'LAVA rulings for critical drive events', n: '1.5 s', k: 'to load a reviewer’s picks, from 25–30 s', when: 'November to December', d: 'Created the review checklist, a shared format for decisions and automatic import of finished reviews, then made LAVA much faster to use.' },
  { t: 'Bug-scanner tickets, automated and audited', n: '50%+', k: 'fewer active bug-scan tickets, team result', when: 'August to December', d: 'Built the path from bug scan to SYSINT ticket, with routing, duplicate detection and false-positive labels. Then audited earlier tickets against the current code.' },
  { t: 'Coredump triage and weekly report', n: '~60', k: 'autonomy engineers read it every week', when: 'All year', d: 'Added stack traces to the dashboard and fixed a version mismatch in the data behind it.' },
  { t: 'Triage quality and Tagging Audit dashboards', n: '3', k: 'views: audit, review queue, accuracy', when: 'October to December', d: 'Built the views for the triage team, and coached the team on repeat mistakes.' },
];

// kind: what the scenes draw for this chapter. nums: [figure, label]. more: shown when opened.
export const chapters = [
  { id: 'rivian', nav: 'Rivian', t: 'Rivian', role: 'Triage Manager, Autonomy', when: '2022 to now',
    p: 'I lead the team that works out why an autonomy feature misbehaved, on the road and in simulation.',
    p2p: true, nums: [['80%', 'smaller backlog'], ['40%', 'faster resolution'], ['4.4 days', 'event to decision, from 33.9. Team result, 2026']],
    more: ['Lead a team of 5+ engineers across AEB, ACC/HWA, PAW, RCTW and BSW.', 'Built the autonomy triage team from zero to seven.', 'Shipped classification of true and false positives for perception and planner events, for 85–90% less manual triage.', 'Delivered safety dashboards for leadership: phantom braking, false-positive AEB, lane departures and disengagements.'] },
  { id: 'year2026', nav: '2026', t: 'What I shipped in 2026', role: 'Rivian', when: '2026', only: 'separate', p: 'Vision and language models now take the first pass on autonomy triage. People get the cases that need judgment.', projects: y2026 },
  { id: 'tools', nav: 'Rivian tools', t: 'Tools behind the triage', role: 'Rivian', when: '2022 to now', p: 'Four systems that sort events, route issues and show leadership what is happening on the road.',
    list: [
      { t: 'AEB true and false positive triage', d: 'A production Python pipeline for perception and planner events. People used to sort 70–80 a day each by hand.', s: 'Python, scikit-learn, Pandas, REST APIs' },
      { t: 'DriveQ', d: 'Fleet assignment and analytics portal. It sorts triggered logs, finds root causes with rules and vision-language models, and builds new datasets every week.', s: 'MongoDB, Databricks, MCAP, VLMs' },
      { t: 'Issue routing with DistilBERT', d: 'Requirements and proof of concept for sending each JIRA issue to the right owner before an engineer touches it.', s: 'Python, DistilBERT, Tkinter' },
      { t: 'Safety KPI dashboards', d: 'Phantom braking and false AEB per 1,000 miles, lane departures, disengagements and LCoC acceptance.', s: 'Databricks, Tableau, Streamlit, SQL' } ] },
  { id: 'lanes', nav: 'GM autonomy', t: 'General Motors', role: 'Lead Performance Engineer, Lane Localization', when: '2020 to 2022', p: 'I led lane-localization tuning for Super Cruise (L2+) and Ultra Cruise (L3).', nums: [['L2+', 'Super Cruise'], ['L3', 'Ultra Cruise']],
    more: ['Defined localization metrics and evaluation criteria across road geometries, weather and traffic.', 'Built Python analytics to process raw vehicle logs and compare performance across releases.'] },
  { id: 'patent', nav: 'GM powertrain', t: 'General Motors', role: 'Powertrain Controls Software Engineer', when: '2014 to 2019', p: 'I invented the ratio-drift control that keeps a CVT steady through cold launches and emergency braking. It runs in production transmissions.', nums: [['US 10,690,245 B2', 'patent, Ratio-Drift Control in a CVT']],
    more: ['Principal engineer for CVT control algorithms: design, calibration, validation and release.', 'Built MATLAB and C++ tooling to evaluate large validation datasets.'] },
  { id: 'cat', nav: 'Caterpillar', t: 'Caterpillar', role: 'System Software Engineer', when: '2012 to 2014', p: 'My first software moved very heavy machines.', more: ['Designed Stateflow models for sensor calibration logic on heavy-equipment platforms.', 'Ran hardware-in-the-loop testing and validation across multiple machine programs.'] },
  { id: 'own', nav: 'My projects', t: 'Built on my own time', role: 'Personal projects', when: '', p: 'Trading tools, AI agents and self-driving code.',
    list: [
      { t: 'career-ops', d: 'AI job-search system on Claude Code: offer scoring, CV generation, portal scanning and batch agents.', s: 'Node.js, Claude Code, Playwright', u: 'https://github.com/hariperla/career-ops' },
      { t: 'Smart Trading Signal Bot', d: 'Market-structure engine with multi-timeframe analysis and options strategies.', s: 'Python, TradingView', u: 'https://github.com/hariperla/Smart_Trading_Signal_Bot' },
      { t: 'Options Arena Auto-Trader', d: 'Turns a Telegram signal into a live options order, with staged rollout and risk guards.', s: 'Python, MCP, Telegram API' },
      { t: '$100K Options Backtest Engine', d: 'Tests the arena strategy on real historical options data before any money goes live.', s: 'Python, Pandas' },
      { t: 'Sensor Fusion Suite', d: 'Lidar obstacle detection, radar targets, unscented Kalman filter and 3D tracking.', s: 'C++, PCL, OpenCV', u: 'https://github.com/hariperla/SFND_Lidar_Obstacle_Detection' },
      { t: 'Self-driving car projects', d: 'Lane finding, a traffic-sign classifier and an A* route planner.', s: 'Python, TensorFlow, OpenCV', u: 'https://github.com/hariperla/CarND-Advanced-Lane-Finding' } ] },
  { id: 'skills', nav: 'Skills', t: 'Skills and education', role: '', when: '', p: 'M.S. in Electrical and Computer Engineering, Purdue University, 2009 to 2012. Udacity Nanodegrees in Self-Driving Cars and Sensor Fusion.',
    chips: [['Languages', 'Python, MATLAB, C / C++, SQL, Luau'], ['AI and ML', 'Pandas, scikit-learn, NLP with DistilBERT, model evaluation'], ['Data and cloud', 'Databricks, Tableau, Streamlit, MongoDB, AWS'], ['Autonomy', 'AEB, ACC, HWA, KPI design, Polaris, Foxglove, simulation triage'], ['Leadership', 'Program management, executive communication, PRDs, JIRA, Agile']] },
  { id: 'fun', nav: 'Off duty', t: 'When the laptop closes', role: '', when: '', p: 'Photography, movies and superheroes, Iron Man first. I also love motion graphics, web design and automating anything I have to do twice.' },
  { id: 'contact', nav: 'Contact', t: 'Say hello', role: '', when: '', p: 'Palo Alto, California.', contact: true },
];
export const shown = mode => chapters.filter(c => !c.only || c.only === mode);

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Bay drive only: marks the 2026 work that supports Point to Point (set <html data-p2p>)
const p2pOn = () => 'p2p' in document.documentElement.dataset, tag = p => p.p2p && p2pOn() ? '<em class="tag">Point to Point</em>' : '';
const about = () => p2pOn() ? '<p class="about"><strong>Point to Point</strong> is Rivian’s hands-free driving feature. You enter a destination and the vehicle handles the drive while you supervise. The results marked Point to Point come from my triage work supporting it.</p>' : '';
const proj = () => y2026.map(p => `<details name="p26"><summary><b>${esc(p.n)}</b><span>${esc(p.t)}${tag(p)}</span></summary><p><strong>${esc(p.n)} ${esc(p.k)}.</strong> ${esc(p.d)}</p></details>`).join('');
// inner HTML of one chapter card; the designs style it their own way
export function card(c, mode, H = 'h2') {
  const meta = [c.role, c.when].filter(Boolean).map(esc).join('<br>');
  return `<${H}>${esc(c.t)}</${H}>${meta ? `<p class="meta">${meta}</p>` : ''}<p class="lead">${esc(c.p)}</p>`
    + (c.nums ? tag(c) + `<dl class="nums n${c.nums.length}">${c.nums.map(([n, l]) => `<div><dt>${esc(n)}</dt><dd>${esc(l)}</dd></div>`).join('')}</dl>` : '')
    + (c.id === 'rivian' && mode === 'rolled' ? `<div class="roll"><h3>Shipped in 2026</h3>${about()}${proj()}</div>` : '')
    + (c.projects ? about() + `<div class="grid">${c.projects.map(p => `<article><b>${esc(p.n)}</b><small>${esc(p.k)}</small><h3>${esc(p.t)}</h3>${tag(p)}<p>${esc(p.d)}</p></article>`).join('')}</div>` : '')
    + (c.list ? `<div class="list">${c.list.map(p => `<details><summary>${esc(p.t)}</summary><p>${esc(p.d)}</p><p class="stack">${esc(p.s)}</p>${p.u ? `<a href="${p.u}" target="_blank" rel="noopener">View on GitHub</a>` : ''}</details>`).join('')}</div>` : '')
    + (c.chips ? `<dl class="chips">${c.chips.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${b.split(', ').map(x => `<span>${esc(x)}</span>`).join('')}</dd></div>`).join('')}</dl>` : '')
    + (c.more ? `<details class="more"><summary>What I did there</summary><ul>${c.more.map(m => `<li>${esc(m)}</li>`).join('')}</ul></details>` : '')
    + (c.contact ? `<div class="links"><a class="main" href="mailto:${person.email}">${person.email}</a><a href="${person.linkedin}" target="_blank" rel="noopener">LinkedIn</a><a href="${person.github}" target="_blank" rel="noopener">GitHub</a></div>` : '');
}
export const modeSwitch = `<fieldset class="mode"><legend>2026 projects</legend><label><input type="radio" name="mode" value="rolled" checked><span>In Rivian</span></label><label><input type="radio" name="mode" value="separate"><span>Separate</span></label></fieldset>`;
