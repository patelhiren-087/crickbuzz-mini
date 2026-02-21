/*********************************
 * STORAGE
 *********************************/
function getMatch() {
  return JSON.parse(localStorage.getItem("match"));
}

const output = document.getElementById("viewerOutput");

/*********************************
 * RENDER VIEWER
 *********************************/
function renderViewer() {
  const match = getMatch();

  if (!match) {
    output.innerHTML = "No match available.";
    return;
  }

  if (match.status === "scheduled") {
    output.innerHTML = "Match not started yet.";
    return;
  }

  if (match.status === "completed") {
    output.innerHTML = `
      <h2 class="text-2xl text-green-400 mb-2">Match Over</h2>
      <p>${match.result}</p>
    `;
    return;
  }

  const inn = match.innings[match.currentInnings];

  const targetHtml =
    match.currentInnings === 1
      ? `<p class="text-yellow-400 font-semibold">🎯 Target: ${inn.target}</p>`
      : "";

  // Status messages
  let statusNote = "";
  if (inn.awaitingNextBatsman) {
    statusNote = "⏳ Waiting for next batsman selection";
  } else if (inn.awaitingBowler) {
    statusNote = "⏳ Waiting for next bowler selection";
  }

  output.innerHTML = `
    <h2 class="text-xl font-bold mb-1">${inn.battingTeam.name}</h2>
    <p class="mb-1">
      ${inn.score}/${inn.wickets}
      (${inn.over}.${inn.ball})
    </p>
    ${targetHtml}

    ${statusNote ? `<p class="text-orange-400 mb-2">${statusNote}</p>` : ""}

    <div class="mt-4 space-y-1">
      <p>🟢 Striker: <b>${inn.striker || "-"}</b></p>
      <p>⚪ Non-Striker: <b>${inn.nonStriker || "-"}</b></p>
      <p>🎯 Bowler: <b>${inn.bowler || "-"}</b></p>
    </div>

    <div class="mt-4 space-y-2">
    ${chunkBalls(inn.balls, 6).map((over, index) => `
        <div class="flex gap-1 items-center">
        <span class="text-xs text-gray-400 w-10">
            ${index + 1}.
        </span>

        ${over.map(b =>
            `<span class="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center">
            ${b.type === "wicket" ? "W" : b.value}
            </span>`
        ).join("")}
        </div>
    `).join("")}
    </div>
  `;
}

function chunkBalls(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

/*********************************
 * REALTIME UPDATE (POLLING)
 *********************************/
renderViewer();
setInterval(renderViewer, 1000);