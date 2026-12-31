// what stays on screen in the trailer: the speech bubbles, bigger; at the bank, the eyes too (they are the story)
const hud = (...k) => k.map((x) => `${x},${x} *`).join(',') + '{visibility:hidden!important}';
const less = hud('.bar', '.self', '.lives', '.aim', '.ring', '.caption', '.hint', '.spots', '.gauge', '.spy', '.looker', '.foe-tag', '.mates', '.gains', '.why', '.order', '.under', '.digit', '.corner', '.proof');
const talk = `.bubble .name{display:none!important}.bubble *{visibility:inherit!important}.bubble{font-size:1.5em!important}.bubble p{font-size:1.62rem!important}`;
const mute = '.bubble,.bubble *{visibility:hidden!important}', still = hud('.tasks', '.task', '.gests', '.gest', '.jar');
module.exports = { mute, still, bank: less + talk, bare: less + hud('.eyes') + talk };
