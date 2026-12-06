// The stack of a project, read by layer (a recruiter scans « Server: Node.js, Hono » in two seconds instead of
// thirteen grey chips in no order). Anything not listed falls in the client layer, where most names are.
import type { Lang } from '../data/projects';

export type Layer = 'client' | 'server' | 'data' | 'services' | 'infra' | 'tools';

const RULES: [Layer, RegExp][] = [
  ['data', /^(MySQL|SQLite|PostgreSQL|MongoDB|Redis|Drizzle|Prisma|Sequelize|Doctrine|Cloudflare KV)/i],
  ['services', /^(Firebase|APNs|OpenAI|WhatsApp|Telegram|Twilio|SendBird|Google (Places|Analytics)|Challonge|Web Push|SMTP|Cloudflare Workers|Claude Agent SDK)/i],
  ['infra', /^(Docker|GitHub Actions|Caddy|PM2|OVH|Linux|Makefile)/i],
  ['tools', /^(Vitest|Playwright|PHPUnit|XCTest|node:test|supertest|Git$|Jira|Figma|Xcode|Doxygen|Swift Package Manager)/i],
  ['server', /^(Node\.js|Express|Hono|Fastify|Laravel|Symfony|PHP|Spring Boot|Java$|GraphQL|REST|Socket\.?io|WebSocket|JWT|NextAuth|Better Auth|Spatie|helmet|Zod|Python|MCP|pg-boss|Carbon|Dompdf|mPDF|TCPDF|PHPMailer|Nodemailer|sharp|grammY|Livewire|Inertia|Blade|Twig)/i],
];

export const layerOf = (tech: string): Layer => RULES.find(([, re]) => re.test(tech))?.[0] ?? 'client';

const NAMES: Record<Lang, Record<Layer, string>> = {
  fr: { client: 'Client', server: 'Serveur', data: 'Données', services: 'Services', infra: 'Infra', tools: 'Outils' },
  en: { client: 'Client', server: 'Server', data: 'Data', services: 'Services', infra: 'Infra', tools: 'Tooling' },
};

/** The tech list grouped by layer, in reading order, empty layers left out. */
export function byLayer(tech: string[], lang: Lang) {
  const order: Layer[] = ['client', 'server', 'data', 'services', 'infra', 'tools'];
  return order
    .map((id) => ({ id, name: NAMES[lang][id], items: tech.filter((x) => layerOf(x) === id) }))
    .filter((l) => l.items.length);
}
