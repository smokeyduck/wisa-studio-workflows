import { mkdirSync } from "node:fs";
import { app } from "electron";

// Pin the existing Chromium profile before modules such as config read it.
// Electron otherwise derives the default userData path from the new name.
const userData = app.getPath("userData");
mkdirSync(userData, { recursive: true });
app.setPath("userData", userData);
app.setName("Wisa");
