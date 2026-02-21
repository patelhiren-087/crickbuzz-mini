/*************************************************
 * ADMIN.JS — FINAL VERSION (STABLE + FULL CONTROL)
 *************************************************/

/*************************************************
 * STORAGE HELPERS
 *************************************************/
function getMatch() {
  return JSON.parse(localStorage.getItem("match"));
}
function saveMatch(match) {
  localStorage.setItem("match", JSON.stringify(match));
}

/*************************************************
 * GLOBAL STATE
 *************************************************/
const output = document.getElementById("adminOutput");
let match = getMatch();

/*************************************************
 * BASIC VALIDATION
 *************************************************/
if (!match) {
  output.innerHTML = "❌ No match scheduled.";
  throw new Error("No match scheduled");
}

/*************************************************
 * CENTRAL RENDER DISPATCHER
 *************************************************/
function render() {
  if (match.status === "scheduled") {
    renderToss();
    return;
  }

  if (match.status === "completed") {
    renderCompleted();
    return;
  }

  const inn = match.innings[match.currentInnings];

  if (inn.awaitingNextBatsman) {
    renderNextBatsmanSelection();
    return;
  }

  if (inn.isNewInnings || !inn.striker || !inn.nonStriker || !inn.bowler) {
    renderPlayerSelection();
    return;
  }

  renderInnings();
}

// initial render
render();

/*************************************************
 * TOSS
 *************************************************/
function renderToss() {
  output.innerHTML = `
    <h2 class="text-2xl text-green-400 mb-6">Toss</h2>
    <button onclick="doToss()" class="bg-green-600 px-6 py-3 rounded-xl">
      Toss Coin
    </button>
  `;
}

function doToss() {
  const teams = [match.teams.teamA, match.teams.teamB];
  const winner = teams[Math.floor(Math.random() * 2)];

  Swal.fire({
    title: `${winner.name} won the toss`,
    showDenyButton: true,
    confirmButtonText: "Bat",
    denyButtonText: "Bowl"
  }).then(res => {
    createFirstInnings(winner, res.isConfirmed ? "bat" : "bowl");
  });
}

/*************************************************
 * CREATE FIRST INNINGS
 *************************************************/
function createFirstInnings(winner, decision) {
  const A = match.teams.teamA;
  const B = match.teams.teamB;

  const battingTeam =
    decision === "bat" ? winner : winner.id === A.id ? B : A;
  const bowlingTeam =
    battingTeam.id === A.id ? B : A;

  match.innings = [{
    battingTeam,
    bowlingTeam,
    score: 0,
    wickets: 0,
    over: 0,
    ball: 0,
    striker: null,
    nonStriker: null,
    bowler: null,
    awaitingBowler: false,
    awaitingNextBatsman: false,
    usedBatsmen: [],
    balls: [],
    target: null,
    isNewInnings: true
  }];

  match.currentInnings = 0;
  match.status = "live";
  saveMatch(match);
  render();
}

/*************************************************
 * PLAYER SELECTION (START / NEW INNINGS)
 *************************************************/
function renderPlayerSelection() {
  const inn = match.innings[match.currentInnings];

  const bats = inn.battingTeam.players
    .filter(p => !inn.usedBatsmen.includes(p))
    .map(p => `<option value="${p}">${p}</option>`)
    .join("");

  const bowls = inn.bowlingTeam.players
    .map(p => `<option value="${p}">${p}</option>`)
    .join("");

  output.innerHTML = `
    <h2 class="text-2xl text-green-400 mb-6">
      ${inn.battingTeam.name} – Select Players
    </h2>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <select id="striker" class="p-3 bg-slate-700 rounded">${bats}</select>
      <select id="nonStriker" class="p-3 bg-slate-700 rounded">${bats}</select>
      <select id="bowler" class="p-3 bg-slate-700 rounded">${bowls}</select>
    </div>

    <button onclick="confirmPlayers()"
      class="mt-6 bg-blue-600 px-6 py-3 rounded-xl">
      Confirm Players
    </button>
  `;
}

