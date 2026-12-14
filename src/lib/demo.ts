// Sample data for demo mode (/app?demo=1). Made-up dental clinic site.
import type { GscRow } from "./analyze";

const r = (q: string, clicks: number, impressions: number, position: number): GscRow => ({
  keys: [q],
  clicks,
  impressions,
  position,
  ctr: impressions ? clicks / impressions : 0,
});

export const demoSite = "https://brightsmile-dental.example/";

export const demoBefore: GscRow[] = [
  r("why does my tooth hurt at night", 610, 8400, 3.1),
  r("how long does a root canal take", 380, 6100, 4.0),
  r("is a chipped tooth an emergency", 300, 3900, 2.9),
  r("what causes bleeding gums", 260, 5200, 3.4),
  r("dentist near me open saturday", 720, 5200, 2.4),
  r("emergency dentist brightsmile", 410, 1300, 1.1),
  r("teeth whitening cost", 210, 4300, 5.2),
  r("invisalign vs braces", 260, 7000, 6.1),
  r("dental implant price", 180, 3500, 4.6),
  r("how to stop tooth pain fast", 340, 7600, 2.7),
  r("best toothpaste for sensitive teeth", 150, 6900, 6.8),
  r("wisdom tooth removal recovery", 220, 4100, 3.9),
  r("brightsmile dental reviews", 95, 400, 1.0),
  r("kids dentist near me", 130, 1900, 3.3),
  r("dental cleaning cost without insurance", 160, 3800, 4.1),
];

export const demoAfter: GscRow[] = [
  r("why does my tooth hurt at night", 190, 8900, 3.0),
  r("how long does a root canal take", 120, 6400, 3.8),
  r("is a chipped tooth an emergency", 95, 4200, 2.9),
  r("what causes bleeding gums", 88, 5500, 3.3),
  r("dentist near me open saturday", 690, 5100, 2.6),
  r("emergency dentist brightsmile", 430, 1350, 1.1),
  r("teeth whitening cost", 70, 2600, 7.9),
  r("invisalign vs braces", 250, 7300, 6.0),
  r("dental implant price", 60, 1400, 4.8),
  r("how to stop tooth pain fast", 110, 7900, 2.8),
  r("best toothpaste for sensitive teeth", 140, 7100, 6.7),
  r("wisdom tooth removal recovery", 90, 3900, 8.2),
  r("brightsmile dental reviews", 110, 450, 1.0),
  r("kids dentist near me", 160, 2300, 3.0),
  r("dental cleaning cost without insurance", 150, 3700, 4.2),
  r("same day crown cost", 45, 900, 5.5),
];
