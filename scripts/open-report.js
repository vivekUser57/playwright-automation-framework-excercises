/**
 * Opens rich-report/index.html in the default browser (macOS, Windows, Linux).
 */
const { exec } = require("child_process");
const path = require("path");

const file = path.resolve(__dirname, "..", "rich-report", "index.html");
const opener = process.platform === "darwin" ? "open" : process.platform === "win32" ? 'start ""' : "xdg-open";
exec(`${opener} "${file}"`);