function confirmPlayers() {
  const inn = match.innings[match.currentInnings];
  const s = striker.value;
  const ns = nonStriker.value;
  const b = bowler.value;

  if (!s || !ns || !b) return Swal.fire("All required");
  if (s === ns) return Swal.fire("Batsmen must differ");

  inn.striker = s;
  inn.nonStriker = ns;
  inn.bowler = b;
  inn.usedBatsmen.push(s, ns);
  inn.isNewInnings = false;
  inn.awaitingBowler = false;

  saveMatch(match);
  render();
}

/*************************************************
 * NEXT BATSMAN SELECTION (AFTER WICKET)
 *************************************************/
function renderNextBatsmanSelection() {
  const inn = match.innings[match.currentInnings];

  const options = inn.battingTeam.players
    .filter(p => !inn.usedBatsmen.includes(p))
    .map(p => `<option value="${p}">${p}</option>`)
    .join("");

  output.innerHTML = `
    <h2 class="text-2xl text-red-400 mb-4">
      Wicket Fallen – Select Next Batsman
    </h2>

    <select id="nextBatsman" class="p-3 bg-slate-700 rounded w-full">
      ${options}
    </select>

    <button onclick="confirmNextBatsman()"
      class="mt-6 bg-blue-600 px-6 py-3 rounded-xl">
      Confirm Batsman
    </button>
  `;
}

function confirmNextBatsman() {
  const inn = match.innings[match.currentInnings];
  const val = document.getElementById("nextBatsman").value;

  inn.striker = val;
  inn.usedBatsmen.push(val);
  inn.awaitingNextBatsman = false;

  saveMatch(match);
  render();
}

/*************************************************
 * INNINGS UI
 *************************************************/
function renderInnings() {
  const inn = match.innings[match.currentInnings];

  const targetHtml =
    match.currentInnings === 1
      ? `<p class="text-yellow-400">🎯 Target: ${inn.target}</p>`
      : "";

  output.innerHTML = `
    <h2 class="text-xl">${inn.battingTeam.name}</h2>
    <p>${inn.score}/${inn.wickets} (${inn.over}.${inn.ball})</p>
    ${targetHtml}

    <p>Striker: ${inn.striker}</p>
    <p>Non-Striker: ${inn.nonStriker}</p>
    <p>Bowler: ${inn.bowler}</p>

    <div class="flex gap-2 mt-4">
      ${[0,1,2,3,4,6].map(r =>
        `<button ${inn.awaitingBowler ? "disabled" : ""}
          onclick="addRun(${r})"
          class="px-4 py-2 bg-slate-700 rounded">${r}</button>`
      ).join("")}
      <button ${inn.awaitingBowler ? "disabled" : ""}
        onclick="addWicket()"
        class="px-4 py-2 bg-red-600 rounded">W</button>
      <button onclick="undoLastBall()"
        class="px-4 py-2 bg-yellow-600 rounded">Undo</button>
    </div>

    <div class="flex flex-wrap gap-1 mt-4">
      ${inn.balls.map(b =>
        `<span class="w-7 h-7 bg-slate-600 rounded-full flex items-center justify-center">
          ${b.type === "wicket" ? "W" : b.value}
        </span>`
      ).join("")}
    </div>
  `;
}

/*************************************************
 * SCORING
 *************************************************/
function addRun(run) {
  const inn = match.innings[match.currentInnings];
  if (inn.awaitingBowler || inn.awaitingNextBatsman) return;

  inn.score += run;
  inn.ball++;
  inn.balls.push({ type: "run", value: run });

  if (match.currentInnings === 1 && inn.score >= inn.target) {
    endMatch();
    return;
  }

  if (run % 2 === 1) swapStrike();
  handleOverEnd();
  saveMatch(match);
  render();
}

