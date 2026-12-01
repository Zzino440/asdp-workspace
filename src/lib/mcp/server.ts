import "server-only";
import type { McpServer } from "@modelcontextprotocol/server";
import { microsoftEnabled } from "@/lib/microsoft";
import type { ClientFor } from "./shared";
import { registerBugReportTools } from "./tools/bug-reports";
import { registerDocumentTools } from "./tools/documents";
import { registerFrictionTools } from "./tools/frictions";
import { registerMyWorkTools } from "./tools/my-work";
import { registerProjectTools } from "./tools/projects";
import { registerSupportFileTools } from "./tools/support-files";
import { registerFileTools } from "./tools/teams-files";

export { INSTRUCTIONS } from "./instructions";

// Tool MCP dell'app: adattatori sottili sopra src/lib/documents/, sempre col client dell'utente.
// Un file per area in tools/; helper e annotazioni (READ, WRITE, DELETE) in shared.ts.
export function registerTools(server: McpServer, clientFor: ClientFor) {
  registerProjectTools(server, clientFor);
  registerMyWorkTools(server, clientFor);
  registerDocumentTools(server, clientFor);
  registerSupportFileTools(server, clientFor);
  registerFrictionTools(server, clientFor);
  registerBugReportTools(server, clientFor);
  if (microsoftEnabled()) registerFileTools(server, clientFor);
}
