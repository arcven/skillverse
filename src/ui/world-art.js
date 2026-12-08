const palettes = {
  violet: ["#161347", "#262064", "#3c2e81", "#9b7bff", "#c4a9ff", "#5b38c7"],
  aqua: ["#0b2a47", "#12435e", "#145875", "#41dce8", "#99f7ff", "#198ba8"],
  green: ["#123432", "#174943", "#27645d", "#54d9ae", "#b2ffe1", "#2b936e"],
  amber: ["#332546", "#513454", "#744858", "#dc9f79", "#ffe5b9", "#9c6557"]
};

function island(cx, cy, scale, theme, layout) {
  const [dark, left, right, beam, light, edge] = palettes[theme];
  const p = (x, y, z = 0) => [(cx + (x - y) * .866 * scale).toFixed(1), (cy + ((x + y) * .47 - z) * scale).toFixed(1)].join(",");
  const poly = (points, fill, stroke = "none", extra = "") => '<polygon points="' + points.map(point => p(...point)).join(" ") +
    '" fill="' + fill + '" stroke="' + stroke + '" stroke-width=".7" ' + extra + '/>';
  const wire = (points, color = beam, opacity = .45, dash = "") => '<polyline points="' + points.map(point => p(...point)).join(" ") +
    '" fill="none" stroke="' + color + '" stroke-width="1.0" opacity="' + opacity + '" ' + (dash ? 'stroke-dasharray="' + dash + '"' : "") + '/>';
  function block(x, y, w, d, h, z = 0, top = right, windows = true) {
    const a = x + w, b = y + d, c = z + h;
    let art = poly([[a,y,z],[a,b,z],[a,b,c],[a,y,c]], left, edge) +
      poly([[x,b,z],[a,b,z],[a,b,c],[x,b,c]], dark, edge) +
      poly([[x,y,c],[a,y,c],[a,b,c],[x,b,c]], top, edge);
    if (windows) for (let row = z + 5; row < c - 4; row += 6) {
      art += wire([[a,y+3,row],[a,b-3,row]], beam, row % 4 ? .42 : .75, "3 2");
      art += wire([[x+3,b,row],[a-3,b,row]], light, row % 4 ? .34 : .65, "3.8 2.2");
    }
    return art;
  }
  const sites = {
    startup: [[9,8,29,24,40],[45,7,25,24,74],[18,37,35,27,58],[57,39,23,20,23],[6,64,20,17,19],[35,68,30,13,12]],
    technology: [[12,10,25,20,22],[47,8,27,31,40],[19,35,25,25,52],[52,48,24,22,32],[8,68,30,12,13]],
    finance: [[12,8,25,27,25],[44,10,27,29,51],[18,39,37,33,35],[60,54,17,24,15]],
    lab: [[12,13,57,27,11],[23,17,31,15,41],[50,45,26,23,14],[9,51,29,20,23]]
  };
  let art = poly([[-6,-6,-10],[94,-6,-10],[94,94,-10],[-6,94,-10]], dark, beam, 'opacity=".38"');
  art += block(0,0,88,88,10,-10,left,false);
  art += poly([[4,4,0],[84,4,0],[84,84,0],[4,84,0]], dark, beam, 'stroke-opacity=".55"');
  art += wire([[4,84,-3],[84,84,-3],[84,4,-3]], beam, .82);
  art += wire([[2,86,0],[86,86,0],[86,2,0]], light, .34, "5 3");
  for (let grid = 9; grid < 84; grid += 7) {
    art += wire([[4,grid,0],[84,grid,0]], beam, .12) + wire([[grid,4,0],[grid,84,0]], beam, .12);
  }
  for (const [x,y,w,d,h] of sites[layout]) {
    art += block(x,y,w,d,h);
    if (h >= 22) {
      art += block(x+4,y+4,w-8,d-8,3,h,edge,false);
      art += wire([[x+5,y+6,h+4],[x+w-5,y+6,h+4],[x+w-5,y+d-5,h+4]], light, .67);
    }
    if (h > 36) {
      art += wire([[x+w*.55,y+d*.40,h+3],[x+w*.55,y+d*.40,h+16]], light, .9);
      const [ax,ay] = p(x+w*.55,y+d*.40,h+16).split(",");
      art += '<circle cx="' + ax + '" cy="' + ay + '" r="2.2" fill="' + light + '" opacity=".9"/>';
    }
  }
  for (const [x,y] of [[8,28],[8,54],[81,12],[79,76],[24,80],[50,81],[72,73]]) {
    const [px,py] = p(x,y,1).split(",");
    art += '<circle cx="' + px + '" cy="' + py + '" r="1.7" fill="' + light + '"/>';
  }
  return art;
}