function addWicket() {
  const inn = match.innings[match.currentInnings];
  if (inn.awaitingBowler || inn.awaitingNextBatsman) return;

  inn.wickets++;
  inn.ball++;
  inn.balls.push({ type: "wicket" });

  const remaining = inn.battingTeam.players
    .filter(p => !inn.usedBatsmen.includes(p));

  if (remaining.length === 0) {
    endInnings();
    return;
  }

  if (remaining.length === 1) {
    inn.striker = remaining[0];
    inn.usedBatsmen.push(remaining[0]);
  } else {
    inn.awaitingNextBatsman = true;
    saveMatch(match);
    render();
    return;
  }

  handleOverEnd();
  saveMatch(match);
  render();
}

/*************************************************
 * UNDO LAST BALL
 *************************************************/
function undoLastBall() {
  const inn = match.innings[match.currentInnings];
  const last = inn.balls.pop();
  if (!last) return;

  inn.ball--;
  if (inn.ball < 0) {
    inn.over--;
    inn.ball = 5;
  }

  if (last.type === "run") {
    inn.score -= last.value;
    if (last.value % 2 === 1) swapStrike();
  }

  if (last.type === "wicket") {
    inn.wickets--;
    inn.striker = inn.usedBatsmen.pop();
  }

  saveMatch(match);
  render();
}

/*************************************************
 * OVER HANDLING
 *************************************************/
function swapStrike() {
  const inn = match.innings[match.currentInnings];
  [inn.striker, inn.nonStriker] =
    [inn.nonStriker, inn.striker];
}

function handleOverEnd() {
  const inn = match.innings[match.currentInnings];

  if (inn.ball === 6) {
    inn.over++;
    inn.ball = 0;

    if (inn.over === match.overs) {
      endInnings();
      return;
    }

    swapStrike();
    inn.awaitingBowler = true;
    selectNewBowler();
  }
}

/*************************************************
 * BOWLER SELECTION
 *************************************************/
function selectNewBowler() {
  const inn = match.innings[match.currentInnings];

  const options = inn.bowlingTeam.players
    .map(p => `<option value="${p}">${p}</option>`)
    .join("");

  Swal.fire({
    title: "Select Next Bowler",
    html: `
      <select id="newBowler" class="swal2-select">
        <option value="">-- Select Bowler --</option>
        ${options}
      </select>
    `,
    confirmButtonText: "Confirm",
    allowOutsideClick: false,
    allowEscapeKey: false,
    preConfirm: () => {
      const el = document.getElementById("newBowler");
      if (!el || !el.value) {
        Swal.showValidationMessage("Select a bowler");
        return false;
      }
      return el.value;
    }
  }).then(res => {
    inn.bowler = res.value;
    inn.awaitingBowler = false;
    saveMatch(match);
    render();
  });
}

/*************************************************
 * INNINGS / MATCH END
 *************************************************/
function endInnings() {
  if (match.currentInnings === 0) {
    const first = match.innings[0];
    const target = first.score + 1;

    match.innings.push({
      battingTeam: first.bowlingTeam,
      bowlingTeam: first.battingTeam,
      score: 0,
      wickets: 0,
      over: 0,
      ball: 0,
      striker: null,
      nonStriker: null,
      bowler: null,
      awaitingBowler: false,
      awaitingNextBatsman: false,
      usedBatsmen: [],
      balls: [],
      target,
      isNewInnings: true
    });

    match.currentInnings = 1;
    saveMatch(match);
    render();
  } else {
    endMatch();
  }
}

function renderCompleted() {
  output.innerHTML = `
    <h2 class="text-2xl text-green-400">Match Over</h2>
    <p>${match.result}</p>
  `;
}

function endMatch() {
  const first = match.innings[0];
  const second = match.innings[1];

  const result =
    second.score >= second.target
      ? `${second.battingTeam.name} won by ${
          second.battingTeam.players.length - 1 - second.wickets
        } wickets`
      : `${first.battingTeam.name} won by ${
          first.score - second.score
        } runs`;

  match.status = "completed";
  match.result = result;
  saveMatch(match);

  Swal.fire("Match Over", result, "success");
  render();
}