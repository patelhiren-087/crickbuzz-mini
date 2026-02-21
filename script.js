/*********************************
 * LOCAL STORAGE HELPERS
 *********************************/
function getTeams() {
  return JSON.parse(localStorage.getItem("teams") || "[]");
}

function saveTeams(teams) {
  localStorage.setItem("teams", JSON.stringify(teams));
}

function getMatch() {
  return JSON.parse(localStorage.getItem("match"));
}

function saveMatch(match) {
  localStorage.setItem("match", JSON.stringify(match));
}

/*********************************
 * RESET (ALWAYS PRESENT)
 *********************************/
function resetAll() {
  Swal.fire({
    title: "Reset everything?",
    text: "All teams and match data will be deleted.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, reset"
  }).then(res => {
    if (res.isConfirmed) {
      localStorage.clear();
      location.reload();
    }
  });
}

/*********************************
 * CREATE TEAM
 *********************************/
function createTeam() {
  Swal.fire({
    title: "Create Team",
    html: `
      <input id="teamName" class="swal2-input" placeholder="Team Name">
      <textarea id="players" class="swal2-textarea"
        placeholder="Players (comma separated)">
      </textarea>
    `,
    confirmButtonText: "Save Team",
    preConfirm: () => {
      const name = document.getElementById("teamName").value.trim();
      const players = document.getElementById("players")
        .value.split(",")
        .map(p => p.trim())
        .filter(Boolean);

      if (!name) {
        Swal.showValidationMessage("Team name required");
        return false;
      }

      if (players.length < 2 || players.length > 11) {
        Swal.showValidationMessage("Players must be 2 to 11");
        return false;
      }

      const teams = getTeams();
      teams.push({ id: Date.now(), name, players });
      saveTeams(teams);
    }
  }).then(r => {
    if (r.isConfirmed) listTeams();
  });
}

/*********************************
 * LIST + DELETE TEAMS
 *********************************/
function listTeams() {
  const teams = getTeams();
  const output = document.getElementById("output");

  if (teams.length === 0) {
    output.innerHTML = "No teams created yet.";
    return;
  }

  output.innerHTML = teams.map(team => `
    <div class="bg-slate-700 p-4 rounded-xl mb-3">
      <div class="flex justify-between">
        <h3 class="text-xl">${team.name}</h3>
        <button onclick="deleteTeam(${team.id})"
          class="bg-red-500 px-3 py-1 rounded">Delete</button>
      </div>
      <p class="text-gray-300 mt-2">
        Players: ${team.players.join(", ")}
      </p>
    </div>
  `).join("");
}

function deleteTeam(id) {
  let teams = getTeams();
  teams = teams.filter(t => t.id !== id);
  saveTeams(teams);
  listTeams();
}

/*********************************
 * SCHEDULE MATCH
 *********************************/
function scheduleMatch() {
  const teams = getTeams();
  if (teams.length < 2) {
    Swal.fire("Create at least 2 teams first");
    return;
  }

  const options = teams.map(t =>
    `<option value="${t.id}">${t.name}</option>`
  ).join("");

  Swal.fire({
    title: "Schedule Match",
    html: `
      <select id="teamA" class="swal2-select">${options}</select>
      <select id="teamB" class="swal2-select">${options}</select>
      <input id="overs" type="number"
        class="swal2-input" placeholder="Overs (e.g. 20)">
    `,
    confirmButtonText: "Schedule",
    preConfirm: () => {
      const teamAId = Number(document.getElementById("teamA").value);
      const teamBId = Number(document.getElementById("teamB").value);
      const overs = Number(document.getElementById("overs").value);

      if (teamAId === teamBId) {
        Swal.showValidationMessage("Select different teams");
        return false;
      }
      if (!overs || overs < 1) {
        Swal.showValidationMessage("Overs must be >= 1");
        return false;
      }

      const teamA = teams.find(t => t.id === teamAId);
      const teamB = teams.find(t => t.id === teamBId);

      saveMatch({
        id: Date.now(),
        overs,
        teams: { teamA, teamB },
        status: "scheduled",
        innings: [],
        currentInnings: 0
      });
    }
  }).then(r => {
      if (r.isConfirmed) {
          Swal.fire("Match Scheduled", "", "success");
      }
      updateViewerLink();
  });
}



/*********************************
 * VIEWER LINK HANDLER
 *********************************/
function updateViewerLink() {
  const match = getMatch();
  const link = document.getElementById("viewerLink");

  if (!match) {
    link.classList.add("hidden");
    return;
  }

  link.href = `viewer.html?match=${match.id}`;
  link.classList.remove("hidden");
}

// run on page load
updateViewerLink();