let instance = 0;
export function worldArt(kind = "universe") {
  const id = "art-" + ++instance;
  if (kind !== "universe") {
    const theme = kind === "technology" ? "aqua" : kind === "finance" ? "green" : "violet";
    return '<svg aria-hidden="true" viewBox="0 0 425 168" class="world-art" preserveAspectRatio="xMidYMid slice">' +
      '<defs><radialGradient id="' + id + '"><stop stop-color="' + palettes[theme][1] + '"/><stop offset="1" stop-color="#0d1020"/></radialGradient></defs>' +
      '<rect width="425" height="168" fill="url(#' + id + ')"/><path d="M0 135 214 22l211 111M0 155 214 42l211 111M35 168 214 73l178 95M95 168l119-63 119 63M0 110l124 58m301-58-124 58" stroke="' + palettes[theme][3] + '" opacity=".14" fill="none"/>' +
      island(228, 82, 1.53, theme, kind) + '</svg>';
  }
  const stars = Array.from({ length: 98 }, (_, i) => {
    const x = (43 + i * 79.37) % 656, y = (17 + i * 35.913 + i * i * .227) % 475;
    return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (i % 13 === 0 ? 1.55 : .65) +
      '" fill="' + (i % 3 === 0 ? "#a38aff" : "#bdeaff") + '" opacity="' + (i % 13 === 0 ? .78 : .22 + i % 5 * .08) + '"/>';
  }).join("");
  const line = (x, y, x2, y2, color) => '<path d="M' + x + ' ' + y + 'v-' + (y-y2) + 'h' + (x2-x) + '" fill="none" stroke="' + color + '" stroke-width="1" opacity=".56"/><circle cx="' + x + '" cy="' + y + '" r="2.2" fill="' + color + '"/>';
  return '<svg class="universe-art" aria-hidden="true" viewBox="0 0 656 486">' +
    '<defs><radialGradient id="' + id + '"><stop stop-color="#232053" stop-opacity=".67"/><stop offset=".63" stop-color="#131333" stop-opacity=".52"/><stop offset="1" stop-color="#0d1021" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="' + id + '-orbit"><stop stop-color="#6d4ed5" stop-opacity=".10"/><stop offset=".54" stop-color="#ae88ff" stop-opacity=".78"/><stop offset="1" stop-color="#58ddf0" stop-opacity=".15"/></linearGradient></defs>' +
    '<rect width="656" height="486" fill="url(#' + id + ')"/>' + stars +
    '<g fill="none" transform="rotate(-17 327 238)"><ellipse cx="327" cy="238" rx="303" ry="138" stroke="url(#' + id + '-orbit)" stroke-width="1.2"/><ellipse cx="327" cy="238" rx="267" ry="111" stroke="#6d54be" opacity=".42" stroke-dasharray="2 5"/><ellipse cx="327" cy="238" rx="218" ry="82" stroke="#8467dc" opacity=".28"/><circle cx="612" cy="282" r="4" fill="#87e6f9"/><circle cx="101" cy="147" r="3" fill="#b093ff"/></g>' +
    '<path d="m327 182 166 22-184 95-160-59zM309 299l162 31m-144-148L149 240" stroke="#9c85f3" opacity=".32" fill="none" stroke-dasharray="4 6"/>' +
    '<g class="island island-back">' + island(335, 101, .91, "green", "finance") + '</g>' +
    '<g class="island island-left">' + island(133, 210, 1.15, "violet", "startup") + '</g>' +
    '<g class="island island-right">' + island(503, 190, 1.16, "aqua", "technology") + '</g>' +
    '<g class="island island-bottom">' + island(480, 344, .81, "amber", "lab") + '</g>' +
    '<g class="island island-center">' + island(308, 302, 1.44, "violet", "lab") + '</g>' +
    line(129,171,71,125,"#b093ff") + line(509,161,560,130,"#64e4f7") + line(310,289,280,242,"#c6afff") +
    '<path d="M310 224v-24m-12 12h24m-19-7 14 14m0-14-14 14" stroke="#ddd0ff" stroke-width="1" opacity=".78"/><circle cx="310" cy="212" r="16" stroke="#a285f9" fill="none" opacity=".29"/></svg>';
}
