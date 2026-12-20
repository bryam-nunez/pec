import { Schema } from "effect";
export const procedureTopic = Schema.Literals(["delay_claim", "accessibility"]);
export const procedures = {
  delay_claim: {
    source:
      "Renfe · Punctuality commitment · https://www.renfe.com/es/es/ayuda/compromiso-puntualidad",
    excerpt:
      "For an eligible delay claim, wait 24 hours after arrival and apply within three months of travel. Eligibility varies by ticket and service. Check the actual arrival and Renfe's conditions. An in-progress delay does not establish entitlement.",
  },
  accessibility: {
    source:
      "Renfe · Adif Acerca · https://www.renfe.com/es/es/viajar/informacion-util/servicio-de-asistencia/que-es",
    excerpt:
      "Adif Acerca offers free assistance for disabled passengers and those with reduced mobility. Check the station category. Request at least 30 minutes ahead at permanent-service stations or 12 hours ahead at on-request stations. Describe your needs and follow the meeting time Adif provides.",
  },
};
export function procedure(
  topic: typeof procedureTopic.Type,
): Array<{ source: string; excerpt: string }> {
  const entry = procedures[topic];
  return [{ source: entry.source, excerpt: "Reviewed 2026-12-20. " + entry.excerpt }];
}
